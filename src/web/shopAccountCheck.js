for (const image of document.querySelectorAll('[data-variant-thumbnail]')) {
  image.addEventListener('error', () => image.remove(), { once:true })
  if (image.complete && !image.naturalWidth) image.remove()
}

const accountForm = document.querySelector('[data-account-check]')
if (accountForm) {
  const result = document.querySelector('[data-account-result]')
  const checkout = document.querySelector('[data-checkout-content]')
  let timer, running = false, ready = false, revision = 0

  async function check() {
    if (!ready || running || !accountForm.checkValidity()) return
    ready = false
    running = true
    const current = revision
    result.textContent = 'Sedang mengecek akun…'
    const body = new URLSearchParams(new FormData(accountForm))
    body.set('packages', new URLSearchParams(location.search).get('packages') || '')
    try {
      const response = await fetch(accountForm.action, { method:'POST', body })
      if (!response.ok) throw new Error('Lookup failed')
      const page = new DOMParser().parseFromString(await response.text(), 'text/html')
      if (current !== revision) return
      const lookup = page.querySelector('[data-account-result]')
      if (!lookup) throw new Error('Missing result')
      result.replaceChildren(...lookup.childNodes)
      const updatedCheckout = page.querySelector('[data-checkout-content]')
      if (checkout && updatedCheckout) checkout.replaceChildren(...updatedCheckout.childNodes)
    } catch {
      if (current === revision) result.textContent = 'Cek akun gagal. Ubah ID atau server untuk mencoba lagi.'
    } finally {
      running = false
      if (ready) void check()
    }
  }

  function schedule(delay) {
    revision++
    ready = false
    clearTimeout(timer)
    for (const input of checkout?.querySelectorAll('input[name=pack], button[type=submit], button:not([type])') || []) input.disabled = true
    if (!accountForm.checkValidity()) {
      result.textContent = 'Lengkapi User ID dan Server ID.'
      return
    }
    result.textContent = 'Menunggu selesai mengetik…'
    timer = setTimeout(() => { ready = true; void check() }, delay)
  }

  accountForm.addEventListener('input', () => schedule(900))
  accountForm.addEventListener('submit', event => {
    event.preventDefault()
    schedule(0)
  })
}
