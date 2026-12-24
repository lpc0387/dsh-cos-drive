// dsh-cos-drive: a DSH plugin for a Tencent Cloud COS personal drive.
//
// Tools upload local files by path, generate signed download links, and organise objects
// in the bucket. A small localhost-only page provides configuration and a browser fallback
// for files that are not visible to the DSH sandbox.

import http from 'node:http'
import path from 'node:path'
import {
  baseName,
  createDrive,
  defaultDataDir,
  describeError,
  ensureToken,
  MAX_SINGLE_PUT,
} from './cos.js'
import { renderPage } from './page.js'
import { createTempUploadManager } from './temp-uploads.js'

export const name = 'dsh-cos-drive'
export const inject = ['tools']

const TEXT_OUTPUT = {
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
}

const CHARSET = 'utf-8'

function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
}

function formatExpiry(iso) {
  return formatTime(iso)
}

function sendJson(res, status, value) {
  if (res.writableEnded || res.destroyed) return
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': `application/json; charset=${CHARSET}`,
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  })
  res.end(body)
}

function sendText(res, status, text, type = 'text/plain; charset=utf-8') {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': type,
    'content-length': Buffer.byteLength(text),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  })
  res.end(text)
}

async function readBinaryBody(req, limit = 32 * 1024 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) {
      const error = new Error('请求体过大')
      error.statusCode = 413
      throw error
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readJsonBody(req, limit = 64 * 1024) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) {
      const error = new Error('请求体过大')
      error.statusCode = 413
      throw error
    }
    chunks.push(chunk)
  }
  if (!size) return {}
  const text = Buffer.concat(chunks).toString('utf8')
  try {
    const value = JSON.parse(text)
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('must be an object')
    return value
  } catch {
    const error = new Error('请求体不是合法的 JSON')
    error.statusCode = 400
    throw error
  }
}

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) return false
  return cryptoTimeSafe(a, b)
}

function cryptoTimeSafe(a, b) {
  // Node's timingSafeEqual is unavailable here without an import; XOR over equal-length buffers.
  let diff = 0
  for (let index = 0; index < a.length; index += 1) diff |= a[index] ^ b[index]
  return diff === 0
}

function listenWithFallback(handler, preferredPort, bind) {
  const first = Number(preferredPort)
  const candidates = first === 0
    ? [0]
    : Array.from({ length: 5 }, (_, index) => first + index).concat(0)
  return new Promise((resolve, reject) => {
    let index = 0
    const attempt = () => {
      const port = candidates[index]
      const server = http.createServer(handler)
      const fail = (error) => {
        server.removeListener('listening', ready)
        server.close(() => {})
        if (error.code === 'EADDRINUSE' && index < candidates.length - 1) {
          index += 1
          attempt()
          return
        }
        reject(error)
      }
      const ready = () => {
        server.removeListener('error', fail)
        resolve(server)
      }
      server.once('error', fail)
      server.once('listening', ready)
      server.listen(port, bind)
    }
    attempt()
  })
}

