const login=location.hash.match(/^#login=([a-f0-9]{64})$/)?.[1]
if(login){
  history.replaceState(null,'',location.pathname)
  const status=document.querySelector('[role=status]')
  const links=document.querySelectorAll('a')
  links.forEach(a=>a.inert=true)
  status.hidden=false
  status.textContent='Menghubungkan Mution ID…'
  try{
    // The hub reuses private anime launch tickets for the shared Mution ID cookie.
    const res=await fetch('/watch/account',{method:'POST',
      headers:{'Content-Type':'application/json','X-Sea-App':'watch'},
      body:JSON.stringify({action:'login',scope:'anime',login}),signal:AbortSignal.timeout(12000)})
    if(!res.ok||!(await res.json()).id)throw Error()
    status.hidden=true
    try{localStorage.setItem('sea-watch-change',String(Date.now()))}catch{}
  }catch{
    status.textContent='Tautan masuk gagal. Periksa akun lewat Mution ID.'
  }finally{links.forEach(a=>a.inert=false)}
}
