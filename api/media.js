// Serves uploaded images from private Blob with immutable caching.
const {list}=require('@vercel/blob');
module.exports=async(req,res)=>{
  if(req.method!=='GET'){res.statusCode=405;return res.end();}
  const f=String((req.query||{}).f||'');
  if(!/^media\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(f)){res.statusCode=400;return res.end();}
  try{
    const {blobs}=await list({prefix:f,limit:5});
    const b=blobs.find(x=>x.pathname===f);
    if(!b){res.statusCode=404;return res.end();}
    const r=await fetch(b.downloadUrl,{headers:{authorization:'Bearer '+process.env.BLOB_READ_WRITE_TOKEN}});
    if(!r.ok){res.statusCode=502;return res.end();}
    const buf=Buffer.from(await r.arrayBuffer());
    res.statusCode=200;
    res.setHeader('Content-Type',f.endsWith('.jpg')?'image/jpeg':f.endsWith('.png')?'image/png':'image/webp');
    res.setHeader('Cache-Control','public, max-age=31536000, immutable');
    res.end(buf);
  }catch(e){res.statusCode=502;res.end();}
};
