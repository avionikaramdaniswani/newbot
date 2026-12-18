// Keep the sky and foot line aligned with the battle camera.
let backdrop
export function showFigure(host,index,name,portraits,idleFrames){
  backdrop??=document.getElementById('sky').toDataURL()
  host.style.backgroundImage='url('+backdrop+')'
  const img=new Image()
  img.alt=name
  img.className=index===1?'swordHero':'fieldHero'
  img.onerror=()=>{
    const retry=document.createElement('button')
    retry.textContent='Muat ulang '+name
    retry.onclick=()=>showFigure(host,index,name,portraits,idleFrames)
    host.replaceChildren(retry)
  }
  img.src=index===1?idleFrames[0]:index<5?portraits[index]:'/rpg/figure/'+index+'.webp'
  host.replaceChildren(img)
}
