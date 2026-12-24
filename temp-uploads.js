// Host-side staging and background multipart uploads.
//
// The browser stages the selected file into a private temp file in chunks, then the host
// uploads that temp file to COS in the background. A page close or a DSH panel switch only
// stops the browser->host copy; once `start` has been accepted, the upload keeps going in the
// DSH process. Pending multipart uploads already present in COS can be resumed by supplying
// their UploadId.

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { choosePartSize, normalizeKey } from './cos.js'

const STAGE_CHUNK_SIZE = 8 * 1024 * 1024
const MAX_CHUNK_SIZE = 32 * 1024 * 1024
const UPLOAD_CONCURRENCY = 4

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function publicJob(job) {
  return {
    id: job.id,
    key: job.key,
    name: job.name,
    size: job.size,
    contentType: job.contentType,
    state: job.state,
    stagedBytes: job.stagedBytes,
    uploadId: job.uploadId,
    partSize: job.partSize,
    partCount: job.partCount,
    progress: job.progress,
    progressBytes: job.progressBytes || 0,
    speed: job.speed || 0,
    error: job.error || '',
    linkUrl: job.linkUrl || '',
    linkExpiresAt: job.linkExpiresAt || '',
    chunkSize: STAGE_CHUNK_SIZE,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  }
}

function progressOf(job) {
  if (job.state === 'done') return 100
  if (job.size === 0) return job.state === 'uploading' ? 50 : 0
  if (job.state === 'staging') return Math.min(50, Math.floor((job.stagedBytes / job.size) * 50))
  return Math.min(99, Math.floor(50 + ((job.progressBytes || 0) / job.size) * 50))
}

