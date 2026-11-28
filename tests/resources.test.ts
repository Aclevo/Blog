/*
  Resource downloads are not gated, and the UI now says so.

  The sample files are generated from each resource's outline and served by
  `GET /api/resources/:id/file` to anyone: no form, no cookie, no token. The
  dialog's form POSTs to a demo endpoint that validates details, stores nothing
  and returns that same public URL. These tests pin the ungated contract so a
  future "gate" cannot be half-built, and so the dialog keeps linking the file
  directly.
*/
import { describe, expect, test } from 'bun:test'

import { RESOURCES } from '../src/data'
import app from '../src/worker/index'

const get = (path: string) => app.request(`https://example.test${path}`, {}, {} as never)
const send = (path: string, body: unknown) =>
  app.request(
    `https://example.test${path}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
    {} as never,
  )

describe('resource downloads', () => {
  test('the sample file downloads with no form, cookie or token', async () => {
    expect(RESOURCES.length).toBeGreaterThan(0)
    for (const resource of RESOURCES.slice(0, 3)) {
      const res = await get(`/api/resources/${resource.id}/file`)
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toContain(resource.file.mime)
      expect(res.headers.get('content-disposition')).toBe(`attachment; filename="${resource.file.name}"`)
      expect(res.headers.get('cache-control')).toBe('private, no-store')
      expect((await res.text()).length).toBeGreaterThan(20)
    }
  })

  test('the demo form validates details and hands back the same public URL', async () => {
    const resource = RESOURCES[0]
    const res = await send(`/api/resources/${resource.id}/download`, { name: 'Alex Rivera', email: 'alex@example.com' })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      ok: true,
      demo: true,
      url: `/api/resources/${resource.id}/file`,
      filename: resource.file.name,
    })
    // The URL it returns is exactly the ungated one.
    expect((await get(`/api/resources/${resource.id}/file`)).status).toBe(200)
  })

  test('invalid details are rejected without blocking the public file', async () => {
    const resource = RESOURCES[0]
    const badEmail = await send(`/api/resources/${resource.id}/download`, { name: 'Alex', email: 'nope' })
    expect(badEmail.status).toBe(400)
    expect((await badEmail.json()).field).toBe('email')
    expect((await get(`/api/resources/${resource.id}/file`)).status).toBe(200)
  })

  test('unknown resources 404 on both routes', async () => {
    expect((await get('/api/resources/no-such-resource/file')).status).toBe(404)
    expect((await send('/api/resources/no-such-resource/download', { name: 'Alex', email: 'alex@example.com' })).status).toBe(404)
  })
})
