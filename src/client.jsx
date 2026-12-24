import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const API_BASE = '/dsh-cos-drive/api'
const PANEL_ID = 'cos-drive'
const STORE_PREFIX = 'dsh-cos-drive:upload:'
const STYLE_ID = 'dsh-cos-drive/styles'

export const name = 'dsh-cos-drive'
export const inject = ['slots']

const CSS = `
.cd-page, .cd-login { box-sizing: border-box; height: 100%; min-height: 0; color: var(--dsw-alias-label-primary, #eef0f4); font-family: inherit; }
.cd-page { display: flex; flex-direction: column; padding: 18px 20px 20px; gap: 12px; background: var(--dsw-alias-bg-base, #0f1115); }
.cd-login { display: flex; align-items: flex-start; justify-content: center; padding: 28px 16px; overflow: auto; background: var(--dsw-alias-bg-base, #0f1115); }
.cd-login-card { width: min(620px, 100%); background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #171a21)); border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 16px; padding: 22px; box-shadow: 0 12px 44px rgba(0,0,0,.18); }
.cd-login-card h1 { margin: 0 0 6px; font-size: 20px; }
.cd-login-card h2 { margin: 0 0 6px; font-size: 18px; }
.cd-login-card p { margin: 6px 0; }
.cd-muted { color: var(--dsw-alias-label-secondary, #8b93a7); font-size: 12.5px; line-height: 1.55; }
.cd-fields { display: grid; gap: 12px; margin-top: 16px; }
.cd-field { display: grid; gap: 6px; font-size: 13px; color: var(--dsw-alias-label-secondary, #8b93a7); }
.cd-field input, .cd-field select, .cd-field textarea { box-sizing: border-box; width: 100%; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 9px; padding: 9px 10px; font: inherit; color: var(--dsw-alias-label-primary, #eef0f4); background: var(--dsw-alias-bg-base, #11141a); outline: none; }
.cd-field input:focus, .cd-field select:focus, .cd-field textarea:focus { border-color: var(--dsw-alias-state-business-primary, #4f8cff); }
.cd-field small { color: var(--dsw-alias-label-tertiary, #788093); font-size: 11.5px; }
.cd-form-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.cd-button { box-sizing: border-box; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 9px; padding: 8px 12px; font: inherit; line-height: 1.25; color: var(--dsw-alias-label-primary, #eef0f4); background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12)); cursor: pointer; }
.cd-button:hover { filter: brightness(1.08); }
.cd-button:disabled { opacity: .45; cursor: default; }
.cd-button.cd-primary { border-color: var(--dsw-alias-state-business-primary, #4f8cff); background: var(--dsw-alias-state-business-primary, #4f8cff); color: #fff; font-weight: 600; }
.cd-button.cd-danger { color: var(--dsw-alias-state-danger, #ff6363); }
.cd-button.cd-small { padding: 5px 9px; font-size: 12px; border-radius: 7px; }
.cd-message { margin-top: 12px; padding: 9px 11px; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 9px; font-size: 13px; overflow-wrap: anywhere; }
.cd-message.ok { border-color: var(--dsw-alias-state-success, #37c871); color: var(--dsw-alias-state-success, #37c871); }
.cd-message.err { border-color: var(--dsw-alias-state-danger, #ff6363); color: var(--dsw-alias-state-danger, #ff6363); }
.cd-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex: none; }
.cd-heading h1 { margin: 0; font-size: 20px; line-height: 1.3; }
.cd-subtitle { margin-top: 4px; color: var(--dsw-alias-label-secondary, #8b93a7); font-size: 12.5px; overflow-wrap: anywhere; }
.cd-top-actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }
.cd-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; flex: none; }
.cd-toolbar-right { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.cd-crumbs { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 13px; color: var(--dsw-alias-label-secondary, #8b93a7); }
.cd-crumbs button { border: 0; background: transparent; color: var(--dsw-alias-state-business-primary, #4f8cff); cursor: pointer; padding: 3px 5px; font: inherit; }
.cd-crumbs button:disabled { color: var(--dsw-alias-label-primary, #eef0f4); cursor: default; }
.cd-selected-count { color: var(--dsw-alias-label-secondary, #8b93a7); font-size: 12.5px; }
.cd-expiry { display: inline-flex; align-items: center; gap: 6px; color: var(--dsw-alias-label-secondary, #8b93a7); font-size: 12.5px; }
.cd-expiry select { border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 7px; padding: 5px 6px; color: var(--dsw-alias-label-primary, #eef0f4); background: var(--dsw-alias-bg-base, #11141a); font: inherit; }
.cd-content { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.cd-list { flex: 1; min-height: 0; overflow: auto; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 12px; background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #171a21)); }
.cd-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--dsw-alias-border-secondary, rgba(128,128,128,.15)); cursor: pointer; user-select: none; -webkit-touch-callout: none; }
.cd-row:last-child { border-bottom: 0; }
.cd-row:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.1)); }
.cd-row.selected { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12)); }
.cd-check { width: 17px; height: 17px; flex: none; accent-color: var(--dsw-alias-state-business-primary, #4f8cff); }
.cd-icon { width: 26px; flex: none; text-align: center; font-size: 19px; }
.cd-name { flex: 1; min-width: 0; overflow-wrap: anywhere; text-align: left; border: 0; background: transparent; padding: 0; color: var(--dsw-alias-label-primary, #eef0f4); font: inherit; font-weight: 550; cursor: pointer; }
.cd-name:hover { text-decoration: underline; }
.cd-meta { flex: none; color: var(--dsw-alias-label-tertiary, #788093); font-size: 12px; white-space: nowrap; }
.cd-more { border: 0; background: transparent; color: var(--dsw-alias-label-secondary, #8b93a7); cursor: pointer; padding: 5px 7px; border-radius: 6px; font-size: 18px; line-height: 1; flex: none; }
.cd-more:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12)); }
.cd-empty { padding: 46px 16px; text-align: center; color: var(--dsw-alias-label-secondary, #8b93a7); }
.cd-uploads { flex: none; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 12px; padding: 10px; background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #171a21)); max-height: 36vh; overflow: auto; }
.cd-uploads-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; font-size: 13px; font-weight: 600; }
.cd-upload-row { padding: 9px 0; border-top: 1px solid var(--dsw-alias-border-secondary, rgba(128,128,128,.15)); }
.cd-upload-row:first-of-type { border-top: 0; }
.cd-upload-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cd-upload-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
.cd-upload-state { flex: none; color: var(--dsw-alias-label-secondary, #8b93a7); font-size: 12px; }
.cd-progress { height: 5px; border-radius: 99px; overflow: hidden; background: var(--dsw-alias-border-secondary, rgba(128,128,128,.2)); margin: 7px 0; }
.cd-progress span { display: block; height: 100%; width: 0; background: var(--dsw-alias-state-business-primary, #4f8cff); transition: width .15s; }
.cd-progress.done span { background: var(--dsw-alias-state-success, #37c871); }
.cd-progress.error span { background: var(--dsw-alias-state-danger, #ff6363); }
.cd-upload-actions { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.cd-upload-error { color: var(--dsw-alias-state-danger, #ff6363); font-size: 12px; overflow-wrap: anywhere; margin-top: 5px; }
.cd-toast { position: fixed; left: 50%; bottom: 22px; z-index: 10020; transform: translateX(-50%); max-width: 88vw; padding: 9px 14px; border-radius: 10px; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.3)); background: var(--dsw-alias-bg-overlay, #242a36); color: var(--dsw-alias-label-primary, #fff); font-size: 13px; box-shadow: 0 8px 30px rgba(0,0,0,.28); }
.cd-toast.err { border-color: var(--dsw-alias-state-danger, #ff6363); }
.cd-toast.ok { border-color: var(--dsw-alias-state-success, #37c871); }
.cd-menu-layer { position: fixed; inset: 0; z-index: 10010; }
.cd-menu { position: fixed; min-width: 190px; padding: 6px; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.3)); border-radius: 10px; background: var(--dsw-alias-bg-overlay, #1d212b); box-shadow: 0 10px 38px rgba(0,0,0,.32); }
.cd-menu button { display: block; width: 100%; text-align: left; border: 0; background: transparent; color: var(--dsw-alias-label-primary, #eef0f4); padding: 8px 10px; border-radius: 7px; font: inherit; font-size: 13px; cursor: pointer; }
.cd-menu button:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14)); }
.cd-menu button:disabled { opacity: .4; cursor: default; }
.cd-menu-sep { height: 1px; margin: 5px 4px; background: var(--dsw-alias-border-secondary, rgba(128,128,128,.18)); }
.cd-overlay { position: fixed; inset: 0; z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 18px; background: rgba(0,0,0,.52); }
.cd-modal { box-sizing: border-box; width: min(680px, 100%); max-height: 86vh; overflow: auto; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.3)); border-radius: 14px; padding: 18px; background: var(--dsw-alias-bg-overlay, #171a21); color: var(--dsw-alias-label-primary, #eef0f4); box-shadow: 0 14px 50px rgba(0,0,0,.35); }
.cd-modal h2 { margin: 0 0 8px; font-size: 17px; }
.cd-modal .cd-form-actions { margin-top: 14px; }
.cd-link-row { border-top: 1px solid var(--dsw-alias-border-secondary, rgba(128,128,128,.18)); padding: 10px 0; }
.cd-link-row:first-of-type { border-top: 0; }
.cd-link-name { font-size: 13px; font-weight: 550; margin-bottom: 5px; overflow-wrap: anywhere; }
.cd-link-url { box-sizing: border-box; width: 100%; resize: none; border: 1px solid var(--dsw-alias-border-primary, rgba(128,128,128,.25)); border-radius: 8px; padding: 7px 9px; background: var(--dsw-alias-bg-base, #11141a); color: var(--dsw-alias-label-primary, #eef0f4); font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; }
.cd-drop-hint { position: absolute; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center; border: 2px dashed var(--dsw-alias-state-business-primary, #4f8cff); border-radius: 14px; background: var(--dsw-alias-bg-base, #0f1115); opacity: .92; color: var(--dsw-alias-label-primary, #eef0f4); font-size: 16px; pointer-events: none; }
.cd-page { position: relative; }
.cd-hint-line { color: var(--dsw-alias-label-tertiary, #788093); font-size: 12px; }
@media (max-width: 720px) {
  .cd-page { padding: 12px; }
  .cd-login { padding: 16px 10px; }
  .cd-login-card { padding: 16px; }
  .cd-top { flex-direction: column; }
  .cd-top-actions { justify-content: flex-start; }
  .cd-title { font-size: 18px; }
  .cd-row { padding: 9px 8px; gap: 7px; }
  .cd-meta { display: none; }
  .cd-toolbar { align-items: flex-start; }
  .cd-expiry { margin-left: auto; }
  .cd-content { gap: 8px; }
}
`

