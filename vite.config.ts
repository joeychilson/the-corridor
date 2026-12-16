import { defineConfig } from 'vite'

// Railway serves dist/public. Its build drops a Caddyfile beside that folder, which would be published if the game sat at
// the top of dist/.
export default defineConfig({
  build: { outDir: 'dist/public', rolldownOptions: { input: ['index.html', '404.html'] } },
})
