const crypto=require('crypto');
function sessionOk(req){
  const m=/(?:^|;\s*)yc_admin=([^;]+)/.exec(req.headers.cookie||'');
  if(!m||!process.env.ADMIN_CODE_HASH)return false;
  let exp,sig;try{[exp,sig]=decodeURIComponent(m[1]).split('.');}catch(e){return false;}
  if(!exp||+exp<Date.now())return false;
  const good=crypto.createHmac('sha256',process.env.ADMIN_CODE_HASH).update('admin.'+exp).digest('hex');
  return !!sig&&sig.length===good.length&&crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(good));
}
function originOk(req){
  const o=req.headers.origin; if(!o)return true;
  try{return new URL(o).host===req.headers.host;}catch(e){return false;}
}
function json(res,code,obj){res.statusCode=code;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(obj));}
module.exports={sessionOk,originOk,json};
