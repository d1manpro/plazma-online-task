import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Connect, Plugin } from 'vite'
import { fullInvoicePath } from '../src/domain/order.ts'
import { renderInvoice } from './invoice.ts'
import { createMockData, createMockFiles } from './generate.ts'

const endpoint = /^api\/orders\/[0-9]+\/(?:order|scenarios(?:\/[a-z][a-z_]*)?)\.json$/

function serve(read: (path: string) => string | undefined | Promise<string | undefined>): Connect.NextHandleFunction {
  return async (request, response, next) => {
    const path = (request.url ?? '').split('?')[0] ?? ''
    if (path !== '/api' && !path.startsWith('/api/')) return next()

    response.setHeader('Content-Type', 'application/json')
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.statusCode = 405
      response.setHeader('Allow', 'GET, HEAD')
      response.end('{"error":"method_not_allowed"}')
      return
    }

    const file = path.slice(1)
    const data = endpoint.test(file) ? await read(file) : undefined
    response.statusCode = data === undefined ? 404 : 200
    response.end(request.method === 'HEAD' ? undefined : data ?? '{"error":"not_found"}')
  }
}

async function makeAssets(root: string) {
  const data = createMockData(root)
  const { invoice, items } = data.scenarios.awaiting_payment
  return {
    api: createMockFiles(data),
    pdf: await renderInvoice(data.order, invoice, items),
  }
}

export function mockApi(): Plugin {
  let root: string
  return {
    name: 'buyer-mock-api',
    configResolved(config) { root = pathToFileURL(config.root + '/').href },
    async configureServer(server) {
      const { api, pdf } = await makeAssets(root)
      server.middlewares.use((request, response, next) => {
        if (request.url?.split('?')[0] !== fullInvoicePath) return next()
        if (request.method !== 'GET' && request.method !== 'HEAD') return next()
        response.setHeader('Content-Type', 'application/pdf')
        response.setHeader('Content-Length', pdf.length)
        response.end(request.method === 'HEAD' ? undefined : pdf)
      })
      server.middlewares.use(serve((file) => api.get(file)))
    },
    configurePreviewServer(server) {
      const directory = resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use(serve((file) => readFile(resolve(directory, file), 'utf8').catch(() => undefined)))
    },
    async generateBundle() {
      const { api, pdf } = await makeAssets(root)
      for (const [fileName, source] of api) this.emitFile({ type: 'asset', fileName, source })
      this.emitFile({ type: 'asset', fileName: fullInvoicePath.slice(1), source: pdf })
    },
  }
}
