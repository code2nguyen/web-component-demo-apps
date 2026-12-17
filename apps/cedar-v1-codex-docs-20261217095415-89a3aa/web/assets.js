import { cp, mkdir, rename } from 'node:fs/promises'
// Keep a fresh client-only tree for trial.mjs measure.
await mkdir('web/.svelte-kit', { recursive: true })
try {
  await rename('dist', 'web/.svelte-kit/previous-assets-' + Date.now())
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
await cp('web/build/client', 'dist', { recursive: true })
