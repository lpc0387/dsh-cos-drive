// Core of dsh-cos-drive: configuration, signing, uploads and bucket operations.
// Kept separate from the DSH plugin entry so the same code can be tested and driven by cli.mjs.

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'
import COS from './vendor/cos.cjs'

export const DAY = 86400
export const DEFAULT_LINK_EXPIRY = 7 * DAY
export const MAX_LINK_EXPIRY = 30 * DAY
export const MAX_SINGLE_PUT = 5 * 1024 * 1024 * 1024
export const MIN_PART_SIZE = 16 * 1024 * 1024
export const MAX_PART_SIZE = 5 * 1024 * 1024 * 1024
export const MAX_MULTIPART_PARTS = 10000
const SLICE_SIZE = 8 * 1024 * 1024

const DEFAULTS = {
  linkExpirySeconds: DEFAULT_LINK_EXPIRY,
  maxLinkExpirySeconds: MAX_LINK_EXPIRY,
  storageClass: 'STANDARD',
  provider: 'tencent-cos',
}

const CONFIG_FIELDS = ['name', 'provider', 'secretId', 'secretKey', 'bucket', 'region', 'domain', 'linkExpirySeconds', 'storageClass']

export function defaultDataDir() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'cos-drive')
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw new Error(`无法读取 ${file}: ${error.message}`)
  }
}

