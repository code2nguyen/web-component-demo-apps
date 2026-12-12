import '../scripts/env.mjs'
import { buildApp } from './app.mjs'

const port = Number(process.env.PORT ?? 4173)
const host = process.env.HOST ?? '127.0.0.1'
const app = await buildApp()
await app.listen({ port, host })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => app.close().then(() => process.exit(0)))
