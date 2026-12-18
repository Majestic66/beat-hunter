import path from 'node:path'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  server: { port: 3000, host: '0.0.0.0' },
  build: {
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom/client'] } } },
  },
  plugins: [
    react(),
    {
      name: 'beat-offline',
      apply: 'build',
      writeBundle(options) {
        const dir = options.dir || 'dist'
        const core = [
          '/',
          '/manifest.webmanifest',
          '/beat.svg',
          '/icon-192.png',
          '/icon-512.png',
          '/art/stage.webp',
          '/art/headliners.webp',
          ...fs.readdirSync(path.join(dir, 'assets')).map((p) => '/assets/' + p),
        ]
        const media = fs
          .readdirSync(path.join(dir, 'art'))
          .filter((p) => p.endsWith('.webp') && !core.includes('/art/' + p))
          .map((p) => '/art/' + p)
        const template = fs.readFileSync('offline-worker.js', 'utf8')
        const h = createHash('sha256').update(template)
        for (const file of [...core, ...media])
          h.update(file).update(fs.readFileSync(path.join(dir, file === '/' ? 'index.html' : file)))
        fs.writeFileSync(
          path.join(dir, 'sw.js'),
          template
            .replace('__REVISION__', h.digest('hex').slice(0, 16))
            .replace('__CORE__', JSON.stringify(core))
            .replace('__MEDIA__', JSON.stringify(media)),
        )
      },
    },
  ],
  esbuild: { pure: ['console.log'] },
  resolve: { alias: { '@': path.resolve(__dirname, '.') } },
})