function writeJsonPrivate(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  try { fs.chmodSync(path.dirname(file), 0o700) } catch {}
  const temp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`
  fs.writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 })
  fs.chmodSync(temp, 0o600)
  fs.renameSync(temp, file)
  try { fs.chmodSync(file, 0o600) } catch {}
}

function pickEnv(names) {
  for (const name of names) {
    const value = process.env[name]
    if (typeof value === 'string' && value.trim() !== '') return value.trim()
  }
  return undefined
}

export function readStoredConfig(dataDir = defaultDataDir()) {
  const value = readJson(path.join(dataDir, 'config.json'))
  return value && typeof value === 'object' ? value : {}
}

function envConfig() {
  return {
    secretId: pickEnv(['TENCENT_COS_SECRET_ID', 'COS_SECRET_ID']),
    secretKey: pickEnv(['TENCENT_COS_SECRET_KEY', 'COS_SECRET_KEY']),
    bucket: pickEnv(['TENCENT_COS_BUCKET', 'COS_BUCKET']),
    region: pickEnv(['TENCENT_COS_REGION', 'COS_REGION']),
    domain: pickEnv(['TENCENT_COS_DOMAIN', 'COS_DOMAIN']),
  }
}

function defined(value) {
  return value !== undefined && value !== null && value !== ''
}

export function readConfig(dataDir = defaultDataDir(), overrides = {}) {
  const stored = readStoredConfig(dataDir)
  const env = envConfig()
  const merged = { ...DEFAULTS, ...stored }
  for (const [key, value] of Object.entries(env)) if (defined(value)) merged[key] = value
  for (const [key, value] of Object.entries(overrides || {})) if (value !== undefined) merged[key] = value
  for (const key of CONFIG_FIELDS) {
    if (typeof merged[key] === 'string') merged[key] = merged[key].trim()
  }
  return merged
}

export function ensureToken(dataDir = defaultDataDir()) {
  const file = path.join(dataDir, 'state.json')
  const state = readJson(file) || {}
  if (typeof state.token === 'string' && /^[A-Za-z0-9_-]{16,}$/.test(state.token)) return state.token
  const token = crypto.randomBytes(24).toString('base64url')
  writeJsonPrivate(file, { ...state, token, createdAt: state.createdAt || new Date().toISOString() })
  return token
}

export function normalizeKey(value) {
  let key = String(value ?? '')
  if (!key) throw new Error('对象键不能为空')
  if (key.includes('\0') || key.includes('\\')) throw new Error('对象键不能包含控制字符或反斜杠')
  key = key.replace(/^\/+/, '')
  if (!key) throw new Error('对象键不能为空')
  if (key.split('/').some((part) => part === '..' || part === '.')) throw new Error('对象键不能包含 . 或 .. 路径段')
  return key
}

export function normalizePrefix(value) {
  let prefix = String(value ?? '')
  if (!prefix) return ''
  if (prefix.includes('\0') || prefix.includes('\\')) throw new Error('前缀不能包含控制字符或反斜杠')
  prefix = prefix.replace(/^\/+/, '')
  if (!prefix) return ''
  if (prefix.split('/').some((part) => part === '..' || part === '.')) throw new Error('前缀不能包含 . 或 .. 路径段')
  if (!prefix.endsWith('/')) prefix += '/'
  return prefix
}

export function joinKey(prefix, name) {
  const base = normalizePrefix(prefix)
  const key = normalizeKey(name)
  return `${base}${key}`
}

export function baseName(key) {
  return String(key).split('/').filter(Boolean).pop() || String(key)
}

function validateBucket(value) {
  const bucket = String(value || '').trim()
  if (!/^[a-z0-9][a-z0-9-]*-\d+$/.test(bucket) || bucket.length > 60) {
    throw new Error('bucket 需要是完整的存储桶名称（含 APPID），例如 example-1250000000')
  }
  return bucket
}

function validateRegion(value) {
  const region = String(value || '').trim()
  if (!/^[a-z0-9][a-z0-9-]*$/.test(region)) throw new Error('region 格式不正确，例如 ap-guangzhou')
  return region
}

function clampInteger(value, fallback, min, max) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, Math.floor(number)))
}

export function normalizeConfig(config) {
  const linkExpirySeconds = clampInteger(config.linkExpirySeconds, DEFAULT_LINK_EXPIRY, 60, MAX_LINK_EXPIRY)
  const maxLinkExpirySeconds = clampInteger(config.maxLinkExpirySeconds, MAX_LINK_EXPIRY, 60, 365 * DAY)
  return {
    ...config,
    name: String(config.name || '').trim(),
    provider: String(config.provider || DEFAULTS.provider).trim(),
    secretId: String(config.secretId || '').trim(),
    secretKey: String(config.secretKey || '').trim(),
    bucket: String(config.bucket || '').trim(),
    region: String(config.region || '').trim(),
    domain: String(config.domain || '').trim(),
    linkExpirySeconds: Math.min(linkExpirySeconds, maxLinkExpirySeconds),
    maxLinkExpirySeconds,
    storageClass: String(config.storageClass || DEFAULTS.storageClass).trim().toUpperCase(),
  }
}

/** Pick a COS multipart part size for a file. Small files still use 16 MiB parts; huge
 * files grow the part size so the 10,000-part limit is not hit, up to COS's 5 GiB part cap. */
export function choosePartSize(size) {
  const bytes = Number(size)
  if (!Number.isFinite(bytes) || bytes < 0) throw new Error('文件大小无效')
  if (bytes === 0) return { partSize: MIN_PART_SIZE, partCount: 0 }
  if (bytes > MAX_PART_SIZE * MAX_MULTIPART_PARTS) throw new Error('文件超过 COS 单对象大小上限（约 48.82 TB）')
  let partSize = Math.max(MIN_PART_SIZE, Math.ceil(bytes / MAX_MULTIPART_PARTS))
  const megabyte = 1024 * 1024
  partSize = Math.ceil(partSize / megabyte) * megabyte
  partSize = Math.min(MAX_PART_SIZE, partSize)
  return { partSize, partCount: Math.ceil(bytes / partSize) }
}

export function isConfigured(config) {
  return Boolean(config.secretId && config.secretKey && config.bucket && config.region)
}

function requireConfig(config) {
  const missing = []
  if (!config.secretId) missing.push('SecretId')
  if (!config.secretKey) missing.push('SecretKey')
  if (!config.bucket) missing.push('bucket')
  if (!config.region) missing.push('region')
  if (missing.length) throw new Error(`COS 配置不完整，缺少：${missing.join('、')}`)
}

export function describeError(error) {
  if (!error) return '未知错误'
  const status = error.statusCode || error.status
  const code = error.code || error.Code || ''
  let message = error.message || error.msg || ''
  if (typeof message === 'string' && /<\?xml|<Error>/i.test(message)) {
    const codeMatch = message.match(/<Code>([^<]+)<\/Code>/i)
    const messageMatch = message.match(/<Message>([^<]+)<\/Message>/i)
    if (codeMatch) message = messageMatch ? `${codeMatch[1]}: ${messageMatch[1]}` : codeMatch[1]
  }
  if (typeof message === 'string' && message.length > 500) message = `${message.slice(0, 500)}…`
  return [code, message, status ? `HTTP ${status}` : ''].filter(Boolean).join(' · ') || '未知错误'
}

const clientCache = new Map()

export function createCosClient(config) {
  let domain = String(config.domain || '').trim().replace(/\/+$/, '')
  let protocol = config.protocol || 'https:'
  if (/^https?:\/\//i.test(domain)) {
    const parsed = new URL(domain)
    protocol = parsed.protocol
    domain = parsed.host
  }
  const timeout = Number(config.timeoutMs) || 30 * 60 * 1000
  const cacheKey = crypto.createHash('sha256').update(JSON.stringify([
    config.secretId, config.secretKey, domain, protocol, timeout, config.strictSsl !== false,
  ])).digest('hex')
  const cached = clientCache.get(cacheKey)
  if (cached) return cached
  const client = new COS({
    SecretId: config.secretId,
    SecretKey: config.secretKey,
    Domain: domain,
    Protocol: protocol,
    Timeout: timeout,
    KeepAlive: true,
    StrictSsl: config.strictSsl !== false,
  })
  clientCache.set(cacheKey, client)
  if (clientCache.size > 8) {
    const oldest = clientCache.keys().next().value
    clientCache.delete(oldest)
  }
  return client
}

function invoke(client, method, params) {
  return new Promise((resolve, reject) => {
    let settled = false
    const callback = (error, data) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(data)
    }
    try {
      if (typeof client[method] !== 'function') throw new Error(`COS SDK 不支持 ${method}`)
      client[method](params, callback)
    } catch (error) {
      if (!settled) {
        settled = true
        reject(error)
      }
    }
  })
}

export async function testConnection(config) {
  const normalized = normalizeConfig(config)
  requireConfig(normalized)
  validateBucket(normalized.bucket)
  validateRegion(normalized.region)
  const client = createCosClient(normalized)
  return invoke(client, 'getBucket', {
    Bucket: normalized.bucket,
    Region: normalized.region,
    MaxKeys: 1,
  })
}

export function validateExpiry(value, config) {
  const seconds = value === undefined || value === null || value === '' ? config.linkExpirySeconds : Number(value)
  if (!Number.isFinite(seconds)) throw new Error('有效期必须是秒数')
  const whole = Math.floor(seconds)
  if (whole < 60) throw new Error('链接有效期不能少于 60 秒')
  const max = config.maxLinkExpirySeconds || MAX_LINK_EXPIRY
  if (whole > max) throw new Error(`链接有效期最长 ${Math.floor(max / DAY)} 天`)
  return whole
}

function copySource(config, key) {
  const encoded = key.split('/').map((part) => encodeURIComponent(part)).join('/')
  return `${config.bucket}.cos.${config.region}.myqcloud.com/${encoded}`
}

function isTruncated(result) {
  return result?.IsTruncated === true || result?.IsTruncated === 'true'
}

export function createDrive({ dataDir = defaultDataDir(), overrides = {}, logger } = {}) {
  const currentConfig = () => normalizeConfig(readConfig(dataDir, overrides))

  function preparePatch(patch = {}) {
    const clean = {}
    if (Object.hasOwn(patch, 'name')) clean.name = String(patch.name ?? '').trim()
    if (Object.hasOwn(patch, 'provider')) clean.provider = String(patch.provider ?? '').trim()
    if (typeof patch.secretId === 'string' && patch.secretId.trim()) clean.secretId = patch.secretId.trim()
    if (typeof patch.secretKey === 'string' && patch.secretKey.trim()) clean.secretKey = patch.secretKey.trim()
    if (typeof patch.bucket === 'string' && patch.bucket.trim()) clean.bucket = patch.bucket.trim()
    if (typeof patch.region === 'string' && patch.region.trim()) clean.region = patch.region.trim()
    if (Object.hasOwn(patch, 'domain')) clean.domain = String(patch.domain || '').trim()
    if (patch.linkExpirySeconds !== undefined) clean.linkExpirySeconds = Number(patch.linkExpirySeconds)
    if (typeof patch.storageClass === 'string' && patch.storageClass.trim()) clean.storageClass = patch.storageClass.trim().toUpperCase()

    const candidate = normalizeConfig({ ...readConfig(dataDir, overrides), ...clean })
    candidate.bucket = validateBucket(candidate.bucket)
    candidate.region = validateRegion(candidate.region)
    requireConfig(candidate)
    return { candidate, clean }
  }

  function candidateFrom(patch = {}) {
    return preparePatch(patch).candidate
  }

  async function listAllObjects(client, config, prefix, limit = 200000) {
    const objects = []
    let marker
    let previousMarker
    for (;;) {
      const result = await invoke(client, 'getBucket', {
        Bucket: config.bucket,
        Region: config.region,
        Prefix: prefix,
        Marker: marker,
        MaxKeys: 1000,
      })
      const contents = Array.isArray(result?.Contents) ? result.Contents : []
      objects.push(...contents)
      if (objects.length > limit) throw new Error(`前缀下对象超过 ${limit} 个，已停止操作`)
      if (!isTruncated(result)) break
      const next = result.NextMarker || contents[contents.length - 1]?.Key
      if (!next || next === previousMarker) break
      previousMarker = marker
      marker = next
    }
    return objects
  }

  async function linkWithConfig(config, key, expires, download) {
    const normalizedKey = normalizeKey(key)
    const seconds = validateExpiry(expires, config)
    const client = createCosClient(config)
    const params = {
      Bucket: config.bucket,
      Region: config.region,
      Key: normalizedKey,
      Sign: true,
      Method: 'GET',
      Expires: seconds,
    }
    if (download) {
      const filename = baseName(normalizedKey)
      params.Query = {
        'response-content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      }
    }
    const result = await invoke(client, 'getObjectUrl', params)
    if (!result?.Url) throw new Error('COS 没有返回签名链接')
    return {
      url: result.Url,
      expiresSeconds: seconds,
      expiresAt: new Date(Date.now() + seconds * 1000).toISOString(),
    }
  }

  async function copyObject(client, config, fromKey, toKey, size) {
    const params = {
      Bucket: config.bucket,
      Region: config.region,
      Key: toKey,
      CopySource: copySource(config, fromKey),
    }
    if (Number(size) > 5 * 1024 * 1024 * 1024) {
      await invoke(client, 'sliceCopyFile', {
        ...params,
        CopySliceSize: 10 * 1024 * 1024,
        CopyChunkSize: 10 * 1024 * 1024,
      })
    } else {
      await invoke(client, 'putObjectCopy', params)
    }
  }

  async function deleteKeys(client, config, keys) {
    for (let offset = 0; offset < keys.length; offset += 1000) {
      const batch = keys.slice(offset, offset + 1000)
      const result = await invoke(client, 'deleteMultipleObject', {
        Bucket: config.bucket,
        Region: config.region,
        Objects: batch.map((Key) => ({ Key })),
        Quiet: true,
      })
      const errors = Array.isArray(result?.Error) ? result.Error : result?.Error ? [result.Error] : []
      if (errors.length) {
        throw new Error(`部分对象删除失败：${errors.slice(0, 3).map((item) => item.Key || item.Code || '?').join('、')}`)
      }
    }
  }

  return {
    dataDir,

    config() {
      return currentConfig()
    },

    status() {
      const config = currentConfig()
      return {
        configured: isConfigured(config),
        name: config.name,
        provider: config.provider,
        bucket: config.bucket,
        region: config.region,
        domain: config.domain,
        linkExpirySeconds: config.linkExpirySeconds,
        maxLinkExpirySeconds: config.maxLinkExpirySeconds,
        hasSecretId: Boolean(config.secretId),
        hasSecretKey: Boolean(config.secretKey),
        secretIdHint: config.secretId ? `${config.secretId.slice(0, 4)}…${config.secretId.slice(-4)}` : '',
        storageClass: config.storageClass,
      }
    },

    async test(patch = {}) {
      const candidate = candidateFrom(patch)
      await testConnection(candidate)
      return {
        configured: isConfigured(candidate),
        name: candidate.name,
        provider: candidate.provider,
        bucket: candidate.bucket,
        region: candidate.region,
        domain: candidate.domain,
        linkExpirySeconds: candidate.linkExpirySeconds,
        hasSecretId: Boolean(candidate.secretId),
        hasSecretKey: Boolean(candidate.secretKey),
      }
    },

    async configure(patch = {}) {
      const stored = readStoredConfig(dataDir)
      const { candidate, clean } = preparePatch(patch)
      await testConnection(candidate)

      // Merge in the user's explicit changes only. Values coming from environment variables
      // must not be silently copied into the secret file by a UI save.
      const next = { ...stored, ...clean }
      if (typeof next.domain === 'string') next.domain = next.domain.trim()
      writeJsonPrivate(path.join(dataDir, 'config.json'), next)
      logger?.info?.('dsh-cos-drive: configuration saved and verified')
      return this.status()
    },

    async initUpload({ key, size, contentType } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = normalizeKey(key)
      if (targetKey.endsWith('/')) throw new Error('上传目标不能是文件夹')
      const total = Number(size)
      if (!Number.isFinite(total) || total < 0) throw new Error('文件大小无效')
      const { partSize, partCount } = choosePartSize(total)
      if (total === 0) return { key: targetKey, size: 0, partSize, partCount: 0, empty: true }
      const client = createCosClient(config)
      const params = {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        ContentType: contentType || 'application/octet-stream',
      }
      if (config.storageClass) params.StorageClass = config.storageClass
      const result = await invoke(client, 'multipartInit', params)
      if (!result?.UploadId) throw new Error('COS 没有返回 UploadId')
      return {
        uploadId: result.UploadId,
        key: targetKey,
        size: total,
        partSize,
        partCount,
        empty: false,
      }
    },

    async uploadPart({ key, uploadId, partNumber, stream, contentLength } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = normalizeKey(key)
      if (!uploadId) throw new Error('缺少 uploadId')
      const part = Number(partNumber)
      if (!Number.isInteger(part) || part < 1 || part > MAX_MULTIPART_PARTS) throw new Error('分块编号无效')
      const size = Number(contentLength)
      if (!Number.isFinite(size) || size <= 0) throw new Error('分块大小无效')
      if (size > MAX_PART_SIZE) throw new Error('分块超过 COS 的 5 GiB 上限')
      const client = createCosClient(config)
      const result = await invoke(client, 'multipartUpload', {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        UploadId: String(uploadId),
        PartNumber: part,
        Body: stream,
        ContentLength: size,
      })
      return { partNumber: part, etag: result?.ETag || '' }
    },

    async completeUpload({ key, uploadId, parts } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = normalizeKey(key)
      if (!uploadId) throw new Error('缺少 uploadId')
      if (!Array.isArray(parts) || parts.length === 0) throw new Error('缺少分块列表')
      const normalized = parts.map((part) => {
        const partNumber = Number(part?.PartNumber ?? part?.partNumber)
        const etag = String(part?.ETag ?? part?.etag ?? '')
        if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > MAX_MULTIPART_PARTS) throw new Error('分块编号无效')
        if (!etag) throw new Error(`第 ${partNumber} 块缺少 ETag`)
        return { PartNumber: partNumber, ETag: etag }
      }).sort((left, right) => left.PartNumber - right.PartNumber)
      const client = createCosClient(config)
      const result = await invoke(client, 'multipartComplete', {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        UploadId: String(uploadId),
        Parts: normalized,
      })
      const link = await linkWithConfig(config, targetKey, config.linkExpirySeconds, false)
      return {
        key: targetKey,
        etag: result?.ETag || '',
        location: result?.Location || '',
        ...link,
      }
    },

    async abortUpload({ key, uploadId } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = normalizeKey(key)
      if (!uploadId) throw new Error('缺少 uploadId')
      const client = createCosClient(config)
      await invoke(client, 'multipartAbort', {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        UploadId: String(uploadId),
      })
      return { ok: true }
    },

    async listUploadParts({ key, uploadId } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = normalizeKey(key)
      if (!uploadId) throw new Error('缺少 uploadId')
      const client = createCosClient(config)
      const parts = []
      let marker
      for (;;) {
        const result = await invoke(client, 'multipartListPart', {
          Bucket: config.bucket,
          Region: config.region,
          Key: targetKey,
          UploadId: String(uploadId),
          MaxParts: 1000,
          ...(marker ? { PartNumberMarker: marker } : {}),
        })
        for (const item of Array.isArray(result?.Part) ? result.Part : []) {
          parts.push({
            partNumber: Number(item.PartNumber),
            etag: item.ETag || '',
            size: Number(item.Size) || 0,
            lastModified: item.LastModified || '',
          })
        }
        if (!isTruncated(result)) break
        const next = Number(result.NextPartNumberMarker)
        if (!Number.isFinite(next) || next <= 0 || next === marker) break
        marker = next
      }
      return { parts: parts.sort((left, right) => left.partNumber - right.partNumber) }
    },

    async listPendingUploads({ max = 1000 } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const client = createCosClient(config)
      const limit = Math.min(5000, Math.max(1, Number(max) || 1000))
      const uploads = []
      let keyMarker
      let uploadIdMarker
      for (;;) {
        const params = {
          Bucket: config.bucket,
          Region: config.region,
          MaxUploads: Math.min(1000, limit - uploads.length),
        }
        if (keyMarker) params.KeyMarker = keyMarker
        if (uploadIdMarker) params.UploadIdMarker = uploadIdMarker
        const result = await invoke(client, 'multipartList', params)
        const list = Array.isArray(result?.Upload) ? result.Upload : result?.Upload ? [result.Upload] : []
        for (const item of list) {
          uploads.push({
            key: item.Key,
            uploadId: item.UploadId,
            initiated: item.Initiated || '',
            storageClass: item.StorageClass || '',
          })
        }
        if (!isTruncated(result) || uploads.length >= limit) break
        const nextKey = result.NextKeyMarker
        const nextUploadId = result.NextUploadIdMarker
        if (!nextKey || (nextKey === keyMarker && nextUploadId === uploadIdMarker)) break
        keyMarker = nextKey
        uploadIdMarker = nextUploadId
      }
      return { uploads }
    },

    async putEmpty({ key, contentType } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = normalizeKey(key)
      if (targetKey.endsWith('/')) throw new Error('上传目标不能是文件夹')
      const client = createCosClient(config)
      await invoke(client, 'putObject', {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        Body: '',
        ContentLength: 0,
        ContentType: contentType || 'application/octet-stream',
      })
      const link = await linkWithConfig(config, targetKey, config.linkExpirySeconds, false)
      return { key: targetKey, size: 0, etag: '', location: '', ...link }
    },

    async uploadFile(localPath, { key, prefix } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const resolved = path.resolve(String(localPath))
      const stat = await fsp.stat(resolved)
      if (!stat.isFile()) throw new Error(`${resolved} 不是普通文件`)
      const targetKey = key ? normalizeKey(key) : joinKey(prefix, path.basename(resolved))
      if (targetKey.endsWith('/')) throw new Error('上传目标不能是文件夹')
      const client = createCosClient(config)
      const params = {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        FilePath: resolved,
        SliceSize: SLICE_SIZE,
      }
      if (config.storageClass) params.StorageClass = config.storageClass
      const result = await invoke(client, 'uploadFile', params)
      const link = await linkWithConfig(config, targetKey, config.linkExpirySeconds, false)
      return {
        key: targetKey,
        size: stat.size,
        etag: result?.ETag || '',
        location: result?.Location || '',
        ...link,
      }
    },

    async uploadStream(stream, { key, prefix, contentType, contentLength } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const targetKey = key ? normalizeKey(key) : joinKey(prefix, 'upload.bin')
      if (targetKey.endsWith('/')) throw new Error('上传目标不能是文件夹')
      const size = Number(contentLength)
      if (!Number.isFinite(size) || size < 0) throw new Error('上传缺少有效的 Content-Length')
      if (size > MAX_SINGLE_PUT) throw new Error('网页单次上传上限 5GB，更大的文件请用 cos_upload 工具按路径上传（会自动分块）')
      const client = createCosClient(config)
      const params = {
        Bucket: config.bucket,
        Region: config.region,
        Key: targetKey,
        Body: stream,
        ContentLength: size,
      }
      if (contentType) params.ContentType = contentType
      if (config.storageClass) params.StorageClass = config.storageClass
      const result = await invoke(client, 'putObject', params)
      const link = await linkWithConfig(config, targetKey, config.linkExpirySeconds, false)
      return {
        key: targetKey,
        size,
        etag: result?.ETag || '',
        location: result?.Location || '',
        ...link,
      }
    },

    async list({ prefix = '', recursive = false, maxKeys = 1000, marker } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const normalizedPrefix = normalizePrefix(prefix)
      const client = createCosClient(config)
      const params = {
        Bucket: config.bucket,
        Region: config.region,
        Prefix: normalizedPrefix,
        MaxKeys: Math.min(1000, Math.max(1, Number(maxKeys) || 1000)),
      }
      if (marker) params.Marker = String(marker)
      if (!recursive) params.Delimiter = '/'
      const result = await invoke(client, 'getBucket', params)
      const folders = (Array.isArray(result?.CommonPrefixes) ? result.CommonPrefixes : [])
        .map((item) => item?.Prefix)
        .filter(Boolean)
      const files = (Array.isArray(result?.Contents) ? result.Contents : [])
        .filter((item) => item?.Key && !String(item.Key).endsWith('/'))
        .map((item) => ({
          key: item.Key,
          name: String(item.Key).slice(normalizedPrefix.length),
          size: Number(item.Size) || 0,
          lastModified: item.LastModified || '',
          etag: item.ETag || '',
          storageClass: item.StorageClass || '',
        }))
      const truncated = isTruncated(result)
      return {
        prefix: normalizedPrefix,
        folders,
        files,
        truncated,
        nextMarker: truncated ? (result.NextMarker || null) : null,
      }
    },

    async link({ key, expires, download = false } = {}) {
      const config = currentConfig()
      requireConfig(config)
      return linkWithConfig(config, key, expires, download)
    },

    async stat({ key } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const normalizedKey = normalizeKey(key)
      const client = createCosClient(config)
      const result = await invoke(client, 'headObject', {
        Bucket: config.bucket,
        Region: config.region,
        Key: normalizedKey,
      })
      const headers = result?.headers || {}
      return {
        key: normalizedKey,
        size: Number(headers['content-length'] ?? 0),
        contentType: headers['content-type'] || '',
        lastModified: headers['last-modified'] || '',
        etag: result?.ETag || headers.etag || '',
        storageClass: headers['x-cos-storage-class'] || '',
      }
    },

    async mkdir({ prefix } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const normalizedPrefix = normalizePrefix(prefix)
      if (!normalizedPrefix) throw new Error('文件夹名称不能为空')
      const client = createCosClient(config)
      await invoke(client, 'putObject', {
        Bucket: config.bucket,
        Region: config.region,
        Key: normalizedPrefix,
        Body: '',
        ContentLength: 0,
        ContentType: 'application/x-directory',
      })
      return { key: normalizedPrefix }
    },

    async move({ from, to, recursive = true } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const fromKey = normalizeKey(from)
      const client = createCosClient(config)

      if (fromKey.endsWith('/')) {
        const toPrefix = normalizePrefix(to)
        if (!toPrefix) throw new Error('目标文件夹不能为空')
        if (toPrefix === fromKey) throw new Error('源和目标相同')
        if (toPrefix.startsWith(fromKey)) throw new Error('不能把文件夹移动到它自己的子目录')
        const objects = await listAllObjects(client, config, fromKey)
        if (!objects.length) throw new Error(`源文件夹为空或不存在：${fromKey}`)
        let moved = 0
        for (const object of objects) {
          const destination = `${toPrefix}${String(object.Key).slice(fromKey.length)}`
          await copyObject(client, config, object.Key, destination, object.Size)
          await invoke(client, 'deleteObject', {
            Bucket: config.bucket,
            Region: config.region,
            Key: object.Key,
          })
          moved += 1
        }
        return { kind: 'folder', moved, from: fromKey, to: toPrefix }
      }

      let destination = String(to || '').trim()
      if (destination.endsWith('/')) destination = `${destination}${baseName(fromKey)}`
      destination = normalizeKey(destination)
      if (destination.endsWith('/')) throw new Error('目标必须是文件键')
      if (destination === fromKey) throw new Error('源和目标相同')
      const info = await invoke(client, 'headObject', {
        Bucket: config.bucket,
        Region: config.region,
        Key: fromKey,
      })
      const size = Number(info?.headers?.['content-length'] ?? 0)
      await copyObject(client, config, fromKey, destination, size)
      await invoke(client, 'deleteObject', {
        Bucket: config.bucket,
        Region: config.region,
        Key: fromKey,
      })
      return { kind: 'file', moved: 1, from: fromKey, to: destination }
    },

    async remove({ key, recursive = false } = {}) {
      const config = currentConfig()
      requireConfig(config)
      const normalizedKey = normalizeKey(key)
      const client = createCosClient(config)
      if (!normalizedKey.endsWith('/')) {
        await invoke(client, 'deleteObject', {
          Bucket: config.bucket,
          Region: config.region,
          Key: normalizedKey,
        })
        return { deleted: 1, keys: [normalizedKey] }
      }
      const objects = await listAllObjects(client, config, normalizedKey)
      const nonMarker = objects.filter((item) => item.Key !== normalizedKey)
      if (!recursive && nonMarker.length) {
        throw new Error(`文件夹非空（${nonMarker.length} 个对象），需要 recursive=true 才能删除`)
      }
      const keys = objects.map((item) => item.Key)
      if (keys.length) await deleteKeys(client, config, keys)
      return { deleted: keys.length, keys }
    },
  }
}
