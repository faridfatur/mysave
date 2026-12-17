import {createClient} from '@supabase/supabase-js';
export const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SECRET_KEY);
export const bucket=db.storage.from('media');
export const authed=req=>!!process.env.APP_KEY&&req.headers['x-key']===process.env.APP_KEY;
export const thumb=p=>p.replace('.webp','_t.webp');
async function json(u){const r=await fetch(u,{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Simpanin/1.0'}});if(!r.ok)throw Object.assign(new Error('Gagal ambil ('+r.status+')'),{gone:r.status===404});return r.json()}
export async function clean(input){
  let u=new URL(String(input).match(/https:\/\/\S+/)?.[0]);
  if(/^v[tm]\.tiktok\.com$/.test(u.hostname))u=new URL((await fetch(u,{signal:AbortSignal.timeout(8000)})).url);
  const host=u.hostname.replace(/^(www|mobile)\./,'');
  if(['x.com','twitter.com'].includes(host)){const id=u.pathname.match(/status\/(\d+)/)?.[1];if(id)return `https://x.com/i/status/${id}`}
  if(host==='tiktok.com'&&/\/(video|photo)\/\d+/.test(u.pathname))return 'https://www.tiktok.com'+u.pathname;
  throw new Error('Baru mendukung link post X dan TikTok');
}
export async function extract(url){
  if(url.includes('tiktok.com')){const d=await json('https://www.tiktok.com/oembed?url='+encodeURIComponent(url));
    return{platform:'TikTok',author:'@'+(d.author_unique_id||d.author_name),body:d.title||'',is_video:url.includes('/video/'),media:d.thumbnail_url?[d.thumbnail_url]:[]}}
  const {tweet:t}=await json('https://api.fxtwitter.com/status/'+url.split('/').pop());
  const photos=t.media?.photos?.map(p=>p.url)||[],videos=t.media?.videos||[];
  return{platform:'X',author:'@'+t.author.screen_name,body:t.text||'',is_video:videos.length>0,media:(photos.length?photos:videos.map(v=>v.thumbnail_url)).slice(0,4)};
}
