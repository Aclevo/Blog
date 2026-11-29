/*
  R15: the dev server is loopback-only.

  `vite --host 0.0.0.0` listens on every interface, which on a laptop means the
  working tree is reachable from the local network and Windows/macOS may prompt
  for firewall access. The dev server is for this machine, so the script pins
  127.0.0.1 and the page keeps using that address.
*/
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url).pathname
const pkg = JSON.parse(readFileSync(`${root}package.json`, 'utf8')) as { scripts: Record<string, string> }
const readme = readFileSync(`${root}README.md`, 'utf8')

describe('dev server bind', () => {
  test('the dev script binds loopback, never every interface', () => {
    const dev = pkg.scripts.dev
    expect(dev).toContain('--host 127.0.0.1')
    expect(dev).not.toContain('0.0.0.0')
  })

  test('the documented dev URL is the loopback address', () => {
    expect(readme).toContain('http://127.0.0.1:5186')
    expect(readme).not.toContain('http://localhost:5186')
  })
})
