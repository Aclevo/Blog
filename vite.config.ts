/// <reference types="node" />
// Node types are scoped to this config file: the app itself is built for the
// browser and workerd, where these globals do not exist.
import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { spawnSync } from 'node:child_process'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/*
  Posts are authored as Markdown in content/posts/. `bun run content` compiles
  them into src/content/posts.generated.ts, and every build, test and typecheck
  script runs it. During dev this watcher reruns the compiler when a post is
  saved or added, so writing needs nothing but the .md file.
*/
function contentLayer(): Plugin {
  const rebuild = (file: string) => {
    if (!/[\\/]content[\\/]posts[\\/][^\\/]+\.mdx?$/.test(file)) return
    const run = spawnSync('bun', ['scripts/build-content.ts'], { stdio: 'inherit' })
    if (run.status !== 0) console.error('content: build failed; the previous post data is still in use')
  }
  return {
    name: 'aclevo-content',
    configureServer(server) {
      server.watcher.add('content/posts')
      for (const event of ['add', 'change', 'unlink'] as const) server.watcher.on(event, rebuild)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare(), contentLayer()],
  server: { port: 5186, strictPort: false },
})
