// Offline tests for dsh-cos-drive. A tiny fake COS server lets us exercise the real SDK,
// the DSH tool functions, the local management page and the browser upload path without
// a Tencent Cloud account.

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { apply } from './index.js'
import { choosePartSize, createDrive, readConfig } from './cos.js'

const BUCKET = 'test-1250000000'
const REGION = 'ap-guangzhou'
const objects = new Map()
const multipartUploads = new Map()
let lastPutHeaders = null
let multipartCounter = 0

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function unescapeXml(value) {
  return String(value).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
}

function etagFor(body) {
  return '"' + (Buffer.isBuffer(body) ? body : Buffer.from(body)).length.toString(16) + '"'
}

function nowIso() {
  return new Date().toISOString()
}

function listResult(url) {
  const prefix = url.searchParams.get('prefix') || ''
  const delimiter = url.searchParams.get('delimiter')
  const marker = url.searchParams.get('marker') || ''
  const maxKeys = Number(url.searchParams.get('max-keys') || 1000)
  const matching = [...objects.keys()]
    .filter((key) => key.startsWith(prefix) && (!marker || key > marker))
    .sort()
  const folders = new Set()
  const contents = []
  for (const key of matching) {
    if (delimiter) {
      const rest = key.slice(prefix.length)
      const index = rest.indexOf(delimiter)
      if (index !== -1) {
        folders.add(prefix + rest.slice(0, index + delimiter.length))
        continue
      }
    }
    if (delimiter && key.endsWith('/')) continue
    contents.push(key)
  }
  const limited = contents.slice(0, maxKeys)
  const common = [...folders].sort().slice(0, maxKeys)
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<ListBucketResult>',
    `<Name>${BUCKET}</Name>`,
    `<Prefix>${escapeXml(prefix)}</Prefix>`,
    `<Marker>${escapeXml(marker)}</Marker>`,
    `<MaxKeys>${maxKeys}</MaxKeys>`,
    '<IsTruncated>false</IsTruncated>',
    ...limited.map((key) => {
      const item = objects.get(key)
      return `<Contents><Key>${escapeXml(key)}</Key><LastModified>${nowIso()}</LastModified><ETag>${etagFor(item.body)}</ETag><Size>${item.body.length}</Size><StorageClass>STANDARD</StorageClass></Contents>`
    }),
    ...common.map((folder) => `<CommonPrefixes><Prefix>${escapeXml(folder)}</Prefix></CommonPrefixes>`),
    '</ListBucketResult>',
  ].join('')
  return { xml, count: limited.length + common.length }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

