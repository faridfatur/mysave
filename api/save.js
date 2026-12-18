import sharp from 'sharp';
import {db,bucket,authed,thumb,clean,extract} from './_lib.js';
export default async function handler(req,res){
  if(req.method!=='POST'||!authed(req))return res.status(401).json({message:'Kunci salah'});
  try{
    const url=await clean([req.body?.url,req.body?.text].filter(Boolean).join(' '));
    const {data:old}=await db.from('posts').select('id').eq('url',url).maybeSingle();
    if(old)return res.json({message:'Sudah tersimpan'});
    const {media,partial,...post}=await extract(url,[req.body?.text,req.body?.url].filter(Boolean).join(' ')),images=[];
    for(const src of media){try{
      const buf=Buffer.from(await (await fetch(src,{signal:AbortSignal.timeout(8000)})).arrayBuffer());
      const path=crypto.randomUUID()+'.webp';
      for(const [p,w] of [[path,1080],[thumb(path),360]]){
        const out=await sharp(buf).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:75}).toBuffer();
        const {error}=await bucket.upload(p,out,{contentType:'image/webp'});if(error)throw error;
      }
      images.push(path);
    }catch(e){console.error(e)}}
    const {error}=await db.from('posts').insert({...post,url,images});if(error)throw error;
    res.json({message:images.length<media.length?'Tersimpan, tapi ada gambar gagal':partial?'Tersimpan, tapi gambar dan harga produk tidak terbaca':'Tersimpan'});
  }catch(e){res.status(400).json({message:e.message})}
}
