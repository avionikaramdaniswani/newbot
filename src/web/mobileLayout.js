export const storefrontLayout = `
@view-transition{navigation:auto}
main{padding-bottom:calc(112px + env(safe-area-inset-bottom))}
header div{padding-block:16px}header a{gap:10px}
.search{background:#f7f5f2;border:0;padding:5px 6px 5px 14px}
.banner-carousel{border-radius:18px}
#game,.section{margin-top:26px}
#game h2,.section h2{font-size:19px;letter-spacing:-.035em}
.grid{grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:18px 12px}
.card{align-items:stretch;text-align:left;gap:5px;line-height:1.35}
.card strong{font-size:13px;font-weight:600}
.card .mark{width:100%;border-radius:15px;margin:0}
section.account-check{padding:16px;border:1px solid #eee2d8;background:#fffbf7;border-radius:16px}
.hero{margin-top:6px}.hero h1{font-size:22px}
.package-tabs{position:relative;gap:18px}.diamond-card{border-radius:14px;padding:13px}
.bottom-nav{width:min(382px,calc(100% - 30px));bottom:calc(10px + env(safe-area-inset-bottom));padding:5px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));isolation:isolate;border:1px solid #e7ded6;border-radius:40px;background:#fffefa;box-shadow:0 6px 22px #472c161f}
.bottom-nav::before{content:"";position:absolute;z-index:-1;top:5px;bottom:5px;left:5px;width:calc((100% - 10px)/4);border-radius:32px;background:#ffdfc5;transform:translateX(calc(var(--tab-position,0)*100%));view-transition-name:shop-active-tab}
.bottom-nav:has(a:nth-child(2)[aria-current]){--tab-position:1}
.bottom-nav:has(a:nth-child(3)[aria-current]){--tab-position:2}
.bottom-nav:has(a:nth-child(4)[aria-current]){--tab-position:3}
.bottom-nav a{min-width:0;min-height:46px;gap:2px;border-radius:32px}
.bottom-nav a[aria-current]::before{display:none}
.bottom-nav a:hover,.bottom-nav a:focus-visible{background:transparent;border-radius:32px}
.bottom-nav a:active svg{transform:scale(.86)}
.bottom-nav svg{transition:transform .16s ease}
.bottom-nav a[aria-current] svg{animation:nav-arrive .25s ease-out both}
@keyframes nav-arrive{from{transform:translateY(2px) scale(.91)}to{transform:none}}
::view-transition-group(shop-active-tab){animation-duration:.25s}
@media(prefers-reduced-motion:reduce){@view-transition{navigation:none}.bottom-nav svg,.bottom-nav a[aria-current] svg{animation:none;transition:none}}
`

export const receiptLayout = `
@media screen{
body:has(.receipt){background:#f5f2ed}
.receipt{max-width:450px;padding-inline:clamp(12px,4vw,22px)}
.receipt header{height:64px}.receipt header a,.receipt header button{font-size:13px}
.receipt article{border-radius:18px 18px 0 0;padding:0 20px 18px;font:14px/1.5 system-ui;box-shadow:0 8px 24px #47342512}
.receipt .merchant{margin:0 -20px;padding:20px;border-radius:18px 18px 0 0;background:#ffdfc5;display:flex;align-items:center;justify-content:space-between;text-align:left;color:#492716}
.receipt .merchant b{font-size:21px}.receipt .merchant div{font-size:10px;font-weight:650;letter-spacing:.07em}
.receipt .overview{text-align:center;padding:20px 0 17px;border:0}
.receipt .overview strong{display:inline-flex;align-items:center;gap:6px;font:650 12px/1.6 system-ui;color:#83431d}
.receipt .overview strong:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.receipt .overview .done{color:#246745}.receipt .overview .failed{color:#933c31}
.receipt .amount{display:block;font:750 clamp(28px,8vw,38px)/1.3 system-ui;letter-spacing:-.05em;margin:3px 0}
.receipt time{font-size:12px}.receipt h1{font:700 16px/1.45 system-ui;margin-bottom:10px}
.receipt dl div{margin-top:5px}.receipt .item{font:650 14px/1.45 system-ui}
.receipt .item b,.receipt dd,.receipt time{font-variant-numeric:tabular-nums}
.receipt .transaction{padding-top:12px;text-align:left;font:12px/1.5 ui-monospace,monospace;color:#55514a}
}
@media print{.overview{text-align:center}.overview .amount{display:block;font:bold 20px/1.4 monospace}}
`
