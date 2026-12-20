import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Connect, Plugin } from 'vite'
import { createMockFiles } from './generate.ts'

const endpoint = /^api\/orders\/[0-9]+\/(?:order|scenarios(?:\/[a-z][a-z-]*)?)\.json$/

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

export function mockApi(): Plugin {
  let root: string
  return {
    name: 'buyer-mock-api',
    configResolved(config) { root = pathToFileURL(config.root + '/').href },
    configureServer(server) {
      const files = createMockFiles(root)
      server.middlewares.use(serve((file) => files.get(file)))
    },
    configurePreviewServer(server) {
      const directory = resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use(serve((file) => readFile(resolve(directory, file), 'utf8').catch(() => undefined)))
    },
    generateBundle() {
      for (const [fileName, source] of createMockFiles(root)) {
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
  }
}
