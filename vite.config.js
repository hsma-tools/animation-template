import { defineConfig } from 'vite';
import { animPlugin } from './tools/server-plugin.mjs';

export default defineConfig({
  base: './',
  plugins: [animPlugin()],
  server: {
    port: 5173,
    watch: { ignored: ['**/audio/**', '**/.venv/**', '**/out/**', '**/reference/**', '**/.cache/**'] },
  },
});