function ensureStyles() {
  if (typeof document === 'undefined') return
  if (document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`)) return
  const style = document.createElement('style')
  style.dataset.plugin = 'dsh-cos-drive'
  style.dataset.pluginCss = STYLE_ID
  style.textContent = CSS
  document.head.append(style)
}

if (typeof document !== 'undefined') ensureStyles()

async function api(path, { method = 'GET', body, headers = {}, signal } = {}) {
  const init = { method, headers: { ...headers }, signal }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const response = await fetch(API_BASE + path, init)
  let data = null
  try { data = await response.json() } catch {}
  if (!response.ok) {
    const message = data && (data.error || data.message)
    throw new Error(message || `请求失败（HTTP ${response.status}）`)
  }
  return data
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function formatSpeed(bytesPerSecond) {
  const n = Number(bytesPerSecond) || 0
  if (n < 1024) return `${n} B/s`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB/s`
  return `${(n / 1024 / 1024).toFixed(1)} MB/s`
}

function formatTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function basename(key) {
  return String(key).split('/').filter(Boolean).pop() || String(key)
}

function fileFingerprint(file, key) {
  return `${key}|${file.name}|${file.size}|${file.lastModified || 0}`
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.append(area)
      area.focus()
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

class UploadManager {
  constructor() {
    this.jobs = new Map()
    this.queue = []
    this.running = false
    this.counter = 0
    this.listeners = new Set()
    this.doneListeners = new Set()
    this.stopped = false
  }

  subscribe(listener) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  subscribeDone(listener) {
    this.doneListeners.add(listener)
    return () => this.doneListeners.delete(listener)
  }

  snapshot() {
    return [...this.jobs.values()].map((job) => ({
      id: job.id,
      hostJobId: job.hostJobId,
      existingUploadId: job.existingUploadId,
      name: job.name,
      size: job.size,
      key: job.key,
      status: job.status,
      progress: job.progress,
      speed: job.speed || 0,
      error: job.error,
      url: job.url,
      expiresAt: job.expiresAt,
      stagedBytes: job.stagedBytes,
      partCount: job.partCount,
      paused: job.paused,
      createdAt: job.createdAt,
    })).sort((left, right) => left.createdAt - right.createdAt)
  }

  emit() {
    const snapshot = this.snapshot()
    for (const listener of this.listeners) {
      try { listener(snapshot) } catch {}
    }
  }

  finished() {
    for (const listener of this.doneListeners) {
      try { listener() } catch {}
    }
  }

  hasActive() {
    return [...this.jobs.values()].some((job) => ['queued', 'staging', 'paused'].includes(job.status) && job.stagedBytes < job.size)
  }

  enqueue(file, key, options = {}) {
    const id = `${Date.now()}-${++this.counter}`
    const job = {
      id,
      file,
      name: file.name,
      size: file.size,
      key,
      existingUploadId: options.existingUploadId || '',
      hostJobId: '',
      status: 'queued',
      progress: 0,
      speed: 0,
      error: '',
      url: '',
      expiresAt: '',
      stagedBytes: 0,
      partCount: 0,
      paused: false,
      abortController: null,
      contentType: file.type || 'application/octet-stream',
      createdAt: Date.now(),
    }
    this.jobs.set(id, job)
    this.queue.push(id)
    this.emit()
    this.pump()
  }

  pump() {
    if (this.running) return
    const id = this.queue.shift()
    if (!id) return
    const job = this.jobs.get(id)
    if (!job) { this.pump(); return }
    this.running = true
    this.run(job).catch((error) => {
      const current = this.jobs.get(id)
      if (!current) return
      current.status = 'error'
      current.error = error?.message || String(error)
      this.emit()
    }).finally(() => {
      this.running = false
      this.emit()
      this.pump()
    })
  }

  async run(job) {
    if (this.stopped) return
    if (job.paused) {
      job.status = 'paused'
      this.emit()
      return
    }
    job.status = 'staging'
    job.error = ''
    this.emit()

    try {
      if (!job.hostJobId) {
        const created = await api('/temp-uploads', {
          method: 'POST',
          body: {
            key: job.key,
            name: job.name,
            size: job.size,
            contentType: job.contentType,
            existingUploadId: job.existingUploadId || undefined,
          },
        })
        const host = created.job
        job.hostJobId = host.id
        job.stagedBytes = Number(host.stagedBytes) || 0
        job.partCount = host.partCount || 0
        job.progress = host.progress || 0
        job.speed = host.speed || 0
        if (host.state === 'done') {
          job.status = 'done'
          job.progress = 100
          job.url = host.linkUrl
          job.expiresAt = host.linkExpiresAt
          this.emit()
          this.finished()
          return
        }
        if (host.state === 'uploading') {
          job.status = 'uploading'
          job.progress = host.progress || 50
          job.speed = host.speed || 0
          this.emit()
          await this.poll(job)
          return
        }
      }

      while (job.stagedBytes < job.size) {
        if (this.stopped) return
        if (job.paused) {
          job.status = 'paused'
          this.emit()
          return
        }
        const end = Math.min(job.size, job.stagedBytes + 8 * 1024 * 1024)
        const blob = job.file.slice(job.stagedBytes, end)
        let lastError = null
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          if (job.paused) {
            job.status = 'paused'
            this.emit()
            return
          }
          const controller = new AbortController()
          job.abortController = controller
          try {
            const response = await fetch(
              `${API_BASE}/temp-uploads/${encodeURIComponent(job.hostJobId)}/chunk?offset=${job.stagedBytes}`,
              { method: 'PUT', body: blob, headers: { 'content-type': 'application/octet-stream' }, signal: controller.signal },
            )
            let data = null
            try { data = await response.json() } catch {}
            if (!response.ok) throw new Error((data && (data.error || data.message)) || `暂存分块失败（HTTP ${response.status}）`)
            const updated = data.job || {}
            job.stagedBytes = Number(updated.stagedBytes ?? end)
            job.progress = updated.progress ?? Math.min(50, Math.floor((job.stagedBytes / job.size) * 50))
            job.status = 'staging'
            lastError = null
            this.emit()
            break
          } catch (error) {
            if (job.paused || this.stopped || error?.name === 'AbortError') {
              job.status = job.paused ? 'paused' : 'error'
              if (job.status === 'paused') this.emit()
              return
            }
            lastError = error
            if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 700 * attempt))
          } finally {
            if (job.abortController === controller) job.abortController = null
          }
        }
        if (lastError) {
          job.status = 'error'
          job.error = lastError.message || String(lastError)
          this.emit()
          return
        }
      }

      const started = await api(`/temp-uploads/${encodeURIComponent(job.hostJobId)}/start`, { method: 'POST' })
      job.status = 'uploading'
      job.progress = started.job?.progress || Math.max(job.progress, 50)
      this.emit()
      await this.poll(job)
    } catch (error) {
      job.status = 'error'
      job.error = error?.message || String(error)
      this.emit()
    }
  }

  async poll(job) {
    while (!this.stopped && job.hostJobId) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      if (this.stopped) return
      const result = await api(`/temp-uploads/${encodeURIComponent(job.hostJobId)}`)
      const host = result.job
      if (!host) {
        job.status = 'error'
        job.error = '后台上传任务已不存在'
        this.emit()
        return
      }
      job.stagedBytes = host.stagedBytes ?? job.stagedBytes
      job.progress = host.progress ?? job.progress
      job.speed = host.speed || 0
      job.partCount = host.partCount || job.partCount
      if (host.state === 'done') {
        job.status = 'done'
        job.progress = 100
        job.speed = 0
        job.url = host.linkUrl
        job.expiresAt = host.linkExpiresAt
        this.emit()
        this.finished()
        return
      }
      if (host.state === 'error') {
        job.status = 'error'
        job.speed = 0
        job.error = host.error || '后台上传失败'
        this.emit()
        return
      }
      if (host.state === 'staging') {
        job.status = 'staging'
        this.emit()
        return
      }
      job.status = 'uploading'
      this.emit()
    }
  }

  pause(id) {
    const job = this.jobs.get(id)
    if (!job || job.status === 'uploading' || job.status === 'done') return
    job.paused = true
    job.status = 'paused'
    job.abortController?.abort()
    job.abortController = null
    this.emit()
  }

  resume(id) {
    const job = this.jobs.get(id)
    if (!job || job.status === 'done' || job.status === 'uploading') return
    job.paused = false
    job.error = ''
    job.status = 'queued'
    if (!this.queue.includes(id)) this.queue.push(id)
    this.emit()
    this.pump()
  }

  retry(id) {
    this.resume(id)
  }

  cancel(id) {
    const job = this.jobs.get(id)
    if (!job) return
    job.paused = true
    job.abortController?.abort()
    job.abortController = null
    if (job.hostJobId) {
      api(`/temp-uploads/${encodeURIComponent(job.hostJobId)}/abort`, { method: 'POST' }).catch(() => {})
    }
    this.jobs.delete(id)
    this.emit()
  }

  clearFinished() {
    for (const [id, job] of [...this.jobs.entries()]) {
      if (job.status === 'done' || job.status === 'error') this.jobs.delete(id)
    }
    this.emit()
  }
}

