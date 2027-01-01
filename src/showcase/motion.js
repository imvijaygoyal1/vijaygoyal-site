const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const stage=$('.stage'),home=$('#home'),phones=$$('.phone'),icons=$$('.icons a'),beams=$$('.beams i'),lights=$$('.light'),caps=$$('.captions a'),halves=$$('.word span'),intro=[$('.first'),$('.details'),$('.selected')],meter=$('.meter'),marks=$$('.meter button'),panels=$$('.copy'),studio=$('.studio')
const compact=matchMedia('(max-width:700px) and (orientation:portrait), (max-aspect-ratio:4/5)'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=x=>Math.max(0,Math.min(x,1)), smooth=x=>x*x*(3-2*x), fade=(p,a,b)=>smooth(clamp((p-a)/(b-a))),mix=(a,b,t)=>a+(b-a)*t

const modes=['home','work','xbill','split','handover','spade','hand','selected']
const closeups=$$(".cut"),subheads=$$(".detail-copy")
let W,H,travel,mobile,origin,tile,paths,tiles,finalW,finalY,pair,showY,scheduled=false,last=-1,distY=0
for(const screen of $$('.screen')){
 screen.insertAdjacentHTML('beforeend','<div aria-hidden="true" class="island"></div><div aria-hidden="true" class="bar">9:41<svg viewBox="0 0 67 12" fill="currentColor"><path d="M0 11V8h3v3zm4.6 0V6h3v5zm4.6 0V4h3v7zm4.6 0V1h3v10zM21 4q7.5-7.5 15 0l-1.7 1.7q-5.8-5.8-11.6 0zm3 3q4.5-4.5 9 0l-1.8 1.7q-2.7-2.7-5.4 0zm3 2.9q1.5-1.6 3 0L28.5 12z"/><rect x="40" y="1" width="24" height="10" rx="3" stroke="currentColor" stroke-width="1" fill="none"/><rect x="42" y="3" width="20" height="6" rx="1.5"/><path d="M65.5 4q3 2 0 4z"/></svg></div>')
}
const dialog=$('#demo'), slot=$('.demo-slot'), done=$('.done')
const nativeScroll=CSS.supports('animation-timeline:scroll(root block)') && CSS.supports('animation-range:0px 100px')
let cssMotion=false, previousStep=-1
function measure(){
 W=stage.clientWidth;H=stage.clientHeight;mobile=compact.matches
 travel=Math.max(1,home.offsetHeight-H)
 cssMotion=nativeScroll && !reduce.matches
 home.style.setProperty('--step', travel/7+'px')
 home.classList.toggle('native-motion',cssMotion)
 previousStep=-1
 if(cssMotion){
   studio.style.removeProperty('opacity')
   beams.forEach(b=>{b.style.removeProperty('opacity');b.style.removeProperty('visibility')})
   marks.forEach((b,i)=>{b.style.removeProperty('--fill');b.style.setProperty('--index',i)})
 }
 const top=stage.getBoundingClientRect().top
 for(const el of [...halves,...intro])el.style.transform='none'
 origin=halves.map(el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2-top]})

 const tiny=H<560&&!mobile

 tile=Math.min(W*(mobile?.228:.142),H*.22,245)

 const two=Math.min(W*(mobile?.39:.317),H*.365)
 const mainW=mobile?Math.min(W*.58,H*(H<741?.238:.259)):Math.min(H*.37,W*.375,590)
 const cx=mobile?W*.5:W*.734, cy=mobile?H*(H<741?.666:.66):H*.534
 finalW=Math.min(W*(mobile?.401:.297),H*(tiny?.231:.286))
 finalY=H*(mobile?.533:tiny?.54:.538)
 pair=finalW*(mobile?.578:.62)
 showY=mobile?H*.583:H*.514
 paths=[];tiles=[]
 for(let i=0;i<2;i++){
  const side=i*2-1, x=mobile?W*(.5+side*.182):W*(.735+side*.106)
  const hx=W/2+side*two*(mobile?.597:.645)
  const parked=[mobile?W*1.4:W*1.28,H*.77,mainW*.71,16,-23,0]
  const spotlight=[cx,cy,mainW,(mobile?3:5)*-side,side*12,1]
  const pitch=[hx,H*(mobile?.53:.535),two,side*(mobile?7:10),-side*19,1]
  const end=[W/2+side*pair,finalY,finalW,0,-side*5,1]
  const ic=[x,showY,tile,0,0,0]
  const zoomWidth=mobile?Math.min(W*.83,H*.514):Math.min(W*.382,H*.78,770)
  const lift=i===0?.396:.462
  const close=[cx,H*(mobile?.65:.54)-zoomWidth*lift,zoomWidth,0,0,1]
  const out=[-W*.36,H*.69,mainW*.85,-15,23,0]
  const pose=(j,active,other)=>i===j?active:other
  paths.push([
   [0,...ic],[1.19,...ic],
   [1.82,...pose(0,spotlight,parked)],
   [2.12,...pose(0,spotlight,parked)],
   [2.71,...pose(0,close,parked)],
   [3.26,...pose(0,close,parked)],
   [3.94,...pitch],[4.06,...pitch],
   [4.83,...pose(1,spotlight,out)],
   [5.12,...pose(1,spotlight,out)],
   [5.71,...pose(1,close,out)],
   [6.26,...pose(1,close,out)],
   [6.93,...end],[7,...end]
  ])
  closeups[i].style.width=(mobile?Math.min(W*.90,540):Math.min(W*.433,740,H*1.06))+'px'
  tiles.push([[0,...origin[i],tile*.2,0],[.16,...origin[i],tile*.22,0],[.39,...origin[i],tile*.55,.84],[.88,x,showY,tile,1],[1.14,x,showY,tile,1],[1.66,...(i===0?[mix(x,cx,.48),mix(showY,cy,.48),mix(tile,mainW,.43),0]:[W*1.19,showY,tile*.6,0])]])
  phones[i].style.width=mainW+'px';icons[i].style.width=tile+'px'
 }
 distY=H*(mobile?.045:.07)
 last=-1;render()
}
function sample(path,p){
 let idx=1
 while(idx<path.length-1&&p>path[idx][0])idx++
 const a=path[idx-1],b=path[idx],t=fade(p,a[0],b[0])
 return a.slice(1).map((v,k)=>mix(v,b[k+1],t))
}
function vis(el,a,active=false){
 el.style.opacity=a
 el.style.visibility=a<.002?'hidden':'visible'
 el.style.pointerEvents=active?'auto':'none'
 if(el.matches("a, .meter, .selected, article, .cut")) el.inert=!active
}
const label=$('.cursor-tag'), fine=matchMedia('(hover:hover) and (pointer:fine)')
function hideLabel(){label.classList.remove('show')}
function showLabel(e){
 if(last<6.72||!fine.matches||e.pointerType==='touch'||reduce.matches)return hideLabel()
 label.style.transform='translate3d('+Math.min(W-90,e.clientX+13)+'px,'+Math.min(H-48,e.clientY+15)+'px,0)'
 label.classList.toggle('green',e.currentTarget===phones[1])
 label.classList.add('show')
}
for(const phone of phones){
 phone.addEventListener('pointermove',showLabel)
 phone.addEventListener('pointerenter',showLabel)
 for(const evt of ['pointerleave','pointerdown','pointercancel'])phone.addEventListener(evt,hideLabel)
}
window.addEventListener('blur',hideLabel)
window.addEventListener('scroll',hideLabel,{passive:true})
function render(){
 scheduled=false
 const raw=clamp(scrollY/travel)*7,p=reduce.matches?Math.round(raw):raw
 if(last===p)return
 if(p<.6)stage.style.setProperty("--sweep",String(p*240)+"%")
 last=p
 $('h1').inert=p>.47;const clear=fade(p,0,.42),divide=fade(p,.12,.47)
 intro.forEach((el,i)=>{
  vis(el,1-clear,i===2&&clear<.35)
  el.style.transform='translate3d(0,'+(-clear*distY*(i+1))+'px,0)'
 })
 if(!cssMotion)studio.style.opacity=1-fade(p,0,.46)
 const scenes=[fade(p,.48,.92)*(1-fade(p,1.21,1.49)),fade(p,1.39,1.79)*(1-fade(p,2.14,2.45)),fade(p,4.32,4.79)*(1-fade(p,5.14,5.45)),fade(p,6.62,6.97)]
 panels.forEach((el,i)=>{
  const a=scenes[i]
  vis(el,a,(i===1||i===2)&&a>.64)
  el.style.transform='translate3d(0,calc('+(mobile&&(i===1||i===2)?'0%':'-50%')+' + '+((1-a)*distY*(p>[1,2,5,7][i]?-1:1))+'px),0)'
 })
 for(let i=0;i<2;i++){
  const side=i*2-1,[x,y,width,rz,ry,alpha]=sample(paths[i],p),[ix,iy,iw,ia]=sample(tiles[i],p)
  halves[i].style.transform='translate3d('+(ix-origin[i][0])+'px,'+(iy-origin[i][1])+'px,0) scale('+(1-.9*divide)+','+(1-.65*divide)+')'
  halves[i].style.opacity=1-fade(p,.18,.42)
  const icon=icons[i],phone=phones[i]
  vis(icon,ia,ia>.9)
  icon.style.transform='translate3d('+ix+'px,'+iy+'px,0) translate(-50%,-50%) scale('+iw/tile+')'
  if(!cssMotion)vis(beams[i],fade(p,.43,.93)*(1-fade(p,1.12,1.53)))
  beams[i].style.transform='translate3d('+ix+'px,'+iy+'px,0) translate(-50%,-50%)'
  const end=p>6.65
  if(phone.dataset.end!==String(end)){
   phone.dataset.end=String(end)
   const n=i===0?(end?3:2):(end?6:5)
   phone.dataset.scene=String(n)
   phone.setAttribute('href','#'+modes[n])
   phone.setAttribute('aria-label',(end?'Try ':'Explore ')+(i?'The Shady Spade':'xBill'))
  }
  vis(phone,alpha,alpha>.7&&(end||Math.abs(p-4)<.32))
  phone.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) perspective('+Math.max(W,960)+'px) rotateZ('+rz+'deg) rotateY('+ry+'deg) scale('+width/parseFloat(phone.style.width)+')'
  // Lift the real receipt row or hand above the same region in the phone.
  const t=p-i*3,near=fade(t,2.14,2.78)*(1-fade(t,3.18,3.78))
  const lift=fade(t,2.37,2.71)*(1-fade(t,3.26,3.58))
  const text=fade(t,2.46,2.71)*(1-fade(t,3.26,3.53))
  const detail=closeups[i],title=subheads[i]
  const ratio=i===0?.396:.462
  const size=width*.71/parseFloat(detail.style.width)
  const factor=mix(size,1,lift)
  if(!slot.contains(detail))vis(detail,lift,lift>.68)
  detail.style.transform='translate3d('+x+'px,'+(y+width*ratio)+'px,0) translate(-50%,-50%) rotate('+rz+'deg) scale('+factor+')'
  detail.style.setProperty('--accent',fade(t,2.68,2.94)*(1-fade(t,3.23,3.46)))
  vis(title,text)
  title.style.transform='translateY(calc('+(mobile?'0%':'-50%')+' + '+((1-text)*distY*(t>3?-1:1))+'px))'
  phone.style.opacity=alpha*(1-near*(mobile?.91:.84))
  const gleam=lights[i]
  gleam.style.opacity=Math.max(ia*.65,alpha*fade(p,1.1,1.68))*(1-.40*scenes[3])
  gleam.style.transform='translate3d('+mix(ix,x,alpha)+'px,'+mix(iy,y+near*width*ratio,alpha)+'px,0) translate(-50%,-50%) scale('+(.56+alpha*.48)+')'
  vis(caps[i],scenes[3],scenes[3]>.7)
  caps[i].style.transform='translate3d('+(W/2+side*pair)+'px,'+(finalY+finalW*1.04+H*.025)+'px,0) translateX(-50%)'
 }
 if(mobile) $(".devices").style.setProperty("--shade",Math.max(...subheads.map(el=>+el.style.opacity)))
 const show=fade(p,.33,.74)
 vis(meter,show,show>.65)
 meter.style.setProperty('--tone',p<.8?'#fff':p<3.8?'#b69aff':p<4.25?'white':p<6.65?'#68efb5':'white')
 if(!cssMotion)marks.forEach((b,i)=>b.style.setProperty('--fill',clamp(1+p-i)))
 const step=Math.round(p)
 if(previousStep!==step){
  marks.forEach((b,i)=>b.setAttribute('aria-current',step===i?'step':'false'))
  previousStep=step
 }
}
function schedule(){if(!scheduled){requestAnimationFrame(render);scheduled=true}}
function go(n,instant=false){
 scrollTo({top:travel*n/7,behavior:instant||reduce.matches?'instant':'smooth'})
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-scene]')
 if(!target||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 const n=Number(target.dataset.scene)
 if((n===3||n===6)&&target.matches('a')&&typeof dialog.showModal==='function'){
  expandDemo(n===3?0:1,target)
  return
 }
 if(location.hash!=='#'+modes[n]) history.pushState(null,'','#'+modes[n])
 const shortcut=target.closest('.shortcuts,.captions')||target.dataset.end==='true'
 if(target.matches('.skip'))home.focus({preventScroll:true})
 go(n,Boolean(shortcut))
 if(shortcut){
  render()
  if(e.detail===0)requestAnimationFrame(()=>closeups[n===3?0:1].querySelector('button').focus({preventScroll:true}))
 }
})
function locate(){
 if(dialog.open)closeDemo(false)
 const id=location.hash.slice(1), n=modes.indexOf(id==='opening'?'home':id==='shady-spade'?'spade':id)
 if(n>=0)go(n,true)
 else if(id)document.getElementById(id)?.scrollIntoView()
}
window.addEventListener('hashchange',locate)
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',()=>{if(stage.clientWidth!==W||stage.clientHeight!==H)measure()})
reduce.addEventListener('change',measure)
document.documentElement.classList.add("motion-ready")
measure()
// WebKit can apply its initial fragment scroll after scripts and fonts are
// ready. Let that layout finish before positioning the sticky scene. Never
// undo an interaction that happened during loading.
const initialHash=location.hash
let interacted=false
const trackInput=()=>{interacted=true}
const inputs=['pointerdown','wheel','keydown','touchstart']
inputs.forEach(type=>window.addEventListener(type,trackInput,{passive:true}))
const loaded=document.readyState==='complete'?Promise.resolve():new Promise(resolve=>window.addEventListener('load',resolve,{once:true}))
Promise.all([document.fonts.ready,loaded]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
 inputs.forEach(type=>window.removeEventListener(type,trackInput))
 measure()
 if(initialHash&&!interacted&&!dialog.open&&location.hash===initialHash){
  locate()
  render()
 }
 root.classList.add('showcase-ready')
})))

