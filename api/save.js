import {waitUntil} from '@vercel/functions';
import sharp from 'sharp';
import {db,bucket,authed,thumb,clean,extract,tiktokAlt} from './_lib.js';
const names={'x.com':'X','www.tiktok.com':'TikTok','www.instagram.com':'Instagram','www.threads.com':'Threads'};

// Unduh gambar dengan header browser; coba dua kali, dan catat alasannya kalau gagal
async function download(src){
  let err;
  for(let i=0;i<2;i++){try{
    const r=await fetch(src,{signal:AbortSignal.timeout(8000),headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',...(/tiktok/.test(src)?{referer:'https://www.tiktok.com/'}:{})}});
    if(!r.ok)throw new Error('unduh gambar '+r.status);
    return Buffer.from(await r.arrayBuffer());
  }catch(e){err=e}}
  throw err;
}

// Ambil isi post + gambar lalu lengkapi barisnya. Jalan setelah server sudah membalas.
async function fill(row){
  try{
    let {media,...post}=await extract(row.url);
    let images=await upload(media,row.url);
    // TikTok: gambar dari jalur utama gagal diunduh -> coba cadangan
    if(!images.length&&row.url.includes('tiktok.com')){
      const alt=await tiktokAlt(row.url);
      if(alt?.media.length){images=await upload(alt.media,row.url);post={...alt,media:undefined,body:post.body||alt.body}}}
    delete post.media;
    const {error}=await db.from('posts').update({...post,body:post.body||row.body||'',author:post.author||row.author||'',images}).eq('id',row.id);
    if(error)throw error;
  }catch(e){console.error('Gagal lengkapi',row.url,e.message)}
}
// Semua gambar diproses bersamaan; urutan carousel tetap terjaga
async function upload(media,rowUrl){
    return (await Promise.all(media.map(async src=>{try{
      const buf=await download(src);
      const path=crypto.randomUUID()+'.webp';
      await Promise.all([[path,1080],[thumb(path),360]].map(async([p,w])=>{
        const out=await sharp(buf).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:75}).toBuffer();
        const {error}=await bucket.upload(p,out,{contentType:'image/webp'});if(error)throw error;
      }));
      return path;
    }catch(e){console.error('Gagal gambar',rowUrl,e.message);return null}}))).filter(Boolean);
}

export default async function handler(req,res){
  if(req.method!=='POST'||!authed(req))return res.status(401).json({message:'Kunci salah'});
  try{
    const url=await clean(req.body?.url);
    const {data:old}=await db.from('posts').select('id,url,body,author,images').eq('url',url).maybeSingle();
    if(old){
      // sudah ada tapi belum punya gambar (gagal sebelumnya): coba ambil ulang
      if(!old.images.length){waitUntil(fill(old));return res.json({message:'Sedang diambil ulang'})}
      return res.json({message:'Sudah tersimpan'})}
    const {text,author,fav,topics}=req.body;
    const {data:row,error}=await db.from('posts').insert({url,platform:names[new URL(url).hostname],body:text||'',author:author||'',fav:!!fav,topics:Array.isArray(topics)?topics:[]}).select('id,url,body,author').single();
    if(error)throw error;
    waitUntil(fill(row));
    res.json({message:'Tersimpan'});
  }catch(e){res.status(400).json({message:e.message})}
}
