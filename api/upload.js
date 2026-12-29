// Admin image upload to private Blob. Returns /api/media URL (no base64 in state).
const {put}=require('@vercel/blob');
const crypto=require('crypto');
const {sessionOk,originOk,json}=require('../lib/auth');
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return json(res,405,{ok:false});
  if(!originOk(req))return json(res,403,{ok:false,error:'origin'});
  if(!sessionOk(req))return json(res,401,{ok:false,error:'unauthorized'});
  try{
    let body=req.body;
    if(typeof body==='string'){try{body=JSON.parse(body);}catch(e){body={};}}
    const m=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String((body||{}).dataUrl||''));
    if(!m)return json(res,400,{ok:false,error:'expected jpeg/png/webp dataUrl'});
    const buf=Buffer.from(m[2],'base64');
    if(buf.length<100||buf.length>3*1024*1024)return json(res,400,{ok:false,error:'size 100B-3MB'});
    const ext=m[1]==='jpeg'?'jpg':m[1];
    const magicOk=ext==='jpg'?buf[0]===0xff&&buf[1]===0xd8
      :ext==='png'?buf.slice(0,4).equals(Buffer.from([0x89,0x50,0x4e,0x47]))
      :buf.slice(0,4).toString()==='RIFF'&&buf.slice(8,12).toString()==='WEBP';
    if(!magicOk)return json(res,400,{ok:false,error:'bad image signature'});
    const hash=crypto.createHash('sha256').update(buf).digest('hex');
    const path='media/'+hash+'.'+ext;
    await put(path,buf,{access:'private',addRandomSuffix:false,allowOverwrite:true,
      contentType:'image/'+m[1]});
    return json(res,200,{ok:true,url:'/api/media?f='+path});
  }catch(e){return json(res,400,{ok:false,error:String(e&&e.message||e).slice(0,200)});}
};
