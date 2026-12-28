import { defineConfig } from 'vitest/config'
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide'
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit'

export default defineConfig({
  base: '/crypto-lab-quantum-entropy/',
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'quantum-entropy-python-kit.zip', prefix: 'quantum-entropy-python-kit' }),
  ],
  build: {
    outDir: 'dist',
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
