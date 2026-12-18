let key='';try{key=localStorage.getItem('key')||prompt('Masukkan APP_KEY')||''}catch{}
const api=(q='',o={})=>fetch('/api/posts'+q,{...o,headers:{'x-key':key,'content-type':'application/json'}});
let signing=0,pend=null;
// Minta URL gambar untuk post yang belum bertanda tangan, 40 per batch, di latar belakang
async function signRest(ids){const t=++signing;
  for(let i=0;i<ids.length;i+=40){if(t!==signing)return;
    try{const r=await api('?sign='+ids.slice(i,i+40).join(','));if(!r.ok)return;const m=await r.json();
      posts.forEach(p=>{const s=p.rid&&m[p.rid];if(s){p.images=s.images.filter(Boolean);p.thumb=s.thumb}});
      save();if(view==='home'&&$('#out')&&!document.querySelector('details[open]'))cards()}catch{return}}}
async function sync(){if(!key)return;try{const r=await api();if(r.status===401){localStorage.removeItem('key');return alert('APP_KEY salah. Buka ulang aplikasinya.')}if(!r.ok)return;localStorage.setItem('key',key);
const rows=await r.json(),old=new Map(posts.filter(p=>p.rid).map(p=>[p.rid,p]));
const remote=rows.map(p=>{const o=old.get(p.id),have=p.images.length>0;return{id:Date.parse(p.created_at),rid:p.id,url:p.url,platform:p.platform,author:p.author+(p.gone?' (post asli dihapus)':''),text:p.body,topics:p.topics.length?p.topics:topics(p.body),n:p.n,fav:!!p.fav,images:have?p.images:(o?.images||[]),thumb:have?p.thumb:o?.thumb,video:p.is_video}});
posts=[...remote,...posts.filter(p=>!p.rid)].sort((a,b)=>b.id-a.id);save();
if(view==='home'&&!tedit){document.activeElement?.id==='q'?cards():render()}
signRest(rows.filter(p=>p.n>0&&!p.images.length).map(p=>p.id))}catch{}}
const patch=(p,body)=>{if(p?.rid)api('?id='+p.rid,{method:'PATCH',body:JSON.stringify(body)})};
const known=new Map();
// fase capture: catat rid sebelum post dihapus & id post yang sedang diedit topiknya
document.addEventListener('click',e=>{posts.forEach(p=>p.rid&&known.set(p.id,p.rid));if(e.target.closest('[data-act=tsave]')&&tedit)pend=tedit.id},true);
// fase bubble: handler di index.html sudah jalan, jadi state sudah berubah
document.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset||{};
  if(d.del){const id=+d.del,p=posts.find(p=>p.id===id),rid=known.get(id);if(!p&&rid)api('?id='+rid,{method:'DELETE'})}
  if(d.fav)patch(posts.find(p=>p.id===+d.fav),{fav:!!posts.find(p=>p.id===+d.fav)?.fav});
  if(d.act==='tsave'&&pend!=null){const p=posts.find(p=>p.id===pend);pend=null;patch(p,{topics:p?.topics})}
  if(e.target.closest('[data-vw=fav]')&&vw?.p)patch(vw.p,{fav:!!vw.p.fav});
});
document.addEventListener('visibilitychange',()=>document.hidden||sync());
// Gambar storage gagal dimuat (URL kedaluwarsa): minta URL baru sekali per post, lalu gambar ulang
const tried=new Set(),bad=new Set();let bt=0;
document.addEventListener('error',e=>{const im=e.target;if(im.tagName!=='IMG'||!/\/storage\/v1\//.test(im.src))return;
  const a=im.closest('article,.tile'),id=a&&(a.querySelector('[data-del]')?.dataset.del||a.dataset.one),p=posts.find(p=>p.id==id);
  if(!p?.rid||tried.has(p.rid))return;tried.add(p.rid);bad.add(p.rid);clearTimeout(bt);
  bt=setTimeout(async()=>{const ids=[...bad].slice(0,40);bad.clear();
    try{const r=await api('?sign='+ids.join(','));if(!r.ok)return;const m=await r.json();
      posts.forEach(p=>{const s=p.rid&&m[p.rid];if(s){p.images=s.images.filter(Boolean);p.thumb=s.thumb}});
      save();if(view==='home'&&$('#out'))cards()}catch{}},400)},true);

// Link sosmed diambil server (caption, author, gambar). Catatan dan foto manual tetap lokal.
const bisaDiambil=u=>/^https?:\/\/([\w-]+\.)*(tiktok\.com|instagram\.com|x\.com|twitter\.com|threads\.(net|com))\//i.test(u||'');
async function push(body){const r=await fetch('/api/save',{method:'POST',headers:{'x-key':key,'content-type':'application/json'},body:JSON.stringify(body)});
  const m=await r.json().catch(()=>({}));if(!r.ok)throw new Error(m.message||'Gagal ('+r.status+')');return m}
let lokalSaja=false;
document.addEventListener('click',async e=>{const b=e.target.closest('#ok');if(!b||lokalSaja||!key)return;
  const url=$('#url').value.trim();if(!bisaDiambil(url)||$('#pic').files.length)return;
  e.stopPropagation();if(b.disabled)return;b.disabled=true;b.textContent='Mengambil…';
  try{await push({url,text:$('#text').value.trim(),author:$('#author').value.trim()});view='home';draft={};render();await sync()}
  catch(err){alert(err.message+'. Disimpan di HP dulu.');b.disabled=false;b.textContent='Simpan';
    if(b.isConnected){lokalSaja=true;b.click();lokalSaja=false}}},true);
// Link lama yang tersimpan tanpa caption: kirim ulang ke server sekali tiap app dibuka
async function susulkan(){if(!key)return;let ada=false;
  for(const p of posts.filter(p=>!p.rid&&bisaDiambil(p.url)&&!p.images?.length&&(!p.text?.trim()||p.text.trim()===p.url))){
    try{await push({url:p.url,fav:!!p.fav,topics:p.topics});posts=posts.filter(x=>x.id!==p.id);save();ada=true}catch{}}
  if(ada)await sync()}
// Post TikTok di server yang captionnya kosong: minta ambil ulang, maksimal 5 per buka app
async function lengkapi(){let ada=false;
  for(const p of posts.filter(p=>p.rid&&p.platform==='TikTok'&&!p.text).slice(0,5)){
    try{if((await push({url:p.url})).message==='Caption dilengkapi')ada=true}catch{}}
  if(ada)await sync()}
sync().then(susulkan).then(lengkapi);