// The first selected names in visual order take any leftover cents.
const guests=$$('.people button'), shares=$$('.allocation span')
const money=cents=>'$'+(cents/100).toFixed(2)
function splitCents(total,flags){
 const count=flags.filter(Boolean).length
 let extra=count?total%count:0
 return flags.map(on=>on?Math.floor(total/count)+((extra--)>0?1:0):0)
}
function refreshSplit(){
 const flags=guests.map(el=>el.getAttribute('aria-pressed')==='true')
 const amounts=splitCents(229,flags),n=flags.filter(Boolean).length
 const summary=[]
 guests.forEach((el,i)=>{
  const val=money(amounts[i])
  el.querySelector('b').textContent=val
  summary.push(el.querySelector('span').textContent+' '+val)
  shares[i].style.width=(100*amounts[i]/229)+'%'
 })
 $('#split-copy .value').textContent=['Who’s in?','One person.','Two people.','Three people.'][n]
 $('#receipt-status').textContent=n? n===1?'1 person · $2.29':n+' people · $2.29':'$2.29 unassigned'
 $('#bill-result').textContent=n?summary.join(', '):'Select a person to assign the $2.29.'
}
guests.forEach(el=>el.addEventListener('click',()=>{
 el.setAttribute('aria-pressed',String(el.getAttribute('aria-pressed')!=='true'))
 refreshSplit()
}))
$('.reset').addEventListener('click',()=>{
 guests.forEach((el,i)=>el.setAttribute('aria-pressed',String(i<2)))
 refreshSplit()
})
refreshSplit()
const deck=$$('.deck button')
deck.forEach(el=>{
 el.addEventListener('click',()=>{
  deck.forEach(b=>b.setAttribute('aria-pressed',String(el===b)))
  const pts=el.dataset.value+' points'
  $('#hand-copy .value').textContent=pts+'.'
  $('.hand-result span').textContent=el.dataset.rank+' of spades'
  $('.hand-result b').textContent=pts
 })
 const tilt=e=>{
  if(reduce.matches)return
  const rect=el.getBoundingClientRect()
  el.style.setProperty('--tiltX',(clamp((e.clientY-rect.top)/rect.height)-.5)*-16+'deg')
  el.style.setProperty('--tiltY',(clamp((e.clientX-rect.left)/rect.width)-.5)*19+'deg')
 }
 el.addEventListener('pointerdown',tilt)
 el.addEventListener('pointermove',tilt)
 for(const evt of ['pointerleave','pointerup','pointercancel','blur'])el.addEventListener(evt,()=>{
  el.style.removeProperty('--tiltX');el.style.removeProperty('--tiltY')
 })
})
function sheen(e){
 if(last>.4||reduce.matches)return
 stage.style.setProperty('--spot',(clamp(e.clientX/W)*46-23)+'%')
}
window.addEventListener('pointermove',sheen,{passive:true})
window.addEventListener('pointerdown',sheen,{passive:true})

