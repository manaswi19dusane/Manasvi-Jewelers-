import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { contactApi } from './server/contacts.mjs'

function installContacts(server: ViteDevServer | PreviewServer) {
  server.middlewares.use(contactApi())
}

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'showroom-contacts',
    configureServer: installContacts,
    configurePreviewServer: installContacts,
  }],
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.private/**', '**/*.sqlite*'] },
    watch: { ignored: ['**/.private/**'] },
  },
})
