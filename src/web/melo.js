export function createMelo(env = process.env, fetcher = fetch) {
  const key = env.MELO_H2H_API_KEY
  const secret = env.MELO_H2H_SECRET_KEY
  const configured = Boolean(key && secret)
  const sandbox = env.MELO_H2H_MODE !== 'production'
  async function request(path, body) {
    if (!configured) throw new Error('melo_credentials')
    const response = await fetcher('https://api.melostore.id/api/v1/h2h' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Accept:'application/json', 'Content-Type':'application/json', 'X-API-Key':key, 'X-Secret-Key':secret },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000), redirect:'error'
    })
    if (!response.ok) throw Object.assign(new Error('melo_http_' + response.status), { statusCode: response.status })
    const result = await response.json()
    if (result.success !== true) throw new Error('melo_rejected')
    return result
  }
  async function services() {
    const directory = await request('/pricelists/categories')
    if (!Array.isArray(directory.data)) throw new Error('melo_rejected')
    const brands = directory.data.filter(brand =>
      brand.brand_id != null && /^Mobile Legends\b/i.test(brand.name?.trim()))
    const items = []
    for (const brand of brands) {
      const seen = new Set()
      let cursor
      do {
        const params = new URLSearchParams({ brand_id:String(brand.brand_id), limit:'500' })
        if (cursor) params.set('cursor',cursor)
        const result = await request('/pricelists?' + params)
        if (!Array.isArray(result.data)) throw new Error('melo_rejected')
        for (const item of result.data) {
          const fields = result.meta?.inquiry_forms?.[item.inquiry_form_key]?.fields
          items.push({
            code:item.sku_code, name:item.name, game:brand.name.trim(),
            price:item.price, status:item.status, region:regionFor(brand.name),
            simple:Array.isArray(fields) && fields.some(f => f.key === 'customer_target_zone')
              && fields.every(f => ['customer_target','customer_target_zone'].includes(f.key) && !f.options?.length)
          })
        }
        if (!result.meta?.pagination?.has_more) break
        cursor = result.meta.pagination.next_cursor
        if (!cursor || seen.has(cursor)) throw new Error('melo_rejected')
        seen.add(cursor)
      } while (cursor)
    }
    return items
  }
  return {
    configured, sandbox, services,
    balance: async () => (await request('/profile/balance')).data,
    nickname: async (target, zone) => (await request('/check-nickname', {
      game_code:'mobile-legends', customer_target:target, customer_target_zone:zone
    })).data,
    order: async (sku, target, zone, reference, maxPrice) => (await request('/transaction', {
      sku_code:sku, customer_target:target, customer_target_zone:zone,
      buyer_trx_id:reference, sandbox_mode:sandbox, max_price:maxPrice
    })).data,
    status: async reference => (await request('/transaction/' + encodeURIComponent(reference))).data
  }
}

function regionFor(brand) {
  const value = brand.trim().replace(/^Mobile Legends(?::\s*Bang Bang)?\s*/i,'').replace(/[()]/g,'').trim().toLowerCase()
  if (['','global'].includes(value)) return ''
  return ({
    indonesia:'ID',id:'ID', brazil:'BR',br:'BR', malaysia:'MY',my:'MY',
    singapore:'SG',sg:'SG', thailand:'TH',th:'TH', vietnam:'VN',vn:'VN',
    philippines:'PH',ph:'PH', turkey:'TR',tr:'TR', russia:'RU',ru:'RU'
  })[value] || null
}
