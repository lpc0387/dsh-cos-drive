// The small local web UI served by dsh-cos-drive. It is intentionally dependency free.

export function renderPage(token) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="drive-token" content="${token}">
<meta name="referrer" content="no-referrer">
<title>COS 云盘</title>
<style>
  :root {
    --bg: #0f1115; --card: #171a21; --card2: #1d212b; --line: #2a2f3a;
    --text: #e8eaf0; --muted: #8b93a7; --accent: #4f8cff; --ok: #37c871;
    --danger: #ff6363; --warn: #ffb454;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: var(--bg); color: var(--text); min-height: 100vh;
    font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans SC", "PingFang SC", sans-serif;
    font-size: 15px; line-height: 1.5; -webkit-tap-highlight-color: transparent;
  }
  header {
    position: sticky; top: 0; z-index: 5; display: flex; align-items: center;
    justify-content: space-between; gap: 12px; padding: 13px 16px;
    background: rgba(15, 17, 21, .94); backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .brand { font-weight: 700; font-size: 17px; letter-spacing: .2px; }
  .brand small { color: var(--muted); font-weight: 400; margin-left: 8px; font-size: 12px; }
  .conn { color: var(--muted); font-size: 12px; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 55vw; }
  .conn.ok { color: var(--ok); }
  .tabs { display: flex; gap: 8px; max-width: 820px; margin: 14px auto 0; padding: 0 14px; }
  .tab {
    border: 1px solid var(--line); background: var(--card); color: var(--muted);
    padding: 7px 16px; border-radius: 999px; font-size: 14px; cursor: pointer;
  }
  .tab.active { border-color: var(--accent); color: #fff; background: rgba(79, 140, 255, .16); }
  main { max-width: 820px; margin: 0 auto; padding: 14px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin-bottom: 14px; }
  .hidden { display: none !important; }
  h2 { font-size: 16px; margin: 0 0 10px; }
  p { margin: 6px 0; }
  .hint { color: var(--muted); font-size: 12.5px; }
  form { display: grid; gap: 11px; max-width: 620px; }
  label { display: grid; gap: 5px; color: var(--muted); font-size: 13px; }
  input, select, textarea {
    width: 100%; background: var(--card2); color: var(--text); border: 1px solid var(--line);
    border-radius: 9px; padding: 9px 10px; font: inherit; outline: none;
  }
  input:focus, select:focus, textarea:focus { border-color: var(--accent); }
  textarea { resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  button {
    font: inherit; border-radius: 9px; border: 1px solid var(--line);
    background: var(--card2); color: var(--text); padding: 8px 12px; cursor: pointer;
  }
  button:active { transform: translateY(1px); }
  button.primary { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }
  button.danger { color: #ffd7d7; border-color: rgba(255, 99, 99, .35); }
  button.small { padding: 5px 9px; font-size: 12.5px; }
  button:disabled { opacity: .5; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 10px; }
  .toolbar .spacer { flex: 1; }
  .toolbar select { width: auto; padding: 7px 8px; }
  .crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 8px; color: var(--muted); font-size: 13px; }
  .crumb { border: 0; background: transparent; color: var(--accent); padding: 3px 5px; cursor: pointer; }
  .crumb.current { color: var(--text); cursor: default; }
  .sep { color: var(--muted); }
  .row { display: flex; align-items: center; gap: 10px; padding: 10px 6px; border-top: 1px solid var(--line); }
  .row:first-child { border-top: 0; }
  .icon { width: 28px; text-align: center; font-size: 20px; flex: none; }
  .meta { flex: 1; min-width: 0; }
  .name { display: block; width: 100%; text-align: left; padding: 0; border: 0; background: transparent; color: var(--text); font-weight: 500; overflow-wrap: anywhere; }
  .name.folder { color: #cfe0ff; }
  .sub { color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .empty { color: var(--muted); text-align: center; padding: 32px 10px; }
  .upload { border: 1px solid var(--line); border-radius: 10px; padding: 9px 10px; margin-bottom: 8px; background: var(--card2); }
  .upload .line { display: flex; gap: 8px; align-items: center; }
  .upload .fname { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .upload .state { color: var(--muted); font-size: 12px; flex: none; }
  .bar { height: 5px; background: #0c0e12; border-radius: 99px; overflow: hidden; margin-top: 7px; }
  .bar > i { display: block; height: 100%; width: 0; background: var(--accent); transition: width .15s; }
  .bar.done > i { background: var(--ok); }
  .bar.err > i { background: var(--danger); }
  .overlay { position: fixed; inset: 0; z-index: 20; background: rgba(0,0,0,.62); display: flex; align-items: center; justify-content: center; padding: 18px; }
  .modal { width: min(680px, 100%); background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 16px; }
  .modal h3 { margin: 0 0 8px; font-size: 16px; }
  .modal .btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 30; background: #242a36; color: #fff; border: 1px solid var(--line); padding: 9px 14px; border-radius: 10px; font-size: 13px; max-width: 88vw; box-shadow: 0 8px 30px rgba(0,0,0,.35); }
  .toast.err { border-color: rgba(255,99,99,.6); color: #ffd7d7; }
  .toast.ok { border-color: rgba(55,200,113,.6); }
  @media (max-width: 520px) {
    .brand small { display: none; }
    .row { flex-wrap: wrap; }
    .actions { width: 100%; padding-left: 38px; }
  }
</style>
</head>
<body>
<header>
  <div class="brand">我的云盘 <small>腾讯云 COS</small></div>
  <div id="conn" class="conn">正在读取…</div>
</header>
<div id="tabs" class="tabs hidden">
  <button class="tab active" data-view="files">文件</button>
  <button class="tab" data-view="settings">设置</button>
</div>
<main>
  <section id="configCard" class="card">
    <h2>连接腾讯云 COS</h2>
    <p class="hint">密钥只保存在这台手机的 <code>~/.dsh/cos-drive/config.json</code>（权限 600），不会发给浏览器。建议使用子账号密钥，并只授予这一个存储桶的数据读写权限。</p>
    <form id="configForm">
      <label>SecretId <input name="secretId" autocomplete="off" spellcheck="false" placeholder="留空表示保持不变"></label>
      <label>SecretKey <input name="secretKey" type="password" autocomplete="new-password" spellcheck="false" placeholder="留空表示保持不变"></label>
      <label>存储桶（必须带 APPID） <input name="bucket" class="bucket-input" placeholder="example-1250000000" required></label>
      <label>地域 <input name="region" class="region-input" placeholder="ap-guangzhou" required></label>
      <label>自定义域名（可选） <input name="domain" placeholder="cdn.example.com"></label>
      <label>默认链接有效期
        <select name="linkExpirySeconds">
          <option value="3600">1 小时</option>
          <option value="86400">1 天</option>
          <option value="604800" selected>7 天</option>
          <option value="2592000">30 天</option>
        </select>
      </label>
      <p id="configHint" class="hint">保存时会先用这些信息访问一次 COS，验证通过才会写入。</p>
      <div><button class="primary" type="submit" id="saveBtn">测试并保存</button></div>
    </form>
  </section>

  <section id="filesCard" class="card hidden">
    <div class="toolbar">
      <button class="primary" id="uploadBtn">上传文件</button>
      <input id="fileInput" type="file" multiple hidden>
      <button id="mkdirBtn">新建文件夹</button>
      <button id="refreshBtn">刷新</button>
      <span class="spacer"></span>
      <select id="expiry" title="生成链接的有效期">
        <option value="3600">链接 1 小时</option>
        <option value="86400">链接 1 天</option>
        <option value="604800" selected>链接 7 天</option>
        <option value="2592000">链接 30 天</option>
      </select>
    </div>
    <div id="crumbs" class="crumbs"></div>
    <div id="uploads"></div>
    <div id="list"></div>
  </section>
</main>
<div id="toastHost"></div>
<script type="module">
const TOKEN = document.querySelector('meta[name="drive-token"]').content;
const $ = (selector) => document.querySelector(selector);
const state = { status: null, prefix: '', folders: [], files: [], expiry: '604800', view: 'files' };
const DAY = 86400;

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'on') for (const [event, handler] of Object.entries(value)) node.addEventListener(event, handler);
    else if (key === 'style') Object.assign(node.style, value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

function fmtSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
  return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}

function fmtTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function fmtExpires(seconds) {
  if (seconds === 3600) return '1 小时';
  if (seconds === 86400) return '1 天';
  if (seconds === 604800) return '7 天';
  if (seconds === 2592000) return '30 天';
  return Math.round(seconds / 3600) + ' 小时';
}

function toast(message, kind = '') {
  const host = $('#toastHost');
  const node = el('div', { class: 'toast ' + kind, text: String(message) });
  host.append(node);
  setTimeout(() => node.remove(), 4200);
}

async function api(path, body) {
  const options = { headers: { 'x-drive-token': TOKEN } };
  if (body !== undefined) {
    options.method = 'POST';
    options.headers['content-type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  let data = null;
  try { data = await response.json(); } catch {}
  if (!response.ok) throw new Error((data && (data.error || data.message)) || ('请求失败 ' + response.status));
  return data;
}

function showView(view) {
  if (!state.status || !state.status.configured) view = 'settings';
  state.view = view;
  for (const tab of document.querySelectorAll('.tab')) tab.classList.toggle('active', tab.dataset.view === view);
  $('#tabs').classList.toggle('hidden', !(state.status && state.status.configured));
  $('#configCard').classList.toggle('hidden', view !== 'settings');
  $('#filesCard').classList.toggle('hidden', view !== 'files');
  if (view === 'settings') fillConfigForm();
}

function fillConfigForm() {
  const form = $('#configForm');
  const status = state.status || {};
  form.bucket.value = status.bucket || '';
  form.region.value = status.region || '';
  form.domain.value = status.domain || '';
  const expiry = String(status.linkExpirySeconds || 604800);
  if (![...form.linkExpirySeconds.options].some((option) => option.value === expiry)) {
    form.linkExpirySeconds.append(el('option', { value: expiry }, Math.round(Number(expiry) / 3600) + ' 小时'));
  }
  form.linkExpirySeconds.value = expiry;
  form.secretId.value = '';
  form.secretKey.value = '';
  form.secretId.required = !status.hasSecretId;
  form.secretKey.required = !status.hasSecretKey;
  form.secretId.placeholder = status.hasSecretId ? '已保存，留空保持不变' : 'AKID…';
  form.secretKey.placeholder = status.hasSecretKey ? '已保存，留空保持不变' : 'SecretKey';
  $('#configHint').textContent = status.configured
    ? '已连接。修改会先做一次 COS 验证；SecretId/SecretKey 留空则保持不变。'
    : '保存时会先用这些信息访问一次 COS，验证通过才会写入。';
}

async function refreshStatus() {
  let status;
  try {
    status = await api('/api/status');
  } catch (error) {
    $('#conn').textContent = '插件服务未就绪';
    $('#conn').classList.remove('ok');
    toast(error.message, 'err');
    return;
  }
  state.status = status;
  const conn = $('#conn');
  if (status.configured) {
    conn.textContent = status.bucket + ' · ' + status.region;
    conn.classList.add('ok');
    if (status.linkExpirySeconds) {
      state.expiry = String(status.linkExpirySeconds);
      $('#expiry').value = state.expiry;
    }
    $('#tabs').classList.remove('hidden');
    if (state.view === 'files') await loadList(state.prefix);
    showView(state.view);
  } else {
    conn.textContent = '未配置';
    conn.classList.remove('ok');
    state.prefix = '';
    showView('settings');
  }
}

function renderCrumbs() {
  const host = $('#crumbs');
  host.replaceChildren();
  const parts = state.prefix.split('/').filter(Boolean);
  host.append(el('button', { class: 'crumb' + (parts.length ? '' : ' current'), on: { click: () => loadList('') } }, '全部'));
  let accum = '';
  for (const part of parts) {
    accum += part + '/';
    const target = accum;
    host.append(el('span', { class: 'sep', text: '/' }));
    const last = target === state.prefix;
    host.append(el('button', { class: 'crumb' + (last ? ' current' : ''), on: { click: () => { if (!last) loadList(target); } } }, part));
  }
}

function renderList() {
  const host = $('#list');
  host.replaceChildren();
  if (!state.folders.length && !state.files.length) {
    host.append(el('div', { class: 'empty', text: '这个文件夹是空的' }));
    return;
  }
  for (const folder of state.folders) {
    const name = folder.slice(state.prefix.length).replace(/\\/$/, '');
    const row = el('div', { class: 'row' },
      el('div', { class: 'icon', text: '📁' }),
      el('div', { class: 'meta' },
        el('button', { class: 'name folder', text: name, title: folder, on: { click: () => loadList(folder) } }),
        el('div', { class: 'sub', text: folder }),
        el('div', { class: 'actions' },
          el('button', { class: 'small', text: '打开', on: { click: () => loadList(folder) } }),
          el('button', { class: 'small', text: '改名/移动', on: { click: () => renameKey(folder, true) } }),
          el('button', { class: 'small danger', text: '删除', on: { click: () => deleteKey(folder, true) } })
        )
      )
    );
    host.append(row);
  }
  for (const file of state.files) {
    const name = file.name || file.key;
    const isVideo = /\\.(mp4|mov|mkv|webm|3gp|avi|m4v)$/i.test(name);
    const row = el('div', { class: 'row' },
      el('div', { class: 'icon', text: isVideo ? '🎬' : '📄' }),
      el('div', { class: 'meta' },
        el('span', { class: 'name', text: name, title: file.key }),
        el('div', { class: 'sub', text: fmtSize(file.size) + ' · ' + fmtTime(file.lastModified) + (file.storageClass ? ' · ' + file.storageClass : '') }),
        el('div', { class: 'actions' },
          el('button', { class: 'small', text: '复制链接', on: { click: () => copyLink(file.key) } }),
          el('button', { class: 'small', text: '下载', on: { click: () => downloadKey(file.key) } }),
          el('button', { class: 'small', text: '改名/移动', on: { click: () => renameKey(file.key, false) } }),
          el('button', { class: 'small danger', text: '删除', on: { click: () => deleteKey(file.key, false) } })
        )
      )
    );
    host.append(row);
  }
}

async function loadList(prefix) {
  try {
    const result = await api('/api/list?prefix=' + encodeURIComponent(prefix || ''));
    state.prefix = result.prefix || '';
    state.folders = (result.folders || []).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
    state.files = (result.files || []).sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh-Hans-CN'));
    renderCrumbs();
    renderList();
    if (result.truncated) toast('当前文件夹内容超过 1000 条，只显示第一页');
  } catch (error) {
    toast(error.message, 'err');
  }
}

function showLink(url, expiresAt) {
  const overlay = el('div', { class: 'overlay' });
  const close = () => overlay.remove();
  overlay.addEventListener('click', (event) => { if (event.target === overlay) close(); });
  const area = el('textarea', { rows: '4', readonly: true });
  area.value = url;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('链接已复制', 'ok');
    } catch {
      area.select();
      try { document.execCommand('copy'); toast('链接已复制', 'ok'); } catch { toast('请长按链接手动复制', 'err'); }
    }
  };
  const box = el('div', { class: 'modal' },
    el('h3', { text: '下载链接' }),
    el('p', { class: 'hint', text: '任何拿到这个链接的人都能在有效期内读取该文件，请只发给需要的人。' }),
    area,
    expiresAt ? el('p', { class: 'hint', text: '有效期至：' + fmtTime(expiresAt) }) : null,
    el('div', { class: 'btns' },
      el('button', { class: 'primary', text: '复制链接', on: { click: copy } }),
      el('button', { text: '打开', on: { click: () => window.open(url, '_blank', 'noopener') } }),
      el('button', { text: '关闭', on: { click: close } })
    )
  );
  overlay.append(box);
  document.body.append(overlay);
  area.focus();
  area.select();
}

async function makeLink(key, download) {
  const result = await api('/api/link', { key, expires: Number(state.expiry), download: Boolean(download) });
  return result;
}

async function copyLink(key) {
  try {
    const result = await makeLink(key, false);
    showLink(result.url, result.expiresAt);
  } catch (error) {
    toast(error.message, 'err');
  }
}

async function downloadKey(key) {
  try {
    const result = await makeLink(key, true);
    const opened = window.open(result.url, '_blank', 'noopener');
    if (!opened) showLink(result.url, result.expiresAt);
  } catch (error) {
    toast(error.message, 'err');
  }
}

async function renameKey(key, isFolder) {
  const current = key;
  const next = prompt(isFolder ? '新的文件夹路径（以 / 结尾，可移动）' : '新的文件路径（可移动到其他文件夹）', current);
  if (next === null) return;
  let target = next.trim();
  if (!target) return;
  if (isFolder && !target.endsWith('/')) target += '/';
  if (target === current) return;
  try {
    const result = await api('/api/rename', { from: current, to: target, recursive: true });
    toast(isFolder ? ('已移动 ' + result.moved + ' 个对象') : '已重命名', 'ok');
    await loadList(state.prefix);
  } catch (error) {
    toast(error.message, 'err');
  }
}

async function deleteKey(key, isFolder) {
  const label = isFolder ? ('文件夹 ' + key + ' 及其中的全部内容') : ('文件 ' + key);
  if (!confirm('确定删除' + label + '？此操作不可撤销。')) return;
  try {
    const result = await api('/api/delete', { key, recursive: isFolder });
    toast('已删除 ' + result.deleted + ' 个对象', 'ok');
    await loadList(state.prefix);
  } catch (error) {
    toast(error.message, 'err');
  }
}

async function makeFolder() {
  const name = prompt('新文件夹名称（可包含 /）', '');
  if (name === null) return;
  const clean = name.trim().replace(/^\\/+|\\/+$/g, '');
  if (!clean) return;
  try {
    await api('/api/mkdir', { prefix: state.prefix + clean + '/' });
    toast('文件夹已创建', 'ok');
    await loadList(state.prefix);
  } catch (error) {
    toast(error.message, 'err');
  }
}

function uploadOne(file, index, total) {
  const key = state.prefix + file.name;
  const row = el('div', { class: 'upload' });
  const bar = el('div', { class: 'bar' }, el('i'));
  const fill = bar.firstElementChild;
  const stateText = el('span', { class: 'state', text: '准备中…' });
  const linkHost = el('span');
  row.append(
    el('div', { class: 'line' },
      el('span', { class: 'fname', text: (total > 1 ? '[' + (index + 1) + '/' + total + '] ' : '') + file.name }),
      stateText,
      linkHost
    ),
    bar
  );
  $('#uploads').append(row);
  return (async () => {
    try {
      let result;
      const contentType = file.type || 'application/octet-stream';
      if (file.size === 0) {
        result = await api('/api/uploads/empty', { key, contentType });
        fill.style.width = '100%';
      } else {
        const init = await api('/api/uploads/init', { key, size: file.size, contentType });
        const parts = [];
        for (let partNumber = 1; partNumber <= init.partCount; partNumber += 1) {
          const start = (partNumber - 1) * init.partSize;
          const end = Math.min(file.size, start + init.partSize);
          const blob = file.slice(start, end);
          stateText.textContent = '上传中 ' + partNumber + '/' + init.partCount;
          let uploaded = null;
          let lastError = null;
          for (let attempt = 1; attempt <= 3; attempt += 1) {
            try {
              const url = '/api/uploads/' + encodeURIComponent(init.uploadId) + '/parts/' + partNumber + '?key=' + encodeURIComponent(key);
              const response = await fetch(url, {
                method: 'PUT',
                headers: { 'x-drive-token': TOKEN, 'content-type': 'application/octet-stream' },
                body: blob,
              });
              let data = null;
              try { data = await response.json(); } catch {}
              if (!response.ok) throw new Error((data && (data.error || data.message)) || ('HTTP ' + response.status));
              uploaded = data;
              lastError = null;
              break;
            } catch (error) {
              lastError = error;
              if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
            }
          }
          if (lastError) throw lastError;
          parts.push({ partNumber, etag: uploaded.etag });
          fill.style.width = Math.round((partNumber / init.partCount) * 100) + '%';
        }
        stateText.textContent = '合并分块…';
        result = await api('/api/uploads/' + encodeURIComponent(init.uploadId) + '/complete', { key, parts });
      }
      fill.style.width = '100%';
      bar.classList.add('done');
      stateText.textContent = '完成';
      linkHost.append(el('button', { class: 'small', text: '链接', on: { click: () => showLink(result.url, result.expiresAt) } }));
      toast(file.name + ' 上传完成', 'ok');
      return { ok: true };
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      bar.classList.add('err');
      stateText.textContent = '失败';
      row.append(el('div', { class: 'hint', text: message }));
      toast(file.name + ' 上传失败：' + message, 'err');
      return { ok: false };
    }
  })();
}

async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const existing = state.files.find((item) => item.name === file.name);
    if (existing && !confirm(file.name + ' 已存在，是否覆盖？')) continue;
    await uploadOne(file, i, files.length);
  }
  $('#fileInput').value = '';
  await loadList(state.prefix);
}

$('#fileInput').addEventListener('change', (event) => handleFiles(event.target.files));
$('#uploadBtn').addEventListener('click', () => $('#fileInput').click());
$('#mkdirBtn').addEventListener('click', makeFolder);
$('#refreshBtn').addEventListener('click', () => loadList(state.prefix));
$('#expiry').addEventListener('change', (event) => { state.expiry = event.target.value; });
for (const tab of document.querySelectorAll('.tab')) tab.addEventListener('click', () => showView(tab.dataset.view));
$('#configForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('#saveBtn');
  const body = {
    bucket: form.bucket.value.trim(),
    region: form.region.value.trim(),
    domain: form.domain.value.trim(),
    linkExpirySeconds: Number(form.linkExpirySeconds.value),
  };
  if (form.secretId.value.trim()) body.secretId = form.secretId.value.trim();
  if (form.secretKey.value.trim()) body.secretKey = form.secretKey.value.trim();
  button.disabled = true;
  button.textContent = '正在验证…';
  try {
    await api('/api/config', body);
    form.secretId.value = '';
    form.secretKey.value = '';
    toast('COS 连接成功', 'ok');
    state.view = 'files';
    state.prefix = '';
    await refreshStatus();
  } catch (error) {
    toast(error.message, 'err');
  } finally {
    button.disabled = false;
    button.textContent = '测试并保存';
  }
});

refreshStatus();
</script>
</body>
</html>`
}
