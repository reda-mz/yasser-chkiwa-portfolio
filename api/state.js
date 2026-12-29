// Shared published state in private Vercel Blob. GET public, PUT admin-session only.
const {put,list}=require('@vercel/blob');
const {sessionOk,originOk,json}=require('../lib/auth');
const POINTER='yasser/state.json';
async function readBlob(path){
  const {blobs}=await list({prefix:path,limit:5});
  const b=blobs.find(x=>x.pathname===path);
  if(!b)return null;
  const r=await fetch(b.downloadUrl,{headers:{authorization:'Bearer '+process.env.BLOB_READ_WRITE_TOKEN}});
  return r.ok?await r.json():null;
}
const str=(v,max)=>String(v==null?'':v).slice(0,max);
function urlOk(u){
  if(!u)return true;
  if(/^\/api\/media\?f=media\/[a-f0-9]{64}\.(jpg|png|webp)$/.test(u))return true;
  try{const x=new URL(u);return x.protocol==='https:';}catch(e){return false;}
}
function sanitize(st){
  if(!st||typeof st!=='object')throw new Error('bad state');
  const p=st.profile||{},c=st.contact||{};
  const out={
    profile:{name:str(p.name,80)||'Yasser Chkiwa',bio:str(p.bio,2000),city:str(p.city,80),
      country:str(p.country,80),age:str(p.age,20),languages:str(p.languages,200),
      profilePic:str(p.profilePic,500),hero:str(p.hero,500)},
    photos:[],measurements:{},
    contact:{email:str(c.email,160),phone:str(c.phone,40),whatsapp:str(c.whatsapp,40),
      instagram:str(c.instagram,300),tiktok:str(c.tiktok,300),location:str(c.location,160)},
    publishedAt:new Date().toISOString()
  };
  if(!urlOk(out.profile.profilePic)||!urlOk(out.profile.hero))throw new Error('bad image url');
  if(out.contact.instagram&&!urlOk(out.contact.instagram))throw new Error('bad instagram');
  if(out.contact.tiktok&&!urlOk(out.contact.tiktok))throw new Error('bad tiktok');
  if(!Array.isArray(st.photos)||st.photos.length>200)throw new Error('bad photos');
  out.photos=st.photos.filter(ph=>ph&&ph.src).map(ph=>{
    const src=str(ph.src,500);
    if(!urlOk(src))throw new Error('bad photo url (data URLs must be uploaded first)');
    return {id:str(ph.id,40),src,title:str(ph.title,160)||'Untitled',cat:str(ph.cat,80)||'editorial',
      caption:str(ph.caption,300),visible:ph.visible!==false,main:!!ph.main};
  });
  for(const k of ['height','weight','chest','waist','hips','shoe','hair','eyes']){
    const m=(st.measurements||{})[k]||{};
    out.measurements[k]={v:str(m.v,80),show:m.show!==false};
  }
  return out;
}
async function current(){
  const cur=await readBlob(POINTER);
  return cur&&typeof cur.version==='number'?cur:{version:0,state:null,history:[]};
}
module.exports=async(req,res)=>{
  try{
    if(req.method==='GET'){
      const cur=await current();
      res.setHeader('Cache-Control','public, s-maxage=5');
      return json(res,200,{ok:true,version:cur.version,state:cur.state,updatedAt:cur.updatedAt||null});
    }
    if(req.method!=='PUT')return json(res,405,{ok:false});
    res.setHeader('Cache-Control','no-store');
    if(!originOk(req))return json(res,403,{ok:false,error:'origin'});
    if(!sessionOk(req))return json(res,401,{ok:false,error:'unauthorized'});
    let body=req.body;
    if(typeof body==='string'){try{body=JSON.parse(body);}catch(e){body={};}}
    body=body||{};
    const cur=await current();
    let state;
    if(body.rollbackTo!=null){
      const snap=await readBlob('yasser/versions/state-'+Number(body.rollbackTo)+'.json');
      if(!snap||!snap.state)return json(res,404,{ok:false,error:'version not found'});
      state=sanitize(snap.state);
    }else{
      if(Number(body.baseVersion||0)!==cur.version)
        return json(res,409,{ok:false,error:'stale',version:cur.version});
      state=sanitize(body.state);
    }
    const version=cur.version+1;
    const record={version,updatedAt:new Date().toISOString(),state,
      history:[...(cur.history||[]),cur.version].filter(v=>v>0).slice(-20)};
    await put('yasser/versions/state-'+version+'.json',JSON.stringify(record),
      {access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
    await put(POINTER,JSON.stringify(record),
      {access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json'});
    return json(res,200,{ok:true,version,updatedAt:record.updatedAt});
  }catch(e){
    return json(res,400,{ok:false,error:String(e&&e.message||e).slice(0,200)});
  }
};
