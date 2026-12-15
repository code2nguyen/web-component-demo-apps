// Loads .env (if any) from the app root, then applies the documented local defaults from .env.example.
import { config } from 'dotenv'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
config({ path: resolve(root, '.env'), quiet: true })
config({ path: resolve(root, '.env.example'), quiet: true })
export const appRoot = root
