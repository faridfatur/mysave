import {createClient} from '@supabase/supabase-js';
export const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY);
export const bucket=db.storage.from('media');
export const authed=req=>!!process.env.APP_KEY&&req.headers['x-key']===process.env.APP_KEY;
export const thumb=p=>p.replace('.webp','_t.webp');
async function json(u){const r=await fetch(u,{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Simpanin/1.0'}});if(!r.ok)throw Object.assign(new Error('Gagal ambil ('+r.status+')'),{gone:r.status===404});return r.json()}
export async function clean(input){
  let u=new URL(String(input).match(/https:\/\/\S+/)?.[0]);
  if(/^v[tm]\.tiktok\.com$/.test(u.hostname)||(/(^|\.)tiktok\.com$/.test(u.hostname)&&u.pathname.startsWith('/t/')))u=new URL((await fetch(u,{signal:AbortSignal.timeout(8000)})).url);
  const host=u.hostname.replace(/^(www|mobile)\./,'');
  // Link share Threads (/share/xxx): cari dulu alamat post aslinya, dari redirect atau meta og:url
  if(['threads.net','threads.com'].includes(host)&&u.pathname.startsWith('/share/')){
    const r=await fetch(u,{signal:AbortSignal.timeout(8000),headers:{'user-agent':'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)','accept-language':'en'}});
    const post=/\/@[\w.]+\/post\/[\w-]+/;
    const found=r.url.match(post)?.[0]||(r.ok?og(await r.text())['og:url']?.match(post)?.[0]:'');
    if(!found)throw new Error('Link share Threads tidak bisa dibuka ('+r.status+'), pakai link post lengkap');
    return 'https://www.threads.com'+found;
  }
  if(['x.com','twitter.com'].includes(host)){const id=u.pathname.match(/status\/(\d+)/)?.[1];if(id)return `https://x.com/i/status/${id}`}
  if(host==='tiktok.com'&&/\/(video|photo)\/\d+/.test(u.pathname))return 'https://www.tiktok.com'+u.pathname;
  if(host==='instagram.com'){const m=u.pathname.match(/\/(p|reel|reels|tv)\/([\w-]+)/);if(m)return `https://www.instagram.com/${m[1]==='p'?'p':'reel'}/${m[2]}/`}
  if(['threads.net','threads.com'].includes(host)){const m=u.pathname.match(/^\/@([\w.]+)\/post\/([\w-]+)/);if(m)return `https://www.threads.com/@${m[1]}/post/${m[2]}`}
  throw new Error('Baru mendukung link post X, TikTok, Instagram, dan Threads');
}
// Instagram & Threads tidak punya API publik: baca meta Open Graph yang disajikan ke crawler
const dec=s=>String(s||'').replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
export function og(html){const o={};for(const t of html.match(/<meta\b[^>]*>/gi)||[]){
  const k=t.match(/(?:property|name)=["']([^"']+)["']/i)?.[1],v=t.match(/content=(["'])([\s\S]*?)\1/i)?.[2];if(k&&v!=null&&!(k in o))o[k]=dec(v)}return o}
export function parseIG(url,m){
  const desc=m['og:description']||'',title=m['og:title']||'';
  const dm=desc.match(/ - (\S+) on [^:"]+:\s*["\u201c]?([\s\S]*)$/);
  const author=dm?.[1]||title.match(/\(@([\w.]+)\)/)?.[1]||title.match(/^(\S+) on Instagram/)?.[1]||'';
  const body=dm?dm[2].replace(/["\u201d]\.?\s*$/,'').trim():(title.match(/on Instagram:\s*["\u201c]([\s\S]*?)["\u201d]?$/)?.[1]||'');
  return{platform:'Instagram',author:author?'@'+author:'',body,is_video:url.includes('/reel/')||/video/.test(m['og:type']||'')||!!m['og:video'],media:m['og:image']?[m['og:image']]:[]}}
export function parseThreads(url,m){
  const author=url.match(/@([\w.]+)/)?.[1]||m['og:title']?.match(/\(@([\w.]+)\)/)?.[1]||'';
  return{platform:'Threads',author:author?'@'+author:'',body:m['og:description']||'',is_video:!!m['og:video']||/video/.test(m['og:type']||''),media:m['og:image']?[m['og:image']]:[]}}
// Threads: og:image sering berupa kartu screenshot. Foto asli diambil dari halaman /embed.
// Di CDN Meta, kode "-15" = media post, "-19" = foto profil (dilewati).
export function threadsMedia(html){
  const out=new Map();
  for(const m of html.matchAll(/<(?:img|video)\b[^>]*?\s(?:src|poster)=["']([^"']+)["']/gi)){
    const u=dec(m[1]);
    if(/^https:\/\/[^/]*(cdninstagram\.com|fbcdn\.net)\//.test(u)&&/\/t\d+\.[\d-]+-15\//.test(u))out.set(u.split('?')[0],u)}
  return[...out.values()].slice(0,10)}
async function threadsEmbed(url){
  const r=await fetch(url.replace(/\/$/,'')+'/embed',{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15','accept-language':'en'}});
  const html=r.ok?await r.text():'';
  return{media:threadsMedia(html),video:/<video\b/i.test(html)}}
// Carousel IG: halaman /embed/captioned/ kadang menyertakan seluruh slide (edge_sidecar_to_children) tanpa login
const unesc=u=>u.replace(/\\u0026/g,'&').replace(/\\\//g,'/').replace(/\\/g,'');
export function igSlides(html){
  const out=[];const add=u=>{u=unesc(u);if(/^https:\/\//.test(u)&&!out.includes(u))out.push(u)};
  try{const i=html.indexOf('"contextJSON":"');if(i>=0){let j=i+15,k=j;while(html[k]!=='"'){k+=html[k]==='\\'?2:1;if(k>html.length)throw 0}
    const ctx=JSON.parse(JSON.parse('"'+html.slice(j,k)+'"')),walk=o=>{if(!o||typeof o!=='object')return;
      if(Array.isArray(o.edges)&&o.edges.some(e=>e?.node?.display_url)){o.edges.forEach(e=>e?.node?.display_url&&add(e.node.display_url));return}
      Object.values(o).forEach(walk)};walk(ctx)}}catch{}
  if(!out.length)for(const m of html.matchAll(/"display_url\\*":\\*"(https:[^"]+?)\\*"/g))add(m[1]);
  return out}
async function igCarousel(url){
  const r=await fetch(url+'embed/captioned/',{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15','accept-language':'en'}});
  return r.ok?igSlides(await r.text()).slice(0,10):[]}
export function tiktokData(html,url){
  const raw=html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if(!raw)throw new Error('Data TikTok tidak bisa dibaca (diblokir?)');
  const sc=JSON.parse(raw).__DEFAULT_SCOPE__||{},d=sc['webapp.video-detail']||Object.values(sc).find(v=>v?.itemInfo||v?.statusCode),it=d?.itemInfo?.itemStruct;
  if(!it){if(d?.statusCode===10204)throw Object.assign(new Error('Post tidak ditemukan'),{gone:true});throw new Error('Isi post TikTok tidak bisa dibaca')}
  const imgs=(it.imagePost?.images||[]).map(i=>i.imageURL?.urlList?.[0]).filter(Boolean).slice(0,10);
  return{platform:'TikTok',author:'@'+(it.author?.uniqueId||it.author||''),body:it.desc||it.imagePost?.title||(it.contents||[]).map(c=>c.desc).filter(Boolean).join('\n'),is_video:!imgs.length&&!url.includes('/photo/'),media:imgs.length?imgs:[it.video?.cover||it.video?.originCover].filter(Boolean)}}
async function tiktokPage(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'follow',headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15','accept-language':'en'}});
  if(r.status===404)throw Object.assign(new Error('Post tidak ditemukan'),{gone:true});
  if(!r.ok)throw new Error('Gagal ambil ('+r.status+')');
  return tiktokData(await r.text(),url)}
async function ogPage(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'follow',headers:{'user-agent':'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)','accept-language':'en'}});
  if(r.status===404)throw Object.assign(new Error('Post tidak ditemukan'),{gone:true});
  if(!r.ok)throw new Error('Gagal ambil ('+r.status+')');
  return og(await r.text())}
// Cadangan pihak ketiga (tikwm.com, tidak resmi): semua slide foto + cover video. Gagal = null.
export async function tiktokAlt(url){
  try{
    const r=await fetch('https://www.tikwm.com/api/?url='+encodeURIComponent(url),{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'}});
    const j=await r.json(),d=j?.data;
    if(!r.ok||j?.code!==0||!d)throw new Error(j?.msg||('status '+r.status));
    const imgs=(d.images||[]).filter(u=>/^https:/.test(u)).slice(0,10),cover=d.origin_cover||d.cover;
    return{platform:'TikTok',author:'@'+(d.author?.unique_id||''),body:d.title||'',is_video:!imgs.length&&!url.includes('/photo/'),media:imgs.length?imgs:[cover].filter(Boolean)}
  }catch(e){console.error('tikwm gagal',url,e.message);return null}}
export async function extract(url){
  if(url.includes('instagram.com')||url.includes('threads.')){
    const m=await ogPage(url),x=(url.includes('instagram.com')?parseIG:parseThreads)(url,m);
    // Tanpa teks dan gambar = kemungkinan halaman login/diblokir, bukan bukti post terhapus (jangan set gone)
    if(!x.body&&!x.media.length)throw new Error('Isi post tidak bisa dibaca (privat atau diblokir)');
    if(x.platform==='Instagram'&&url.includes('/p/')){try{const all=await igCarousel(url);if(all.length>1)x.media=all}catch{}}
    if(x.platform==='Threads'){try{const e=await threadsEmbed(url);if(e.media.length)x.media=e.media;if(e.video)x.is_video=true}catch(e){console.error('embed Threads',url,e.message)}}
    return x}
  if(url.includes('tiktok.com')){
    // Foto/carousel: oEmbed cuma kasih satu thumbnail (atau gagal), jadi baca data halaman. Video: oEmbed dulu, halaman sebagai cadangan.
    if(url.includes('/photo/')){
      try{return await tiktokPage(url)}catch(e){
        if(e.gone)throw e;console.error('halaman TikTok foto gagal',url,e.message);
        const alt=await tiktokAlt(url);if(alt?.media.length)return alt;
        // Cadangan: oEmbed memberi caption dan satu gambar sampul
        const d=await json('https://www.tiktok.com/oembed?url='+encodeURIComponent(url));
        return{platform:'TikTok',author:'@'+(d.author_unique_id||d.author_name),body:d.title||'',is_video:false,media:d.thumbnail_url?[d.thumbnail_url]:[]}}}
    try{const d=await json('https://www.tiktok.com/oembed?url='+encodeURIComponent(url));
      const x={platform:'TikTok',author:'@'+(d.author_unique_id||d.author_name),body:d.title||'',is_video:true,media:d.thumbnail_url?[d.thumbnail_url]:[]};
      // oEmbed kadang tanpa caption: coba ambil dari halaman post
      if(!x.body){try{x.body=(await tiktokPage(url)).body}catch(e){console.error('caption TikTok',url,e.message)}}
      return x}
    catch(e){if(e.gone)throw e;return tiktokPage(url)}}
  const {tweet:t}=await json('https://api.fxtwitter.com/status/'+url.split('/').pop());
  const photos=t.media?.photos?.map(p=>p.url)||[],videos=t.media?.videos||[];
  return{platform:'X',author:'@'+t.author.screen_name,body:t.text||'',is_video:videos.length>0,media:(photos.length?photos:videos.map(v=>v.thumbnail_url)).slice(0,4)};
}
