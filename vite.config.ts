import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-ignore
import crawlHandler from './api/crawl.js'
// @ts-ignore
import syncHandler from './api/sync.js'
// @ts-ignore
import sitemapHandler from './api/sitemap.js'
// @ts-ignore
import imageSitemapHandler from './api/image-sitemap.js'
// @ts-ignore
import feedHandler from './api/feed.js'
// @ts-ignore
import seoRenderHandler from './api/seo-render.js'

function createMockRes(res: any) {
  const mockRes: any = {
    setHeader: (k: string, v: string) => res.setHeader(k, v),
    status: (code: number) => {
      res.statusCode = code
      return mockRes
    },
    json: (data: any) => {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(data))
    },
    send: (body: any) => {
      res.end(body)
    },
    end: (body?: any) => res.end(body),
  }
  return mockRes
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    {
      name: 'api-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const rawUrl = req.url || '/'
          const urlObj = new URL(rawUrl, 'http://localhost:3000')
          const pathname = urlObj.pathname
          const query: Record<string, string> = {}
          urlObj.searchParams.forEach((val, key) => {
            query[key] = val
          })

          if (pathname === '/sitemap.xml' || pathname === '/api/sitemap') {
            try {
              await sitemapHandler({ method: req.method || 'GET', url: rawUrl, query }, createMockRes(res))
              return
            } catch (err) {
              console.error('Dynamic sitemap error in Vite middleware:', err)
            }
          }

          if (pathname === '/image-sitemap.xml' || pathname === '/api/image-sitemap') {
            try {
              await imageSitemapHandler({ method: req.method || 'GET', url: rawUrl, query }, createMockRes(res))
              return
            } catch (err) {
              console.error('Dynamic image-sitemap error in Vite middleware:', err)
            }
          }

          if (pathname === '/feed.xml' || pathname === '/api/feed') {
            try {
              await feedHandler({ method: req.method || 'GET', url: rawUrl, query }, createMockRes(res))
              return
            } catch (err) {
              console.error('Dynamic feed error in Vite middleware:', err)
            }
          }

          if (pathname === '/api/seo-render') {
            try {
              await seoRenderHandler({ method: req.method || 'GET', url: rawUrl, query }, createMockRes(res))
              return
            } catch (err) {
              console.error('API seo-render error in Vite middleware:', err)
            }
          }

          if (pathname.startsWith('/api/crawl')) {
            try {
              const targetUrl = query.url || ''
              await crawlHandler({ method: req.method, query: { url: targetUrl }, body: {} }, createMockRes(res))
              return
            } catch (err) {
              console.error('API crawl error in Vite middleware:', err)
            }
          }

          if (pathname.startsWith('/api/sync')) {
            try {
              const mockRes = createMockRes(res)
              if (req.method === 'POST') {
                let rawBody = ''
                req.on('data', (chunk) => {
                  rawBody += chunk
                })
                req.on('end', async () => {
                  let body = {}
                  try {
                    body = JSON.parse(rawBody)
                  } catch {
                    body = {}
                  }
                  await syncHandler({ method: 'POST', query, body }, mockRes)
                })
                return
              }

              await syncHandler({ method: req.method || 'GET', query, body: {} }, mockRes)
              return
            } catch (err) {
              console.error('API sync error in Vite middleware:', err)
            }
          }

          next()
        })
      },
    },
  ],
  server: {
    port: 3000,
    open: true
  }
})