export function apply(ctx, config = {}) {
  const port = Number(config.port ?? 8799)
  const bind = config.bind ?? '127.0.0.1'
  const dataDir = config.dataDir ? path.resolve(String(config.dataDir)) : defaultDataDir()
  const drive = createDrive({ dataDir, overrides: config.overrides || {}, logger: ctx.logger })
  const tempUploads = createTempUploadManager({ drive, dataDir, logger: ctx.logger })
  tempUploads.resumeAll()
  const token = ensureToken(dataDir)
  let server = null
  let listeningPort = null
  let webUrl = null

  const displayHost = bind === '0.0.0.0' || bind === '::' ? '127.0.0.1' : bind
  console.log('[dsh-cos-drive] apply, data dir ' + dataDir)

  async function handleApi(req, res, url, pathname) {
    try {
      const method = req.method || 'GET'

      if (method === 'GET' && pathname === '/api/status') {
        sendJson(res, 200, { ...drive.status(), webUrl })
        return
      }

      if (method === 'POST' && pathname === '/api/test') {
        const body = await readJsonBody(req)
        const result = await drive.test(body)
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'POST' && pathname === '/api/config') {
        const body = await readJsonBody(req)
        const status = await drive.configure(body)
        sendJson(res, 200, { ...status, webUrl })
        return
      }

      if (method === 'GET' && pathname === '/api/list') {
        const result = await drive.list({
          prefix: url.searchParams.get('prefix') || '',
          recursive: url.searchParams.get('recursive') === 'true',
        })
        sendJson(res, 200, result)
        return
      }

      if (method === 'POST' && pathname === '/api/link') {
        const body = await readJsonBody(req)
        const result = await drive.link({
          key: body.key,
          expires: body.expires,
          download: Boolean(body.download),
        })
        sendJson(res, 200, result)
        return
      }

      if (method === 'POST' && pathname === '/api/links') {
        const body = await readJsonBody(req, 2 * 1024 * 1024)
        const keys = Array.isArray(body.keys) ? body.keys : []
        if (!keys.length) throw Object.assign(new Error('缺少 keys 参数'), { statusCode: 400 })
        if (keys.length > 1000) throw Object.assign(new Error('一次最多生成 1000 条链接'), { statusCode: 400 })
        const links = []
        for (const key of keys) {
          const result = await drive.link({
            key,
            expires: body.expires,
            download: Boolean(body.download),
          })
          links.push({ key, ...result })
        }
        sendJson(res, 200, { ok: true, links })
        return
      }

      if (method === 'POST' && pathname === '/api/mkdir') {
        const body = await readJsonBody(req)
        const result = await drive.mkdir({ prefix: body.prefix })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'POST' && pathname === '/api/rename') {
        const body = await readJsonBody(req)
        const result = await drive.move({
          from: body.from,
          to: body.to,
          recursive: body.recursive !== false,
        })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'POST' && pathname === '/api/delete') {
        const body = await readJsonBody(req)
        const result = await drive.remove({ key: body.key, recursive: Boolean(body.recursive) })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'POST' && pathname === '/api/uploads/init') {
        const body = await readJsonBody(req)
        const result = await drive.initUpload({
          key: body.key,
          size: body.size,
          contentType: body.contentType,
        })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'POST' && pathname === '/api/uploads/empty') {
        const body = await readJsonBody(req)
        const result = await drive.putEmpty({ key: body.key, contentType: body.contentType })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'GET' && pathname === '/api/pending-uploads') {
        const result = await drive.listPendingUploads()
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      if (method === 'GET' && pathname === '/api/temp-uploads') {
        sendJson(res, 200, { ok: true, jobs: tempUploads.list() })
        return
      }

      if (method === 'POST' && pathname === '/api/temp-uploads') {
        const body = await readJsonBody(req)
        const job = tempUploads.create({
          key: body.key,
          name: body.name,
          size: body.size,
          contentType: body.contentType,
          existingUploadId: body.existingUploadId,
        })
        sendJson(res, 200, { ok: true, job })
        return
      }

      if (method === 'POST' && pathname === '/api/temp-uploads/clear') {
        tempUploads.clearFinished()
        sendJson(res, 200, { ok: true })
        return
      }

      const tempChunkMatch = pathname.match(/^\/api\/temp-uploads\/([^/]+)\/chunk$/)
      if (method === 'PUT' && tempChunkMatch) {
        const jobId = decodeURIComponent(tempChunkMatch[1])
        const offset = Number(url.searchParams.get('offset'))
        const buffer = await readBinaryBody(req, 32 * 1024 * 1024)
        const job = await tempUploads.append(jobId, offset, buffer)
        sendJson(res, 200, { ok: true, job })
        return
      }

      const tempStartMatch = pathname.match(/^\/api\/temp-uploads\/([^/]+)\/start$/)
      if (method === 'POST' && tempStartMatch) {
        const jobId = decodeURIComponent(tempStartMatch[1])
        const job = tempUploads.start(jobId)
        sendJson(res, 200, { ok: true, job })
        return
      }

      const tempAbortMatch = pathname.match(/^\/api\/temp-uploads\/([^/]+)\/abort$/)
      if (method === 'POST' && tempAbortMatch) {
        const jobId = decodeURIComponent(tempAbortMatch[1])
        const result = await tempUploads.abort(jobId)
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      const tempGetMatch = pathname.match(/^\/api\/temp-uploads\/([^/]+)$/)
      if (method === 'GET' && tempGetMatch) {
        const jobId = decodeURIComponent(tempGetMatch[1])
        const job = tempUploads.get(jobId)
        if (!job) {
          sendJson(res, 404, { error: '临时上传任务不存在' })
          return
        }
        sendJson(res, 200, { ok: true, job })
        return
      }

      const partMatch = pathname.match(/^\/api\/uploads\/([^/]+)\/parts\/(\d+)$/)
      if (method === 'PUT' && partMatch) {
        const uploadId = decodeURIComponent(partMatch[1])
        const partNumber = Number(partMatch[2])
        const key = url.searchParams.get('key')
        if (!key) throw Object.assign(new Error('缺少 key 参数'), { statusCode: 400 })
        const declared = Number(req.headers['content-length'])
        if (!Number.isFinite(declared) || declared <= 0) {
          sendJson(res, 411, { error: '分块上传请求缺少有效的 Content-Length' })
          return
        }
        if (declared > MAX_SINGLE_PUT) {
          sendJson(res, 413, { error: '分块超过 COS 的 5 GiB 上限' })
          return
        }
        const result = await drive.uploadPart({
          key,
          uploadId,
          partNumber,
          stream: req,
          contentLength: declared,
        })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      const listPartsMatch = pathname.match(/^\/api\/uploads\/([^/]+)\/parts$/)
      if (method === 'GET' && listPartsMatch) {
        const uploadId = decodeURIComponent(listPartsMatch[1])
        const key = url.searchParams.get('key')
        if (!key) throw Object.assign(new Error('缺少 key 参数'), { statusCode: 400 })
        const result = await drive.listUploadParts({ key, uploadId })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      const completeMatch = pathname.match(/^\/api\/uploads\/([^/]+)\/complete$/)
      if (method === 'POST' && completeMatch) {
        const uploadId = decodeURIComponent(completeMatch[1])
        const body = await readJsonBody(req, 4 * 1024 * 1024)
        const result = await drive.completeUpload({
          key: body.key,
          uploadId,
          parts: body.parts,
        })
        sendJson(res, 200, { ok: true, ...result })
        return
      }

      const abortMatch = pathname.match(/^\/api\/uploads\/([^/]+)\/abort$/)
      if (method === 'POST' && abortMatch) {
        const uploadId = decodeURIComponent(abortMatch[1])
        const body = await readJsonBody(req)
        await drive.abortUpload({ key: body.key, uploadId })
        sendJson(res, 200, { ok: true })
        return
      }

      // Compatibility path for the standalone page's old single-PUT upload. The
      // embedded DSH UI uses the multipart endpoints above and has no 5 GB limit.
      if (method === 'POST' && pathname === '/api/upload') {
        const key = url.searchParams.get('key')
        if (!key) throw Object.assign(new Error('缺少 key 参数'), { statusCode: 400 })
        const declared = Number(req.headers['content-length'])
        if (!Number.isFinite(declared) || declared < 0) {
          sendJson(res, 411, { error: '上传请求缺少 Content-Length' })
          return
        }
        if (declared > MAX_SINGLE_PUT) {
          sendJson(res, 413, { error: '单次 PUT 上限 5GB；大文件请使用新版界面的分块上传' })
          return
        }
        const result = await drive.uploadStream(req, {
          key,
          contentType: req.headers['content-type'] || 'application/octet-stream',
          contentLength: declared,
        })
        sendJson(res, 200, {
          ok: true,
          key: result.key,
          size: result.size,
          etag: result.etag,
          url: result.url,
          expiresAt: result.expiresAt,
        })
        return
      }

      sendJson(res, 404, { error: '接口不存在' })
    } catch (error) {
      const status = Number(error?.statusCode) >= 400 && Number(error?.statusCode) < 600 ? Number(error.statusCode) : 400
      if (!res.headersSent) {
        sendJson(res, status, { error: describeError(error) })
      } else if (!res.writableEnded) {
        res.destroy()
      }
    }
  }

  async function handleRequest(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const pathname = url.pathname
      const method = req.method || 'GET'

      if (method === 'GET' && (pathname === `/u/${token}` || pathname === `/u/${token}/`)) {
        sendText(res, 200, renderPage(token), 'text/html; charset=utf-8')
        return
      }
      if (method === 'GET' && pathname === '/favicon.ico') {
        res.writeHead(204, { 'cache-control': 'public, max-age=86400' })
        res.end()
        return
      }
      if (!pathname.startsWith('/api/')) {
        sendText(res, 404, 'Not found\n')
        return
      }

      const supplied = req.headers['x-drive-token'] || url.searchParams.get('token')
      if (!safeEqual(Array.isArray(supplied) ? supplied[0] : supplied, token)) {
        sendJson(res, 401, { error: '未授权：请从本插件给出的个人地址进入' })
        return
      }

      await handleApi(req, res, url, pathname)
    } catch (error) {
      const status = Number(error?.statusCode) >= 400 && Number(error?.statusCode) < 600 ? Number(error.statusCode) : 400
      if (!res.headersSent) {
        sendJson(res, status, { error: describeError(error) })
      } else if (!res.writableEnded) {
        res.destroy()
      }
    }
  }

  // DSH's own web server route. The embedded COS page calls this same-origin API,
  // so it does not need the separate localhost port or token. DSH's browser
  // admission check supplies the authentication gate.
  ctx.inject(['webServer', 'connection'], (webCtx) => {
    const route = {
      kind: 'prefix',
      path: '/dsh-cos-drive',
      handler: async (req, res) => {
        try {
          const admission = webCtx.connection.admit(req)
          if ('rejection' in admission) {
            res.writeHead(admission.rejection)
            res.end()
            return
          }
          const url = new URL(req.url || '/', 'http://dsh.invalid')
          const prefix = '/dsh-cos-drive'
          if (!url.pathname.startsWith(prefix)) {
            sendJson(res, 404, { error: '接口不存在' })
            return
          }
          const pathname = url.pathname.slice(prefix.length) || '/'
          if (!pathname.startsWith('/api/')) {
            sendText(res, 404, 'Not found\n')
            return
          }
          await handleApi(req, res, url, pathname)
        } catch (error) {
          if (!res.headersSent) sendJson(res, 500, { error: describeError(error) })
          else if (!res.writableEnded) res.destroy()
        }
      },
    }
    webCtx.effect(() => webCtx.webServer.register(route), 'dsh-cos-drive: DSH web api')
  })

  const ready = listenWithFallback(handleRequest, port, bind)
    .then((started) => {
      server = started
      listeningPort = started.address().port
      webUrl = `http://${displayHost}:${listeningPort}/u/${token}/`
      ctx.logger?.info?.(`dsh-cos-drive: local page ${webUrl}`)
      console.log(`[dsh-cos-drive] listening ${webUrl}`)
      return webUrl
    })
    .catch((error) => {
      ctx.logger?.warn?.(`dsh-cos-drive: local page unavailable: ${describeError(error)}`)
      console.log('[dsh-cos-drive] local page unavailable: ' + describeError(error))
      return null
    })

  const tools = [
    {
      name: 'cos_status',
      description: 'Show whether Tencent Cloud COS is configured, the bucket and region, the default link expiry, and the fallback local page URL. The primary UI is the COS 云盘 panel in DSH.',
      parameters: { type: 'object', additionalProperties: false, properties: {} },
      output: TEXT_OUTPUT,
      async execute() {
        const status = drive.status()
        const lines = []
        if (status.configured) {
          lines.push(`COS 已配置：${status.bucket}（${status.region}）`)
          lines.push(`默认链接有效期：${Math.round(status.linkExpirySeconds / 3600)} 小时`)
        } else {
          lines.push('COS 尚未配置。')
          lines.push('请让用户在本地设置页填写 SecretId / SecretKey / 存储桶 / 地域，或提供 COS 凭证与桶信息。')
        }
        lines.push('DSH 侧栏入口：COS 云盘（若不在侧栏，可在“更多”里固定）')
        if (webUrl) lines.push(`旧本机页（兜底）：${webUrl}`)
        return lines.join('\n')
      },
    },
    {
      name: 'cos_configure',
      description: 'Save and verify Tencent Cloud COS credentials/bucket settings. Use only when the user explicitly provides them; the DSH 云盘 connection window can also do this. Values are stored in the phone-local config file; the output never echoes SecretKey.',
      timeoutMs: 120000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          secretId: { type: 'string', description: 'CAM SecretId (optional when already saved)' },
          secretKey: { type: 'string', description: 'CAM SecretKey (optional when already saved)' },
          bucket: { type: 'string', description: 'Full bucket name including APPID, e.g. example-1250000000' },
          region: { type: 'string', description: 'COS region, e.g. ap-guangzhou' },
          domain: { type: 'string', description: 'Optional custom origin domain' },
          linkExpirySeconds: { type: 'number', description: 'Default signed-link lifetime in seconds (60..2592000)' },
        },
      },
      async execute(args) {
        const status = await drive.configure(args)
        return `COS 配置已验证并保存：${status.bucket}（${status.region}）。默认链接有效期 ${Math.round(status.linkExpirySeconds / 3600)} 小时。`
      },
    },
    {
      name: 'cos_upload',
      description: 'Upload one local file from a sandbox-accessible DSH path to Tencent Cloud COS and return a signed download link. Use the path the user gives; the file is not copied into DSH attachments. Large files use multipart upload and read directly from disk.',
      timeoutMs: 40 * 60 * 1000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['path'],
        properties: {
          path: { type: 'string', description: 'Local file path accessible in the DSH sandbox (absolute, or relative to the working directory)' },
          key: { type: 'string', description: 'Target object key. If omitted, the basename is used.' },
          prefix: { type: 'string', description: 'Target folder prefix when key is omitted, e.g. videos/ (a trailing / is added if missing)' },
        },
      },
      async execute(args) {
        const result = await drive.uploadFile(args.path, { key: args.key, prefix: args.prefix })
        return [
          '上传完成。',
          `存储桶：${drive.status().bucket}`,
          `对象：${result.key}`,
          `大小：${formatBytes(result.size)}`,
          `下载链接（有效期至 ${formatExpiry(result.expiresAt)}）：`,
          result.url,
        ].join('\n')
      },
    },
    {
      name: 'cos_list',
      description: 'List files and folders in the COS bucket. Folders are shown as prefixes. Returns sizes, modification times and storage classes.',
      timeoutMs: 120000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        properties: {
          prefix: { type: 'string', description: 'Folder prefix, e.g. videos/ (default: root)' },
          recursive: { type: 'boolean', description: 'List every object under the prefix instead of one folder level' },
          max: { type: 'number', description: 'Maximum entries (1..1000, default 1000)' },
        },
      },
      async execute(args) {
        const result = await drive.list({
          prefix: args.prefix || '',
          recursive: Boolean(args.recursive),
          maxKeys: args.max || 1000,
        })
        const lines = [`前缀：${result.prefix || '/'}`]
        if (result.folders.length) {
          lines.push('文件夹：')
          for (const folder of result.folders) lines.push(`- ${folder}`)
        }
        if (result.files.length) {
          lines.push('文件：')
          for (const file of result.files) {
            lines.push(`- ${file.key}  (${formatBytes(file.size)}, ${formatTime(file.lastModified)}${file.storageClass ? `, ${file.storageClass}` : ''})`)
          }
        }
        if (!result.folders.length && !result.files.length) lines.push('（空）')
        if (result.truncated) lines.push('结果已被截断；请用更具体的 prefix 查询。')
        return lines.join('\n')
      },
    },
    {
      name: 'cos_link',
      description: 'Generate a time-limited signed download URL for an object in the COS bucket. The bucket can stay private-read.',
      timeoutMs: 60000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['key'],
        properties: {
          key: { type: 'string', description: 'Object key' },
          expiresSeconds: { type: 'number', description: 'Lifetime in seconds (60..2592000); defaults to the configured expiry' },
          download: { type: 'boolean', description: 'Force browser download instead of inline playback' },
        },
      },
      async execute(args) {
        const result = await drive.link({
          key: args.key,
          expires: args.expiresSeconds,
          download: Boolean(args.download),
        })
        return [
          `下载链接（有效期至 ${formatExpiry(result.expiresAt)}，${Math.round(result.expiresSeconds / 3600)} 小时）：`,
          result.url,
        ].join('\n')
      },
    },
    {
      name: 'cos_mkdir',
      description: 'Create a folder (a zero-byte object whose key ends with /) in the COS bucket.',
      timeoutMs: 60000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['prefix'],
        properties: {
          prefix: { type: 'string', description: 'Folder path, e.g. videos/2026/ (a trailing / is added if missing)' },
        },
      },
      async execute(args) {
        const result = await drive.mkdir({ prefix: args.prefix })
        return `文件夹已创建：${result.key}`
      },
    },
    {
      name: 'cos_move',
      description: 'Rename or move an object or a whole folder inside the COS bucket. Moving a folder copies every object under the prefix and then deletes the originals.',
      timeoutMs: 20 * 60 * 1000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['from', 'to'],
        properties: {
          from: { type: 'string', description: 'Source object key, or a folder prefix ending with /' },
          to: { type: 'string', description: 'Destination object key, or destination folder prefix ending with /' },
        },
      },
      async execute(args) {
        const result = await drive.move({ from: args.from, to: args.to, recursive: true })
        return result.kind === 'folder'
          ? `文件夹移动完成：${result.moved} 个对象，${result.from} → ${result.to}`
          : `文件已重命名：${result.from} → ${result.to}`
      },
    },
    {
      name: 'cos_delete',
      description: 'Delete one object, or delete a folder recursively when the key ends with / and recursive=true. Deletion is permanent.',
      timeoutMs: 10 * 60 * 1000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['key'],
        properties: {
          key: { type: 'string', description: 'Object key, or folder prefix ending with /' },
          recursive: { type: 'boolean', description: 'Required for deleting a non-empty folder' },
        },
      },
      async execute(args) {
        const result = await drive.remove({ key: args.key, recursive: Boolean(args.recursive) })
        return `已删除 ${result.deleted} 个对象${result.keys?.length ? `：${result.keys.slice(0, 10).join('、')}${result.keys.length > 10 ? ' …' : ''}` : ''}`
      },
    },
    {
      name: 'cos_stat',
      description: 'Show metadata for one COS object: size, content type, last-modified time, ETag and storage class.',
      timeoutMs: 60000,
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['key'],
        properties: {
          key: { type: 'string', description: 'Object key' },
        },
      },
      async execute(args) {
        const info = await drive.stat({ key: args.key })
        return [
          `对象：${info.key}`,
          `大小：${formatBytes(info.size)}`,
          `类型：${info.contentType || '未知'}`,
          `修改时间：${formatTime(info.lastModified) || '未知'}`,
          `ETag：${info.etag || '未知'}`,
          `存储类型：${info.storageClass || 'STANDARD（默认）'}`,
        ].join('\n')
      },
    },
  ]

  for (const tool of tools) if (tool.output === undefined) tool.output = TEXT_OUTPUT
  if (typeof ctx.tools?.register === 'function') {
    ctx.effect(() => tools.map((tool) => ctx.tools.register(tool)), 'dsh-cos-drive: tools')
  }
  ctx.effect(() => () => {
    tempUploads.dispose()
    server?.close()
  }, 'dsh-cos-drive: server')

  return { drive, ready, get server() { return server }, get webUrl() { return webUrl } }
}
