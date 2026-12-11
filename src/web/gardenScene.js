import * as THREE from './three.module.js'

export function createGardenScene() {
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setClearColor(0x302519)
  renderer.domElement.setAttribute('aria-hidden','true')
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-5.1,5.1,4.1,-4.1,.1,80)
  camera.position.set(0,13,10)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  scene.add(new THREE.HemisphereLight(0xfff4d8,0x62785f,2.5))
  const light = new THREE.DirectionalLight(0xffedd1,3)
  light.position.set(-5,8,4)
  scene.add(light)

  const materials = new Map()
  const box = new THREE.BoxGeometry(1,1,1)
  const sphere = new THREE.SphereGeometry(1,16,12)
  function piece(parent,geometry,color,position,scale) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.8}))
    const mesh = new THREE.Mesh(geometry,materials.get(color))
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    parent.add(mesh)
    return mesh
  }
  const ground = new THREE.Group()
  scene.add(ground)
  piece(ground,box,0x786443,[0,-.52,0],[8.2,.8,8.2])
  for (let lane=0;lane<3;lane++) {
    const x = (lane-1)*2.35
    piece(ground,box,0x87704d,[x,-.1,-1.82],[2.04,.16,4.2])
    for (let slab=0;slab<6;slab++) {
      piece(ground,box,slab%2 ? 0xad8a5b : 0xb89663,[x,-.035,-3.51+slab*.65],[1.82,.13,.58])
    }
    piece(ground,box,0x634c37,[x,.15,-3.8],[1.85,.4,.24])
    for (let row=0;row<3;row++) {
      piece(ground,box,(row+lane)%2?0x9a7951:0xa7895c,[x,-.03,.48+row*1.03],[1.95,.24,.92])
    }
  }
  for (const x of [-3.65,3.65]) {
    for (let z=-3.6;z<=3.6;z+=.9) {
      piece(ground,sphere,0x426d42,[x,.21,z],[.36,.42,.38])
      piece(ground,sphere,0x759c51,[x-.12,.49,z+.08],[.25,.28,.27])
    }
  }
  piece(ground,box,0x826f56,[0,.13,3.61],[6.6,.55,.34])
  for (const x of [-3.25,-1.08,1.08,3.25]) piece(ground,box,0xd3a56d,[x,.42,3.61],[.22,.98,.25])

  const actors = new THREE.Group()
  scene.add(actors)
  for (const x of [-3.63,3.63]) {
    for (const z of [-3.2,3.15]) {
      piece(ground,box,0x6e5036,[x,.35,z],[.28,.92,.28])
      piece(ground,sphere,0xffb740,[x,.89,z],[.18,.26,.18])
    }
  }
  const tilePosition = index => [(index%3-1)*2.35,.11,.48+Math.floor(index/3)*1.03]
  let enemyActors = []
  let shots = []
  let currentField
  function fit() {
    if (!currentField?.isConnected) return
    const width = currentField.clientWidth
    const height = currentField.clientHeight
    if (!width || !height) return
    const aspect = width/height
    const halfWidth = Math.max(4.25,3.5*aspect)
    camera.left = -halfWidth
    camera.right = halfWidth
    camera.top = halfWidth/aspect
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setSize(width,height,false)
    for (const button of currentField.querySelectorAll('[data-tile]')) {
      const point = new THREE.Vector3(...tilePosition(Number(button.dataset.tile))).project(camera)
      button.style.left = (point.x+1)*50+'%'
      button.style.top = (1-point.y)*50+'%'
    }
  }
  const resize = new ResizeObserver(fit)
  renderer.domElement.className = 'arena-canvas'

  function mount(field,state,selection) {
    if (!field) {
      resize.disconnect()
      currentField = null
      return
    }
    if (field !== currentField) {
      resize.disconnect()
      currentField = field
      field.classList.add('arena-3d')
      field.prepend(renderer.domElement)
      resize.observe(field)
      fit()
    }
    actors.clear()
    shots = []
    for (let index=0;index<state.board.length;index++) {
      const [x,y,z] = tilePosition(index)
      const unit = state.board[index]
      if (unit) piece(actors,sphere,0x5e8244,[x,y+.035,z],[.42,.033,.28])
      if (selection?.index === index) piece(actors,box,0xffdf87,[x,y+.01,z],[1.91,.07,.89])
      if (!unit) continue
      for (let stem=0;stem<unit.rank;stem++) {
        const sx=x+(stem-(unit.rank-1)/2)*.31
        if (unit.kind === 'labu') {
          piece(actors,sphere,0xe78a34,[sx,.36,z],[.34,.29,.28])
          piece(actors,box,0x547237,[sx,.65,z],[.09,.16,.09])
        } else {
          piece(actors,box,unit.kind==='mint'?0x4ba881:0x76aa45,[sx,.41,z],[.1,.61,.1])
          for (const side of [-1,1]) piece(actors,sphere,unit.kind==='mint'?0x82dbab:0xb5d56c,
            [sx+side*.16,.52,z],[.23,.09,.12]).rotation.z=side*.44
          piece(actors,sphere,0xcfe98a,[sx,.72,z],[.14,.14,.15])
        }
      }
    }
    enemyActors = state.phase === 'battle' ? state.enemies.flatMap((enemy,lane) => {
      if (enemy.hp<=0 || enemy.position>=100) return []
      const group = new THREE.Group()
      actors.add(group)
      const x = (lane-1)*2.35
      group.position.set(x,.25,-3.65+(enemy.position-10)*.034)
      for (let segment=0;segment<3;segment++) piece(group,sphere,enemy.max>=34?0x69456c:0x9a693f,
        [0,0,segment*.17],[.23,.18,.24])
      for (const side of [-1,1]) piece(group,sphere,0xffdf99,[side*.09,.06,.48],[.055,.05,.05])
      for (const [index,unit] of state.board.entries()) {
        if (!unit) continue
        const distance = Math.abs(index%3-lane)
        if (distance && (distance!==1 || unit.kind!=='labu')) continue
        const [fromX,,fromZ] = tilePosition(index)
        const shot = piece(actors,sphere,unit.kind==='labu'?0xffcf72:0xd9ff94,[fromX,.55,fromZ],[.095,.095,.095])
        shots.push({shot,fromX,fromZ,target:group})
      }
      return [{group,position:enemy.position}]
    }) : []
  }

  let lastFrame = 0
  renderer.setAnimationLoop(time => {
    if (!currentField?.isConnected || time-lastFrame<32) return
    lastFrame=time
    for (const {group,position} of enemyActors) {
      group.position.z += (-3.65+position*.034-group.position.z)*.13
      group.position.y = .24+Math.sin(time*.015)*.07
    }
    const progress = (time%450)/450
    for (const {shot,fromX,fromZ,target} of shots) {
      shot.position.x = THREE.MathUtils.lerp(fromX,target.position.x,progress)
      shot.position.z = THREE.MathUtils.lerp(fromZ,target.position.z,progress)
      shot.position.y = .35 + Math.sin(progress*Math.PI)*.4
    }
    renderer.render(scene,camera)
  })
  return {mount}
}
