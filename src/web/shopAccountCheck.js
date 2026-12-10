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
      showSelection()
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
    showSelection()
    result.textContent = ''
    if (!accountForm.checkValidity()) return
    timer = setTimeout(() => { ready = true; void check() }, delay)
  }

  accountForm.addEventListener('input', () => schedule(900))
  accountForm.addEventListener('submit', event => {
    event.preventDefault()
    schedule(0)
  })
}

function showSelection() {
  const label = document.querySelector('[data-selection]')
  if (!label) return
  const card = document.querySelector('.diamond-option input:checked:not(:disabled) + .diamond-card')
  label.textContent = card ? card.querySelector('b').textContent : 'Pilih paket'
  if (card) {
    const name = document.createElement('small')
    name.textContent = card.querySelector('strong').textContent
    label.prepend(name)
  }
  label.nextElementSibling.disabled = !card
}
document.addEventListener('change',showSelection)
window.addEventListener('pageshow',showSelection)
showSelection()