const cosServer = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1')
  const key = decodeURIComponent(url.pathname.replace(/^\/+/, ''))
  const method = req.method || 'GET'
  const uploadId = url.searchParams.get('uploadId')
  try {
    if (method === 'POST' && key && url.searchParams.has('uploads')) {
      multipartCounter += 1
      const id = `upload-${multipartCounter}`
      multipartUploads.set(id, { key, parts: new Map(), contentType: req.headers['content-type'] || 'application/octet-stream', initiated: nowIso() })
      res.writeHead(200, { 'content-type': 'application/xml' })
      res.end(`<InitiateMultipartUploadResult><Bucket>${BUCKET}</Bucket><Key>${escapeXml(key)}</Key><UploadId>${id}</UploadId></InitiateMultipartUploadResult>`)
      return
    }
    if (method === 'PUT' && key && uploadId) {
      const upload = multipartUploads.get(uploadId)
      if (!upload) {
        res.writeHead(404, { 'content-type': 'application/xml' })
        res.end('<Error><Code>NoSuchUpload</Code><Message>missing upload</Message></Error>')
        return
      }
      const body = await readBody(req)
      const partNumber = Number(url.searchParams.get('partNumber'))
      upload.parts.set(partNumber, { body, etag: etagFor(body) })
      res.writeHead(200, { ETag: etagFor(body) })
      res.end()
      return
    }
    if (method === 'GET' && key && uploadId) {
      const upload = multipartUploads.get(uploadId)
      if (!upload) {
        res.writeHead(404, { 'content-type': 'application/xml' })
        res.end('<Error><Code>NoSuchUpload</Code><Message>missing upload</Message></Error>')
        return
      }
      const parts = [...upload.parts.entries()].sort((left, right) => left[0] - right[0])
      res.writeHead(200, { 'content-type': 'application/xml' })
      res.end([
        '<ListPartsResult>',
        `<Bucket>${BUCKET}</Bucket>`,
        `<Key>${escapeXml(key)}</Key>`,
        `<UploadId>${uploadId}</UploadId>`,
        ...parts.map(([partNumber, part]) => `<Part><PartNumber>${partNumber}</PartNumber><LastModified>${nowIso()}</LastModified><ETag>${part.etag}</ETag><Size>${part.body.length}</Size></Part>`),
        '<IsTruncated>false</IsTruncated>',
        '</ListPartsResult>',
      ].join(''))
      return
    }
    if (method === 'POST' && key && uploadId) {
      const upload = multipartUploads.get(uploadId)
      if (!upload) {
        res.writeHead(404, { 'content-type': 'application/xml' })
        res.end('<Error><Code>NoSuchUpload</Code><Message>missing upload</Message></Error>')
        return
      }
      const body = (await readBody(req)).toString('utf8')
      const partNumbers = [...body.matchAll(/<PartNumber>(\d+)<\/PartNumber>/g)].map((match) => Number(match[1]))
      const parts = partNumbers.map((partNumber) => upload.parts.get(partNumber)).filter(Boolean)
      const complete = Buffer.concat(parts.map((part) => part.body))
      objects.set(key, { body: complete, contentType: upload.contentType })
      multipartUploads.delete(uploadId)
      res.writeHead(200, { 'content-type': 'application/xml' })
      res.end(`<CompleteMultipartUploadResult><Location>https://${BUCKET}.cos.${REGION}.myqcloud.com/${escapeXml(key)}</Location><Bucket>${BUCKET}</Bucket><Key>${escapeXml(key)}</Key><ETag>${etagFor(complete)}</ETag></CompleteMultipartUploadResult>`)
      return
    }
    if (method === 'DELETE' && key && uploadId) {
      multipartUploads.delete(uploadId)
      res.writeHead(204)
      res.end()
      return
    }
    if (method === 'GET' && !key && url.searchParams.has('uploads')) {
      const uploads = [...multipartUploads.entries()].map(([id, upload]) => ({ id, ...upload }))
      res.writeHead(200, { 'content-type': 'application/xml' })
      res.end([
        '<ListMultipartUploadsResult>',
        `<Bucket>${BUCKET}</Bucket>`,
        '<KeyMarker></KeyMarker>',
        '<UploadIdMarker></UploadIdMarker>',
        '<MaxUploads>1000</MaxUploads>',
        '<IsTruncated>false</IsTruncated>',
        ...uploads.map((upload) => `<Upload><Key>${escapeXml(upload.key)}</Key><UploadId>${upload.id}</UploadId><Initiated>${upload.initiated}</Initiated><StorageClass>STANDARD</StorageClass></Upload>`),
        '</ListMultipartUploadsResult>',
      ].join(''))
      return
    }
    if (method === 'GET' && !key) {
      const result = listResult(url)
      res.writeHead(200, { 'content-type': 'application/xml' })
      res.end(result.xml)
      return
    }
    if (method === 'POST' && !key && url.searchParams.has('delete')) {
      const body = (await readBody(req)).toString('utf8')
      const keys = [...body.matchAll(/<Key>([\s\S]*?)<\/Key>/g)].map((match) => unescapeXml(match[1]))
      for (const item of keys) objects.delete(item)
      res.writeHead(200, { 'content-type': 'application/xml' })
      res.end('<DeleteResult></DeleteResult>')
      return
    }
    if (method === 'PUT' && key) {
      const copySource = req.headers['x-cos-copy-source']
      if (copySource) {
        const source = decodeURIComponent(String(copySource).split('/').slice(1).join('/'))
        const sourceItem = objects.get(source)
        if (!sourceItem) {
          res.writeHead(404, { 'content-type': 'application/xml' })
          res.end('<Error><Code>NoSuchKey</Code><Message>copy source missing</Message></Error>')
          return
        }
        objects.set(key, { body: Buffer.from(sourceItem.body), contentType: sourceItem.contentType })
        res.writeHead(200, { 'content-type': 'application/xml' })
        res.end(`<CopyObjectResult><ETag>${etagFor(sourceItem.body)}</ETag><LastModified>${nowIso()}</LastModified></CopyObjectResult>`)
        return
      }
      const body = await readBody(req)
      lastPutHeaders = { ...req.headers }
      objects.set(key, { body, contentType: req.headers['content-type'] || 'application/octet-stream' })
      res.writeHead(200, { ETag: etagFor(body) })
      res.end()
      return
    }
    if (method === 'DELETE' && key) {
      objects.delete(key)
      res.writeHead(204)
      res.end()
      return
    }
    if (method === 'HEAD' && key) {
      const item = objects.get(key)
      if (!item) {
        res.writeHead(404, { 'content-type': 'application/xml' })
        res.end('<Error><Code>NoSuchKey</Code><Message>missing</Message></Error>')
        return
      }
      res.writeHead(200, {
        'content-type': item.contentType,
        'content-length': item.body.length,
        etag: etagFor(item.body),
        'last-modified': new Date().toUTCString(),
        'x-cos-storage-class': 'STANDARD',
      })
      res.end()
      return
    }
    if (method === 'GET' && key) {
      const item = objects.get(key)
      if (!item) {
        res.writeHead(404)
        res.end()
        return
      }
      res.writeHead(200, { 'content-type': item.contentType, 'content-length': item.body.length })
      res.end(item.body)
      return
    }
    res.writeHead(400, { 'content-type': 'text/plain' })
    res.end('unexpected fake COS request ' + method + ' ' + req.url)
  } catch (error) {
    res.writeHead(500)
    res.end(String(error))
  }
})

