// Build the DSH browser half. DSH's client module loader expects a bundle that calls
// window.__ModuleLoader__.load with a factory; React and the DSH UI modules stay external
// and are supplied by the application's module table.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = path.dirname(fileURLToPath(import.meta.url))
const result = await build({
  entryPoints: [path.join(root, 'src/client.jsx')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2020',
  minify: false,
  legalComments: 'none',
  external: ['react', 'react/jsx-runtime', 'react-dom'],
})
const code = result.outputFiles[0].text
const banner = "window.__ModuleLoader__.load({id:'dsh-cos-drive',factory:function(require){var module={exports:{}};var exports=module.exports;\n"
const footer = "\nreturn module.exports;}});\n"
fs.writeFileSync(path.join(root, 'client.js'), banner + code + footer)
console.log(`wrote client.js (${Buffer.byteLength(banner + code + footer)} bytes)`)
