import {waitUntil} from '@vercel/functions';
import sharp from 'sharp';
import {db,bucket,authed,thumb,clean,extract} from './_lib.js';
const names={'x.com':'X','www.tiktok.com':'TikTok','www.instagram.com':'Instagram','www.threads.com':'Threads'};

// Ambil isi post + gambar lalu lengkapi barisnya. Jalan setelah server sudah membalas.
async function fill(row){
  try{
    const {media,...post}=await extract(row.url);
    // Semua gambar diproses bersamaan; urutan carousel tetap terjaga
    const images=(await Promise.all(media.map(async src=>{try{
      const buf=Buffer.from(await (await fetch(src,{signal:AbortSignal.timeout(8000)})).arrayBuffer());
      const path=crypto.randomUUID()+'.webp';
      await Promise.all([[path,1080],[thumb(path),360]].map(async([p,w])=>{
        const out=await sharp(buf).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:75}).toBuffer();
        const {error}=await bucket.upload(p,out,{contentType:'image/webp'});if(error)throw error;
      }));
      return path;
    }catch(e){console.error(e);return null}}))).filter(Boolean);
    const {error}=await db.from('posts').update({...post,body:post.body||row.body||'',author:post.author||row.author||'',images}).eq('id',row.id);
    if(error)throw error;
  }catch(e){console.error('Gagal lengkapi',row.url,e.message)}
}

export default async function handler(req,res){
  if(req.method!=='POST'||!authed(req))return res.status(401).json({message:'Kunci salah'});
  try{
    const url=await clean(req.body?.url);
    const {data:old}=await db.from('posts').select('id,url,body,author,images').eq('url',url).maybeSingle();
    if(old){
      // sudah ada tapi isinya kosong (gagal sebelumnya): coba ambil ulang
      if(!old.body&&!old.images.length){waitUntil(fill(old));return res.json({message:'Sedang diambil ulang'})}
      return res.json({message:'Sudah tersimpan'})}
    const {text,author,fav,topics}=req.body;
    const {data:row,error}=await db.from('posts').insert({url,platform:names[new URL(url).hostname],body:text||'',author:author||'',fav:!!fav,topics:Array.isArray(topics)?topics:[]}).select('id,url,body,author').single();
    if(error)throw error;
    waitUntil(fill(row));
    res.json({message:'Tersimpan'});
  }catch(e){res.status(400).json({message:e.message})}
}