const uploadManager = new UploadManager()


function DriveIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 18h10a4 4 0 0 0 .64-7.95A6 6 0 0 0 6.2 9.4 4.5 4.5 0 0 0 7 18Z" />
      <path d="M12 12.2v5" />
      <path d="m9.7 14.4 2.3-2.2 2.3 2.2" />
    </svg>
  )
}

function Modal({ children, onClose }) {
  useEffect(() => {
    if (!onClose) return undefined
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return createPortal(
    <div
      className="cd-overlay"
      onPointerDown={(event) => { if (event.target === event.currentTarget && onClose) onClose() }}
    >
      <div className="cd-modal" onPointerDown={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function LinksDialog({ links, onClose }) {
  const [copied, setCopied] = useState('')
  const copy = async (text, marker) => {
    const ok = await copyText(text)
    setCopied(ok ? marker : '复制失败，请手动选择')
    setTimeout(() => setCopied(''), 1800)
  }
  const all = links.map((item) => `${basename(item.key)}\n${item.url}`).join('\n\n')
  return (
    <Modal onClose={onClose}>
      <h2>下载链接</h2>
      <p className="cd-muted">链接在有效期内可供任何持有者读取；只发给需要的人。</p>
      {links.map((item) => (
        <div className="cd-link-row" key={item.key}>
          <div className="cd-link-name">{basename(item.key)}</div>
          <textarea className="cd-link-url" rows="3" readOnly value={item.url} onFocus={(event) => event.currentTarget.select()} />
          <div className="cd-upload-actions" style={{ marginTop: 6 }}>
            <button type="button" className="cd-button cd-small" onClick={() => copy(item.url, item.key)}>复制</button>
            <a className="cd-button cd-small" href={item.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>打开</a>
            {item.expiresAt ? <span className="cd-hint-line">有效期至 {formatTime(item.expiresAt)}</span> : null}
          </div>
        </div>
      ))}
      {copied ? <div className="cd-message ok">{copied === '复制失败，请手动选择' ? copied : '已复制'}</div> : null}
      <div className="cd-form-actions">
        <button type="button" className="cd-button cd-primary" onClick={() => copy(all, 'all')}>复制全部</button>
        <button type="button" className="cd-button" onClick={onClose}>关闭</button>
      </div>
    </Modal>
  )
}

function TextDialog({ title, label, initialValue = '', placeholder = '', confirmLabel = '保存', onConfirm, onClose }) {
  const [value, setValue] = useState(initialValue)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await onConfirm(value)
      onClose()
    } catch (submitError) {
      setError(submitError?.message || String(submitError))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal onClose={busy ? undefined : onClose}>
      <h2>{title}</h2>
      <form onSubmit={submit}>
        <label className="cd-field">
          {label}
          <input
            autoFocus
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={placeholder}
            spellCheck={false}
            autoComplete="off"
            disabled={busy}
          />
        </label>
        {error ? <div className="cd-message err">{error}</div> : null}
        <div className="cd-form-actions">
          <button type="submit" className="cd-button cd-primary" disabled={busy || !value.trim()}>
            {busy ? '处理中…' : confirmLabel}
          </button>
          <button type="button" className="cd-button" onClick={onClose} disabled={busy}>取消</button>
        </div>
      </form>
    </Modal>
  )
}

function ConnectionScreen({ status, onConnected, onCancel }) {
  const initialExpiry = String(status?.linkExpirySeconds || 604800)
  const [form, setForm] = useState({
    name: status?.name || '',
    secretId: '',
    secretKey: '',
    bucket: status?.bucket || '',
    region: status?.region || '',
    domain: status?.domain || '',
    linkExpirySeconds: initialExpiry,
  })
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState(null)
  const expiryValues = useMemo(() => {
    const values = ['3600', '86400', '604800', '2592000']
    if (!values.includes(initialExpiry)) values.push(initialExpiry)
    return values
  }, [initialExpiry])
  const expiryLabel = (value) => {
    if (value === '3600') return '1 小时'
    if (value === '86400') return '1 天'
    if (value === '604800') return '7 天'
    if (value === '2592000') return '30 天'
    return `${Math.round(Number(value) / 3600)} 小时`
  }
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }))
  const payload = () => {
    const body = {
      name: form.name.trim(),
      bucket: form.bucket.trim(),
      region: form.region.trim(),
      domain: form.domain.trim(),
      linkExpirySeconds: Number(form.linkExpirySeconds),
    }
    if (form.secretId.trim()) body.secretId = form.secretId.trim()
    if (form.secretKey.trim()) body.secretKey = form.secretKey.trim()
    return body
  }
  const test = async () => {
    if (busy) return
    setBusy('test')
    setMessage(null)
    try {
      const result = await api('/test', { method: 'POST', body: payload() })
      setMessage({ kind: 'ok', text: `连接成功：${result.bucket}（${result.region}）` })
    } catch (error) {
      setMessage({ kind: 'err', text: error.message || String(error) })
    } finally {
      setBusy('')
    }
  }
  const save = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy('save')
    setMessage(null)
    try {
      const result = await api('/config', { method: 'POST', body: payload() })
      onConnected(result)
    } catch (error) {
      setMessage({ kind: 'err', text: error.message || String(error) })
    } finally {
      setBusy('')
    }
  }
  return (
    <div className="cd-login">
      <div className="cd-login-card">
        <h1>连接 COS 云盘</h1>
        <p className="cd-muted">先验证并保存连接，成功后进入桶管理。密钥只保存在这台设备，保存前会先访问一次 COS。</p>
        {status?.configured ? (
          <p className="cd-muted">当前已保存连接：{status.name ? `${status.name} · ` : ''}{status.bucket}（{status.region}）。SecretId / SecretKey 留空表示保持不变。</p>
        ) : null}
        <form onSubmit={save}>
          <div className="cd-fields">
            <label className="cd-field">
              连接名称（可选）
              <input value={form.name} onChange={update('name')} placeholder="例如：我的视频桶" spellCheck={false} autoComplete="off" />
            </label>
            <div className="cd-muted">服务商：腾讯云 COS（当前支持通用存储桶）。请选择私有读写、标准存储。</div>
            <label className="cd-field">
              SecretId
              <input
                value={form.secretId}
                onChange={update('secretId')}
                placeholder={status?.hasSecretId ? `已保存 ${status.secretIdHint || ''}，留空保持不变` : 'AKID…'}
                spellCheck={false}
                autoComplete="off"
                required={!status?.hasSecretId}
              />
            </label>
            <label className="cd-field">
              SecretKey
              <input
                type="password"
                value={form.secretKey}
                onChange={update('secretKey')}
                placeholder={status?.hasSecretKey ? '已保存，留空保持不变' : '输入 SecretKey'}
                spellCheck={false}
                autoComplete="new-password"
                required={!status?.hasSecretKey}
              />
            </label>
            <label className="cd-field">
              存储桶（必须带 APPID）
              <input value={form.bucket} onChange={update('bucket')} placeholder="example-1250000000" spellCheck={false} autoComplete="off" required />
              <small>只支持通用存储桶；向量存储桶和智能体存储桶不适用于视频/普通文件。</small>
            </label>
            <label className="cd-field">
              地域
              <input value={form.region} onChange={update('region')} placeholder="ap-guangzhou" spellCheck={false} autoComplete="off" required />
            </label>
            <label className="cd-field">
              自定义域名（可选）
              <input value={form.domain} onChange={update('domain')} placeholder="cdn.example.com" spellCheck={false} autoComplete="off" />
            </label>
            <label className="cd-field">
              默认链接有效期
              <select value={form.linkExpirySeconds} onChange={update('linkExpirySeconds')}>
                {expiryValues.map((value) => <option key={value} value={value}>{expiryLabel(value)}</option>)}
              </select>
            </label>
          </div>
          {message ? <div className={`cd-message ${message.kind}`}>{message.text}</div> : null}
          <div className="cd-form-actions">
            <button type="submit" className="cd-button cd-primary" disabled={Boolean(busy)}>
              {busy === 'save' ? '验证并保存中…' : '保存并进入'}
            </button>
            <button type="button" className="cd-button" onClick={test} disabled={Boolean(busy)}>
              {busy === 'test' ? '测试中…' : '测试连接'}
            </button>
            {onCancel ? <button type="button" className="cd-button" onClick={onCancel} disabled={Boolean(busy)}>返回云盘</button> : null}
          </div>
        </form>
      </div>
    </div>
  )
}

function UploadQueue({ jobs, onOpenLink }) {
  if (!jobs.length) return null
  return (
    <div className="cd-uploads">
      <div className="cd-uploads-head">
        <span>上传队列</span>
        <button type="button" className="cd-button cd-small" onClick={() => uploadManager.clearFinished()}>清除已完成</button>
      </div>
      {jobs.map((job) => {
        const stateLabel = job.status === 'uploading' ? ('后台上传中' + (job.speed > 0 ? ' · ' + formatSpeed(job.speed) : '')) : job.status === 'staging' ? '暂存中' : job.status === 'queued' ? '等待中' : job.status === 'paused' ? '已暂停' : job.status === 'done' ? '完成' : job.status === 'error' ? '失败' : job.status
        return (
          <div className="cd-upload-row" key={job.id}>
            <div className="cd-upload-head">
              <span className="cd-upload-name" title={job.name}>{job.name}</span>
              <span className="cd-upload-state">{stateLabel} · {job.progress}%</span>
            </div>
            <div className={`cd-progress ${job.status === 'done' ? 'done' : ''} ${job.status === 'error' ? 'error' : ''}`}>
              <span style={{ width: `${job.progress}%` }} />
            </div>
            <div className="cd-upload-actions">
              {job.status === 'staging' || job.status === 'queued' ? <button type="button" className="cd-button cd-small" onClick={() => uploadManager.pause(job.id)}>暂停</button> : null}
              {job.status === 'paused' ? <button type="button" className="cd-button cd-small" onClick={() => uploadManager.resume(job.id)}>继续</button> : null}
              {job.status === 'error' ? <button type="button" className="cd-button cd-small" onClick={() => uploadManager.retry(job.id)}>重试</button> : null}
              {job.status === 'done' && job.url ? <button type="button" className="cd-button cd-small" onClick={() => onOpenLink([{ key: job.key, url: job.url, expiresAt: job.expiresAt }])}>链接</button> : null}
              {job.status !== 'done' ? <button type="button" className="cd-button cd-small cd-danger" onClick={() => uploadManager.cancel(job.id)}>取消</button> : null}
            </div>
            {job.error ? <div className="cd-upload-error">{job.error}</div> : null}
          </div>
        )
      })}
    </div>
  )
}

function BackgroundUploads({ jobs, pending, onPickFile, onStart, onAbort, onClean }) {
  if (!jobs.length && !pending.length) return null
  return (
    <div className="cd-uploads">
      <div className="cd-uploads-head"><span>待续传 / 后台上传</span></div>
      {jobs.map((job) => {
        const stateLabel = job.state === 'uploading' ? ('后台上传中' + (job.speed > 0 ? ' · ' + formatSpeed(job.speed) : '')) : job.state === 'staging' ? '等待文件 / 暂存中' : job.state === 'error' ? '失败' : job.state
        return (
          <div className="cd-upload-row" key={job.id}>
            <div className="cd-upload-head">
              <span className="cd-upload-name" title={job.name}>{job.name}</span>
              <span className="cd-upload-state">{stateLabel} · {job.progress}%</span>
            </div>
            <div className={`cd-progress ${job.state === 'error' ? 'error' : ''}`}>
              <span style={{ width: `${job.progress}%` }} />
            </div>
            <div className="cd-upload-actions">
              {job.state === 'staging' && job.stagedBytes < job.size ? <button type="button" className="cd-button cd-small" onClick={onPickFile}>选择同名文件继续</button> : null}
              {job.state === 'staging' && job.stagedBytes >= job.size ? <button type="button" className="cd-button cd-small cd-primary" onClick={() => onStart(job.id)}>开始上传</button> : null}
              {job.state === 'error' && job.stagedBytes >= job.size ? <button type="button" className="cd-button cd-small" onClick={() => onStart(job.id)}>重试</button> : null}
              {job.state === 'error' && job.stagedBytes < job.size ? <button type="button" className="cd-button cd-small" onClick={onPickFile}>选择同名文件继续</button> : null}
              {job.state === 'uploading' ? <span className="cd-hint-line">页面关闭后仍由 DSH 后台上传</span> : null}
              <button type="button" className="cd-button cd-small cd-danger" onClick={() => onAbort(job)}>取消</button>
            </div>
            {job.error ? <div className="cd-upload-error">{job.error}</div> : null}
          </div>
        )
      })}
      {pending.map((upload) => (
        <div className="cd-upload-row" key={upload.uploadId}>
          <div className="cd-upload-head">
            <span className="cd-upload-name" title={upload.key}>{upload.key}</span>
            <span className="cd-upload-state">COS 未完成</span>
          </div>
          <div className="cd-upload-actions">
            <button type="button" className="cd-button cd-small" onClick={onPickFile}>选择同名文件继续</button>
            <button type="button" className="cd-button cd-small cd-danger" onClick={() => onClean(upload)}>清理</button>
          </div>
        </div>
      ))}
      <div className="cd-hint-line">切换 DSH 面板不会中断后台上传；若停在暂存阶段，重新选择同名文件即可继续。</div>
    </div>
  )
}

function DriveScreen({ status, onSwitch }) {
  const [prefix, setPrefix] = useState('')
  const [folders, setFolders] = useState([])
  const [files, setFiles] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [selected, setSelected] = useState(() => new Set())
  const [menu, setMenu] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [links, setLinks] = useState(null)
  const [uploads, setUploads] = useState([])
  const [hostJobs, setHostJobs] = useState([])
  const [pendingUploads, setPendingUploads] = useState([])
  const [expiry, setExpiry] = useState(String(status.linkExpirySeconds || 604800))
  const [toast, setToast] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const fileInputRef = useRef(null)
  const prefixRef = useRef('')
  const filesRef = useRef([])
  const loadListRef = useRef(null)
  const longPressRef = useRef({ timer: null, x: 0, y: 0, suppressClick: false })

  const showToast = useCallback((text, kind = '') => {
    setToast({ text, kind, id: Date.now() })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(timer)
  }, [toast])

  const loadList = useCallback(async (nextPrefix = '') => {
    setLoadingList(true)
    try {
      const result = await api(`/list?prefix=${encodeURIComponent(nextPrefix || '')}`)
      const actualPrefix = result.prefix || ''
      prefixRef.current = actualPrefix
      filesRef.current = result.files || []
      setPrefix(actualPrefix)
      setFolders(result.folders || [])
      setFiles(result.files || [])
      setSelected(new Set())
      setMenu(null)
    } catch (error) {
      showToast(error.message || String(error), 'err')
    } finally {
      setLoadingList(false)
    }
  }, [showToast])
  loadListRef.current = loadList

  const refreshHostJobs = useCallback(async () => {
    try {
      const [hostResult, pendingResult] = await Promise.all([
        api('/temp-uploads'),
        api('/pending-uploads'),
      ])
      setHostJobs(hostResult.jobs || [])
      setPendingUploads(pendingResult.uploads || [])
    } catch {}
  }, [])

  useEffect(() => {
    const offUploads = uploadManager.subscribe(setUploads)
    const offDone = uploadManager.subscribeDone(() => { loadListRef.current?.(prefixRef.current) })
    setUploads(uploadManager.snapshot())
    loadList('')
    refreshHostJobs()
    const timer = setInterval(refreshHostJobs, 2000)
    return () => {
      offUploads()
      offDone()
      clearInterval(timer)
    }
  }, [loadList, refreshHostJobs])

  useEffect(() => {
    const handler = (event) => {
      if (uploadManager.hasActive()) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [])

  const toggleSelect = useCallback((key) => {
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const entriesForKeys = useCallback((keys) => {
    const entries = []
    for (const key of keys) {
      if (folders.includes(key)) {
        entries.push({ kind: 'folder', key, name: key.slice(prefix.length).replace(/\/$/, '') })
        continue
      }
      const file = files.find((item) => item.key === key)
      if (file) entries.push({ kind: 'file', key: file.key, name: file.name, size: file.size, lastModified: file.lastModified })
    }
    return entries
  }, [files, folders, prefix])

  const selectedEntries = useMemo(() => entriesForKeys([...selected]), [entriesForKeys, selected])
  const menuEntries = useMemo(() => (menu ? entriesForKeys(menu.keys) : []), [entriesForKeys, menu])

  const localHostIds = useMemo(() => new Set(uploads.map((job) => job.hostJobId).filter(Boolean)), [uploads])
  const backgroundJobs = useMemo(() => hostJobs.filter((job) => !localHostIds.has(job.id) && ['staging', 'uploading', 'error'].includes(job.state)), [hostJobs, localHostIds])
  const busyUploadIds = useMemo(() => new Set(hostJobs.map((job) => job.uploadId).filter(Boolean)), [hostJobs])
  const orphanPending = useMemo(() => pendingUploads.filter((upload) => !busyUploadIds.has(upload.uploadId)), [pendingUploads, busyUploadIds])

  const openMenuAt = useCallback((x, y, key) => {
    let keys
    if (key) {
      if (selected.has(key)) keys = [...selected]
      else {
        keys = [key]
        setSelected(new Set([key]))
      }
    } else keys = [...selected]
    setMenu({ x, y, keys })
  }, [selected])

  const handleRowClick = (key) => {
    if (longPressRef.current.suppressClick) {
      longPressRef.current.suppressClick = false
      return
    }
    toggleSelect(key)
  }

  const handleContextMenu = (event, key) => {
    event.preventDefault()
    openMenuAt(event.clientX, event.clientY, key)
  }

  const handleMore = (event, key) => {
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    openMenuAt(rect.left, rect.bottom + 4, key)
  }

  const handleTouchStart = (event, key) => {
    if (event.touches.length !== 1) return
    const touch = event.touches[0]
    longPressRef.current.suppressClick = false
    if (longPressRef.current.timer) clearTimeout(longPressRef.current.timer)
    longPressRef.current.x = touch.clientX
    longPressRef.current.y = touch.clientY
    longPressRef.current.timer = setTimeout(() => {
      longPressRef.current.timer = null
      longPressRef.current.suppressClick = true
      openMenuAt(touch.clientX, touch.clientY, key)
      setTimeout(() => { longPressRef.current.suppressClick = false }, 800)
    }, 520)
  }

  const handleTouchMove = (event) => {
    const info = longPressRef.current
    if (!info.timer || event.touches.length !== 1) return
    const touch = event.touches[0]
    if (Math.abs(touch.clientX - info.x) > 10 || Math.abs(touch.clientY - info.y) > 10) {
      clearTimeout(info.timer)
      info.timer = null
    }
  }

  const handleTouchEnd = () => {
    if (longPressRef.current.timer) {
      clearTimeout(longPressRef.current.timer)
      longPressRef.current.timer = null
    }
  }

  const uploadFiles = useCallback(async (fileList) => {
    const list = Array.from(fileList || [])
    if (!list.length) return
    let pending = []
    try {
      const result = await api('/pending-uploads')
      pending = result.uploads || []
    } catch {}
    for (const file of list) {
      const key = prefixRef.current + file.name
      const exists = filesRef.current.some((item) => item.key === key)
      if (exists && !window.confirm(`${file.name} 已存在，是否覆盖？`)) continue
      const pendingMatch = pending.find((item) => item.key === key)
      let existingUploadId
      if (pendingMatch) {
        if (window.confirm(`发现《${file.name}》的未完成 COS 上传，是否继续？`)) {
          existingUploadId = pendingMatch.uploadId
        }
      }
      uploadManager.enqueue(file, key, { existingUploadId })
    }
  }, [])

  const generateLinks = async (keys) => {
    if (!keys.length) {
      showToast('请先选择文件', 'err')
      return
    }
    setBusy(true)
    try {
      const result = await api('/links', { method: 'POST', body: { keys, expires: Number(expiry), download: false } })
      setLinks(result.links || [])
      setMenu(null)
    } catch (error) {
      showToast(error.message || String(error), 'err')
    } finally {
      setBusy(false)
    }
  }

  const downloadOne = async (key) => {
    setBusy(true)
    try {
      const result = await api('/link', { method: 'POST', body: { key, expires: Number(expiry), download: true } })
      const opened = window.open(result.url, '_blank', 'noopener')
      if (!opened) setLinks([{ key, url: result.url, expiresAt: result.expiresAt }])
      setMenu(null)
    } catch (error) {
      showToast(error.message || String(error), 'err')
    } finally {
      setBusy(false)
    }
  }

  const deleteEntries = async (entries) => {
    if (!entries.length) return
    if (!window.confirm(`确定删除选中的 ${entries.length} 项？文件夹会递归删除，且不可撤销。`)) return
    setBusy(true)
    try {
      for (const entry of entries) {
        await api('/delete', { method: 'POST', body: { key: entry.key, recursive: entry.kind === 'folder' } })
      }
      showToast('已删除', 'ok')
    } catch (error) {
      showToast(error.message || String(error), 'err')
    } finally {
      setMenu(null)
      setBusy(false)
      await loadList(prefixRef.current)
    }
  }

  const switchConnection = () => {
    const activeLocal = uploads.some((job) => ['queued', 'staging', 'uploading', 'paused'].includes(job.status))
    const activeHost = hostJobs.some((job) => ['staging', 'uploading'].includes(job.state))
    if (activeLocal || activeHost) {
      showToast('还有上传任务未完成，请等待完成或取消后再切换连接', 'err')
      return
    }
    onSwitch()
  }

  const startHostJob = async (id) => {
    try {
      await api(`/temp-uploads/${encodeURIComponent(id)}/start`, { method: 'POST' })
      await refreshHostJobs()
    } catch (error) {
      showToast(error.message || String(error), 'err')
    }
  }

  const abortHostJob = async (job) => {
    if (!window.confirm(`取消后台上传 ${job.name}？会删除已经上传的分片。`)) return
    try {
      await api(`/temp-uploads/${encodeURIComponent(job.id)}/abort`, { method: 'POST' })
      await refreshHostJobs()
    } catch (error) {
      showToast(error.message || String(error), 'err')
    }
  }

  const cleanPendingUpload = async (upload) => {
    if (!window.confirm(`清理未完成上传 ${upload.key}？`)) return
    try {
      await api(`/uploads/${encodeURIComponent(upload.uploadId)}/abort`, { method: 'POST', body: { key: upload.key } })
      await refreshHostJobs()
    } catch (error) {
      showToast(error.message || String(error), 'err')
    }
  }

  const openFilePicker = () => fileInputRef.current?.click()

  const openRenameDialog = (entry) => {
    setMenu(null)
    setDialog({ type: 'rename', entry, initial: entry.name })
  }

  const openMoveDialog = (entries) => {
    setMenu(null)
    setDialog({ type: 'move', entries, initial: '' })
  }

  const renderRow = (entry) => {
    const isFolder = entry.kind === 'folder'
    const selectedNow = selected.has(entry.key)
    return (
      <div
        className={`cd-row ${selectedNow ? 'selected' : ''}`}
        key={entry.key}
        onClick={() => handleRowClick(entry.key)}
        onContextMenu={(event) => handleContextMenu(event, entry.key)}
        onTouchStart={(event) => handleTouchStart(event, entry.key)}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <input
          type="checkbox"
          className="cd-check"
          checked={selectedNow}
          onClick={(event) => event.stopPropagation()}
          onChange={() => toggleSelect(entry.key)}
          aria-label={`选择 ${entry.name}`}
        />
        <span className="cd-icon" aria-hidden="true">{isFolder ? '📁' : '📄'}</span>
        {isFolder ? (
          <button
            type="button"
            className="cd-name"
            onClick={(event) => { event.stopPropagation(); loadList(entry.key) }}
            title={entry.name}
          >
            {entry.name}
          </button>
        ) : (
          <span className="cd-name" title={entry.name}>{entry.name}</span>
        )}
        <span className="cd-meta">{isFolder ? '文件夹' : `${formatBytes(entry.size)} · ${formatTime(entry.lastModified)}`}</span>
        <button type="button" className="cd-more" onClick={(event) => handleMore(event, entry.key)} aria-label="更多操作">⋯</button>
      </div>
    )
  }

  const crumbs = prefix.split('/').filter(Boolean)
  const menuLeft = menu ? Math.max(8, Math.min(menu.x, window.innerWidth - 210)) : 0
  const menuTop = menu ? Math.max(8, Math.min(menu.y, window.innerHeight - 310)) : 0
  const hasFilesSelected = selectedEntries.some((entry) => entry.kind === 'file')

  return (
    <div
      className="cd-page"
      data-dsh-plugin="dsh-cos-drive"
      data-dsh-part="cos-drive"
      onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
      onDragLeave={(event) => { if (event.currentTarget === event.target) setDragging(false) }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        if (event.dataTransfer?.files?.length) uploadFiles(event.dataTransfer.files)
      }}
    >
      <div className="cd-top">
        <div className="cd-heading">
          <h1>COS 云盘</h1>
          <div className="cd-subtitle">{status.name ? `${status.name} · ` : ''}{status.bucket} · {status.region}</div>
        </div>
        <div className="cd-top-actions">
          <button type="button" className="cd-button cd-primary" onClick={() => fileInputRef.current?.click()}>上传文件</button>
          <button type="button" className="cd-button" onClick={() => setDialog({ type: 'mkdir', initial: '' })}>新建文件夹</button>
          <button type="button" className="cd-button" onClick={() => loadList(prefixRef.current)}>刷新</button>
          <button type="button" className="cd-button" onClick={switchConnection}>切换连接</button>
        </div>
      </div>

      <div className="cd-toolbar">
        <div className="cd-crumbs">
          <button type="button" onClick={() => loadList('')} disabled={!prefix}>全部</button>
          {crumbs.map((part, index) => {
            const target = crumbs.slice(0, index + 1).join('/') + '/'
            return (
              <React.Fragment key={target}>
                <span>/</span>
                <button type="button" onClick={() => loadList(target)} disabled={target === prefix}>{part}</button>
              </React.Fragment>
            )
          })}
        </div>
        <div className="cd-toolbar-right">
          {selected.size > 0 ? <span className="cd-selected-count">已选 {selected.size} 项</span> : null}
          {selected.size > 0 ? <button type="button" className="cd-button cd-small" disabled={busy || !hasFilesSelected} onClick={() => generateLinks(selectedEntries.filter((entry) => entry.kind === 'file').map((entry) => entry.key))}>生成下载链接</button> : null}
          {selected.size > 0 ? <button type="button" className="cd-button cd-small" disabled={busy} onClick={() => openMoveDialog(selectedEntries)}>移动</button> : null}
          {selected.size > 0 ? <button type="button" className="cd-button cd-small cd-danger" disabled={busy} onClick={() => deleteEntries(selectedEntries)}>删除</button> : null}
          {selected.size > 0 ? <button type="button" className="cd-button cd-small" onClick={() => setSelected(new Set())}>取消选择</button> : null}
          <label className="cd-expiry">
            链接有效期
            <select value={expiry} onChange={(event) => setExpiry(event.target.value)}>
              <option value="3600">1 小时</option>
              <option value="86400">1 天</option>
              <option value="604800">7 天</option>
              <option value="2592000">30 天</option>
              {!['3600', '86400', '604800', '2592000'].includes(expiry) ? <option value={expiry}>{Math.round(Number(expiry) / 3600)} 小时</option> : null}
            </select>
          </label>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={(event) => {
          const list = Array.from(event.target.files || [])
          event.target.value = ''
          uploadFiles(list)
        }}
      />

      <div className="cd-content">
        <BackgroundUploads jobs={backgroundJobs} pending={orphanPending} onPickFile={openFilePicker} onStart={startHostJob} onAbort={abortHostJob} onClean={cleanPendingUpload} />
        <UploadQueue jobs={uploads} onOpenLink={setLinks} />
        <div className="cd-list">
          {loadingList ? <div className="cd-empty">正在读取桶内文件…</div> : null}
          {!loadingList && folders.length === 0 && files.length === 0 ? (
            <div className="cd-empty">这个文件夹是空的。可以点“上传文件”，或把文件拖到这里。</div>
          ) : null}
          {!loadingList ? folders.map((folder) => renderRow({ kind: 'folder', key: folder, name: folder.slice(prefix.length).replace(/\/$/, '') })) : null}
          {!loadingList ? files.map((file) => renderRow({ kind: 'file', key: file.key, name: file.name, size: file.size, lastModified: file.lastModified })) : null}
        </div>
      </div>

      {dragging ? <div className="cd-drop-hint">松开上传到当前文件夹</div> : null}
      {toast ? <div className={`cd-toast ${toast.kind}`}>{toast.text}</div> : null}

      {menu ? createPortal(
        <div className="cd-menu-layer" onPointerDown={() => setMenu(null)}>
          <div className="cd-menu" style={{ left: menuLeft, top: menuTop }} onPointerDown={(event) => event.stopPropagation()}>
            <button
              type="button"
              disabled={!menuEntries.some((entry) => entry.kind === 'file')}
              onClick={() => generateLinks(menuEntries.filter((entry) => entry.kind === 'file').map((entry) => entry.key))}
            >
              生成下载链接
            </button>
            <button
              type="button"
              disabled={menuEntries.length !== 1 || menuEntries[0]?.kind !== 'file'}
              onClick={() => downloadOne(menuEntries[0].key)}
            >
              下载
            </button>
            <button
              type="button"
              disabled={menuEntries.length !== 1}
              onClick={() => openRenameDialog(menuEntries[0])}
            >
              重命名
            </button>
            <button type="button" disabled={!menuEntries.length} onClick={() => openMoveDialog(menuEntries)}>移动到…</button>
            <button type="button" disabled={!menuEntries.length} onClick={() => deleteEntries(menuEntries)}>删除</button>
            <div className="cd-menu-sep" />
            <button type="button" onClick={() => { setMenu(null); fileInputRef.current?.click() }}>上传文件</button>
            <button type="button" onClick={() => { setMenu(null); setDialog({ type: 'mkdir', initial: '' }) }}>新建文件夹</button>
            <button type="button" onClick={() => { setMenu(null); loadList(prefixRef.current) }}>刷新</button>
          </div>
        </div>,
        document.body,
      ) : null}

      {dialog?.type === 'rename' ? (
        <TextDialog
          title="重命名 / 移动"
          label="新名称（输入带 / 的路径可同时移动）"
          initialValue={dialog.initial}
          placeholder="输入新名称"
          confirmLabel="保存"
          onClose={() => setDialog(null)}
          onConfirm={async (value) => {
            const raw = value.trim()
            if (!raw) throw new Error('名称不能为空')
            const entry = dialog.entry
            let target
            if (entry.kind === 'folder') {
              target = raw.includes('/') ? raw : prefixRef.current + raw
              if (!target.endsWith('/')) target += '/'
            } else {
              target = raw.includes('/') ? raw : prefixRef.current + raw
            }
            if (target !== entry.key) {
              await api('/rename', { method: 'POST', body: { from: entry.key, to: target } })
              await loadList(prefixRef.current)
              showToast('已保存', 'ok')
            }
            setMenu(null)
          }}
        />
      ) : null}

      {dialog?.type === 'mkdir' ? (
        <TextDialog
          title="新建文件夹"
          label="文件夹名称（可包含 /）"
          initialValue={dialog.initial}
          placeholder="例如：视频"
          confirmLabel="创建"
          onClose={() => setDialog(null)}
          onConfirm={async (value) => {
            const clean = value.trim().replace(/^\/+|\/+$/g, '')
            if (!clean) throw new Error('名称不能为空')
            await api('/mkdir', { method: 'POST', body: { prefix: prefixRef.current + clean + '/' } })
            await loadList(prefixRef.current)
            showToast('文件夹已创建', 'ok')
          }}
        />
      ) : null}

      {dialog?.type === 'move' ? (
        <TextDialog
          title="移动到"
          label="目标文件夹（如 archive/；留空表示根目录）"
          initialValue={dialog.initial}
          placeholder="例如：archive/"
          confirmLabel="移动"
          onClose={() => setDialog(null)}
          onConfirm={async (value) => {
            let destination = value.trim().replace(/^\/+/, '')
            if (destination && !destination.endsWith('/')) destination += '/'
            try {
              for (const entry of dialog.entries) {
                const target = destination + entry.name + (entry.kind === 'folder' ? '/' : '')
                if (target === entry.key) continue
                await api('/rename', { method: 'POST', body: { from: entry.key, to: target } })
              }
              showToast('已移动', 'ok')
            } finally {
              await loadList(prefixRef.current)
            }
          }}
        />
      ) : null}

      {links ? <LinksDialog links={links} onClose={() => setLinks(null)} /> : null}
    </div>
  )
}

function CosDriveApp() {
  const [status, setStatus] = useState(null)
  const [phase, setPhase] = useState('loading')
  const [error, setError] = useState('')

  const loadStatus = useCallback(async () => {
    setPhase('loading')
    setError('')
    try {
      const next = await api('/status')
      setStatus(next)
      setPhase(next.configured ? 'drive' : 'login')
    } catch (loadError) {
      setError(loadError.message || String(loadError))
      setPhase('error')
    }
  }, [])

  useEffect(() => { loadStatus() }, [loadStatus])

  if (phase === 'loading') {
    return <div className="cd-login"><div className="cd-empty">正在读取 COS 配置…</div></div>
  }
  if (phase === 'error') {
    return (
      <div className="cd-login">
        <div className="cd-login-card">
          <h1>无法连接 COS 插件</h1>
          <p className="cd-message err">{error}</p>
          <div className="cd-form-actions">
            <button type="button" className="cd-button cd-primary" onClick={loadStatus}>重试</button>
          </div>
        </div>
      </div>
    )
  }
  if (phase === 'login') {
    return (
      <ConnectionScreen
        status={status}
        onConnected={(next) => { setStatus(next); setPhase('drive') }}
        onCancel={status?.configured ? () => setPhase('drive') : undefined}
      />
    )
  }
  return <DriveScreen status={status} onSwitch={() => setPhase('login')} />
}

export function apply(ctx) {
  ctx.slots.inject('main', () => ctx.slots.inject('sidebar.panellist', () => {
    const main = ctx.slots.register({ name: 'main', key: PANEL_ID, inject: () => ({}) }, CosDriveApp)
    const panel = ctx.slots.register({
      name: 'sidebar.panellist',
      id: PANEL_ID,
      order: 32,
      label: () => 'COS 云盘',
    }, DriveIcon)
    return () => {
      panel()
      main()
    }
  }))
}
