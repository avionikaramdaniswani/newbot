try { process.loadEnvFile?.('.env') } catch {}
await import('./src/index.js')