export function createTempUploadManager({ drive, dataDir, logger } = {}) {
  if (!drive) throw new Error('createTempUploadManager: drive is required')
  const jobsDir = path.join(dataDir, 'temp-uploads')
  const jobs = new Map()
  const active = new Set()
  let stopped = false

  function jobFile(id) {
    return path.join(jobsDir, `${id}.json`)
  }

  function tempFile(id) {
    return path.join(jobsDir, `${id}.part`)
  }

  function saveJob(job) {
    if (job.removed) return
    fs.mkdirSync(jobsDir, { recursive: true, mode: 0o700 })
    try { fs.chmodSync(jobsDir, 0o700) } catch {}
    job.progress = progressOf(job)
    job.updatedAt = new Date().toISOString()
    const file = jobFile(job.id)
    const temp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
    fs.writeFileSync(temp, `${JSON.stringify(job, null, 2)}\n`, { mode: 0o600 })
    fs.renameSync(temp, file)
    try { fs.chmodSync(file, 0o600) } catch {}
  }

  function deleteJob(job) {
    job.removed = true
    try { fs.rmSync(tempFile(job.id), { force: true }) } catch {}
    try { fs.rmSync(jobFile(job.id), { force: true }) } catch {}
    jobs.delete(job.id)
  }

  function loadJobs() {
    try {
      if (!fs.existsSync(jobsDir)) return
      for (const entry of fs.readdirSync(jobsDir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) continue
        try {
          const job = JSON.parse(fs.readFileSync(path.join(jobsDir, entry.name), 'utf8'))
          if (!job || typeof job.id !== 'string') continue
          job.tempFile = tempFile(job.id)
          job.progress = progressOf(job)
          jobs.set(job.id, job)
        } catch (error) {
          logger?.warn?.(`dsh-cos-drive: ignoring unreadable temp upload ${entry.name}: ${error.message}`)
        }
      }
    } catch (error) {
      logger?.warn?.(`dsh-cos-drive: cannot read temp uploads: ${error.message}`)
    }
  }

  function findReusable(job) {
    for (const existing of jobs.values()) {
      if (existing.removed) continue
      if (job.existingUploadId && existing.uploadId === job.existingUploadId
        && existing.key === job.key && existing.size === job.size && existing.state !== 'done') {
        return existing
      }
      if (!job.existingUploadId && existing.key === job.key && existing.name === job.name
        && existing.size === job.size && ['staging', 'uploading', 'error'].includes(existing.state)) {
        return existing
      }
    }
    return null
  }

  async function inferPartSize(job, listedParts) {
    if (job.partSize > 0) return { partSize: job.partSize, partCount: job.partCount }
    const sizes = (listedParts || []).map((part) => Number(part.size) || 0).filter((size) => size > 0)
    let partSize = 0
    if (sizes.length > 0) {
      if (sizes.length > 1 || sizes[0] < job.size) partSize = sizes[0]
      else partSize = sizes[0]
    }
    if (!partSize) partSize = choosePartSize(job.size).partSize
    if (!Number.isFinite(partSize) || partSize <= 0) throw new Error('无法推断已有分片大小')
    const partCount = Math.ceil(job.size / partSize)
    if (partCount > 10000) throw new Error('已有分片大小超过 COS 的一万块限制')
    return { partSize, partCount }
  }

  async function run(job) {
    if (active.has(job.id) || job.removed) return
    active.add(job.id)
    try {
      if (job.state !== 'staging' && job.state !== 'error' && job.state !== 'uploading') return
      if (job.stagedBytes < job.size) throw new Error('临时文件还没有接收完整')
      job.state = 'uploading'
      job.error = ''
      job.progress = progressOf(job)
      saveJob(job)

      if (job.size === 0) {
        const result = await drive.putEmpty({ key: job.key, contentType: job.contentType })
        job.state = 'done'
        job.progress = 100
        job.linkUrl = result.url
        job.linkExpiresAt = result.expiresAt
        job.progressBytes = 0
        saveJob(job)
        try { await fsp.rm(job.tempFile, { force: true }) } catch {}
        return
      }

      let uploaded = new Map()
      if (!job.uploadId) {
        const init = await drive.initUpload({ key: job.key, size: job.size, contentType: job.contentType })
        if (init.empty) {
          const result = await drive.putEmpty({ key: job.key, contentType: job.contentType })
          job.state = 'done'
          job.progress = 100
          job.linkUrl = result.url
          job.linkExpiresAt = result.expiresAt
          saveJob(job)
          try { await fsp.rm(job.tempFile, { force: true }) } catch {}
          return
        }
        job.uploadId = init.uploadId
        job.partSize = init.partSize
        job.partCount = init.partCount
        saveJob(job)
      } else {
        const listed = await drive.listUploadParts({ key: job.key, uploadId: job.uploadId })
        uploaded = new Map()
        let uploadedBytes = 0
        for (const part of listed.parts || []) {
          const partNumber = Number(part.partNumber)
          uploaded.set(partNumber, part.etag)
          uploadedBytes += Number(part.size) || 0
        }
        const plan = await inferPartSize(job, listed.parts)
        job.partSize = plan.partSize
        job.partCount = plan.partCount
        job.uploadedBytes = uploadedBytes
        job.progressBytes = uploadedBytes
        saveJob(job)
      }

      if (!job.partSize || !job.partCount) {
        const plan = choosePartSize(job.size)
        job.partSize = plan.partSize
        job.partCount = plan.partCount
        saveJob(job)
      }

      job.uploadStartedAt = Date.now()
      job.uploadStartBytes = job.progressBytes || 0
      job.speed = 0
      const missing = []
      for (let partNumber = 1; partNumber <= job.partCount; partNumber += 1) {
        if (!uploaded.has(partNumber)) missing.push(partNumber)
      }
      let nextIndex = 0
      let failure = null
      const worker = async () => {
        while (!failure && !job.removed && !stopped) {
          const partNumber = missing[nextIndex]
          nextIndex += 1
          if (partNumber === undefined) return
          const start = (partNumber - 1) * job.partSize
          const end = Math.min(job.size, start + job.partSize)
          const length = end - start
          if (length <= 0) continue
          let lastError = null
          for (let attempt = 1; attempt <= 3; attempt += 1) {
            if (job.removed || stopped || failure) return
            try {
              const stream = fs.createReadStream(job.tempFile, { start, end: end - 1 })
              const result = await drive.uploadPart({
                key: job.key,
                uploadId: job.uploadId,
                partNumber,
                stream,
                contentLength: length,
              })
              uploaded.set(partNumber, result.etag)
              job.progressBytes = (job.progressBytes || 0) + length
              job.error = ''
              const now = Date.now()
              const elapsed = (now - job.uploadStartedAt) / 1000
              const bytes = (job.progressBytes || 0) - (job.uploadStartBytes || 0)
              job.speed = elapsed > 0.2 ? Math.max(0, Math.round(bytes / elapsed)) : 0
              saveJob(job)
              lastError = null
              break
            } catch (error) {
              lastError = error
              if (job.removed || stopped) return
              if (attempt < 3) await sleep(800 * attempt)
            }
          }
          if (lastError) {
            failure = { partNumber, error: lastError }
            return
          }
        }
      }
      if (missing.length > 0) {
        const workers = Array.from({ length: Math.min(UPLOAD_CONCURRENCY, missing.length) }, () => worker())
        await Promise.all(workers)
      }
      if (failure) {
        job.state = 'error'
        job.error = `第 ${failure.partNumber} 块上传失败：${failure.error.message || failure.error}`
        job.progress = progressOf(job)
        job.speed = 0
        saveJob(job)
        return
      }

      const parts = [...uploaded.entries()]
        .sort((left, right) => left[0] - right[0])
        .map(([partNumber, etag]) => ({ partNumber, etag }))
      const result = await drive.completeUpload({ key: job.key, uploadId: job.uploadId, parts })
      job.state = 'done'
      job.progress = 100
      job.speed = 0
      job.linkUrl = result.url
      job.linkExpiresAt = result.expiresAt
      job.etag = result.etag || ''
      saveJob(job)
      try { await fsp.rm(job.tempFile, { force: true }) } catch {}
    } catch (error) {
      if (job.removed) return
      job.state = 'error'
      job.error = error?.message || String(error)
      job.progress = progressOf(job)
      job.speed = 0
      saveJob(job)
      logger?.warn?.(`dsh-cos-drive: background upload ${job.id} failed: ${job.error}`)
    } finally {
      active.delete(job.id)
    }
  }

  function resume(job) {
    if (job.removed || job.id == null) return
    if (!fs.existsSync(job.tempFile)) {
      job.state = 'error'
      job.error = '临时文件不存在，需要重新选择文件'
      saveJob(job)
      return
    }
    if (job.state === 'staging' || job.state === 'uploading' || job.state === 'error') {
      if (job.state === 'staging') return
      void run(job)
    }
  }

  loadJobs()

  return {
    jobsDir,
    chunkSize: STAGE_CHUNK_SIZE,

    list() {
      return [...jobs.values()]
        .filter((job) => !job.removed)
        .map(publicJob)
        .sort((left, right) => String(left.createdAt).localeCompare(String(right.createdAt)))
    },

    get(id) {
      const job = jobs.get(id)
      return job && !job.removed ? publicJob(job) : null
    },

    create({ key, name, size, contentType, existingUploadId } = {}) {
      const targetKey = normalizeKey(key)
      const total = Number(size)
      if (!Number.isFinite(total) || total < 0) throw new Error('文件大小无效')
      const job = {
        id: crypto.randomUUID(),
        key: targetKey,
        name: String(name || targetKey.split('/').pop() || 'upload.bin'),
        size: total,
        contentType: String(contentType || 'application/octet-stream'),
        existingUploadId: existingUploadId ? String(existingUploadId) : '',
        tempFile: '',
        state: 'staging',
        stagedBytes: 0,
        uploadId: existingUploadId ? String(existingUploadId) : '',
        partSize: 0,
        partCount: 0,
        progressBytes: 0,
        progress: 0,
        error: '',
        linkUrl: '',
        linkExpiresAt: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        removed: false,
      }
      const reusable = findReusable(job)
      if (reusable) return publicJob(reusable)
      job.tempFile = tempFile(job.id)
      fs.mkdirSync(jobsDir, { recursive: true, mode: 0o700 })
      try { fs.chmodSync(jobsDir, 0o700) } catch {}
      fs.closeSync(fs.openSync(job.tempFile, 'w', 0o600))
      try { fs.chmodSync(job.tempFile, 0o600) } catch {}
      jobs.set(job.id, job)
      saveJob(job)
      return publicJob(job)
    },

    async append(id, offset, buffer) {
      const job = jobs.get(id)
      if (!job || job.removed) throw new Error('临时上传任务不存在')
      if (job.state !== 'staging') throw new Error('该任务不在暂存阶段，无法继续写入')
      const start = Number(offset)
      if (!Number.isFinite(start) || start < 0) throw new Error('分块偏移无效')
      if (buffer.length > MAX_CHUNK_SIZE) throw new Error('单次暂存分块过大')
      if (start + buffer.length > job.size) throw new Error('暂存分块超出文件大小')
      if (start < job.stagedBytes) {
        if (start + buffer.length <= job.stagedBytes) return publicJob(job)
        throw new Error(`分块偏移不连续，当前已接收 ${job.stagedBytes} 字节`)
      }
      if (start !== job.stagedBytes) throw new Error(`分块偏移不连续，当前已接收 ${job.stagedBytes} 字节`)
      const handle = await fsp.open(job.tempFile, 'r+')
      try {
        await handle.write(buffer, 0, buffer.length, start)
      } finally {
        await handle.close()
      }
      job.stagedBytes += buffer.length
      job.progress = progressOf(job)
      saveJob(job)
      return publicJob(job)
    },

    start(id) {
      const job = jobs.get(id)
      if (!job || job.removed) throw new Error('临时上传任务不存在')
      if (job.state === 'uploading') return publicJob(job)
      if (job.state === 'error') {
        if (job.stagedBytes < job.size) {
          const error = new Error('文件还没有暂存完整，请重新选择同名文件继续')
          error.statusCode = 409
          throw error
        }
        void run(job)
        return publicJob(job)
      }
      if (job.state === 'done') return publicJob(job)
      if (job.stagedBytes < job.size) {
        const error = new Error('文件还没有暂存完整')
        error.statusCode = 409
        throw error
      }
      job.state = 'uploading'
      job.error = ''
      saveJob(job)
      void run(job)
      return publicJob(job)
    },

    async abort(id) {
      const job = jobs.get(id)
      if (!job) return { ok: true }
      job.removed = true
      if (job.state === 'uploading' && job.uploadId) {
        try { await drive.abortUpload({ key: job.key, uploadId: job.uploadId }) } catch (error) {
          logger?.warn?.(`dsh-cos-drive: abort upload ${job.id} failed: ${error.message}`)
        }
      }
      deleteJob(job)
      return { ok: true }
    },

    clearFinished() {
      for (const job of [...jobs.values()]) {
        if (job.state === 'done' || job.state === 'error') deleteJob(job)
      }
      return { ok: true }
    },

    resumeAll() {
      for (const job of jobs.values()) resume(job)
      return this.list()
    },

    dispose() {
      stopped = true
    },
  }
}

export { STAGE_CHUNK_SIZE, MAX_CHUNK_SIZE, publicJob }
