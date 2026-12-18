let key='';try{key=localStorage.getItem('key')||prompt('Masukkan APP_KEY')||''}catch{}
const api=(q='',o={})=>fetch('/api/posts'+q,{...o,headers:{'x-key':key,'content-type':'application/json'}});
let signing=0,pend=null;
// Minta URL gambar untuk post yang belum bertanda tangan, 40 per batch, di latar belakang
async function signRest(ids){const t=++signing;
  for(let i=0;i<ids.length;i+=40){if(t!==signing)return;
    try{const r=await api('?sign='+ids.slice(i,i+40).join(','));if(!r.ok)return;const m=await r.json();
      posts.forEach(p=>{const s=p.rid&&m[p.rid];if(s){p.images=s.images;p.thumb=s.thumb}});
      save();if(view==='home'&&$('#out')&&!document.querySelector('details[open]'))cards()}catch{return}}}
async function sync(){if(!key)return;try{const r=await api();if(r.status===401){localStorage.removeItem('key');return alert('APP_KEY salah. Buka ulang aplikasinya.')}if(!r.ok)return;localStorage.setItem('key',key);
const rows=await r.json(),old=new Map(posts.filter(p=>p.rid).map(p=>[p.rid,p]));
const remote=rows.map(p=>{const o=old.get(p.id),have=p.images.length>0;return{id:Date.parse(p.created_at),rid:p.id,url:p.url,platform:p.platform,author:p.author+(p.gone?' (post asli dihapus)':''),text:p.body,topics:p.topics.length?p.topics:topics(p.body),n:p.n,fav:!!p.fav,price:p.price||'',images:have?p.images:(o?.images||[]),thumb:have?p.thumb:o?.thumb,video:p.is_video}});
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
sync();
