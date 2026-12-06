import { createHash } from 'node:crypto'

export function createVipayment(env = process.env, request = fetch) {
  const { VIPAYMENT_API_ID: id, VIPAYMENT_API_KEY: key, VIPAYMENT_ML_NICKNAME_CODE: nicknameCode } = env
  const configured = Boolean(id && key)
  const services = JSON.parse(env.VIPAYMENT_ML_SERVICES || '{}')
  const service = pack => Object.hasOwn(services, pack) && typeof services[pack] === 'string' ? services[pack].trim() : ''

  async function call(type, fields) {
    const sign = createHash('md5').update(id + key).digest('hex')
    const response = await request('https://vip-reseller.co.id/api/game-feature', {
      method: 'POST', body: new URLSearchParams({ key, sign, type, ...fields }),
      signal: AbortSignal.timeout(8000), redirect: 'error'
    })
    if (!response.ok) throw new Error('VIPayment HTTP ' + response.status)
    const result = await response.json()
    if (type === 'services' && result?.result !== true && typeof result?.message === 'string') {
      const message = [key, sign, id].filter(Boolean).reduce(
        (value, secret) => value.replaceAll(secret, '[disembunyikan]'), result.message
      ).replace(/[\r\n]+/g, ' ').slice(0, 240)
      throw Object.assign(new Error('vip_rejected'), { providerMessage: message })
    }
    return result
  }

  return {
    configured, service, nicknameEnabled: configured && Boolean(nicknameCode),
    services: () => call('services', { filter_status: 'available' }),
    nickname: (target, additional_target) => call('get-nickname', { code: nicknameCode, target, additional_target }),
    order: (service, data_no, data_zone) => call('order', { service, data_no, data_zone }),
    status: trxid => call('status', { trxid })
  }
}

export function mobileLegendsTarget(account) {
  return typeof account === 'string' && account.trim().match(/^(\d{1,20})\s*\(\s*(\d{1,12})\s*\)$/)
}
