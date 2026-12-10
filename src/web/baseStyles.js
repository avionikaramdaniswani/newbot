export const baseStyles = `
:root {
  --bg:#f8f8f7; --surface:#fff; --border:#e8e6e3; --text:#232322; --muted:#686562;
  --primary:#ad4012; --primary-hover:#8c310b; --peach:#ffead9;
}
body { font-family:system-ui,"Segoe UI",sans-serif; color:var(--text); background:var(--bg); }
button,input,select { font-family:inherit; }
input:not([type=checkbox],[type=radio],[type=hidden]),select {
  min-width:0; max-width:100%; border-radius:9px;
}
input:not([type=checkbox],[type=radio]):focus,select:focus {
  outline:0; border-color:#de7843; box-shadow:0 0 0 3px #ffead9;
}
button:focus-visible,a:focus-visible { outline:2px solid var(--primary); outline-offset:3px; }
.btn { border-radius:9px; min-height:38px; font-weight:600; }
.panel,.stat-strip { border-radius:14px; min-width:0; }
.panel-head h2 { font-size:15px; letter-spacing:-.02em; }
.brand-dot,header .brand {
  width:30px; height:30px; border-radius:9px 9px 9px 3px; background:#ffbc8d;
  color:#542609; font:800 18px/1 system-ui;
}
@media(max-width:600px) {
  input:not([type=checkbox],[type=radio]),select { font-size:16px; }
  .btn { min-height:42px; }
}
`
