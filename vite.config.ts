/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { templateCompilerOptions } from '@tresjs/core'

export default defineConfig({
  plugins: [vue({ ...templateCompilerOptions })],
  optimizeDeps: { include: ['three', '@tresjs/core', '@tresjs/cientos', '@tresjs/post-processing', 'gsap', 'pinia'] },
  test: {
    environment: 'jsdom',
    passWithNoTests: true,
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
})
