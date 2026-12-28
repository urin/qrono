import { readFileSync, writeFileSync } from 'node:fs'

// `npm version` updates package.json and package-lock.json only, so this copies
// the version to jsr.json. npm runs it as the "version" script.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const jsr = readFileSync('jsr.json', 'utf8')
writeFileSync(
  'jsr.json',
  jsr.replace(/("version": ")[^"]*/, (_, key) => key + version)
)
