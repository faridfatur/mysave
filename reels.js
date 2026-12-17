// Layar penuh ala Reels. Geser kiri di beranda untuk buka, geser kanan untuk tutup.
(()=>{
const css=document.createElement('style');
css.textContent=`
#rl{position:fixed;inset:0;z-index:3;margin:0 auto;max-width:430px;display:flex;flex-direction:column;background:#dcdcdc;color:#111}
:root.dark #rl{background:#4a4a4a;color:#fff}
#rl [role=button]{cursor:pointer}#rl svg{width:26px;height:26px;display:block}
.rl-h{position:absolute;top:0;left:0;right:0;z-index:2;display:flex;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 8px 22px;background:linear-gradient(#dcdcdc,#dcdcdc00)}
:root.dark .rl-h{background:linear-gradient(#4a4a4a,#4a4a4a00)}.rl-h div{width:44px;height:44px;display:grid;place-items:center}.rl-h div:first-child{margin-right:auto}.rl-h input{flex:1;min-width:0;height:44px;margin:0 4px 0 8px;border-radius:22px;background:#fffd;color:#111}.rl-h svg{width:22px!important;height:22px!important}
.rl-f{flex:1;min-height:0;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none}
.rl-s{position:relative;height:100%;overflow:hidden;scroll-snap-align:start;scroll-snap-stop:always}
.rl-m,.rl-car{position:absolute;inset:0}.rl-car{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.rl-m img{width:100%;height:100%;object-fit:contain;flex:none;scroll-snap-align:start}
.rl-txt{position:absolute;inset:70px 64px 120px 24px;display:flex;align-items:center;font-size:20px;line-height:1.45;white-space:pre-wrap;overflow:hidden;overflow-wrap:anywhere}
.rl-play{position:absolute;inset:0;margin:auto;width:64px;height:64px;border-radius:50%;background:#0009;color:#fff;font-size:22px;display:grid;place-items:center}
.rl-n{position:absolute;top:calc(56px + env(safe-area-inset-top));right:14px;background:#0009;color:#fff;border-radius:10px;padding:1px 8px;font-size:12px}
.pimg .rl-i{color:#fff;text-shadow:0 1px 3px #000a}
.pimg::after{content:"";position:absolute;inset:55% 0 0;background:linear-gradient(transparent,#000a);pointer-events:none}
.rl-a{position:absolute;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:1;display:grid;gap:20px;justify-items:center}.rl-a a{color:inherit}.rl-q{position:absolute;inset:0;z-index:3;background:#0007;display:flex;align-items:flex-end;padding:12px 12px calc(12px + env(safe-area-inset-bottom))}
.rl-q>div{width:100%;display:grid;gap:8px;text-align:center;background:var(--bg);color:var(--ink);border-radius:22px;padding:18px 14px 14px}.rl-q [data-q=yes]{background:#e8174a;color:#fff}
.rl-a .on{color:#e8174a}.rl-a .on svg *{fill:currentColor}
.rl-c{position:absolute;left:14px;right:64px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:1;font-size:13px}
.rl-u{display:flex;align-items:center;gap:8px}.rl-u i{width:34px;height:34px;border-radius:50%;background:#fff;color:#111;text-shadow:none;display:grid;place-items:center;font-style:normal;flex:none}
.rl-u b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rl-u a{flex:none;border:1px solid currentColor;border-radius:10px;padding:2px 12px;color:inherit;text-decoration:none}
.rl-c p{margin:8px 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rl-c p.all{white-space:pre-wrap;max-height:35vh;overflow:auto}`;
document.head.append(css);

const ic={send:sv('<path d="M21 4L3 5l6 6 3 9zM9 11l12-7"/>'),menu:sv('<path d="M4 9h16M4 15h10"/>')};
let el,obs;
const find=id=>posts.find(p=>p.id==id);
const btn=(a,label,icon,on)=>`<div role="button" tabindex="0" data-rl="${a}" aria-label="${label}"${on?' class="on"':''}>${icon}</div>`;
const media=p=>{const im=p.images||[],play=p.video?`<div class="rl-play" role="button" data-play="${p.id}" aria-label="Putar video">▶</div>`:'';
  if(!im.length)return `<div class="rl-txt">${p.n?'Memuat gambar…':esc(p.text||p.url)}</div>${play}`;
  return `<div class="rl-car">${im.map(s=>`<img src="${esc(s)}" alt="" loading="lazy">`).join('')}</div>${im.length>1?`<span class="rl-n">1/${im.length}</span>`:''}${play}`};
const slide=p=>{const has=(p.images||[]).length;return `<section class="rl-s${has?' pimg':''}" data-id="${p.id}"><div class="rl-m">${media(p)}</div>
<div class="rl-i rl-a">${btn('fav','Favorit',IK.heart,p.fav)}${/^https?:/.test(p.url||'')?`<a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Buka asli">${IK.ext}</a>`:''}${btn('tag','Ubah topik',IK.tag)}${btn('del','Hapus',IK.del)}</div>
<div class="rl-i rl-c"><div class="rl-u"><i>${IC[p.platform]||'#'}</i><b>${esc(p.author||p.platform)}</b></div>
${has&&p.text?`<p>${esc(p.text)}</p>`:'<p></p>'}<div>${esc([p.platform,p.topics[0]].filter(Boolean).join(', '))}, ${ago(p.id)} lalu</div></div></section>`};

const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const cardOf=id=>{const n=document.querySelector(`#out [data-one="${id}"],#out [data-del="${id}"]`);return n&&(n.closest('.tile,article'))};
// bentuk kartu relatif terhadap layar penuh, untuk efek mengembang / mengecil
const shape=(box,card)=>{const b=box.getBoundingClientRect(),r=card?.getBoundingClientRect();
  if(!r||r.bottom<0||r.top>innerHeight)return `inset(40% 30% 40% 30% round 28px)`;
  return `inset(${Math.max(0,r.top-b.top)}px ${Math.max(0,b.right-r.right)}px ${Math.max(0,b.bottom-r.bottom)}px ${Math.max(0,r.left-b.left)}px round 18px)`};
const full='inset(0px 0px 0px 0px round 0px)',ease={duration:480,easing:'cubic-bezier(.32,.72,0,1)'};
const morph=(box,from,to,a,b)=>{box.querySelector('.rl-f').animate([{transform:`scale(${a})`},{transform:`scale(${b})`}],ease);return box.animate([{clipPath:from},{clipPath:to}],{...ease,fill:'forwards'})};
const items=()=>order(shown().filter(p=>!topic||p.topics.includes(topic)).filter(keep));
const slides=a=>a.map(slide).join('')||`<section class="rl-s"><div class="rl-txt">${q?'Tidak ada yang cocok. Coba kata lain.':'Belum ada simpanan untuk ditampilkan.'}</div></section>`;
const watch=()=>el.querySelectorAll('.rl-s[data-id]').forEach(s=>obs.observe(s));
// kolom cari menggantikan ikon di nav atas, tetap di layar penuh
// pegas lembut; browser lama pakai cubic-bezier
const spring=CSS.supports('animation-timing-function','linear(0,1)')?'linear(0,.18 8%,.55 18%,.86 29%,1.02 40%,1.06 50%,1.035 62%,1 78%,.996 88%,1)':'cubic-bezier(.34,1.3,.5,1)';
const pop=(n,from,delay=0,ms=420)=>!calm()&&n.animate([{opacity:0,transform:from},{opacity:1,transform:'none'}],{duration:ms,delay,easing:spring,fill:'backwards'});
// bentuk kolom saat masih sebesar ikon search
const pill=(input,x,w)=>{const r=input.getBoundingClientRect(),l=Math.max(0,x-r.left);return `inset(0px ${Math.max(0,r.width-l-w)}px 0px ${l}px round 22px)`};
let from=null;
const searchBar=()=>{const h=el.querySelector('.rl-h');let n=h.querySelector('#rlq');if(n)return n;
  from=h.querySelector('[data-rl=search]')?.getBoundingClientRect()||null;
  h.innerHTML=`<input id="rlq" type="search" placeholder="Search" aria-label="Cari" value="${esc(q)}">${btn('qx','Tutup pencarian',IX)}`;n=h.querySelector('#rlq');
  if(from&&!calm()){n.animate([{clipPath:pill(n,from.left,from.width),transform:'scale(.96)'},{clipPath:'inset(0px 0px 0px 0px round 22px)',transform:'none'}],{duration:520,easing:spring});
    pop(h.querySelector('[data-rl=qx]'),'scale(.3) rotate(-90deg)',120)}
  return n};
const icons=()=>{const h=el.querySelector('.rl-h');h.innerHTML=btn('menu','Menu',ic.menu)+btn('search','Cari',IK.find)+btn('list','Tampilan list',IL);
  h.querySelectorAll('[data-rl]').forEach((b,i)=>pop(b,'scale(.4)',i*50))};
const closeSearch=()=>{const h=el.querySelector('.rl-h'),n=h.querySelector('#rlq');if(!n||n.dataset.out)return;n.dataset.out=1;n.blur();
  if(!from||calm())return icons();
  h.querySelector('[data-rl=qx]').animate([{opacity:1},{opacity:0,transform:'scale(.3) rotate(90deg)'}],{duration:180,fill:'forwards'});
  n.animate([{clipPath:'inset(0px 0px 0px 0px round 22px)',opacity:1},{clipPath:pill(n,from.left,from.width),opacity:.3}],{duration:260,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}).onfinish=()=>{if(n.isConnected)icons()}};
const refill=()=>{const f=el.querySelector('.rl-f'),top=f.scrollTop;obs.disconnect();f.innerHTML=slides(items());f.scrollTop=top;watch()};
// konfirmasi di dalam layar (bukan confirm(), yang diblokir di sebagian webview)
const askDelete=id=>{const d=document.createElement('div');d.className='rl-q';
  d.innerHTML=`<div role="alertdialog" aria-label="Hapus simpanan"><b>Hapus simpanan ini?</b><button data-q="yes">Hapus</button><button data-q="no">Batal</button></div>`;
  d.addEventListener('click',e=>{e.stopPropagation();const v=e.target.closest('[data-q]')?.dataset.q;if(!v&&e.target!==d)return;d.remove();
    if(v!=='yes')return;const p=find(id);if(!p)return;posts=posts.filter(x=>x!==p);save();
    if(p.rid&&typeof api==='function')api('?id='+p.rid,{method:'DELETE'}).catch(()=>alert('Gagal hapus di server.'));refill()});
  el.append(d)};
const close=(anim=true)=>{if(!el)return;const box=el,f=box.querySelector('.rl-f'),id=f.children[Math.round(f.scrollTop/f.clientHeight)]?.dataset.id;
  el=null;obs.disconnect();document.body.style.overflow='';if(view==='home'&&$('#out')){if($('#q')&&$('#q').value!==q)render();else cards()}
  if(!anim||calm())return box.remove();
  const card=cardOf(id);card?.scrollIntoView({block:'center',behavior:'instant'});
  box.style.pointerEvents='none';const m=morph(box,full,shape(box,card),1,.9);
  box.animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{...ease,fill:'forwards'});m.onfinish=()=>box.remove()};
const open=()=>{if(el||view!=='home')return;
  const list_=items();
  const start=list_.find(p=>cardOf(p.id)?.getBoundingClientRect().bottom>140),card=start&&cardOf(start.id);
  el=document.createElement('div');el.id='rl';
  el.innerHTML=`<div class="rl-h">${btn('menu','Menu',ic.menu)}${btn('search','Cari',IK.find)}${btn('list','Tampilan list',IL)}</div>
<div class="rl-f">${slides(list_)}</div>`;
  document.body.append(el);document.body.style.overflow='hidden';
  const f=el.querySelector('.rl-f');if(start)f.scrollTop=list_.indexOf(start)*f.clientHeight;
  if(!calm())morph(el,shape(el,card),full,.9,1).onfinish=function(){this.cancel()};
  // gambar yang URL-nya baru datang dari sync diisi saat slide terlihat
  obs=new IntersectionObserver(es=>es.forEach(e=>{const p=e.isIntersecting&&find(e.target.dataset.id);
    if(p&&p.images?.length&&!e.target.querySelector('img')){e.target.querySelector('.rl-m').innerHTML=media(p);e.target.classList.add('pimg')}}),{root:el.querySelector('.rl-f')});
  watch();if(q)searchBar();
  el.addEventListener('click',act);
  // scroll tidak bubbling, jadi ditangkap di fase capture
  el.addEventListener('scroll',e=>{const c=e.target;if(!c.classList?.contains('rl-car'))return;const n=c.parentElement.querySelector('.rl-n');
    if(n)n.textContent=`${Math.round(c.scrollLeft/c.clientWidth)+1}/${c.children.length}`},true);
  el.addEventListener('input',e=>{if(e.target.id!=='rlq')return;q=e.target.value;const f=el.querySelector('.rl-f');obs.disconnect();f.innerHTML=slides(items());f.scrollTop=0;watch()});
  el.addEventListener('keydown',e=>{if(e.target.id==='rlq'&&e.key==='Enter')e.target.blur()})};

async function act(e){
  const cap=e.target.closest('.rl-c p');if(cap)return cap.classList.toggle('all');
  const b=e.target.closest('[data-rl]');if(!b)return;e.stopPropagation();
  const a=b.dataset.rl,p=find(b.closest('.rl-s')?.dataset.id);
  if(a==='fav'&&p){p.fav=!p.fav;save();patch(p,{fav:p.fav});b.classList.toggle('on',p.fav)}
  else if(a==='del'&&p)askDelete(p.id);
  else if(a==='tag'&&p){tedit={id:p.id,sel:[...p.topics],extra:[],draft:''};render()} // sheet z-index 5, tampil di atas Reels
  else if(a==='qx'){q='';const f=el.querySelector('.rl-f');obs.disconnect();f.innerHTML=slides(items());watch();
    closeSearch()}
  else if(a==='menu')$('#menu')?.click();
  else if(a==='list'){grid=false;render();close()}
  else if(a==='search'){searchBar().focus()}
}

document.addEventListener('click',e=>{if(e.target.closest('[data-reels]'))open();else if(el&&e.target.closest('aside button'))close(false);else if(el&&e.target.closest('[data-act=tsave]'))refill()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('.pl')&&!tedit)close()});
let t=null;
document.addEventListener('touchstart',e=>{const c=e.touches[0],car=e.target.closest('.rl-car,.pics,.chips');
  t=e.touches.length===1?{x:c.clientX,y:c.clientY,t:Date.now(),el:e.target,car,at:car?.scrollLeft||0,wide:car?car.scrollWidth>car.clientWidth+1:false}:null},{passive:true});
document.addEventListener('touchend',e=>{if(!t)return;const c=e.changedTouches[0],dx=c.clientX-t.x,dy=c.clientY-t.y,s=t;t=null;
  if(Date.now()-s.t>700||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.5)return;
  if(vw||$('.pl')||tedit||document.querySelector('.shade,aside'))return;
  if(el){if(dx>0&&!(s.wide&&s.at>2))close()}
  else if(dx<0&&!s.wide&&!s.el.closest('input,textarea,.pop'))open()},{passive:true});
})();
