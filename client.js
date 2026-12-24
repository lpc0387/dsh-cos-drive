window.__ModuleLoader__.load({id:'dsh-cos-drive',factory:function(require){var module={exports:{}};var exports=module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(client_exports);
var import_react = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");
var API_BASE = "/dsh-cos-drive/api";
var PANEL_ID = "cos-drive";
var STYLE_ID = "dsh-cos-drive/styles";
var name = "dsh-cos-drive";
var inject = ["slots"];
var CSS = `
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
`;
function ensureStyles() {
  if (typeof document === "undefined") return;
  if (document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`)) return;
  const style = document.createElement("style");
  style.dataset.plugin = "dsh-cos-drive";
  style.dataset.pluginCss = STYLE_ID;
  style.textContent = CSS;
  document.head.append(style);
}
if (typeof document !== "undefined") ensureStyles();
async function api(path, { method = "GET", body, headers = {}, signal } = {}) {
  const init = { method, headers: { ...headers }, signal };
  if (body !== void 0) {
    init.headers["content-type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const response = await fetch(API_BASE + path, init);
  let data = null;
  try {
    data = await response.json();
  } catch {
  }
  if (!response.ok) {
    const message = data && (data.error || data.message);
    throw new Error(message || `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  }
  return data;
}
function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
function formatSpeed(bytesPerSecond) {
  const n = Number(bytesPerSecond) || 0;
  if (n < 1024) return `${n} B/s`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB/s`;
  return `${(n / 1024 / 1024).toFixed(1)} MB/s`;
}
function formatTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function basename(key) {
  return String(key).split("/").filter(Boolean).pop() || String(key);
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.focus();
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
var UploadManager = class {
  constructor() {
    this.jobs = /* @__PURE__ */ new Map();
    this.queue = [];
    this.running = false;
    this.counter = 0;
    this.listeners = /* @__PURE__ */ new Set();
    this.doneListeners = /* @__PURE__ */ new Set();
    this.stopped = false;
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  subscribeDone(listener) {
    this.doneListeners.add(listener);
    return () => this.doneListeners.delete(listener);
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
      createdAt: job.createdAt
    })).sort((left, right) => left.createdAt - right.createdAt);
  }
  emit() {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch {
      }
    }
  }
  finished() {
    for (const listener of this.doneListeners) {
      try {
        listener();
      } catch {
      }
    }
  }
  hasActive() {
    return [...this.jobs.values()].some((job) => ["queued", "staging", "paused"].includes(job.status) && job.stagedBytes < job.size);
  }
  enqueue(file, key, options = {}) {
    const id = `${Date.now()}-${++this.counter}`;
    const job = {
      id,
      file,
      name: file.name,
      size: file.size,
      key,
      existingUploadId: options.existingUploadId || "",
      hostJobId: "",
      status: "queued",
      progress: 0,
      speed: 0,
      error: "",
      url: "",
      expiresAt: "",
      stagedBytes: 0,
      partCount: 0,
      paused: false,
      abortController: null,
      contentType: file.type || "application/octet-stream",
      createdAt: Date.now()
    };
    this.jobs.set(id, job);
    this.queue.push(id);
    this.emit();
    this.pump();
  }
  pump() {
    if (this.running) return;
    const id = this.queue.shift();
    if (!id) return;
    const job = this.jobs.get(id);
    if (!job) {
      this.pump();
      return;
    }
    this.running = true;
    this.run(job).catch((error) => {
      const current = this.jobs.get(id);
      if (!current) return;
      current.status = "error";
      current.error = error?.message || String(error);
      this.emit();
    }).finally(() => {
      this.running = false;
      this.emit();
      this.pump();
    });
  }
  async run(job) {
    if (this.stopped) return;
    if (job.paused) {
      job.status = "paused";
      this.emit();
      return;
    }
    job.status = "staging";
    job.error = "";
    this.emit();
    try {
      if (!job.hostJobId) {
        const created = await api("/temp-uploads", {
          method: "POST",
          body: {
            key: job.key,
            name: job.name,
            size: job.size,
            contentType: job.contentType,
            existingUploadId: job.existingUploadId || void 0
          }
        });
        const host = created.job;
        job.hostJobId = host.id;
        job.stagedBytes = Number(host.stagedBytes) || 0;
        job.partCount = host.partCount || 0;
        job.progress = host.progress || 0;
        job.speed = host.speed || 0;
        if (host.state === "done") {
          job.status = "done";
          job.progress = 100;
          job.url = host.linkUrl;
          job.expiresAt = host.linkExpiresAt;
          this.emit();
          this.finished();
          return;
        }
        if (host.state === "uploading") {
          job.status = "uploading";
          job.progress = host.progress || 50;
          job.speed = host.speed || 0;
          this.emit();
          await this.poll(job);
          return;
        }
      }
      while (job.stagedBytes < job.size) {
        if (this.stopped) return;
        if (job.paused) {
          job.status = "paused";
          this.emit();
          return;
        }
        const end = Math.min(job.size, job.stagedBytes + 8 * 1024 * 1024);
        const blob = job.file.slice(job.stagedBytes, end);
        let lastError = null;
        for (let attempt = 1; attempt <= 3; attempt += 1) {
          if (job.paused) {
            job.status = "paused";
            this.emit();
            return;
          }
          const controller = new AbortController();
          job.abortController = controller;
          try {
            const response = await fetch(
              `${API_BASE}/temp-uploads/${encodeURIComponent(job.hostJobId)}/chunk?offset=${job.stagedBytes}`,
              { method: "PUT", body: blob, headers: { "content-type": "application/octet-stream" }, signal: controller.signal }
            );
            let data = null;
            try {
              data = await response.json();
            } catch {
            }
            if (!response.ok) throw new Error(data && (data.error || data.message) || `\u6682\u5B58\u5206\u5757\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
            const updated = data.job || {};
            job.stagedBytes = Number(updated.stagedBytes ?? end);
            job.progress = updated.progress ?? Math.min(50, Math.floor(job.stagedBytes / job.size * 50));
            job.status = "staging";
            lastError = null;
            this.emit();
            break;
          } catch (error) {
            if (job.paused || this.stopped || error?.name === "AbortError") {
              job.status = job.paused ? "paused" : "error";
              if (job.status === "paused") this.emit();
              return;
            }
            lastError = error;
            if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 700 * attempt));
          } finally {
            if (job.abortController === controller) job.abortController = null;
          }
        }
        if (lastError) {
          job.status = "error";
          job.error = lastError.message || String(lastError);
          this.emit();
          return;
        }
      }
      const started = await api(`/temp-uploads/${encodeURIComponent(job.hostJobId)}/start`, { method: "POST" });
      job.status = "uploading";
      job.progress = started.job?.progress || Math.max(job.progress, 50);
      this.emit();
      await this.poll(job);
    } catch (error) {
      job.status = "error";
      job.error = error?.message || String(error);
      this.emit();
    }
  }
  async poll(job) {
    while (!this.stopped && job.hostJobId) {
      await new Promise((resolve) => setTimeout(resolve, 1e3));
      if (this.stopped) return;
      const result = await api(`/temp-uploads/${encodeURIComponent(job.hostJobId)}`);
      const host = result.job;
      if (!host) {
        job.status = "error";
        job.error = "\u540E\u53F0\u4E0A\u4F20\u4EFB\u52A1\u5DF2\u4E0D\u5B58\u5728";
        this.emit();
        return;
      }
      job.stagedBytes = host.stagedBytes ?? job.stagedBytes;
      job.progress = host.progress ?? job.progress;
      job.speed = host.speed || 0;
      job.partCount = host.partCount || job.partCount;
      if (host.state === "done") {
        job.status = "done";
        job.progress = 100;
        job.speed = 0;
        job.url = host.linkUrl;
        job.expiresAt = host.linkExpiresAt;
        this.emit();
        this.finished();
        return;
      }
      if (host.state === "error") {
        job.status = "error";
        job.speed = 0;
        job.error = host.error || "\u540E\u53F0\u4E0A\u4F20\u5931\u8D25";
        this.emit();
        return;
      }
      if (host.state === "staging") {
        job.status = "staging";
        this.emit();
        return;
      }
      job.status = "uploading";
      this.emit();
    }
  }
  pause(id) {
    const job = this.jobs.get(id);
    if (!job || job.status === "uploading" || job.status === "done") return;
    job.paused = true;
    job.status = "paused";
    job.abortController?.abort();
    job.abortController = null;
    this.emit();
  }
  resume(id) {
    const job = this.jobs.get(id);
    if (!job || job.status === "done" || job.status === "uploading") return;
    job.paused = false;
    job.error = "";
    job.status = "queued";
    if (!this.queue.includes(id)) this.queue.push(id);
    this.emit();
    this.pump();
  }
  retry(id) {
    this.resume(id);
  }
  cancel(id) {
    const job = this.jobs.get(id);
    if (!job) return;
    job.paused = true;
    job.abortController?.abort();
    job.abortController = null;
    if (job.hostJobId) {
      api(`/temp-uploads/${encodeURIComponent(job.hostJobId)}/abort`, { method: "POST" }).catch(() => {
      });
    }
    this.jobs.delete(id);
    this.emit();
  }
  clearFinished() {
    for (const [id, job] of [...this.jobs.entries()]) {
      if (job.status === "done" || job.status === "error") this.jobs.delete(id);
    }
    this.emit();
  }
};
var uploadManager = new UploadManager();
function DriveIcon({ size = 16 }) {
  return /* @__PURE__ */ import_react.default.createElement(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
    /* @__PURE__ */ import_react.default.createElement("path", { d: "M7 18h10a4 4 0 0 0 .64-7.95A6 6 0 0 0 6.2 9.4 4.5 4.5 0 0 0 7 18Z" }),
    /* @__PURE__ */ import_react.default.createElement("path", { d: "M12 12.2v5" }),
    /* @__PURE__ */ import_react.default.createElement("path", { d: "m9.7 14.4 2.3-2.2 2.3 2.2" })
  );
}
function Modal({ children, onClose }) {
  (0, import_react.useEffect)(() => {
    if (!onClose) return void 0;
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ import_react.default.createElement(
      "div",
      {
        className: "cd-overlay",
        onPointerDown: (event) => {
          if (event.target === event.currentTarget && onClose) onClose();
        }
      },
      /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-modal", onPointerDown: (event) => event.stopPropagation() }, children)
    ),
    document.body
  );
}
function LinksDialog({ links, onClose }) {
  const [copied, setCopied] = (0, import_react.useState)("");
  const copy = async (text, marker) => {
    const ok = await copyText(text);
    setCopied(ok ? marker : "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9");
    setTimeout(() => setCopied(""), 1800);
  };
  const all = links.map((item) => `${basename(item.key)}
${item.url}`).join("\n\n");
  return /* @__PURE__ */ import_react.default.createElement(Modal, { onClose }, /* @__PURE__ */ import_react.default.createElement("h2", null, "\u4E0B\u8F7D\u94FE\u63A5"), /* @__PURE__ */ import_react.default.createElement("p", { className: "cd-muted" }, "\u94FE\u63A5\u5728\u6709\u6548\u671F\u5185\u53EF\u4F9B\u4EFB\u4F55\u6301\u6709\u8005\u8BFB\u53D6\uFF1B\u53EA\u53D1\u7ED9\u9700\u8981\u7684\u4EBA\u3002"), links.map((item) => /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-link-row", key: item.key }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-link-name" }, basename(item.key)), /* @__PURE__ */ import_react.default.createElement("textarea", { className: "cd-link-url", rows: "3", readOnly: true, value: item.url, onFocus: (event) => event.currentTarget.select() }), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-actions", style: { marginTop: 6 } }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => copy(item.url, item.key) }, "\u590D\u5236"), /* @__PURE__ */ import_react.default.createElement("a", { className: "cd-button cd-small", href: item.url, target: "_blank", rel: "noreferrer", style: { textDecoration: "none" } }, "\u6253\u5F00"), item.expiresAt ? /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-hint-line" }, "\u6709\u6548\u671F\u81F3 ", formatTime(item.expiresAt)) : null))), copied ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-message ok" }, copied === "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9" ? copied : "\u5DF2\u590D\u5236") : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-form-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-primary", onClick: () => copy(all, "all") }, "\u590D\u5236\u5168\u90E8"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: onClose }, "\u5173\u95ED")));
}
function TextDialog({ title, label, initialValue = "", placeholder = "", confirmLabel = "\u4FDD\u5B58", onConfirm, onClose }) {
  const [value, setValue] = (0, import_react.useState)(initialValue);
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [error, setError] = (0, import_react.useState)("");
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm(value);
      onClose();
    } catch (submitError) {
      setError(submitError?.message || String(submitError));
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ import_react.default.createElement(Modal, { onClose: busy ? void 0 : onClose }, /* @__PURE__ */ import_react.default.createElement("h2", null, title), /* @__PURE__ */ import_react.default.createElement("form", { onSubmit: submit }, /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, label, /* @__PURE__ */ import_react.default.createElement(
    "input",
    {
      autoFocus: true,
      value,
      onChange: (event) => setValue(event.target.value),
      placeholder,
      spellCheck: false,
      autoComplete: "off",
      disabled: busy
    }
  )), error ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-message err" }, error) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-form-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "submit", className: "cd-button cd-primary", disabled: busy || !value.trim() }, busy ? "\u5904\u7406\u4E2D\u2026" : confirmLabel), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: onClose, disabled: busy }, "\u53D6\u6D88"))));
}
function ConnectionScreen({ status, onConnected, onCancel }) {
  const initialExpiry = String(status?.linkExpirySeconds || 604800);
  const [form, setForm] = (0, import_react.useState)({
    name: status?.name || "",
    secretId: "",
    secretKey: "",
    bucket: status?.bucket || "",
    region: status?.region || "",
    domain: status?.domain || "",
    linkExpirySeconds: initialExpiry
  });
  const [busy, setBusy] = (0, import_react.useState)("");
  const [message, setMessage] = (0, import_react.useState)(null);
  const expiryValues = (0, import_react.useMemo)(() => {
    const values = ["3600", "86400", "604800", "2592000"];
    if (!values.includes(initialExpiry)) values.push(initialExpiry);
    return values;
  }, [initialExpiry]);
  const expiryLabel = (value) => {
    if (value === "3600") return "1 \u5C0F\u65F6";
    if (value === "86400") return "1 \u5929";
    if (value === "604800") return "7 \u5929";
    if (value === "2592000") return "30 \u5929";
    return `${Math.round(Number(value) / 3600)} \u5C0F\u65F6`;
  };
  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  const payload = () => {
    const body = {
      name: form.name.trim(),
      bucket: form.bucket.trim(),
      region: form.region.trim(),
      domain: form.domain.trim(),
      linkExpirySeconds: Number(form.linkExpirySeconds)
    };
    if (form.secretId.trim()) body.secretId = form.secretId.trim();
    if (form.secretKey.trim()) body.secretKey = form.secretKey.trim();
    return body;
  };
  const test = async () => {
    if (busy) return;
    setBusy("test");
    setMessage(null);
    try {
      const result = await api("/test", { method: "POST", body: payload() });
      setMessage({ kind: "ok", text: `\u8FDE\u63A5\u6210\u529F\uFF1A${result.bucket}\uFF08${result.region}\uFF09` });
    } catch (error) {
      setMessage({ kind: "err", text: error.message || String(error) });
    } finally {
      setBusy("");
    }
  };
  const save = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy("save");
    setMessage(null);
    try {
      const result = await api("/config", { method: "POST", body: payload() });
      onConnected(result);
    } catch (error) {
      setMessage({ kind: "err", text: error.message || String(error) });
    } finally {
      setBusy("");
    }
  };
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-login" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-login-card" }, /* @__PURE__ */ import_react.default.createElement("h1", null, "\u8FDE\u63A5 COS \u4E91\u76D8"), /* @__PURE__ */ import_react.default.createElement("p", { className: "cd-muted" }, "\u5148\u9A8C\u8BC1\u5E76\u4FDD\u5B58\u8FDE\u63A5\uFF0C\u6210\u529F\u540E\u8FDB\u5165\u6876\u7BA1\u7406\u3002\u5BC6\u94A5\u53EA\u4FDD\u5B58\u5728\u8FD9\u53F0\u8BBE\u5907\uFF0C\u4FDD\u5B58\u524D\u4F1A\u5148\u8BBF\u95EE\u4E00\u6B21 COS\u3002"), status?.configured ? /* @__PURE__ */ import_react.default.createElement("p", { className: "cd-muted" }, "\u5F53\u524D\u5DF2\u4FDD\u5B58\u8FDE\u63A5\uFF1A", status.name ? `${status.name} \xB7 ` : "", status.bucket, "\uFF08", status.region, "\uFF09\u3002SecretId / SecretKey \u7559\u7A7A\u8868\u793A\u4FDD\u6301\u4E0D\u53D8\u3002") : null, /* @__PURE__ */ import_react.default.createElement("form", { onSubmit: save }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-fields" }, /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "\u8FDE\u63A5\u540D\u79F0\uFF08\u53EF\u9009\uFF09", /* @__PURE__ */ import_react.default.createElement("input", { value: form.name, onChange: update("name"), placeholder: "\u4F8B\u5982\uFF1A\u6211\u7684\u89C6\u9891\u6876", spellCheck: false, autoComplete: "off" })), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-muted" }, "\u670D\u52A1\u5546\uFF1A\u817E\u8BAF\u4E91 COS\uFF08\u5F53\u524D\u652F\u6301\u901A\u7528\u5B58\u50A8\u6876\uFF09\u3002\u8BF7\u9009\u62E9\u79C1\u6709\u8BFB\u5199\u3001\u6807\u51C6\u5B58\u50A8\u3002"), /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "SecretId", /* @__PURE__ */ import_react.default.createElement(
    "input",
    {
      value: form.secretId,
      onChange: update("secretId"),
      placeholder: status?.hasSecretId ? `\u5DF2\u4FDD\u5B58 ${status.secretIdHint || ""}\uFF0C\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8` : "AKID\u2026",
      spellCheck: false,
      autoComplete: "off",
      required: !status?.hasSecretId
    }
  )), /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "SecretKey", /* @__PURE__ */ import_react.default.createElement(
    "input",
    {
      type: "password",
      value: form.secretKey,
      onChange: update("secretKey"),
      placeholder: status?.hasSecretKey ? "\u5DF2\u4FDD\u5B58\uFF0C\u7559\u7A7A\u4FDD\u6301\u4E0D\u53D8" : "\u8F93\u5165 SecretKey",
      spellCheck: false,
      autoComplete: "new-password",
      required: !status?.hasSecretKey
    }
  )), /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "\u5B58\u50A8\u6876\uFF08\u5FC5\u987B\u5E26 APPID\uFF09", /* @__PURE__ */ import_react.default.createElement("input", { value: form.bucket, onChange: update("bucket"), placeholder: "example-1250000000", spellCheck: false, autoComplete: "off", required: true }), /* @__PURE__ */ import_react.default.createElement("small", null, "\u53EA\u652F\u6301\u901A\u7528\u5B58\u50A8\u6876\uFF1B\u5411\u91CF\u5B58\u50A8\u6876\u548C\u667A\u80FD\u4F53\u5B58\u50A8\u6876\u4E0D\u9002\u7528\u4E8E\u89C6\u9891/\u666E\u901A\u6587\u4EF6\u3002")), /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "\u5730\u57DF", /* @__PURE__ */ import_react.default.createElement("input", { value: form.region, onChange: update("region"), placeholder: "ap-guangzhou", spellCheck: false, autoComplete: "off", required: true })), /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "\u81EA\u5B9A\u4E49\u57DF\u540D\uFF08\u53EF\u9009\uFF09", /* @__PURE__ */ import_react.default.createElement("input", { value: form.domain, onChange: update("domain"), placeholder: "cdn.example.com", spellCheck: false, autoComplete: "off" })), /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-field" }, "\u9ED8\u8BA4\u94FE\u63A5\u6709\u6548\u671F", /* @__PURE__ */ import_react.default.createElement("select", { value: form.linkExpirySeconds, onChange: update("linkExpirySeconds") }, expiryValues.map((value) => /* @__PURE__ */ import_react.default.createElement("option", { key: value, value }, expiryLabel(value)))))), message ? /* @__PURE__ */ import_react.default.createElement("div", { className: `cd-message ${message.kind}` }, message.text) : null, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-form-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "submit", className: "cd-button cd-primary", disabled: Boolean(busy) }, busy === "save" ? "\u9A8C\u8BC1\u5E76\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u5E76\u8FDB\u5165"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: test, disabled: Boolean(busy) }, busy === "test" ? "\u6D4B\u8BD5\u4E2D\u2026" : "\u6D4B\u8BD5\u8FDE\u63A5"), onCancel ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: onCancel, disabled: Boolean(busy) }, "\u8FD4\u56DE\u4E91\u76D8") : null))));
}
function UploadQueue({ jobs, onOpenLink }) {
  if (!jobs.length) return null;
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-uploads" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-uploads-head" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u4E0A\u4F20\u961F\u5217"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => uploadManager.clearFinished() }, "\u6E05\u9664\u5DF2\u5B8C\u6210")), jobs.map((job) => {
    const stateLabel = job.status === "uploading" ? "\u540E\u53F0\u4E0A\u4F20\u4E2D" + (job.speed > 0 ? " \xB7 " + formatSpeed(job.speed) : "") : job.status === "staging" ? "\u6682\u5B58\u4E2D" : job.status === "queued" ? "\u7B49\u5F85\u4E2D" : job.status === "paused" ? "\u5DF2\u6682\u505C" : job.status === "done" ? "\u5B8C\u6210" : job.status === "error" ? "\u5931\u8D25" : job.status;
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-row", key: job.id }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-head" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-upload-name", title: job.name }, job.name), /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-upload-state" }, stateLabel, " \xB7 ", job.progress, "%")), /* @__PURE__ */ import_react.default.createElement("div", { className: `cd-progress ${job.status === "done" ? "done" : ""} ${job.status === "error" ? "error" : ""}` }, /* @__PURE__ */ import_react.default.createElement("span", { style: { width: `${job.progress}%` } })), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-actions" }, job.status === "staging" || job.status === "queued" ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => uploadManager.pause(job.id) }, "\u6682\u505C") : null, job.status === "paused" ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => uploadManager.resume(job.id) }, "\u7EE7\u7EED") : null, job.status === "error" ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => uploadManager.retry(job.id) }, "\u91CD\u8BD5") : null, job.status === "done" && job.url ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => onOpenLink([{ key: job.key, url: job.url, expiresAt: job.expiresAt }]) }, "\u94FE\u63A5") : null, job.status !== "done" ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small cd-danger", onClick: () => uploadManager.cancel(job.id) }, "\u53D6\u6D88") : null), job.error ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-error" }, job.error) : null);
  }));
}
function BackgroundUploads({ jobs, pending, onPickFile, onStart, onAbort, onClean }) {
  if (!jobs.length && !pending.length) return null;
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-uploads" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-uploads-head" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u5F85\u7EED\u4F20 / \u540E\u53F0\u4E0A\u4F20")), jobs.map((job) => {
    const stateLabel = job.state === "uploading" ? "\u540E\u53F0\u4E0A\u4F20\u4E2D" + (job.speed > 0 ? " \xB7 " + formatSpeed(job.speed) : "") : job.state === "staging" ? "\u7B49\u5F85\u6587\u4EF6 / \u6682\u5B58\u4E2D" : job.state === "error" ? "\u5931\u8D25" : job.state;
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-row", key: job.id }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-head" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-upload-name", title: job.name }, job.name), /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-upload-state" }, stateLabel, " \xB7 ", job.progress, "%")), /* @__PURE__ */ import_react.default.createElement("div", { className: `cd-progress ${job.state === "error" ? "error" : ""}` }, /* @__PURE__ */ import_react.default.createElement("span", { style: { width: `${job.progress}%` } })), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-actions" }, job.state === "staging" && job.stagedBytes < job.size ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: onPickFile }, "\u9009\u62E9\u540C\u540D\u6587\u4EF6\u7EE7\u7EED") : null, job.state === "staging" && job.stagedBytes >= job.size ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small cd-primary", onClick: () => onStart(job.id) }, "\u5F00\u59CB\u4E0A\u4F20") : null, job.state === "error" && job.stagedBytes >= job.size ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => onStart(job.id) }, "\u91CD\u8BD5") : null, job.state === "error" && job.stagedBytes < job.size ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: onPickFile }, "\u9009\u62E9\u540C\u540D\u6587\u4EF6\u7EE7\u7EED") : null, job.state === "uploading" ? /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-hint-line" }, "\u9875\u9762\u5173\u95ED\u540E\u4ECD\u7531 DSH \u540E\u53F0\u4E0A\u4F20") : null, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small cd-danger", onClick: () => onAbort(job) }, "\u53D6\u6D88")), job.error ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-error" }, job.error) : null);
  }), pending.map((upload) => /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-row", key: upload.uploadId }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-head" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-upload-name", title: upload.key }, upload.key), /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-upload-state" }, "COS \u672A\u5B8C\u6210")), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-upload-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: onPickFile }, "\u9009\u62E9\u540C\u540D\u6587\u4EF6\u7EE7\u7EED"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small cd-danger", onClick: () => onClean(upload) }, "\u6E05\u7406")))), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-hint-line" }, "\u5207\u6362 DSH \u9762\u677F\u4E0D\u4F1A\u4E2D\u65AD\u540E\u53F0\u4E0A\u4F20\uFF1B\u82E5\u505C\u5728\u6682\u5B58\u9636\u6BB5\uFF0C\u91CD\u65B0\u9009\u62E9\u540C\u540D\u6587\u4EF6\u5373\u53EF\u7EE7\u7EED\u3002"));
}
function DriveScreen({ status, onSwitch }) {
  const [prefix, setPrefix] = (0, import_react.useState)("");
  const [folders, setFolders] = (0, import_react.useState)([]);
  const [files, setFiles] = (0, import_react.useState)([]);
  const [loadingList, setLoadingList] = (0, import_react.useState)(true);
  const [selected, setSelected] = (0, import_react.useState)(() => /* @__PURE__ */ new Set());
  const [menu, setMenu] = (0, import_react.useState)(null);
  const [dialog, setDialog] = (0, import_react.useState)(null);
  const [links, setLinks] = (0, import_react.useState)(null);
  const [uploads, setUploads] = (0, import_react.useState)([]);
  const [hostJobs, setHostJobs] = (0, import_react.useState)([]);
  const [pendingUploads, setPendingUploads] = (0, import_react.useState)([]);
  const [expiry, setExpiry] = (0, import_react.useState)(String(status.linkExpirySeconds || 604800));
  const [toast, setToast] = (0, import_react.useState)(null);
  const [dragging, setDragging] = (0, import_react.useState)(false);
  const [busy, setBusy] = (0, import_react.useState)(false);
  const fileInputRef = (0, import_react.useRef)(null);
  const prefixRef = (0, import_react.useRef)("");
  const filesRef = (0, import_react.useRef)([]);
  const loadListRef = (0, import_react.useRef)(null);
  const longPressRef = (0, import_react.useRef)({ timer: null, x: 0, y: 0, suppressClick: false });
  const showToast = (0, import_react.useCallback)((text, kind = "") => {
    setToast({ text, kind, id: Date.now() });
  }, []);
  (0, import_react.useEffect)(() => {
    if (!toast) return void 0;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  const loadList = (0, import_react.useCallback)(async (nextPrefix = "") => {
    setLoadingList(true);
    try {
      const result = await api(`/list?prefix=${encodeURIComponent(nextPrefix || "")}`);
      const actualPrefix = result.prefix || "";
      prefixRef.current = actualPrefix;
      filesRef.current = result.files || [];
      setPrefix(actualPrefix);
      setFolders(result.folders || []);
      setFiles(result.files || []);
      setSelected(/* @__PURE__ */ new Set());
      setMenu(null);
    } catch (error) {
      showToast(error.message || String(error), "err");
    } finally {
      setLoadingList(false);
    }
  }, [showToast]);
  loadListRef.current = loadList;
  const refreshHostJobs = (0, import_react.useCallback)(async () => {
    try {
      const [hostResult, pendingResult] = await Promise.all([
        api("/temp-uploads"),
        api("/pending-uploads")
      ]);
      setHostJobs(hostResult.jobs || []);
      setPendingUploads(pendingResult.uploads || []);
    } catch {
    }
  }, []);
  (0, import_react.useEffect)(() => {
    const offUploads = uploadManager.subscribe(setUploads);
    const offDone = uploadManager.subscribeDone(() => {
      loadListRef.current?.(prefixRef.current);
    });
    setUploads(uploadManager.snapshot());
    loadList("");
    refreshHostJobs();
    const timer = setInterval(refreshHostJobs, 2e3);
    return () => {
      offUploads();
      offDone();
      clearInterval(timer);
    };
  }, [loadList, refreshHostJobs]);
  (0, import_react.useEffect)(() => {
    const handler = (event) => {
      if (uploadManager.hasActive()) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);
  const toggleSelect = (0, import_react.useCallback)((key) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  const entriesForKeys = (0, import_react.useCallback)((keys) => {
    const entries = [];
    for (const key of keys) {
      if (folders.includes(key)) {
        entries.push({ kind: "folder", key, name: key.slice(prefix.length).replace(/\/$/, "") });
        continue;
      }
      const file = files.find((item) => item.key === key);
      if (file) entries.push({ kind: "file", key: file.key, name: file.name, size: file.size, lastModified: file.lastModified });
    }
    return entries;
  }, [files, folders, prefix]);
  const selectedEntries = (0, import_react.useMemo)(() => entriesForKeys([...selected]), [entriesForKeys, selected]);
  const menuEntries = (0, import_react.useMemo)(() => menu ? entriesForKeys(menu.keys) : [], [entriesForKeys, menu]);
  const localHostIds = (0, import_react.useMemo)(() => new Set(uploads.map((job) => job.hostJobId).filter(Boolean)), [uploads]);
  const backgroundJobs = (0, import_react.useMemo)(() => hostJobs.filter((job) => !localHostIds.has(job.id) && ["staging", "uploading", "error"].includes(job.state)), [hostJobs, localHostIds]);
  const busyUploadIds = (0, import_react.useMemo)(() => new Set(hostJobs.map((job) => job.uploadId).filter(Boolean)), [hostJobs]);
  const orphanPending = (0, import_react.useMemo)(() => pendingUploads.filter((upload) => !busyUploadIds.has(upload.uploadId)), [pendingUploads, busyUploadIds]);
  const openMenuAt = (0, import_react.useCallback)((x, y, key) => {
    let keys;
    if (key) {
      if (selected.has(key)) keys = [...selected];
      else {
        keys = [key];
        setSelected(/* @__PURE__ */ new Set([key]));
      }
    } else keys = [...selected];
    setMenu({ x, y, keys });
  }, [selected]);
  const handleRowClick = (key) => {
    if (longPressRef.current.suppressClick) {
      longPressRef.current.suppressClick = false;
      return;
    }
    toggleSelect(key);
  };
  const handleContextMenu = (event, key) => {
    event.preventDefault();
    openMenuAt(event.clientX, event.clientY, key);
  };
  const handleMore = (event, key) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    openMenuAt(rect.left, rect.bottom + 4, key);
  };
  const handleTouchStart = (event, key) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    longPressRef.current.suppressClick = false;
    if (longPressRef.current.timer) clearTimeout(longPressRef.current.timer);
    longPressRef.current.x = touch.clientX;
    longPressRef.current.y = touch.clientY;
    longPressRef.current.timer = setTimeout(() => {
      longPressRef.current.timer = null;
      longPressRef.current.suppressClick = true;
      openMenuAt(touch.clientX, touch.clientY, key);
      setTimeout(() => {
        longPressRef.current.suppressClick = false;
      }, 800);
    }, 520);
  };
  const handleTouchMove = (event) => {
    const info = longPressRef.current;
    if (!info.timer || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (Math.abs(touch.clientX - info.x) > 10 || Math.abs(touch.clientY - info.y) > 10) {
      clearTimeout(info.timer);
      info.timer = null;
    }
  };
  const handleTouchEnd = () => {
    if (longPressRef.current.timer) {
      clearTimeout(longPressRef.current.timer);
      longPressRef.current.timer = null;
    }
  };
  const uploadFiles = (0, import_react.useCallback)(async (fileList) => {
    const list = Array.from(fileList || []);
    if (!list.length) return;
    let pending = [];
    try {
      const result = await api("/pending-uploads");
      pending = result.uploads || [];
    } catch {
    }
    for (const file of list) {
      const key = prefixRef.current + file.name;
      const exists = filesRef.current.some((item) => item.key === key);
      if (exists && !window.confirm(`${file.name} \u5DF2\u5B58\u5728\uFF0C\u662F\u5426\u8986\u76D6\uFF1F`)) continue;
      const pendingMatch = pending.find((item) => item.key === key);
      let existingUploadId;
      if (pendingMatch) {
        if (window.confirm(`\u53D1\u73B0\u300A${file.name}\u300B\u7684\u672A\u5B8C\u6210 COS \u4E0A\u4F20\uFF0C\u662F\u5426\u7EE7\u7EED\uFF1F`)) {
          existingUploadId = pendingMatch.uploadId;
        }
      }
      uploadManager.enqueue(file, key, { existingUploadId });
    }
  }, []);
  const generateLinks = async (keys) => {
    if (!keys.length) {
      showToast("\u8BF7\u5148\u9009\u62E9\u6587\u4EF6", "err");
      return;
    }
    setBusy(true);
    try {
      const result = await api("/links", { method: "POST", body: { keys, expires: Number(expiry), download: false } });
      setLinks(result.links || []);
      setMenu(null);
    } catch (error) {
      showToast(error.message || String(error), "err");
    } finally {
      setBusy(false);
    }
  };
  const downloadOne = async (key) => {
    setBusy(true);
    try {
      const result = await api("/link", { method: "POST", body: { key, expires: Number(expiry), download: true } });
      const opened = window.open(result.url, "_blank", "noopener");
      if (!opened) setLinks([{ key, url: result.url, expiresAt: result.expiresAt }]);
      setMenu(null);
    } catch (error) {
      showToast(error.message || String(error), "err");
    } finally {
      setBusy(false);
    }
  };
  const deleteEntries = async (entries) => {
    if (!entries.length) return;
    if (!window.confirm(`\u786E\u5B9A\u5220\u9664\u9009\u4E2D\u7684 ${entries.length} \u9879\uFF1F\u6587\u4EF6\u5939\u4F1A\u9012\u5F52\u5220\u9664\uFF0C\u4E14\u4E0D\u53EF\u64A4\u9500\u3002`)) return;
    setBusy(true);
    try {
      for (const entry of entries) {
        await api("/delete", { method: "POST", body: { key: entry.key, recursive: entry.kind === "folder" } });
      }
      showToast("\u5DF2\u5220\u9664", "ok");
    } catch (error) {
      showToast(error.message || String(error), "err");
    } finally {
      setMenu(null);
      setBusy(false);
      await loadList(prefixRef.current);
    }
  };
  const switchConnection = () => {
    const activeLocal = uploads.some((job) => ["queued", "staging", "uploading", "paused"].includes(job.status));
    const activeHost = hostJobs.some((job) => ["staging", "uploading"].includes(job.state));
    if (activeLocal || activeHost) {
      showToast("\u8FD8\u6709\u4E0A\u4F20\u4EFB\u52A1\u672A\u5B8C\u6210\uFF0C\u8BF7\u7B49\u5F85\u5B8C\u6210\u6216\u53D6\u6D88\u540E\u518D\u5207\u6362\u8FDE\u63A5", "err");
      return;
    }
    onSwitch();
  };
  const startHostJob = async (id) => {
    try {
      await api(`/temp-uploads/${encodeURIComponent(id)}/start`, { method: "POST" });
      await refreshHostJobs();
    } catch (error) {
      showToast(error.message || String(error), "err");
    }
  };
  const abortHostJob = async (job) => {
    if (!window.confirm(`\u53D6\u6D88\u540E\u53F0\u4E0A\u4F20 ${job.name}\uFF1F\u4F1A\u5220\u9664\u5DF2\u7ECF\u4E0A\u4F20\u7684\u5206\u7247\u3002`)) return;
    try {
      await api(`/temp-uploads/${encodeURIComponent(job.id)}/abort`, { method: "POST" });
      await refreshHostJobs();
    } catch (error) {
      showToast(error.message || String(error), "err");
    }
  };
  const cleanPendingUpload = async (upload) => {
    if (!window.confirm(`\u6E05\u7406\u672A\u5B8C\u6210\u4E0A\u4F20 ${upload.key}\uFF1F`)) return;
    try {
      await api(`/uploads/${encodeURIComponent(upload.uploadId)}/abort`, { method: "POST", body: { key: upload.key } });
      await refreshHostJobs();
    } catch (error) {
      showToast(error.message || String(error), "err");
    }
  };
  const openFilePicker = () => fileInputRef.current?.click();
  const openRenameDialog = (entry) => {
    setMenu(null);
    setDialog({ type: "rename", entry, initial: entry.name });
  };
  const openMoveDialog = (entries) => {
    setMenu(null);
    setDialog({ type: "move", entries, initial: "" });
  };
  const renderRow = (entry) => {
    const isFolder = entry.kind === "folder";
    const selectedNow = selected.has(entry.key);
    return /* @__PURE__ */ import_react.default.createElement(
      "div",
      {
        className: `cd-row ${selectedNow ? "selected" : ""}`,
        key: entry.key,
        onClick: () => handleRowClick(entry.key),
        onContextMenu: (event) => handleContextMenu(event, entry.key),
        onTouchStart: (event) => handleTouchStart(event, entry.key),
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd,
        onTouchCancel: handleTouchEnd
      },
      /* @__PURE__ */ import_react.default.createElement(
        "input",
        {
          type: "checkbox",
          className: "cd-check",
          checked: selectedNow,
          onClick: (event) => event.stopPropagation(),
          onChange: () => toggleSelect(entry.key),
          "aria-label": `\u9009\u62E9 ${entry.name}`
        }
      ),
      /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-icon", "aria-hidden": "true" }, isFolder ? "\u{1F4C1}" : "\u{1F4C4}"),
      isFolder ? /* @__PURE__ */ import_react.default.createElement(
        "button",
        {
          type: "button",
          className: "cd-name",
          onClick: (event) => {
            event.stopPropagation();
            loadList(entry.key);
          },
          title: entry.name
        },
        entry.name
      ) : /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-name", title: entry.name }, entry.name),
      /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-meta" }, isFolder ? "\u6587\u4EF6\u5939" : `${formatBytes(entry.size)} \xB7 ${formatTime(entry.lastModified)}`),
      /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-more", onClick: (event) => handleMore(event, entry.key), "aria-label": "\u66F4\u591A\u64CD\u4F5C" }, "\u22EF")
    );
  };
  const crumbs = prefix.split("/").filter(Boolean);
  const menuLeft = menu ? Math.max(8, Math.min(menu.x, window.innerWidth - 210)) : 0;
  const menuTop = menu ? Math.max(8, Math.min(menu.y, window.innerHeight - 310)) : 0;
  const hasFilesSelected = selectedEntries.some((entry) => entry.kind === "file");
  return /* @__PURE__ */ import_react.default.createElement(
    "div",
    {
      className: "cd-page",
      "data-dsh-plugin": "dsh-cos-drive",
      "data-dsh-part": "cos-drive",
      onDragOver: (event) => {
        event.preventDefault();
        setDragging(true);
      },
      onDragLeave: (event) => {
        if (event.currentTarget === event.target) setDragging(false);
      },
      onDrop: (event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer?.files?.length) uploadFiles(event.dataTransfer.files);
      }
    },
    /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-top" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-heading" }, /* @__PURE__ */ import_react.default.createElement("h1", null, "COS \u4E91\u76D8"), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-subtitle" }, status.name ? `${status.name} \xB7 ` : "", status.bucket, " \xB7 ", status.region)), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-top-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-primary", onClick: () => fileInputRef.current?.click() }, "\u4E0A\u4F20\u6587\u4EF6"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: () => setDialog({ type: "mkdir", initial: "" }) }, "\u65B0\u5EFA\u6587\u4EF6\u5939"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: () => loadList(prefixRef.current) }, "\u5237\u65B0"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button", onClick: switchConnection }, "\u5207\u6362\u8FDE\u63A5"))),
    /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-toolbar" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-crumbs" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => loadList(""), disabled: !prefix }, "\u5168\u90E8"), crumbs.map((part, index) => {
      const target = crumbs.slice(0, index + 1).join("/") + "/";
      return /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, { key: target }, /* @__PURE__ */ import_react.default.createElement("span", null, "/"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => loadList(target), disabled: target === prefix }, part));
    })), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-toolbar-right" }, selected.size > 0 ? /* @__PURE__ */ import_react.default.createElement("span", { className: "cd-selected-count" }, "\u5DF2\u9009 ", selected.size, " \u9879") : null, selected.size > 0 ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", disabled: busy || !hasFilesSelected, onClick: () => generateLinks(selectedEntries.filter((entry) => entry.kind === "file").map((entry) => entry.key)) }, "\u751F\u6210\u4E0B\u8F7D\u94FE\u63A5") : null, selected.size > 0 ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", disabled: busy, onClick: () => openMoveDialog(selectedEntries) }, "\u79FB\u52A8") : null, selected.size > 0 ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small cd-danger", disabled: busy, onClick: () => deleteEntries(selectedEntries) }, "\u5220\u9664") : null, selected.size > 0 ? /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-small", onClick: () => setSelected(/* @__PURE__ */ new Set()) }, "\u53D6\u6D88\u9009\u62E9") : null, /* @__PURE__ */ import_react.default.createElement("label", { className: "cd-expiry" }, "\u94FE\u63A5\u6709\u6548\u671F", /* @__PURE__ */ import_react.default.createElement("select", { value: expiry, onChange: (event) => setExpiry(event.target.value) }, /* @__PURE__ */ import_react.default.createElement("option", { value: "3600" }, "1 \u5C0F\u65F6"), /* @__PURE__ */ import_react.default.createElement("option", { value: "86400" }, "1 \u5929"), /* @__PURE__ */ import_react.default.createElement("option", { value: "604800" }, "7 \u5929"), /* @__PURE__ */ import_react.default.createElement("option", { value: "2592000" }, "30 \u5929"), !["3600", "86400", "604800", "2592000"].includes(expiry) ? /* @__PURE__ */ import_react.default.createElement("option", { value: expiry }, Math.round(Number(expiry) / 3600), " \u5C0F\u65F6") : null)))),
    /* @__PURE__ */ import_react.default.createElement(
      "input",
      {
        ref: fileInputRef,
        type: "file",
        multiple: true,
        hidden: true,
        onChange: (event) => {
          const list = Array.from(event.target.files || []);
          event.target.value = "";
          uploadFiles(list);
        }
      }
    ),
    /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-content" }, /* @__PURE__ */ import_react.default.createElement(BackgroundUploads, { jobs: backgroundJobs, pending: orphanPending, onPickFile: openFilePicker, onStart: startHostJob, onAbort: abortHostJob, onClean: cleanPendingUpload }), /* @__PURE__ */ import_react.default.createElement(UploadQueue, { jobs: uploads, onOpenLink: setLinks }), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-list" }, loadingList ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-empty" }, "\u6B63\u5728\u8BFB\u53D6\u6876\u5185\u6587\u4EF6\u2026") : null, !loadingList && folders.length === 0 && files.length === 0 ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-empty" }, "\u8FD9\u4E2A\u6587\u4EF6\u5939\u662F\u7A7A\u7684\u3002\u53EF\u4EE5\u70B9\u201C\u4E0A\u4F20\u6587\u4EF6\u201D\uFF0C\u6216\u628A\u6587\u4EF6\u62D6\u5230\u8FD9\u91CC\u3002") : null, !loadingList ? folders.map((folder) => renderRow({ kind: "folder", key: folder, name: folder.slice(prefix.length).replace(/\/$/, "") })) : null, !loadingList ? files.map((file) => renderRow({ kind: "file", key: file.key, name: file.name, size: file.size, lastModified: file.lastModified })) : null)),
    dragging ? /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-drop-hint" }, "\u677E\u5F00\u4E0A\u4F20\u5230\u5F53\u524D\u6587\u4EF6\u5939") : null,
    toast ? /* @__PURE__ */ import_react.default.createElement("div", { className: `cd-toast ${toast.kind}` }, toast.text) : null,
    menu ? (0, import_react_dom.createPortal)(
      /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-menu-layer", onPointerDown: () => setMenu(null) }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-menu", style: { left: menuLeft, top: menuTop }, onPointerDown: (event) => event.stopPropagation() }, /* @__PURE__ */ import_react.default.createElement(
        "button",
        {
          type: "button",
          disabled: !menuEntries.some((entry) => entry.kind === "file"),
          onClick: () => generateLinks(menuEntries.filter((entry) => entry.kind === "file").map((entry) => entry.key))
        },
        "\u751F\u6210\u4E0B\u8F7D\u94FE\u63A5"
      ), /* @__PURE__ */ import_react.default.createElement(
        "button",
        {
          type: "button",
          disabled: menuEntries.length !== 1 || menuEntries[0]?.kind !== "file",
          onClick: () => downloadOne(menuEntries[0].key)
        },
        "\u4E0B\u8F7D"
      ), /* @__PURE__ */ import_react.default.createElement(
        "button",
        {
          type: "button",
          disabled: menuEntries.length !== 1,
          onClick: () => openRenameDialog(menuEntries[0])
        },
        "\u91CD\u547D\u540D"
      ), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", disabled: !menuEntries.length, onClick: () => openMoveDialog(menuEntries) }, "\u79FB\u52A8\u5230\u2026"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", disabled: !menuEntries.length, onClick: () => deleteEntries(menuEntries) }, "\u5220\u9664"), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-menu-sep" }), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => {
        setMenu(null);
        fileInputRef.current?.click();
      } }, "\u4E0A\u4F20\u6587\u4EF6"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => {
        setMenu(null);
        setDialog({ type: "mkdir", initial: "" });
      } }, "\u65B0\u5EFA\u6587\u4EF6\u5939"), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", onClick: () => {
        setMenu(null);
        loadList(prefixRef.current);
      } }, "\u5237\u65B0"))),
      document.body
    ) : null,
    dialog?.type === "rename" ? /* @__PURE__ */ import_react.default.createElement(
      TextDialog,
      {
        title: "\u91CD\u547D\u540D / \u79FB\u52A8",
        label: "\u65B0\u540D\u79F0\uFF08\u8F93\u5165\u5E26 / \u7684\u8DEF\u5F84\u53EF\u540C\u65F6\u79FB\u52A8\uFF09",
        initialValue: dialog.initial,
        placeholder: "\u8F93\u5165\u65B0\u540D\u79F0",
        confirmLabel: "\u4FDD\u5B58",
        onClose: () => setDialog(null),
        onConfirm: async (value) => {
          const raw = value.trim();
          if (!raw) throw new Error("\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A");
          const entry = dialog.entry;
          let target;
          if (entry.kind === "folder") {
            target = raw.includes("/") ? raw : prefixRef.current + raw;
            if (!target.endsWith("/")) target += "/";
          } else {
            target = raw.includes("/") ? raw : prefixRef.current + raw;
          }
          if (target !== entry.key) {
            await api("/rename", { method: "POST", body: { from: entry.key, to: target } });
            await loadList(prefixRef.current);
            showToast("\u5DF2\u4FDD\u5B58", "ok");
          }
          setMenu(null);
        }
      }
    ) : null,
    dialog?.type === "mkdir" ? /* @__PURE__ */ import_react.default.createElement(
      TextDialog,
      {
        title: "\u65B0\u5EFA\u6587\u4EF6\u5939",
        label: "\u6587\u4EF6\u5939\u540D\u79F0\uFF08\u53EF\u5305\u542B /\uFF09",
        initialValue: dialog.initial,
        placeholder: "\u4F8B\u5982\uFF1A\u89C6\u9891",
        confirmLabel: "\u521B\u5EFA",
        onClose: () => setDialog(null),
        onConfirm: async (value) => {
          const clean = value.trim().replace(/^\/+|\/+$/g, "");
          if (!clean) throw new Error("\u540D\u79F0\u4E0D\u80FD\u4E3A\u7A7A");
          await api("/mkdir", { method: "POST", body: { prefix: prefixRef.current + clean + "/" } });
          await loadList(prefixRef.current);
          showToast("\u6587\u4EF6\u5939\u5DF2\u521B\u5EFA", "ok");
        }
      }
    ) : null,
    dialog?.type === "move" ? /* @__PURE__ */ import_react.default.createElement(
      TextDialog,
      {
        title: "\u79FB\u52A8\u5230",
        label: "\u76EE\u6807\u6587\u4EF6\u5939\uFF08\u5982 archive/\uFF1B\u7559\u7A7A\u8868\u793A\u6839\u76EE\u5F55\uFF09",
        initialValue: dialog.initial,
        placeholder: "\u4F8B\u5982\uFF1Aarchive/",
        confirmLabel: "\u79FB\u52A8",
        onClose: () => setDialog(null),
        onConfirm: async (value) => {
          let destination = value.trim().replace(/^\/+/, "");
          if (destination && !destination.endsWith("/")) destination += "/";
          try {
            for (const entry of dialog.entries) {
              const target = destination + entry.name + (entry.kind === "folder" ? "/" : "");
              if (target === entry.key) continue;
              await api("/rename", { method: "POST", body: { from: entry.key, to: target } });
            }
            showToast("\u5DF2\u79FB\u52A8", "ok");
          } finally {
            await loadList(prefixRef.current);
          }
        }
      }
    ) : null,
    links ? /* @__PURE__ */ import_react.default.createElement(LinksDialog, { links, onClose: () => setLinks(null) }) : null
  );
}
function CosDriveApp() {
  const [status, setStatus] = (0, import_react.useState)(null);
  const [phase, setPhase] = (0, import_react.useState)("loading");
  const [error, setError] = (0, import_react.useState)("");
  const loadStatus = (0, import_react.useCallback)(async () => {
    setPhase("loading");
    setError("");
    try {
      const next = await api("/status");
      setStatus(next);
      setPhase(next.configured ? "drive" : "login");
    } catch (loadError) {
      setError(loadError.message || String(loadError));
      setPhase("error");
    }
  }, []);
  (0, import_react.useEffect)(() => {
    loadStatus();
  }, [loadStatus]);
  if (phase === "loading") {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-login" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-empty" }, "\u6B63\u5728\u8BFB\u53D6 COS \u914D\u7F6E\u2026"));
  }
  if (phase === "error") {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-login" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-login-card" }, /* @__PURE__ */ import_react.default.createElement("h1", null, "\u65E0\u6CD5\u8FDE\u63A5 COS \u63D2\u4EF6"), /* @__PURE__ */ import_react.default.createElement("p", { className: "cd-message err" }, error), /* @__PURE__ */ import_react.default.createElement("div", { className: "cd-form-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "cd-button cd-primary", onClick: loadStatus }, "\u91CD\u8BD5"))));
  }
  if (phase === "login") {
    return /* @__PURE__ */ import_react.default.createElement(
      ConnectionScreen,
      {
        status,
        onConnected: (next) => {
          setStatus(next);
          setPhase("drive");
        },
        onCancel: status?.configured ? () => setPhase("drive") : void 0
      }
    );
  }
  return /* @__PURE__ */ import_react.default.createElement(DriveScreen, { status, onSwitch: () => setPhase("login") });
}
function apply(ctx) {
  ctx.slots.inject("main", () => ctx.slots.inject("sidebar.panellist", () => {
    const main = ctx.slots.register({ name: "main", key: PANEL_ID, inject: () => ({}) }, CosDriveApp);
    const panel = ctx.slots.register({
      name: "sidebar.panellist",
      id: PANEL_ID,
      order: 32,
      label: () => "COS \u4E91\u76D8"
    }, DriveIcon);
    return () => {
      panel();
      main();
    };
  }));
}

return module.exports;}});
