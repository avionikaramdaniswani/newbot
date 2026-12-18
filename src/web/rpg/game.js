export const enemies=['Slime Lumut','Sayap Malam','Penjaga Tulang','Kesatria Tulang','Raja Abu']
export const slots=['Pedang','Zirah','Cincin','Jubah']
export const rarity=['Biasa','Langka','Epik','Legenda']
export const price=item=>10*(1+item.rank)+5*item.plus
export const cost=item=>20*(1+item.plus)
export function fresh(){
  return {floor:0,run:1,level:1,xp:0,gold:0,hp:100,potions:2,cd:0,phase:'ready',
    bag:[{id:1,type:0,rank:0,power:2,plus:0}],gear:[1,null,null,null],serial:1,version:0}
}
export function stats(s){
  const power=s.gear.map(id=>s.bag.find(i=>i.id===id)?.power||0)
  const scale=1+(s.run-1)*.4
  return {attack:10+2*s.level+power[0]+power[2],defense:power[1]+power[3],
    max:90+s.level*10,enemy:Math.round([50,73,100,130,210][s.floor]*scale),
    damage:Math.round([6,9,12,15,21][s.floor]*scale)}
}
// One turn includes the counterattack. Only completed turns change progress.
export function step(s,action,id,random=Math.random){
  const p=stats(s)
  const item=s.bag.find(i=>i.id===id)
  if(action==='start' && ['ready','dead'].includes(s.phase)){
    Object.assign(s,{phase:'fight',foe:p.enemy,hp:p.max,cd:0,potions:2})
  }else if(s.phase==='fight'){
    if(action==='heal' && s.potions && s.hp<p.max){
      s.potions--
      s.hp=Math.min(p.max,s.hp+Math.ceil(p.max*.45))
    }else if(action==='hit'||(action==='skill'&&!s.cd)){
      s.foe=Math.max(0,s.foe-p.attack*(action==='skill'?3:1))
      s.cd=action==='skill'?4:Math.max(0,s.cd-1)
      if(s.foe){
        s.hp=Math.max(0,s.hp-Math.max(2,p.damage-p.defense))
        if(!s.hp)s.phase='dead'
      }else{
        s.phase='chest'
        s.gold+=25*(1+s.floor)
        s.xp+=40+s.floor*10
        if(s.xp>=100){
          s.xp-=100
          s.level++
          s.hp=stats(s).max
        }
      }
    }else return false
  }else if(action==='open' && s.phase==='chest' && s.bag.length<32){
    const roll=random()
    const rank=Math.max(s.floor===4?2:0,roll<.04?3:roll<.2?2:roll<.55?1:0)
    s.bag.push({id:++s.serial,type:Math.floor(random()*4),power:s.run+2+rank*3+s.floor,rank,plus:0})
    s.phase='loot'
  }else if(action==='next' && s.phase==='loot'){
    if(++s.floor===5){s.floor=0;s.run++}
    s.phase='ready'
    s.hp=p.max
    s.potions=2
    s.cd=0
  }else if(item && action==='equip'){
    s.gear[item.type]=id
  }else if(item && action==='sell' && !s.gear.includes(id)){
    s.gold+=price(item)
    s.bag.splice(s.bag.indexOf(item),1)
  }else if(item && action==='upgrade' && item.plus<10 && s.gold>=cost(item)){
    s.gold-=cost(item)
    item.plus++
    item.power+=2
  }else return false
  s.version++
  return true
}
