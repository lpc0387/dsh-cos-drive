#!/usr/bin/env node
// Command-line fallback for dsh-cos-drive. The DSH tools are the main interface; this lets
// the same drive be checked or driven from a shell before/after the plugin is loaded.

import { createDrive, defaultDataDir, describeError, baseName } from './cos.js'

const args = process.argv.slice(2)
const command = args.shift()

function option(name) {
  const index = args.indexOf(name)
  if (index === -1) return undefined
  const value = args[index + 1]
  args.splice(index, 2)
  return value
}

function flag(name) {
  const index = args.indexOf(name)
  if (index === -1) return false
  args.splice(index, 1)
  return true
}

function print(value) {
  if (typeof value === 'string') console.log(value)
  else console.log(JSON.stringify(value, null, 2))
}

const drive = createDrive({ dataDir: defaultDataDir() })
const expires = option('--expires')
const prefix = option('--prefix')
const download = flag('--download')
const recursive = flag('--recursive')

try {
  if (!command || command === 'help' || command === '--help' || command === '-h') {
    print([
      '用法：',
      '  node cli.mjs status',
      '  node cli.mjs upload <本地路径> [对象键] [--prefix 目录/]',
      '  node cli.mjs list [前缀] [--recursive]',
      '  node cli.mjs link <对象键> [--expires 秒] [--download]',
      '  node cli.mjs stat <对象键>',
      '  node cli.mjs mkdir <文件夹前缀>',
      '  node cli.mjs move <源对象或前缀> <目标对象或前缀>',
      '  node cli.mjs delete <对象键或前缀> [--recursive]',
      '配置在 ~/.dsh/cos-drive/config.json；可用 DSH_HOME 或 COS_* 环境变量覆盖。',
    ].join('\n'))
  } else if (command === 'status') {
    print(drive.status())
  } else if (command === 'upload') {
    const localPath = args.shift()
    if (!localPath) throw new Error('缺少本地路径')
    const key = args.length ? args.shift() : undefined
    const result = await drive.uploadFile(localPath, { key, prefix })
    print([
      `对象：${result.key}`,
      `大小：${result.size} 字节`,
      `链接（有效期至 ${result.expiresAt}）：`,
      result.url,
    ].join('\n'))
  } else if (command === 'list') {
    const result = await drive.list({ prefix: args[0] || '', recursive })
    for (const folder of result.folders) print(`[目录] ${folder}`)
    for (const file of result.files) print(`[文件] ${file.key}  ${file.size} 字节  ${file.lastModified}`)
    if (!result.folders.length && !result.files.length) print('（空）')
  } else if (command === 'link') {
    const key = args.shift()
    if (!key) throw new Error('缺少对象键')
    const result = await drive.link({ key, expires, download })
    print(`${result.url}\n有效期至 ${result.expiresAt}`)
  } else if (command === 'stat') {
    const key = args.shift()
    if (!key) throw new Error('缺少对象键')
    print(await drive.stat({ key }))
  } else if (command === 'mkdir') {
    const value = args.shift()
    if (!value) throw new Error('缺少文件夹前缀')
    print(await drive.mkdir({ prefix: value }))
  } else if (command === 'move') {
    const from = args.shift()
    const to = args.shift()
    if (!from || !to) throw new Error('缺少源或目标')
    print(await drive.move({ from, to, recursive: true }))
  } else if (command === 'delete') {
    const key = args.shift()
    if (!key) throw new Error('缺少对象键或前缀')
    print(await drive.remove({ key, recursive }))
  } else {
    throw new Error(`未知命令：${command}`)
  }
} catch (error) {
  console.error(describeError(error))
  process.exitCode = 1
}
