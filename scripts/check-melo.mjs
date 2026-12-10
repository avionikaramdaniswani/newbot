const { MELO_H2H_API_KEY, MELO_H2H_SECRET_KEY } = process.env
if (!MELO_H2H_API_KEY || !MELO_H2H_SECRET_KEY) {
  console.error('Set MELO_H2H_API_KEY and MELO_H2H_SECRET_KEY in the server environment.')
  process.exit(1)
}

const base = 'https://api.melostore.id/api/v1/h2h'
async function get(path, authenticated = true) {
  const headers = { Accept: 'application/json' }
  if (authenticated) {
    headers['X-API-Key'] = MELO_H2H_API_KEY
    headers['X-Secret-Key'] = MELO_H2H_SECRET_KEY
  }
  const response = await fetch(base + path, {
    headers, redirect: 'error', signal: AbortSignal.timeout(10000)
  })
  if (!response.ok) throw new Error(path + ' returned HTTP ' + response.status)
  const result = await response.json()
  if (result?.success !== true) throw new Error(path + ' did not return success')
  return result
}

try {
  const balance = await get('/profile/balance')
  if (balance.data?.is_sandbox_mode !== true) throw new Error('Set the Melo account to Sandbox first.')
  const [catalog, nickname] = await Promise.all([
    get('/pricelists'), get('/check-nickname/games', false)
  ])
  const supported = nickname.games?.filter(game => /mobile.legends|free.fire|magic.chess|mcgg/i.test(game.name + ' ' + game.game_code))
  console.log(JSON.stringify({
    sandbox: true,
    catalogFields: Object.keys(catalog),
    nicknameGames: supported?.map(game => ({ code: game.game_code, name: game.name, zoneRequired: game.zone_required }))
  }, null, 2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
