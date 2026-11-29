import { expect, test } from 'bun:test'
import app from '../src/worker/index'

test('the health route answers JSON', async () => {
  const res = await app.request('https://example.test/api/health')
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ok: true })
})

test('unknown API routes never fall through to HTML', async () => {
  const missing = await app.request('https://example.test/api/missing')
  expect(missing.status).toBe(404)
  expect((await missing.json()).error).toBeString()
  expect(missing.headers.get('content-type')).toContain('application/json')
})
