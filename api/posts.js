import {db,bucket,authed,thumb,extract} from './_lib.js';
// Tandatangani gambar & thumbnail untuk sekumpulan baris -> {id:{images,thumb}}
async function sign(rows){
  const paths=rows.flatMap(p=>p.images.flatMap(i=>[i,thumb(i)]));
  const signed=paths.length?(await bucket.createSignedUrls(paths,2592000)).data:[];
  const map=Object.fromEntries(signed.map(s=>[s.path,s.signedUrl]));
  return Object.fromEntries(rows.map(p=>[p.id,{images:p.images.map(i=>map[i]),thumb:map[thumb(p.images[0]||'')]}]));
}
export default async function handler(req,res){
  if(!authed(req))return res.status(401).json({message:'Kunci salah'});
  const {id,original,sign:ids}=req.query;
  if(req.method==='GET'&&original){const {data}=await db.from('posts').select('url').eq('id',id).single();
    try{return res.json({media:(await extract(data.url)).media})}catch{return res.json({media:[]})}}
  if(req.method==='GET'&&ids){
    const {data,error}=await db.from('posts').select('id,images').in('id',String(ids).split(',').slice(0,40));
    if(error)return res.status(500).json({message:error.message});
    return res.json(await sign(data));}
  if(req.method==='DELETE'){const {data}=await db.from('posts').delete().eq('id',id).select('images').single();
    if(data?.images.length)await bucket.remove(data.images.flatMap(p=>[p,thumb(p)]));return res.json({})}
  if(req.method==='PATCH'){const b=req.body||{},u={};if(Array.isArray(b.topics))u.topics=b.topics;if(typeof b.fav==='boolean')u.fav=b.fav;if(Object.keys(u).length){const {error}=await db.from('posts').update(u).eq('id',id);if(error)return res.status(500).json({message:error.message})}return res.json({})}
  // Semua baris (teks ringan), dibaca per 1000 karena batas default Supabase
  const rows=[];
  for(let from=0;;from+=1000){
    const {data,error}=await db.from('posts').select('*').order('created_at',{ascending:false}).range(from,from+999);
    if(error)return res.status(500).json({message:error.message});
    rows.push(...data);if(data.length<1000)break;
  }
  // Gambar hanya ditandatangani untuk 30 teratas; sisanya diminta klien lewat ?sign=
  const first=await sign(rows.slice(0,30));
  res.json(rows.map(p=>({...p,n:p.images.length,images:first[p.id]?.images||[],thumb:first[p.id]?.thumb})));
}
