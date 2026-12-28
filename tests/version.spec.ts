import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

test('Every file has the same version', () => {
  const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
  const { version } = read('package.json')
  const lock = read('package-lock.json')
  const hint = 'Use `npm version <version>` to change the version'
  expect(read('jsr.json').version, hint).toBe(version)
  expect(lock.version, hint).toBe(version)
  expect(lock.packages[''].version, hint).toBe(version)
})
