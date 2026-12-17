import sharp from 'sharp';
import {db,bucket,authed,thumb,clean,extract} from './_lib.js';
export default async function handler(req,res){
  if(req.method!=='POST'||!authed(req))return res.status(401).json({message:'Kunci salah'});
  try{
    const url=await clean(req.body?.url);
    const {data:old}=await db.from('posts').select('id,body').eq('url',url).maybeSingle();
    if(old){
      // sudah ada tapi tanpa caption: ambil ulang
      if(!old.body){const {body}=await extract(url);if(body){await db.from('posts').update({body}).eq('id',old.id);return res.json({message:'Caption dilengkapi'})}}
      return res.json({message:'Sudah tersimpan'})}
    const {media,...post}=await extract(url),images=[];
    for(const src of media){try{
      const buf=Buffer.from(await (await fetch(src,{signal:AbortSignal.timeout(8000)})).arrayBuffer());
      const path=crypto.randomUUID()+'.webp';
      for(const [p,w] of [[path,1080],[thumb(path),360]]){
        const out=await sharp(buf).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:75}).toBuffer();
        const {error}=await bucket.upload(p,out,{contentType:'image/webp'});if(error)throw error;
      }
      images.push(path);
    }catch(e){console.error(e)}}
    const {text,author,fav,topics}=req.body;
    const {error}=await db.from('posts').insert({...post,body:post.body||text||'',author:post.author||author||'',fav:!!fav,topics:Array.isArray(topics)?topics:[],url,images});if(error)throw error;
    res.json({message:images.length<media.length?'Tersimpan, tapi ada gambar gagal':'Tersimpan'});
  }catch(e){res.status(400).json({message:e.message})}
}
