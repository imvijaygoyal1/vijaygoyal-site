// Compose the interactive homepage with production metadata, the existing
// release ledger and app destinations. All other routes use the normal build.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { JSDOM } from 'jsdom'
const root=new URL('../',import.meta.url)
const load=name=>readFileSync(new URL(name,root),'utf8')
const write=(name,data)=>writeFileSync(new URL('dist/'+name,root),data)
const original=new JSDOM(load('dist/index.html')).window.document
const doc=new JSDOM(load('src/showcase/index.html')).window.document
const emit=(name,contents)=>{
 const hash=createHash('sha256').update(contents).digest('hex').slice(0,12)
 const file='assets/'+name.replace('.', '-'+hash+'.')
 write(file,contents)
 return '/'+file
}
const sheet=emit('showcase.css',load('src/showcase/style.css').replace('url(inter.woff2)','url(/fonts/inter-latin.woff2)')+'\n'+load('src/showcase/production.css'))
const script=emit('index-showcase.js',load('src/showcase/motion.js'))
doc.head.innerHTML=original.head.innerHTML
doc.head.querySelectorAll('script,link[rel=stylesheet],link[rel=modulepreload]').forEach(el=>el.remove())
doc.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="'+sheet+'"><script defer src="'+script+'"></script>')
doc.querySelector('meta[name=theme-color]').content='#070709'
doc.querySelector('.intro').id='opening'
for(const key of ['xbill','spade']){
 const id=key==='xbill'?'xbill':'shady-spade'
 const ref=original.getElementById(id)
 const shot=original.querySelector('[data-device="'+key+'"] img')
 const icon=original.querySelector('[data-icon="'+key+'"]')
 if(!ref||!shot||!icon)throw Error('Missing product assets for '+id)
 const img=doc.querySelector('.phone:nth-child('+(key==='xbill'?1:2)+') img')
 img.setAttribute('src',shot.getAttribute('src'))
 img.parentNode.setAttribute('data-device',key)
 const iconURL=emit(key+'.webp',readFileSync(new URL('src/assets/'+key+'-icon.webp',root)))
 for(const el of doc.querySelectorAll('img[src="'+key+'-icon.webp"]'))el.src=iconURL
 const decision=doc.querySelector('.decisions article:'+ (key==='xbill'?'first':'last')+'-child')
 const facts=ref.querySelector('ul.facts')
 const history=ref.querySelector('details.releases')
 const site=ref.querySelector('.work-links li:last-child a')
 const store=ref.querySelector('.work-links li:first-child a')
 if(!history||!site||!store||!facts)throw Error('Missing release record for '+id)
 const official=store.getAttribute('href')
 const current=doc.getElementById(key).querySelector('.store')
 current.href=official
 current.setAttribute('aria-label',store.getAttribute('aria-label'))
 const action=doc.querySelector((key==='xbill'?'.receipt':'.cards')+' .after-demo')
 if(!action.href.endsWith(official.split('/').pop()))throw Error('App Store ID mismatch')
 const record=doc.createElement('div')
 record.className='record'
 record.append(facts.cloneNode(true),history.cloneNode(true),site.cloneNode(true))
 decision.append(record)
}
const toolkit=original.querySelector('#toolkit dl').cloneNode(true)
doc.querySelector('#about').insertAdjacentHTML('beforebegin','<section id="toolkit"><h2>Toolkit</h2></section>')
doc.querySelector('#toolkit').append(toolkit)
const privacy=original.querySelector('a[href$="/privacy"]').cloneNode(true)
privacy.className='privacy'
doc.querySelector('#contact').append(privacy)
if(doc.querySelector('[style],script:not([src]),meta[name=robots]')||!doc.querySelector('link[rel=canonical]'))throw Error('Invalid production markup')
write('index.html','<!doctype html>\n'+doc.documentElement.outerHTML)