// Keep one working copy of each demo. Moving it also preserves its inputs,
// announcements and keyboard listeners when the visitor returns to the page.
const root=document.documentElement, demoTop=$('.demo-top')
let activeDemo=null, changing=false, flight
// Open the native dialog synchronously in the tap handler. Animate just the
// top layer, not an asynchronous snapshot of the entire sticky document.
function animateDemo(rect,closing,finish){
 flight?.cancel()
 if(!rect||!dialog.animate||reduce.matches){finish();return}
 const w=dialog.clientWidth,h=dialog.clientHeight
 const x=rect.left+rect.width/2-w/2,y=rect.top+rect.height/2-h/2
 const start=Math.max(.15, Math.min(.76,rect.width/w,rect.height/h))
 const small={transform:'translate3d('+x+'px,'+y+'px,0) scale('+start+')',opacity:0,borderRadius:'42px'}
 const large={transform:'translate3d(0,0,0) scale(1)',opacity:1,borderRadius:'0px'}
 dialog.setAttribute('data-moving','')
 let effect
 const end=()=>{
  if(flight!==effect)return
  flight=null
  dialog.removeAttribute('data-moving')
  finish()
 }
 try{
  effect=flight=dialog.animate(closing?[large,small]:[small,large],{
   duration:closing?245:355,easing:closing?'cubic-bezier(.45,0,.8,.55)':'cubic-bezier(.18,.84,.24,1)'
  })
  effect.finished.then(end,end)
 }catch{
  flight=null
  dialog.removeAttribute('data-moving')
  finish()
 }
}
function expandDemo(i,trigger){
 if(activeDemo||changing||typeof dialog.showModal!=='function')return
 const card=closeups[i], source=card.contains(trigger)?card:trigger
 const anchor=document.createComment('inline demo')
 const scrolled=scrollY, oldTravel=travel
 changing=true
 hideLabel()
 dialog.dataset.app=i?'spade':'bill'
 const badge=subheads[i].querySelector('.badge')
 demoTop.querySelector('img').src=badge.querySelector('img').src
 $('#demo-name').textContent=badge.textContent.trim()
 $('#demo-question').textContent=i?'Which card scores more?':'Who’s sharing?'
 $('#demo-help').textContent=i?'Tap a card to see its value.':'Tap a name to add or remove someone.'
 $('.demo-note').textContent=i?'The three of spades is worth more than the ace and king combined.':'If there’s a cent left over, the first checked name from the top gets it.'
 const rect=source.getBoundingClientRect()
 activeDemo={card,trigger,anchor,scrolled,oldTravel,rect}
 card.before(anchor)
 slot.append(card)
 card.inert=false
 root.classList.add('demo-open')
 dialog.showModal()
 dialog.scrollTop=0
 done.focus({preventScroll:true})
 changing=false
 animateDemo(rect,false,()=>{})
}
function closeDemo(restore=true){
 if(!activeDemo||changing)return
 changing=true
 const {card,trigger,anchor,scrolled,oldTravel,rect}=activeDemo
 animateDemo(restore?rect:null,true,()=>{
  dialog.close()
  anchor.replaceWith(card)
  root.classList.remove('demo-open')
  activeDemo=null
  measure()
  if(restore){
   const top=scrolled<=oldTravel ? scrolled*travel/oldTravel : travel+scrolled-oldTravel
   trigger.focus({preventScroll:true})
   const restorePosition=()=>{
    scrollTo({top,behavior:'instant'})
    render()
   }
   restorePosition()
   // A closing native dialog can restore focus after the layout flush.
   // Reconcile once on the next paint, not after the visitor has scrolled.
   requestAnimationFrame(()=>{if(!activeDemo&&!dialog.open)restorePosition()})
  }
  changing=false
 })
}
done.addEventListener('click',()=>closeDemo())
dialog.addEventListener('cancel',event=>{event.preventDefault();closeDemo()})
dialog.addEventListener('close',()=>{if(!dialog.open&&activeDemo&&!changing)closeDemo(false)})
closeups.forEach((card,i)=>{
 card.addEventListener('click',event=>{
  if(activeDemo||event.target.closest('a,.reset'))return
  expandDemo(i,event.target.closest('button')||card.querySelector('.expand'))
 })
})
if(typeof dialog.showModal==='function'){
 $$('a[data-scene="3"],a[data-scene="6"]').forEach(a=>a.setAttribute('aria-haspopup','dialog'))
}else $$('.expand').forEach(btn=>btn.hidden=true)
