import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Relative paths let the build run from a GitHub Pages project URL.
  base: './',
  plugins: [react()],
});
