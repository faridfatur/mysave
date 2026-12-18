import {createClient} from '@supabase/supabase-js';
export const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY);
export const bucket=db.storage.from('media');
export const authed=req=>!!process.env.APP_KEY&&req.headers['x-key']===process.env.APP_KEY;
export const thumb=p=>p.replace('.webp','_t.webp');
async function json(u){const r=await fetch(u,{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Simpanin/1.0'}});if(!r.ok)throw Object.assign(new Error('Gagal ambil ('+r.status+')'),{gone:r.status===404});return r.json()}
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const SHORT=/^(v[tm]\.(tiktok|tokopedia)\.com|s\.shopee\.[a-z.]+|(id\.)?shp\.ee|shope\.ee)$/;
const FOLLOW=/(^|\.)(shopee\.[a-z.]+|shp\.ee|shope\.ee|tiktok\.com|tokopedia\.(com|link))$/;
function canon(u){
  const host=u.hostname.replace(/^(www|mobile|m)\./,'');
  if(['x.com','twitter.com'].includes(host)){const id=u.pathname.match(/status\/(\d+)/)?.[1];if(id)return `https://x.com/i/status/${id}`}
  if(host==='tiktok.com'&&/\/(video|photo)\/\d+/.test(u.pathname))return 'https://www.tiktok.com'+u.pathname;
  if(/(^|\.)shopee\.[a-z.]+$/.test(host)){
    const s=u.pathname.match(/^\/[^\/]+-i\.\d+\.\d+/),m=u.pathname.match(/\/product\/(\d+)\/(\d+)/);
    if(s)return `https://${host}${s[0]}`;
    if(m)return `https://${host}/product/${m[1]}/${m[2]}`;
  }
  if(/(^|\.)(tokopedia|tiktok)\.com$/.test(host)){
    const m=u.pathname.match(/^\/(pdp\/[^\/]+\/\d+|view\/product\/\d+)/);
    if(m)return `https://${u.hostname}/${m[1]}`;
  }
  return '';
}
export async function clean(input){
  const raw=String(input).match(/https?:\/\/[^\s"'<>]+/)?.[0];if(!raw)throw new Error('Link tidak ditemukan (yang diterima: '+(String(input).replace(/\s+/g,' ').trim().slice(0,70)||'kosong')+')');
  const start=new URL(raw);let u=start,c=canon(u);
  // ikuti redirect satu per satu, berhenti begitu ketemu URL post atau produk, sebelum halaman anti-bot sempat menimpa
  let st=0;
  for(let i=0;i<6&&!c&&FOLLOW.test(u.hostname);i++){
    const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(6000),headers:{'user-agent':UA,'accept-language':'id-ID,id;q=0.9'}}).catch(()=>null);
    st=r?.status||0;let loc=r?.headers.get('location');
    // beberapa pendek-link membalas 200 dengan redirect lewat HTML/JS; cari tujuannya di badan halaman
    if(!loc&&r?.ok){const t=(await r.text().catch(()=>'')).slice(0,200000).replace(/\\u002F|\\\//gi,'/');
      loc=t.match(/<meta[^>]+refresh[^>]*url=([^"'>\s]+)/i)?.[1]||t.match(/location(?:\.href)?\s*=\s*["']([^"']+)/i)?.[1]||t.match(/location\.replace\(\s*["']([^"']+)/i)?.[1]
        ||t.match(/https?:\/\/(?:[a-z0-9-]+\.)?shopee\.[a-z.]+\/(?:product\/\d+\/\d+|[^\s"'<>\/?]+-i\.\d+\.\d+)/i)?.[0]}
    if(!loc)break;
    try{u=new URL(loc,u)}catch{break}c=canon(u);
  }
  if(!c&&SHORT.test(start.hostname)){try{u=new URL((await fetch(start,{signal:AbortSignal.timeout(8000),headers:{'user-agent':UA}})).url);c=canon(u)}catch{}}
  if(c)return c;
  throw new Error('Baru mendukung link post X, TikTok, dan produk Shopee atau TikTok Shop (berhenti di '+u.hostname+u.pathname.slice(0,40)+(st?', status '+st:'')+')');
}
const isShop=url=>/shopee\./.test(url)||/(tokopedia|tiktok)\.com\/(pdp|view\/product)\//.test(url);
const dec=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}[e.toLowerCase()]??String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):+e.slice(1))));
const meta=(h,k)=>{const t=h.match(new RegExp('<meta[^>]*(?:property|name)=["\']'+k+'["\'][^>]*>','i'))?.[0],c=t?.match(/content=["']([^"']*)["']/i);return c?dec(c[1]).trim():''};
const nice=s=>{try{s=decodeURIComponent(s)}catch{}return s.replace(/[-_+]+/g,' ').replace(/\s+/g,' ').trim()};
const rp=(n,cur)=>{n=Math.round(Number(n));return n>0?(!cur||cur==='IDR'?'Rp':cur+' ')+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.'):''};
const generic=t=>!t||/(Beli dan Jual Online|Jual Beli Online|Belanja Online|Security Verification|Verify|Captcha|Access Denied|Just a moment)/i.test(t)||/^(Shopee|TikTok Shop|Tokopedia)( Indonesia)?$/i.test(t);
function ld(h){for(const m of h.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){try{const j=JSON.parse(m[1]),p=[].concat(j,j['@graph']||[]).flat().find(x=>x&&[].concat(x['@type']).includes('Product'));
  if(p){const o=[].concat(p.offers||[])[0]||{},i=[].concat(p.image||[])[0];return{name:p.name,image:typeof i==='string'?i:i?.url,price:o.price??o.lowPrice,cur:o.priceCurrency,brand:p.brand?.name||(typeof p.brand==='string'?p.brand:''),seller:o.seller?.name}}}catch{}}return{}}
async function page(u,ua){const r=await fetch(u,{signal:AbortSignal.timeout(4500),headers:{'user-agent':ua,'accept-language':'id-ID,id;q=0.9,en;q=0.7',accept:'text/html,application/xhtml+xml'}});
  if(r.status===404||r.status===410)throw Object.assign(new Error('Produk tidak ditemukan'),{gone:true});return r.ok?(await r.text()).slice(0,500000):''}
// Teks yang ikut terbagi dari aplikasi (di luar link) sering memuat nama dan harga produk
export function hintOf(input){
  let s=String(input||'').replace(/https?:\/\/\S+/g,' ').replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu,' ').replace(/\s+/g,' ').trim();
  const pm=s.match(/(?:Rp|IDR)\s?\.?\s?(\d[\d.,]*)/i),price=pm?'Rp'+pm[1].replace(/[.,]+$/,''):'';
  if(pm)s=s.replace(pm[0],' ');
  s=s.replace(/^[^:]{0,60}(?:check out|lihat|cek|temukan|dapatkan|beli|ini|this)[^:]{0,60}:\s*/i,'')
     .replace(/\b(di|on|at|via)\s+(TikTok( Shop)?|Shopee|Tokopedia)\b/gi,' ').replace(/^["'“”\s\-–|:]+|["'“”\s\-–|:]+$/g,'').replace(/^(check out|lihat|cek|temukan|dapatkan)( this| produk| item| product| ini)*\s*/i,'').replace(/\s+/g,' ').trim();
  return{title:s.length>=4&&!generic(s)?s.slice(0,200):'',price};
}
async function product(url,hint=''){
  const u=new URL(url),shopee=/shopee\./.test(u.hostname),platform=shopee?'Shopee':'TikTok Shop';
  const slug=shopee?u.pathname.match(/\/([^\/]+)-i\.\d+\.\d+/)?.[1]:u.pathname.match(/\/pdp\/([^\/]+)\/\d+/)?.[1];
  let html='';
  for(const ua of [UA,'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)']){
    try{html=await page(url,ua)}catch(e){if(e.gone)throw e}
    if(/<meta[^>]+og:title/i.test(html)||/application\/ld\+json/i.test(html))break;
  }
  const d=ld(html),og=meta(html,'og:title').replace(/\s*[|\-–]\s*(Shopee( Indonesia)?|TikTok( Shop)?|Tokopedia)\s*$/i,'');
  const h=hintOf(hint),title=[d.name,og].map(x=>String(x||'').trim()).find(x=>x&&!generic(x))||h.title||(slug?nice(slug):'');
  const price=rp(d.price||meta(html,'product:price:amount')||meta(html,'og:price:amount'),d.cur||meta(html,'product:price:currency'))||h.price;
  const img=d.image||(!generic(og)?meta(html,'og:image'):'');
  return{platform,author:d.seller||d.brand||'',body:title||('Produk '+platform),...(price?{price}:{}),is_video:false,topics:['Belanja'],media:/^https?:/.test(img||'')?[img]:[],partial:!img&&!price}
}
export async function extract(url,hint=''){
  if(isShop(url))return product(url,hint);
  if(url.includes('tiktok.com')){const d=await json('https://www.tiktok.com/oembed?url='+encodeURIComponent(url));
    return{platform:'TikTok',author:'@'+(d.author_unique_id||d.author_name),body:d.title||'',is_video:url.includes('/video/'),media:d.thumbnail_url?[d.thumbnail_url]:[]}}
  const {tweet:t}=await json('https://api.fxtwitter.com/status/'+url.split('/').pop());
  const photos=t.media?.photos?.map(p=>p.url)||[],videos=t.media?.videos||[];
  return{platform:'X',author:'@'+t.author.screen_name,body:t.text||'',is_video:videos.length>0,media:(photos.length?photos:videos.map(v=>v.thumbnail_url)).slice(0,4)};
}
