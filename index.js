import { readFileSync } from 'node:fs'

try {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env')
  }
} catch (error) {
  console.warn('Info .env (loadEnvFile):', error.message)
}

if (!process.env.MONGODB_URI || !process.env.ADMIN_TOKEN) {
  try {
    const raw = readFileSync('.env', 'utf8').replace(/^\uFEFF/, '')
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq <= 0) continue
      const key = trimmed.slice(0, eq).trim()
      let val = trimmed.slice(eq + 1).trim()
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1)
      }
      if (!(key in process.env)) process.env[key] = val
    }
  } catch (error) {
    console.warn('Gagal membaca file .env:', error.message)
  }
}

await import('./src/index.js')
