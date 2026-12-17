let key='';try{key=localStorage.getItem('key')||prompt('Masukkan APP_KEY')||''}catch{}
const api=(q='',o={})=>fetch('/api/posts'+q,{...o,headers:{'x-key':key,'content-type':'application/json'}});
let signing=0;
// Minta URL gambar untuk post yang belum bertanda tangan, 40 per batch, di latar belakang
async function signRest(ids){const t=++signing;
  for(let i=0;i<ids.length;i+=40){if(t!==signing)return;
    try{const r=await api('?sign='+ids.slice(i,i+40).join(','));if(!r.ok)return;const m=await r.json();
      posts.forEach(p=>{const s=p.rid&&m[p.rid];if(s){p.images=s.images;p.thumb=s.thumb}});
      save();if(view==='home'&&$('#out'))cards()}catch{return}}}
async function sync(){if(!key)return;try{const r=await api();if(r.status===401){localStorage.removeItem('key');return alert('APP_KEY salah. Buka ulang aplikasinya.')}if(!r.ok)return;localStorage.setItem('key',key);
const rows=await r.json(),old=new Map(posts.filter(p=>p.rid).map(p=>[p.rid,p]));
const remote=rows.map(p=>{const o=old.get(p.id),have=p.images.length>0;return{id:Date.parse(p.created_at),rid:p.id,url:p.url,platform:p.platform,author:p.author+(p.gone?' (post asli dihapus)':''),text:p.body,topics:p.topics.length?p.topics:topics(p.body),n:p.n,images:have?p.images:(o?.images||[]),thumb:have?p.thumb:o?.thumb,video:p.is_video}});
posts=[...remote,...posts.filter(p=>!p.rid)].sort((a,b)=>b.id-a.id);save();if(view==='home')render();
signRest(rows.filter(p=>p.n>0&&!p.images.length).map(p=>p.id))}catch{}}
const known=new Map();
document.addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;const id=+(d.del||d.edit);if(!id)return;const p=posts.find(p=>p.id===id),rid=p?p.rid:known.get(id);if(!rid)return;
if(d.del&&!p)api('?id='+rid,{method:'DELETE'});if(d.edit&&p)api('?id='+rid,{method:'PATCH',body:JSON.stringify({topics:p.topics})})});
document.addEventListener('click',e=>{posts.forEach(p=>p.rid&&known.set(p.id,p.rid))},true);
document.addEventListener('click',async e=>{const img=e.target.closest('.pics img,.side>img');if(!img)return;const art=img.closest('article'),p=posts.find(p=>p.id==art.querySelector('[data-del]').dataset.del),i=p.images.indexOf(img.getAttribute('src'));
const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:9;background:#000e;display:grid;place-items:center';const big=new Image();big.src=img.src;big.style.cssText='max-width:100%;max-height:100vh';o.append(big);o.onclick=()=>o.remove();document.body.append(o);
if(p.rid){try{const src=(await (await api(`?id=${p.rid}&original=1`)).json()).media[i];if(src){const hi=new Image();hi.onload=()=>big.src=src;hi.referrerPolicy=big.referrerPolicy='no-referrer';hi.src=src}}catch{}}});
document.addEventListener('visibilitychange',()=>document.hidden||sync());
sync();