await new Promise((resolve) => cosServer.listen(0, '127.0.0.1', resolve))
const cosPort = cosServer.address().port
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-cos-drive-'))
let dshServer = null

try {
  // A drive with a config file pointing at the fake COS endpoint.
  const dataDir = path.join(tempRoot, 'dsh-home', 'cos-drive')
  fs.mkdirSync(dataDir, { recursive: true })
  fs.writeFileSync(path.join(dataDir, 'config.json'), JSON.stringify({
    secretId: 'AKIDtest',
    secretKey: 'secret',
    bucket: BUCKET,
    region: REGION,
    domain: `127.0.0.1:${cosPort}`,
    protocol: 'http:',
    strictSsl: false,
    timeoutMs: 15000,
  }))

  const tools = new Map()
  const disposers = []
  const routes = []
  const ctx = {
    logger: { info() {}, warn() {}, debug() {} },
    tools: {
      register(tool) {
        tools.set(tool.name, tool)
        return () => tools.delete(tool.name)
      },
    },
    effect(fn) {
      const result = fn()
      if (typeof result === 'function') disposers.push(result)
      else if (Array.isArray(result)) for (const item of result) if (typeof item === 'function') disposers.push(item)
    },
    inject(_deps, callback) {
      callback({
        webServer: {
          register(route) {
            routes.push(route)
            return () => {}
          },
        },
        connection: {
          admit() {
            return { peer: { id: 'test-peer' } }
          },
        },
        effect(fn) {
          const result = fn()
          if (typeof result === 'function') disposers.push(result)
          else if (Array.isArray(result)) for (const item of result) if (typeof item === 'function') disposers.push(item)
        },
      })
      return () => {}
    },
  }
  const plugin = apply(ctx, { dataDir, port: 0, bind: '127.0.0.1' })
  await plugin.ready
  const webUrl = plugin.webUrl
  assert.ok(webUrl, 'local page should start')
  const token = new URL(webUrl).pathname.split('/').filter(Boolean)[1]
  const origin = new URL(webUrl).origin

  assert.equal(routes.length, 1, 'the DSH web route should be registered')
  dshServer = http.createServer((req, res) => {
    if (req.url?.startsWith('/dsh-cos-drive')) routes[0].handler(req, res)
    else {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve) => dshServer.listen(0, '127.0.0.1', resolve))
  const dshOrigin = `http://127.0.0.1:${dshServer.address().port}`

  assert.deepEqual([...tools.keys()].sort(), [
    'cos_configure', 'cos_delete', 'cos_link', 'cos_list', 'cos_mkdir',
    'cos_move', 'cos_stat', 'cos_status', 'cos_upload',
  ])

  const status = await tools.get('cos_status').execute()
  assert.match(status, /COS 已配置/)
  assert.match(status, /http:\/\/127\.0\.0\.1:\d+\/u\//)

  // DSH's embedded web route: same-origin status and test endpoints.
  const embeddedStatusResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/status`)
  assert.equal(embeddedStatusResponse.status, 200)
  const embeddedStatus = await embeddedStatusResponse.json()
  assert.equal(embeddedStatus.configured, true)
  assert.equal(embeddedStatus.bucket, BUCKET)
  const embeddedTestResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/test`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ bucket: BUCKET, region: REGION, domain: `127.0.0.1:${cosPort}`, name: '测试连接', linkExpirySeconds: 3600 }),
  })
  assert.equal(embeddedTestResponse.status, 200)
  assert.equal((await embeddedTestResponse.json()).ok, true)

  // Part sizing crosses the old 5 GB single-PUT line without allocating a 10 GB buffer.
  const tenGbPlan = choosePartSize(10 * 1024 ** 3)
  assert.equal(tenGbPlan.partSize, 16 * 1024 * 1024)
  assert.equal(tenGbPlan.partCount, 640)
  const tenGbInitResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/uploads/init`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: 'large/ten-gb.bin', size: 10 * 1024 ** 3, contentType: 'application/octet-stream' }),
  })
  assert.equal(tenGbInitResponse.status, 200)
  const tenGbInit = await tenGbInitResponse.json()
  assert.equal(tenGbInit.ok, true)
  assert.equal(tenGbInit.partCount, 640)
  assert.ok(tenGbInit.uploadId)
  const tenGbAbort = await fetch(`${dshOrigin}/dsh-cos-drive/api/uploads/${encodeURIComponent(tenGbInit.uploadId)}/abort`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: 'large/ten-gb.bin' }),
  })
  assert.equal(tenGbAbort.status, 200)

  // Real multipart upload through the DSH route: 20 MiB + 123 bytes, two parts.
  const largeFile = Buffer.alloc(20 * 1024 * 1024 + 123, 7)
  const initResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/uploads/init`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: 'large/big.bin', size: largeFile.length, contentType: 'application/octet-stream' }),
  })
  assert.equal(initResponse.status, 200)
  const initResult = await initResponse.json()
  assert.equal(initResult.ok, true)
  assert.equal(initResult.partCount, 2)
  const uploadRoute = `${dshOrigin}/dsh-cos-drive/api/uploads/${encodeURIComponent(initResult.uploadId)}`
  const keyQuery = encodeURIComponent('large/big.bin')
  const part1Response = await fetch(`${uploadRoute}/parts/1?key=${keyQuery}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/octet-stream' },
    body: largeFile.subarray(0, initResult.partSize),
  })
  assert.equal(part1Response.status, 200)
  const part1 = await part1Response.json()
  assert.ok(part1.etag)
  const partsAfterFirst = await fetch(`${uploadRoute}/parts?key=${keyQuery}`)
  assert.equal(partsAfterFirst.status, 200)
  const listedParts = await partsAfterFirst.json()
  assert.equal(listedParts.parts.length, 1)
  assert.equal(listedParts.parts[0].partNumber, 1)
  const part2Response = await fetch(`${uploadRoute}/parts/2?key=${keyQuery}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/octet-stream' },
    body: largeFile.subarray(initResult.partSize),
  })
  assert.equal(part2Response.status, 200)
  const part2 = await part2Response.json()
  const completeResponse = await fetch(`${uploadRoute}/complete`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      key: 'large/big.bin',
      parts: [
        { partNumber: 1, etag: part1.etag },
        { partNumber: 2, etag: part2.etag },
      ],
    }),
  })
  assert.equal(completeResponse.status, 200)
  const completeResult = await completeResponse.json()
  assert.equal(completeResult.ok, true)
  assert.match(completeResult.url, /q-signature=/)
  assert.deepEqual(objects.get('large/big.bin').body, largeFile)

  // Pending COS upload list + host-temp background resume of an interrupted upload.
  const resumeFile = Buffer.alloc(20 * 1024 * 1024 + 123, 9)
  const resumeKey = 'resume/from-part.bin'
  const directInitResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/uploads/init`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: resumeKey, size: resumeFile.length, contentType: 'application/octet-stream' }),
  })
  assert.equal(directInitResponse.status, 200)
  const directInit = await directInitResponse.json()
  const directPartResponse = await fetch(
    `${dshOrigin}/dsh-cos-drive/api/uploads/${encodeURIComponent(directInit.uploadId)}/parts/1?key=${encodeURIComponent(resumeKey)}`,
    { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: resumeFile.subarray(0, directInit.partSize) },
  )
  assert.equal(directPartResponse.status, 200)
  const pendingResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/pending-uploads`)
  assert.equal(pendingResponse.status, 200)
  const pendingResult = await pendingResponse.json()
  assert.ok(pendingResult.uploads.some((item) => item.key === resumeKey && item.uploadId === directInit.uploadId))

  const tempCreateResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/temp-uploads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      key: resumeKey,
      name: 'from-part.bin',
      size: resumeFile.length,
      contentType: 'application/octet-stream',
      existingUploadId: directInit.uploadId,
    }),
  })
  assert.equal(tempCreateResponse.status, 200)
  const tempCreated = await tempCreateResponse.json()
  assert.equal(tempCreated.ok, true)
  assert.equal(tempCreated.job.uploadId, directInit.uploadId)
  const tempId = tempCreated.job.id
  for (let offset = 0; offset < resumeFile.length; offset += 8 * 1024 * 1024) {
    const chunk = resumeFile.subarray(offset, Math.min(resumeFile.length, offset + 8 * 1024 * 1024))
    const chunkResponse = await fetch(
      `${dshOrigin}/dsh-cos-drive/api/temp-uploads/${encodeURIComponent(tempId)}/chunk?offset=${offset}`,
      { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: chunk },
    )
    assert.equal(chunkResponse.status, 200)
  }
  const tempStartResponse = await fetch(
    `${dshOrigin}/dsh-cos-drive/api/temp-uploads/${encodeURIComponent(tempId)}/start`,
    { method: 'POST' },
  )
  assert.equal(tempStartResponse.status, 200)
  let tempJob = tempStartResponse && (await tempStartResponse.json()).job
  for (let attempt = 0; attempt < 80; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100))
    const statusResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/temp-uploads/${encodeURIComponent(tempId)}`)
    tempJob = (await statusResponse.json()).job
    if (tempJob.state === 'done' || tempJob.state === 'error') break
  }
  assert.equal(tempJob.state, 'done', tempJob.error)
  assert.deepEqual(objects.get(resumeKey).body, resumeFile)
  const pendingAfterResume = await fetch(`${dshOrigin}/dsh-cos-drive/api/pending-uploads`)
  const pendingAfter = await pendingAfterResume.json()
  assert.equal(pendingAfter.uploads.some((item) => item.uploadId === directInit.uploadId), false)

  // A fresh host-temp upload (no existing COS UploadId) also completes in the background.
  const freshFile = Buffer.alloc(5 * 1024 * 1024 + 77, 3)
  const freshKey = 'resume/fresh.bin'
  const freshCreateResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/temp-uploads`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key: freshKey, name: 'fresh.bin', size: freshFile.length, contentType: 'application/octet-stream' }),
  })
  const freshCreated = await freshCreateResponse.json()
  const freshId = freshCreated.job.id
  const freshChunkResponse = await fetch(
    `${dshOrigin}/dsh-cos-drive/api/temp-uploads/${encodeURIComponent(freshId)}/chunk?offset=0`,
    { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: freshFile },
  )
  assert.equal(freshChunkResponse.status, 200)
  const freshStartResponse = await fetch(
    `${dshOrigin}/dsh-cos-drive/api/temp-uploads/${encodeURIComponent(freshId)}/start`,
    { method: 'POST' },
  )
  assert.equal(freshStartResponse.status, 200)
  let freshJob = (await freshStartResponse.json()).job
  for (let attempt = 0; attempt < 60; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100))
    const statusResponse = await fetch(`${dshOrigin}/dsh-cos-drive/api/temp-uploads/${encodeURIComponent(freshId)}`)
    freshJob = (await statusResponse.json()).job
    if (freshJob.state === 'done' || freshJob.state === 'error') break
  }
  assert.equal(freshJob.state, 'done', freshJob.error)
  assert.deepEqual(objects.get(freshKey).body, freshFile)

  // Upload through the path tool.
  const uploadDir = path.join(tempRoot, 'uploads')
  fs.mkdirSync(uploadDir, { recursive: true })
  const localFile = path.join(uploadDir, '素材 一.mp4')
  const movie = Buffer.from('fake video bytes 0123456789')
  fs.writeFileSync(localFile, movie)
  const uploaded = await tools.get('cos_upload').execute({ path: localFile, prefix: 'videos/' })
  assert.match(uploaded, /videos\/素材 一\.mp4/)
  assert.match(uploaded, /q-signature=/)
  assert.deepEqual(objects.get('videos/素材 一.mp4').body, movie)

  const listed = await tools.get('cos_list').execute({ prefix: 'videos/' })
  assert.match(listed, /素材 一\.mp4/)
  assert.match(listed, /27 B/)

  const link = await tools.get('cos_link').execute({ key: 'videos/素材 一.mp4', expiresSeconds: 3600, download: true })
  assert.match(link, /q-signature=/)
  assert.match(link, /response-content-disposition=/)
  assert.match(link, /有效期至/)

  const stat = await tools.get('cos_stat').execute({ key: 'videos/素材 一.mp4' })
  assert.match(stat, /大小：27 B/)
  assert.match(stat, /video\/mp4|application\/octet-stream/)

  // Folder + move operations.
  await tools.get('cos_mkdir').execute({ prefix: 'videos/2026' })
  assert.ok(objects.has('videos/2026/'))
  objects.set('videos/old/a.txt', { body: Buffer.from('a'), contentType: 'text/plain' })
  objects.set('videos/old/b.txt', { body: Buffer.from('bb'), contentType: 'text/plain' })
  const movedFolder = await tools.get('cos_move').execute({ from: 'videos/old/', to: 'videos/new/' })
  assert.match(movedFolder, /2 个对象/)
  assert.ok(!objects.has('videos/old/a.txt'))
  assert.ok(!objects.has('videos/old/b.txt'))
  assert.deepEqual(objects.get('videos/new/a.txt').body, Buffer.from('a'))

  const movedFile = await tools.get('cos_move').execute({ from: 'videos/new/a.txt', to: 'videos/renamed.txt' })
  assert.match(movedFile, /重命名/)
  assert.ok(!objects.has('videos/new/a.txt'))
  assert.ok(objects.has('videos/renamed.txt'))

  // Local management page and APIs.
  const pageResponse = await fetch(webUrl)
  assert.equal(pageResponse.status, 200)
  const page = await pageResponse.text()
  assert.match(page, /腾讯云 COS/)
  assert.match(page, new RegExp(token))

  const noAuth = await fetch(`${origin}/api/status`)
  assert.equal(noAuth.status, 401)

  const authHeaders = { 'x-drive-token': token, 'content-type': 'application/json' }
  const apiStatusResponse = await fetch(`${origin}/api/status`, { headers: { 'x-drive-token': token } })
  assert.equal(apiStatusResponse.status, 200)
  const apiStatus = await apiStatusResponse.json()
  assert.equal(apiStatus.configured, true)
  assert.equal(apiStatus.secretKey, undefined)

  const configResponse = await fetch(`${origin}/api/config`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ bucket: BUCKET, region: REGION, domain: `127.0.0.1:${cosPort}`, linkExpirySeconds: 3600 }),
  })
  assert.equal(configResponse.status, 200)
  const configResult = await configResponse.json()
  assert.equal(configResult.linkExpirySeconds, 3600)
  assert.equal(configResult.hasSecretKey, true)
  assert.equal(configResult.secretKey, undefined)
  assert.equal(JSON.stringify(configResult).includes('AKIDtest'), false)
  const persisted = readConfig(dataDir)
  assert.equal(persisted.secretKey, 'secret')
  assert.equal(persisted.linkExpirySeconds, 3600)

  const webBody = Buffer.from('from the browser page')
  const uploadResponse = await fetch(`${origin}/api/upload?token=${encodeURIComponent(token)}&key=${encodeURIComponent('web/测试.bin')}`, {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream' },
    body: webBody,
  })
  assert.equal(uploadResponse.status, 200)
  const uploadedWeb = await uploadResponse.json()
  assert.equal(uploadedWeb.ok, true)
  assert.match(uploadedWeb.url, /q-signature=/)
  assert.deepEqual(objects.get('web/测试.bin').body, webBody)

  const listResponse = await fetch(`${origin}/api/list?prefix=${encodeURIComponent('web/')}`, {
    headers: { 'x-drive-token': token },
  })
  const listResultJson = await listResponse.json()
  assert.equal(listResultJson.files.length, 1)
  assert.equal(listResultJson.files[0].name, '测试.bin')

  const linkResponse = await fetch(`${origin}/api/link`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ key: 'web/测试.bin', expires: 3600 }),
  })
  assert.equal(linkResponse.status, 200)
  assert.match((await linkResponse.json()).url, /q-signature=/)

  const renameResponse = await fetch(`${origin}/api/rename`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ from: 'web/测试.bin', to: 'web/改名.bin' }),
  })
  assert.equal(renameResponse.status, 200)
  assert.ok(objects.has('web/改名.bin'))
  assert.ok(!objects.has('web/测试.bin'))

  const deleteResponse = await fetch(`${origin}/api/delete`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ key: 'videos/', recursive: true }),
  })
  assert.equal(deleteResponse.status, 200)
  assert.equal([...objects.keys()].some((key) => key.startsWith('videos/')), false)

  // Tool: delete one object and stat after it is gone.
  objects.set('single.bin', { body: Buffer.from('x'), contentType: 'application/octet-stream' })
  const deleted = await tools.get('cos_delete').execute({ key: 'single.bin' })
  assert.match(deleted, /已删除 1 个对象/)

  // The CLI helpers operate on the same config; verify the read path too.
  const drive = createDrive({ dataDir })
  assert.equal(drive.status().configured, true)
  assert.equal(drive.status().bucket, BUCKET)

  for (const dispose of disposers) dispose()
  plugin.server?.closeAllConnections?.()
  console.log('all tests passed')
} finally {
  dshServer?.close()
  dshServer?.closeAllConnections?.()
  cosServer.close()
  cosServer.closeAllConnections?.()
  await fsp.rm(tempRoot, { recursive: true, force: true })
}
