import { defineConfig } from 'vite';
import { animPlugin } from './tools/server-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [animPlugin()],
  server: {
    port: 5173,
    // Codespaces serves the forwarded port at <name>-5173.app.github.dev; Vite refuses unknown hosts otherwise.
    allowedHosts: ['.app.github.dev'],
    watch: { ignored: ['**/audio/**', '**/.venv/**', '**/out/**', '**/reference/**', '**/.cache/**', '**/docs/**'] },
  },
});
