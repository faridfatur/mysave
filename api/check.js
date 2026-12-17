import {db,extract} from './_lib.js';
export default async function handler(req,res){
  if(!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).end();
  const week=new Date(Date.now()-6048e5).toISOString();
  const {data=[]}=await db.from('posts').select('id,url,fails').eq('gone',false).lt('checked_at',week).order('checked_at').limit(8);
  for(const p of data){let fails=0;try{await extract(p.url)}catch(e){fails=e.gone?p.fails+1:p.fails}
    await db.from('posts').update({fails,gone:fails>=2,checked_at:new Date().toISOString()}).eq('id',p.id)}
  res.json({checked:data.length});
}
