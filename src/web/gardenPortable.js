export function createPortableArena() {
  const canvas = document.createElement('canvas')
  canvas.className = 'arena-canvas'
  canvas.setAttribute('aria-hidden','true')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  let field, state, selection, frame
  let drawnAt = 0
  const project = (lane,depth) => [400+(lane-1)*(.72+depth*.36)*209,105+depth*465]
  function oval(x,y,width,height,color) {
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,width,height,0,0,Math.PI*2)
    ctx.fill()
  }
  function paint(time) {
    if (!field?.isConnected) return
    frame=requestAnimationFrame(paint)
    if (time-drawnAt<30) return
    drawnAt=time
    const backdrop=ctx.createLinearGradient(0,0,0,645)
    backdrop.addColorStop(0,'#162e2a')
    backdrop.addColorStop(1,'#41674a')
    ctx.fillStyle=backdrop
    ctx.fillRect(0,0,800,645)
    for(let lane=0;lane<3;lane++) {
      const [x,y]=project(lane,0)
      const [endX,endY]=project(lane,1)
      ctx.fillStyle='#aa865d'
      ctx.beginPath()
      ctx.moveTo(x-61,y)
      ctx.lineTo(x+61,y)
      ctx.lineTo(endX+100,endY)
      ctx.lineTo(endX-100,endY)
      ctx.closePath()
      ctx.fill()
    }
    for (let index=0;index<9;index++) {
      const [x,y]=project(index%3,.55+Math.floor(index/3)*.14)
      oval(x,y,79,25,'#587746')
      oval(x,y-6,78,24,selection?.index===index?'#d7b96b':'#88a95d')
      const unit=state.board[index]
      if (!unit) continue
      for(let rank=0;rank<unit.rank;rank++) {
        const stem=x+(rank-(unit.rank-1)/2)*24
        oval(stem,y-8,21,8,'#53723f')
        if(unit.kind==='labu') {
          oval(stem,y-27,21,19,'#e88936')
          oval(stem,y-30,13,16,'#f4a04b')
          oval(stem,y-47,5,8,'#546d41')
        } else {
          const mint=unit.kind==='mint'
          oval(stem,y-30,6,22,'#4b713c')
          oval(stem-10,y-29,14,6,mint?'#70cda5':'#acd271')
          oval(stem+10,y-40,14,7,mint?'#9ce6bb':'#c3df86')
          oval(stem,y-51,7,10,'#d7e98f')
        }
      }
    }
    ctx.fillStyle='#895b40'
    ctx.fillRect(88,568,624,15)
    for(const x of [96,300,500,704]) {
      ctx.fillStyle='#d1a372'
      ctx.fillRect(x-6,545,12,48)
    }
    if(state.phase!=='battle') return
    state.enemies.forEach((enemy,lane)=>{
      if(enemy.hp<=0 || enemy.position>=100)return
      const [x,y]=project(lane,(enemy.position/100+(time%650)/650*.10)*.96)
      oval(x,y,20,8,'#735f48')
      const bob=Math.sin(time/65)*4
      for(let segment=0;segment<3;segment++)oval(x,y-12-segment*9+bob,13,11,enemy.max>=34?'#a381a9':'#ad714e')
      oval(x-5,y-11+bob,2,3,'#ffe2a6')
      oval(x+5,y-11+bob,2,3,'#ffe2a6')
      if(state.board.some((unit,index)=>unit && index%3===lane)) {
        const [fromX,fromY]=project(lane,.62)
        const progress=(time%420)/420
        oval(fromX+(x-fromX)*progress,fromY+(y-fromY)*progress-28,5,5,'#f9dd82')
      }
    })
  }
  function mount(nextField,nextState,nextSelection) {
    cancelAnimationFrame(frame)
    field=nextField
    state=nextState
    selection=nextSelection
    if (!field) return
    canvas.width=800
    canvas.height=645
    field.classList.add('arena-3d')
    field.prepend(canvas)
    for(const button of field.querySelectorAll('[data-tile]')) {
      const index=Number(button.dataset.tile)
      const [x,y]=project(index%3,.55+Math.floor(index/3)*.14)
      button.style.left=x/8+'%'
      button.style.top=y/6.45+'%'
    }
    paint(performance.now())
  }
  return {mount}
}
