
(function(){
"use strict";
var M = window.__M || {};
var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var loader = document.getElementById("loader");
window.addEventListener("load", function(){ setTimeout(function(){ loader.classList.add("done"); }, reduced ? 0 : 650); });
setTimeout(function(){ loader.classList.add("done"); }, 2600); /* safety */
var track = document.getElementById("mqtrack");
track.innerHTML += track.innerHTML;
var burger = document.getElementById("burger"), menu = document.getElementById("menu");
function setMenu(open){
menu.classList.toggle("open", open);
menu.setAttribute("aria-hidden", String(!open));
burger.setAttribute("aria-expanded", String(open));
burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
document.body.style.overflow = open ? "hidden" : "";
if(open){ var first = menu.querySelector(".mlink"); if(first) first.focus(); }
else if(document.activeElement && menu.contains(document.activeElement)) burger.focus();
}
burger.addEventListener("click", function(){ setMenu(!menu.classList.contains("open")); });
menu.querySelectorAll("a").forEach(function(a){ a.addEventListener("click", function(){ setMenu(false); }); });
if("IntersectionObserver" in window){
var io = new IntersectionObserver(function(entries){
entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
}, {threshold:.12, rootMargin:"0px 0px -6% 0px"});
document.querySelectorAll(".reveal,.reveal-l").forEach(function(el){ io.observe(el); });
} else {
document.querySelectorAll(".reveal,.reveal-l").forEach(function(el){ el.classList.add("in"); });
}
var himg = document.getElementById("himg"), ticking = false;
if(!reduced){
window.addEventListener("scroll", function(){
if(ticking) return; ticking = true;
requestAnimationFrame(function(){
var y = window.scrollY;
if(y < window.innerHeight * 1.2) himg.style.translate = "0 " + (y * 0.22) + "px";
ticking = false;
});
}, {passive:true});
}
var CATS = [["editorial","Editorial"],["portraits","Portraits"],["fullbody","Full Body"],
["lifestyle","Lifestyle"],["commercial","Commercial"],["beauty","Beauty"],["polaroids","Polaroids"]];
var MEASURES = [["height","Height (cm)","e.g. 188 cm"],["weight","Weight (kg)","e.g. 72 kg"],
["chest","Bust / Chest (cm)","e.g. 96 cm"],["waist","Waist (cm)","e.g. 76 cm"],
["hips","Hips (cm)","e.g. 94 cm"],["shoe","Shoe Size","e.g. 43"],
["hair","Hair Color","e.g. Black, curly"],["eyes","Eye Color","e.g. Brown"]];
function uid(){ return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function esc(t){ return String(t==null?"":t).replace(/[&<>"']/g,function(c){
return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function defaultState(){
var m = {}; MEASURES.forEach(function(x){ m[x[0]] = {v:"", show:true}; });
return {
profile:{name:"Yasser Chkiwa", bio:"", city:"", country:"Morocco", age:"", languages:"",
profilePic:"", hero:""},
photos:[
{id:uid(),src:M[0],title:"Leather & Rings",cat:"editorial portraits",caption:"",visible:true,main:true},
{id:uid(),src:M[1],title:"Street Uniform",cat:"fullbody lifestyle",caption:"",visible:true,main:false},
{id:uid(),src:M[2],title:"Red Room",cat:"editorial portraits",caption:"",visible:true,main:false},
{id:uid(),src:M[3],title:"90s Reference",cat:"editorial",caption:"",visible:true,main:false},
{id:uid(),src:M[4],title:"Façades",cat:"editorial portraits",caption:"",visible:true,main:false},
{id:uid(),src:M[5],title:"Open Field",cat:"lifestyle",caption:"",visible:true,main:false},
{id:uid(),src:M[6],title:"Skatepark, Dusk",cat:"editorial lifestyle fullbody",caption:"",visible:true,main:false}
],
measurements:m,
contact:{email:"",phone:"",whatsapp:"",instagram:"https://www.instagram.com/yasser_chkiwa",
tiktok:"",location:""},
auth:{pinHash:"",recoveryEmail:"",recoveryHash:""},
publishedAt:""
};
}
function loadJSON(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)); return v||d; }catch(e){ return d; } }
function normalize(st){
var d = defaultState(); if(!st || typeof st!=="object") return d;
["profile","contact","auth"].forEach(function(k){
if(st[k]) for(var f in d[k]) if(st[k][f]!=null) d[k][f]=String(st[k][f]); });
if(Array.isArray(st.photos) && st.photos.length) d.photos = st.photos.filter(function(ph){return ph&&ph.src}).map(function(ph){
return {id:ph.id||uid(),src:String(ph.src),title:String(ph.title||"Untitled"),
cat:String(ph.cat||"editorial"),caption:String(ph.caption||""),
visible:ph.visible!==false,main:!!ph.main}; });
if(st.measurements) MEASURES.forEach(function(x){ var mm=st.measurements[x[0]];
if(mm) d.measurements[x[0]]={v:String(mm.v||""),show:mm.show!==false}; });
d.publishedAt = String(st.publishedAt||"");
return d;
}
function migrateOld(st){
var old = loadJSON("yc_settings_v1", null), oldPhotos = loadJSON("yc_photos_v1", null), changed=false;
if(old){
["height","chest","waist","hips","shoe","hair","eyes"].forEach(function(k){
if(old[k]){ st.measurements[k].v=old[k]; changed=true; } });
if(old.email){st.contact.email=old.email;changed=true}
if(old.whatsapp){st.contact.whatsapp=old.whatsapp;changed=true}
if(old.location){st.contact.location=old.location;changed=true}
if(old.languages){st.profile.languages=old.languages;changed=true}
if(old.bio){st.profile.bio=old.bio;changed=true}
}
if(Array.isArray(oldPhotos)) oldPhotos.forEach(function(ph){ if(ph&&ph.src){
st.photos.push({id:uid(),src:ph.src,title:ph.title||"Untitled",cat:ph.cat||"editorial",
caption:ph.caption||"",visible:true,main:false}); changed=true; } });
return changed;
}
var PUBKEY="yc_published_v2", DRAFTKEY="yc_draft_v2";
var published = normalize(loadJSON(PUBKEY, null));
var _hasPub=false; try{ _hasPub=!!localStorage.getItem(PUBKEY); }catch(e){}
if(!_hasPub && migrateOld(published)){
try{ localStorage.setItem(PUBKEY, JSON.stringify(published)); }catch(e){}
}
var draft = normalize(loadJSON(DRAFTKEY, null) || clone(published));
function catLabel(c){ var f=CATS.filter(function(x){return x[0]===c})[0];
return f?f[1]:(c.charAt(0).toUpperCase()+c.slice(1)); }
function locOf(st){ return [st.profile.city, st.profile.country].filter(Boolean).join(", ") || "Morocco"; }
function handleOf(url){ var m=String(url||"").match(/instagram\.com\/([^/?#]+)/i);
return m ? "@"+m[1] : "@yasser_chkiwa"; }
var gridEl = document.getElementById("grid");
var LAYOUT = ["g1","g2","g3","g4","g5","g6","g7"];
function renderGrid(st){
var vis = st.photos.filter(function(ph){ return ph.visible; });
gridEl.innerHTML = vis.map(function(ph,i){
var primary = ph.cat.split(" ")[0];
return '<figure class="'+(LAYOUT[i]||"guser")+' in" tabindex="0" role="button" data-cat="'+esc(ph.cat)+
'" data-title="'+esc(ph.title)+'" data-label="'+esc(catLabel(primary))+
'" aria-label="View photograph: '+esc(ph.title)+'">'+
'<div class="imgwrap"><img src="'+esc(ph.src)+'" alt="'+esc(ph.title)+' — Yasser Chkiwa" loading="lazy" decoding="async">'+
(ph.caption?'<div class="photocap">'+esc(ph.caption)+"</div>":"")+"</div>"+
'<figcaption><span><span class="n">'+(i<9?"0":"")+(i+1)+'</span>&nbsp;&nbsp;<b>'+esc(ph.title)+
"</b></span><span>"+esc(catLabel(primary))+"</span></figcaption></figure>";
}).join("");
if(!vis.length) gridEl.innerHTML = '<p class="gridempty">Photographs coming soon — see the albums below, or message <a href="https://www.instagram.com/yasser_chkiwa" target="_blank" rel="noopener">@yasser_chkiwa</a>.</p>';
document.querySelectorAll(".filters button").forEach(function(b){
var f = b.getAttribute("data-filter");
var has = f === "all" ? vis.length > 0 : vis.some(function(ph){ return ph.cat.split(" ").indexOf(f) !== -1; });
b.hidden = !has;
});
var on = document.querySelector(".filters button.on");
if(on && on.hidden){ var allBtn = document.querySelector('.filters button[data-filter="all"]'); if(allBtn) allBtn.click(); }
else if(on && on.getAttribute("data-filter")!=="all") on.click();
}
function setText(id,t){ var el=document.getElementById(id); if(el) el.textContent=t; }
function applyState(st){
var name = st.profile.name || "Yasser Chkiwa";
var parts = name.trim().split(/\s+/), first = parts[0]||"Yasser",
rest = parts.slice(1).join(" ") || "";
setText("brandName", name); setText("heroName1", first); setText("heroName2", rest);
setText("footName1", first); setText("footName2", rest);
setText("polaroidName", name);
setText("copyright", "© " + new Date().getFullYear() + " " + name + " — All rights reserved");
document.title = name + " — Fashion Model";
var loc = locOf(st);
setText("heroKick", "Fashion Model — " + loc);
setText("heroLoc", loc); setText("basedIn", loc); setText("polaroidLoc", loc);
setText("contactLoc", st.contact.location || (loc + " — worldwide"));
if(st.profile.bio) setText("bioText", st.profile.bio);
var ageRow=document.getElementById("ageRow");
if(ageRow){ ageRow.style.display = st.profile.age ? "" : "none"; setText("ageVal", st.profile.age); }
document.querySelectorAll("[data-set]").forEach(function(el){
var k=el.getAttribute("data-set");
if(k==="languages"){ el.textContent = st.profile.languages || "—"; return; }
var mm=st.measurements[k]; if(mm) el.textContent = mm.v || "—";
});
MEASURES.forEach(function(x){
var cell=document.querySelector('[data-measure="'+x[0]+'"]');
if(cell) cell.style.display = st.measurements[x[0]].show ? "" : "none";
});
var hero = st.profile.hero || M[0];
document.getElementById("himg").style.backgroundImage = "url(" + JSON.stringify(hero) + ")";
var mainPh = st.photos.filter(function(ph){return ph.main})[0];
var pic = st.profile.profilePic || (mainPh && mainPh.src) || M[2];
document.getElementById("aboutMainImg").src = pic;
document.getElementById("polaroidImg").src =
st.profile.profilePic || (mainPh && mainPh.src) || M[1];
var ig = st.contact.instagram || "https://www.instagram.com/yasser_chkiwa";
["instaRow","instaFact","igFloat"].forEach(function(id){
var el=document.getElementById(id); if(el) el.href=ig; });
setText("instaVal", handleOf(ig) + " ↗");
setText("instaFact", handleOf(ig) + " ↗");
setText("sideHandle", handleOf(ig) + " — Portfolio");
var tt=document.getElementById("tiktokRow");
if(tt){ tt.style.display = st.contact.tiktok ? "" : "none";
if(st.contact.tiktok){ tt.href=st.contact.tiktok;
var tm=st.contact.tiktok.match(/tiktok\.com\/@?([^/?#]+)/i);
setText("tiktokVal", (tm?"@"+tm[1]:"TikTok")+" ↗"); } }
var ph2=document.getElementById("phoneRow");
if(ph2){ ph2.style.display = st.contact.phone ? "" : "none";
if(st.contact.phone){ ph2.href="tel:"+st.contact.phone.replace(/[^+0-9]/g,"");
setText("phoneVal", st.contact.phone); } }
var em=document.getElementById("emailRow");
if(em){ var ev=em.querySelector("[data-set]")||em.querySelector(".val");
if(ev) ev.textContent = st.contact.email || "On request";
if(st.contact.email && em.tagName!=="A"){
var a=document.createElement("a"); a.id="emailRow"; a.className=em.className;
a.href="mailto:"+st.contact.email; a.innerHTML=em.innerHTML;
em.parentNode.replaceChild(a,em); em=a;
} else if(st.contact.email) em.href="mailto:"+st.contact.email; }
var num=String(st.contact.whatsapp||"").replace(/[^0-9]/g,"");
var waHref = num ? "https://wa.me/"+num+"?text="+
encodeURIComponent("Hello Yasser, I would like to discuss a booking.") : "#";
var waFloat=document.getElementById("waFloat");
waFloat.href=waHref; waFloat.style.display = num ? "" : "none";
var wa=document.getElementById("waRow");
if(wa){ var wv=wa.querySelector("[data-set]")||wa.querySelector(".val");
if(wv) wv.textContent = st.contact.whatsapp || "On request";
if(num && wa.tagName!=="A"){
var a2=document.createElement("a"); a2.id="waRow"; a2.className=wa.className;
a2.href=waHref; a2.target="_blank"; a2.rel="noopener"; a2.innerHTML=wa.innerHTML;
wa.parentNode.replaceChild(a2,wa);
} else if(num) wa.href=waHref; }
renderGrid(st);
}
applyState(published);
var serverVersion=0;
fetch("/api/state",{credentials:"same-origin"}).then(function(r){return r.ok?r.json():null;}).then(function(d){
if(d&&d.state){ serverVersion=d.version||0;
var hadDraft=false; try{hadDraft=!!localStorage.getItem(DRAFTKEY);}catch(e){}
published=normalize(d.state); applyState(published); persistPublishedCache();
if(!hadDraft){ draft=clone(published); persistDraft(); }
}
}).catch(function(){});
function persistPublishedCache(){ try{localStorage.setItem(PUBKEY,JSON.stringify(published));}catch(e){} }
var filterBtns = document.querySelectorAll(".filters button");
filterBtns.forEach(function(btn){
btn.addEventListener("click", function(){
filterBtns.forEach(function(b){ b.classList.remove("on"); b.setAttribute("aria-pressed","false"); });
btn.classList.add("on"); btn.setAttribute("aria-pressed","true");
var f = btn.getAttribute("data-filter");
document.querySelectorAll("#grid figure").forEach(function(fig){
var show = f === "all" || fig.getAttribute("data-cat").split(" ").indexOf(f) !== -1;
if(show){ fig.classList.remove("hide"); fig.classList.add("in"); }
else fig.classList.add("hide");
});
});
});
var lb = document.getElementById("lightbox"), limg = document.getElementById("limg"),
lcap = document.getElementById("lcap"), lcount = document.getElementById("lcount"),
current = 0, lastFocus = null;
var lbList = null; /* {imgs:[{src,alt}], title, label} when opened from an album */
function visibleFigs(){ return Array.prototype.slice.call(document.querySelectorAll("#grid figure")).filter(function(f){ return !f.classList.contains("hide"); }); }
function pad(n){ return (n < 10 ? "0" : "") + n; }
function show(fig){
if(lbList){
var item = lbList.imgs[current];
limg.classList.add("swap");
setTimeout(function(){
limg.src = item.src; limg.alt = item.alt;
limg.onload = function(){ limg.classList.remove("swap"); };
setTimeout(function(){ limg.classList.remove("swap"); }, 120);
}, reduced ? 0 : 160);
lcap.innerHTML = "<b>" + esc(lbList.title) + "</b> &nbsp;—&nbsp; " + esc(lbList.label);
lcount.textContent = pad(current + 1) + " / " + pad(lbList.imgs.length);
return;
}
var list = visibleFigs();
current = list.indexOf(fig);
var img = fig.querySelector("img");
limg.classList.add("swap");
setTimeout(function(){
limg.src = img.src; limg.alt = img.alt;
limg.onload = function(){ limg.classList.remove("swap"); };
setTimeout(function(){ limg.classList.remove("swap"); }, 120);
}, reduced ? 0 : 160);
lcap.innerHTML = "<b>" + esc(fig.getAttribute("data-title")) + "</b> &nbsp;—&nbsp; " + fig.getAttribute("data-label");
lcount.textContent = pad(current + 1) + " / " + pad(list.length);
}
function openLb(fig){
lbList = null;
lastFocus = document.activeElement;
lb.classList.add("open"); lb.setAttribute("aria-hidden","false");
document.body.style.overflow = "hidden";
show(fig);
document.getElementById("lclose").focus();
}
function closeLb(){
lb.classList.remove("open"); lb.setAttribute("aria-hidden","true");
document.body.style.overflow = "";
if(lastFocus) lastFocus.focus();
}
function step(dir){
if(lbList){
current = (current + dir + lbList.imgs.length) % lbList.imgs.length;
show(null);
return;
}
var list = visibleFigs();
show(list[(current + dir + list.length) % list.length]);
}
function openLbList(imgs, index, title){
lastFocus = document.activeElement;
lbList = {imgs: imgs, title: title, label: "Album — full shoot"};
current = index;
lb.classList.add("open"); lb.setAttribute("aria-hidden","false");
document.body.style.overflow = "hidden";
show(null);
document.getElementById("lclose").focus();
}
document.querySelectorAll(".album").forEach(function(album){
var track = album.querySelector(".atrack"),
slides = Array.prototype.slice.call(album.querySelectorAll(".aslide")),
prev = album.querySelector(".aarrow.prev"),
next = album.querySelector(".aarrow.next"),
count = album.querySelector(".acount"),
dotsBox = album.querySelector(".adots"),
title = album.getAttribute("data-album"),
idx = 0;
var dots = slides.map(function(_, i){
var d = document.createElement("button");
d.type = "button"; d.setAttribute("aria-label", "Go to photograph " + (i + 1));
d.addEventListener("click", function(){ go(i); });
dotsBox.appendChild(d);
return d;
});
function render(){
count.textContent = (idx + 1) + " / " + slides.length;
prev.disabled = idx === 0;
next.disabled = idx === slides.length - 1;
dots.forEach(function(d, i){ d.classList.toggle("on", i === idx);
if(i === idx) d.setAttribute("aria-current","true"); else d.removeAttribute("aria-current"); });
}
function go(i){
idx = Math.max(0, Math.min(slides.length - 1, i));
track.scrollTo({left: idx * track.clientWidth, behavior: reduced ? "auto" : "smooth"});
render();
}
prev.addEventListener("click", function(){ go(idx - 1); });
next.addEventListener("click", function(){ go(idx + 1); });
var scrollTick = false;
track.addEventListener("scroll", function(){
if(scrollTick) return; scrollTick = true;
requestAnimationFrame(function(){
var i = Math.round(track.scrollLeft / track.clientWidth);
if(i !== idx){ idx = Math.max(0, Math.min(slides.length - 1, i)); render(); }
scrollTick = false;
});
}, {passive:true});
dotsBox.setAttribute("aria-label", title + " — choose photograph");
slides.forEach(function(slide, i){
slide.tabIndex = 0; slide.setAttribute("role","button");
slide.setAttribute("aria-label", "View " + title + " photograph " + (i+1) + " of " + slides.length + " full-screen");
function openSlide(){
var im0 = slide.querySelector("img");
if(im0 && String(im0.getAttribute("src")).indexOf("__ASSET_") === 0 && window.__loadLazyMedia){
window.__loadLazyMedia();
var tries = 0, iv = setInterval(function(){
tries++;
if(String(im0.getAttribute("src")).indexOf("__ASSET_") !== 0 || tries > 60){
clearInterval(iv); if(tries <= 60) openSlide();
}
}, 200);
return;
}
openLbList(slides.map(function(sl){
var im = sl.querySelector("img");
return {src: im.getAttribute("src"), alt: im.alt};
}), i, title);
}
slide.addEventListener("click", openSlide);
slide.addEventListener("keydown", function(e){
if(e.key === "Enter" || e.key === " "){ e.preventDefault(); openSlide(); }
});
});
render();
});
gridEl.addEventListener("click", function(e){
var fig=e.target.closest("#grid figure"); if(fig) openLb(fig);
});
gridEl.addEventListener("keydown", function(e){
var fig=e.target.closest("#grid figure");
if(fig && (e.key==="Enter"||e.key===" ")){ e.preventDefault(); openLb(fig); }
});
document.getElementById("lclose").addEventListener("click", closeLb);
document.getElementById("lprev").addEventListener("click", function(){ step(-1); });
document.getElementById("lnext").addEventListener("click", function(){ step(1); });
lb.addEventListener("click", function(e){ if(e.target === lb || e.target.classList.contains("lstage")) closeLb(); });
document.addEventListener("keydown", function(e){
if(!lb.classList.contains("open")){ if(e.key === "Escape") setMenu(false); return; }
if(e.key === "Escape") closeLb();
if(e.key === "ArrowLeft") step(-1);
if(e.key === "ArrowRight") step(1);
if(e.key === "Tab"){
var focusables = [document.getElementById("lclose"), document.getElementById("lprev"), document.getElementById("lnext")];
var idxF = focusables.indexOf(document.activeElement);
e.preventDefault();
var nextF = e.shiftKey ? (idxF <= 0 ? focusables.length - 1 : idxF - 1)
: (idxF === focusables.length - 1 ? 0 : idxF + 1);
focusables[nextF].focus();
}
});
var touchX = null;
lb.addEventListener("touchstart", function(e){ touchX = e.touches[0].clientX; }, {passive:true});
lb.addEventListener("touchend", function(e){
if(touchX === null) return;
var dx = e.changedTouches[0].clientX - touchX;
if(Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
touchX = null;
}, {passive:true});
if(!reduced){
document.body.classList.add("js-anim");
var io2 = new IntersectionObserver(function(es){
es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io2.unobserve(e.target); } });
},{threshold:.14, rootMargin:"0px 0px -4% 0px"});
document.querySelectorAll("#grid figure,.film,.aboutimg,.expimg,.shead,h2.big").forEach(function(el){ io2.observe(el); });
var prog = document.getElementById("progress"),
px = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]")),
tick2 = false;
function onScroll(){
if(tick2) return; tick2 = true;
requestAnimationFrame(function(){
var max = document.documentElement.scrollHeight - window.innerHeight;
prog.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
px.forEach(function(img){
var r = img.parentElement.getBoundingClientRect();
if(r.bottom < 0 || r.top > window.innerHeight) return;
var off = (r.top + r.height/2 - window.innerHeight/2) * parseFloat(img.getAttribute("data-parallax"));
img.style.translate = "0 " + (-off) + "px";
});
tick2 = false;
});
}
window.addEventListener("scroll", onScroll, {passive:true});
window.addEventListener("resize", onScroll, {passive:true});
onScroll();
if(window.matchMedia("(hover:hover) and (pointer:fine)").matches){
document.querySelectorAll("#grid figure,.film,.polaroid").forEach(function(card){
var raf = null;
card.addEventListener("pointermove", function(e){
var r = card.getBoundingClientRect(),
x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
if(raf) cancelAnimationFrame(raf);
raf = requestAnimationFrame(function(){
card.style.transition = "transform .18s ease-out";
card.style.transform = "perspective(1100px) rotateY(" + ((x-.5)*5) + "deg) rotateX(" + ((.5-y)*5) + "deg) translateZ(0)";
card.style.setProperty("--mx", (x*100)+"%");
card.style.setProperty("--my", (y*100)+"%");
});
});
card.addEventListener("pointerleave", function(){
card.style.transition = "transform .8s cubic-bezier(.22,1,.36,1)";
card.style.transform = "";
});
});
var hero = document.querySelector(".hero"), h1 = hero.querySelector("h1"),
l2 = hero.querySelector(".l2"), kick = hero.querySelector(".kick");
hero.addEventListener("pointermove", function(e){
var x = e.clientX / window.innerWidth - .5, y = e.clientY / window.innerHeight - .5;
h1.style.transform = "rotateY(" + (x*3.2) + "deg) rotateX(" + (-y*2.4) + "deg) translate3d(" + (x*-14) + "px," + (y*-8) + "px,0)";
l2.style.translate = (x*22) + "px 0";
kick.style.translate = (x*-10) + "px 0";
himg.style.translate = (x*16) + "px " + (window.scrollY*0.22 + y*10) + "px";
});
hero.addEventListener("pointerleave", function(){
h1.style.transform = ""; l2.style.translate = ""; kick.style.translate = "";
});
document.querySelectorAll(".hero .btn").forEach(function(b){
b.addEventListener("pointermove", function(e){
var r = b.getBoundingClientRect();
b.style.transform = "translate(" + ((e.clientX-r.left-r.width/2)*.16) + "px," + ((e.clientY-r.top-r.height/2)*.28) + "px)";
});
b.addEventListener("pointerleave", function(){ b.style.transform = ""; });
});
}
var origStep = step;
step = function(dir){
lb.style.setProperty("--lry", (dir > 0 ? 5 : -5) + "deg");
origStep(dir);
};
}
var form = document.getElementById("bookform"), msg = document.getElementById("formmsg");
form.addEventListener("submit", function(e){
e.preventDefault();
var name = document.getElementById("f-name").value.trim(),
email = document.getElementById("f-email").value.trim(),
company = document.getElementById("f-company").value.trim(),
type = document.getElementById("f-type").value,
message = document.getElementById("f-msg").value.trim();
var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
[["f-name", !!name], ["f-email", emailOk], ["f-msg", !!message]].forEach(function(pair){
var el = document.getElementById(pair[0]);
if(pair[1]) el.removeAttribute("aria-invalid"); else el.setAttribute("aria-invalid","true");
});
if(!name || !emailOk || !message){
msg.className = "show";
msg.textContent = "Please complete your name, a valid email and a short message about the project.";
var firstBad = !name ? "f-name" : (!emailOk ? "f-email" : "f-msg");
document.getElementById(firstBad).focus();
return;
}
var text = "Booking inquiry — Yasser Chkiwa\n" +
"Name: " + name + "\nEmail: " + email +
(company ? "\nCompany / Agency: " + company : "") +
"\nProject type: " + type + "\n\n" + message;
function done(copied){
msg.className = "show";
msg.innerHTML = (copied
? "Your inquiry is ready and copied. "
: "Your inquiry is ready — copy the text below. ") +
"Send it to <a href=\"https://www.instagram.com/yasser_chkiwa\" target=\"_blank\" rel=\"noopener\">@yasser_chkiwa on Instagram ↗</a> — paste it into a direct message and Yasser will reply there." +
(copied ? "" : '<textarea readonly aria-label="Your booking inquiry — copy this text"></textarea>');
if(!copied){ var ta = msg.querySelector("textarea"); if(ta){ ta.value = text; ta.focus(); ta.select(); } }
msg.scrollIntoView({behavior: reduced ? "auto" : "smooth", block:"center"});
}
if(navigator.clipboard && navigator.clipboard.writeText){
navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(false); });
} else done(false);
});
/* Admin code verified server-side (/api/admin); no hash in client. */
function hash(str){
if(window.crypto && crypto.subtle && crypto.subtle.digest){
return crypto.subtle.digest("SHA-256", new TextEncoder().encode("yc::"+str)).then(function(buf){
return Array.prototype.map.call(new Uint8Array(buf),function(b){
return ("0"+b.toString(16)).slice(-2); }).join("");
}).catch(function(){ return simpleHash(str); });
}
return Promise.resolve(simpleHash(str));
}
function simpleHash(str){ var h=5381; for(var i=0;i<str.length;i++) h=((h<<5)+h+str.charCodeAt(i))>>>0;
return "s"+h.toString(16); }
var admin=document.getElementById("admin"), pinView=document.getElementById("pinView"),
panelView=document.getElementById("panelView"), adminMsg=document.getElementById("adminmsg"),
previewBar=document.getElementById("previewBar"), unlocked=false;
function say(t){ adminMsg.textContent=t; adminMsg.className="show";
clearTimeout(say._t); say._t=setTimeout(function(){ adminMsg.className=""; }, 5200); }
function persistDraft(){ try{ localStorage.setItem(DRAFTKEY, JSON.stringify(draft)); return true; }
catch(e){ return false; } }
function persistPublished(){ try{ localStorage.setItem(PUBKEY, JSON.stringify(published)); return true; }
catch(e){ return false; } }
document.querySelectorAll(".atab").forEach(function(tab){
tab.addEventListener("click", function(){
document.querySelectorAll(".atab").forEach(function(t){ t.classList.toggle("on", t===tab); });
document.querySelectorAll(".asec").forEach(function(sec){
sec.classList.toggle("on", sec.id==="sec-"+tab.getAttribute("data-sec")); });
admin.scrollTop=0;
});
});
function val(id,v){ var el=document.getElementById(id); if(el) el.value=v||""; }
function get(id){ var el=document.getElementById(id); return el?el.value.trim():""; }
function fillForms(){
val("pf-name",draft.profile.name); val("pf-city",draft.profile.city);
val("pf-country",draft.profile.country); val("pf-age",draft.profile.age);
val("pf-languages",draft.profile.languages); val("pf-bio",draft.profile.bio);
document.getElementById("profilePicPrev").src = draft.profile.profilePic || M[2];
document.getElementById("heroPrev").src = draft.profile.hero || M[0];
val("ct-email",draft.contact.email); val("ct-phone",draft.contact.phone);
val("ct-whatsapp",draft.contact.whatsapp); val("ct-location",draft.contact.location);
val("ct-instagram",draft.contact.instagram); val("ct-tiktok",draft.contact.tiktok);
val("sec-email",draft.auth.recoveryEmail);
renderMeasures(); renderPhotoCards(); updatePubStatus(); updateSecStatus();
}
function collectForms(){
draft.profile.name=get("pf-name")||"Yasser Chkiwa";
draft.profile.city=get("pf-city"); draft.profile.country=get("pf-country");
draft.profile.age=get("pf-age"); draft.profile.languages=get("pf-languages");
draft.profile.bio=get("pf-bio");
draft.contact.email=get("ct-email"); draft.contact.phone=get("ct-phone");
draft.contact.whatsapp=get("ct-whatsapp"); draft.contact.location=get("ct-location");
draft.contact.instagram=get("ct-instagram"); draft.contact.tiktok=get("ct-tiktok");
draft.auth.recoveryEmail=get("sec-email");
document.querySelectorAll("[data-measure-input]").forEach(function(inp){
draft.measurements[inp.getAttribute("data-measure-input")].v=inp.value.trim(); });
document.querySelectorAll("[data-photo-title]").forEach(function(inp){
var ph=byId(inp.getAttribute("data-photo-title")); if(ph) ph.title=inp.value.trim()||"Untitled"; });
document.querySelectorAll("[data-photo-caption]").forEach(function(inp){
var ph=byId(inp.getAttribute("data-photo-caption")); if(ph) ph.caption=inp.value.trim(); });
document.querySelectorAll("[data-photo-cat]").forEach(function(sel){
var ph=byId(sel.getAttribute("data-photo-cat")); if(ph) ph.cat=sel.value; });
}
function byId(id){ return draft.photos.filter(function(ph){return ph.id===id})[0]; }
function renderMeasures(){
document.getElementById("measureList").innerHTML = MEASURES.map(function(x){
var mm=draft.measurements[x[0]];
return '<div class="mrow"><div class="field"><label for="ms-'+x[0]+'">'+x[1]+'</label>'+
'<input id="ms-'+x[0]+'" data-measure-input="'+x[0]+'" type="text" placeholder="'+x[2]+
'" value="'+esc(mm.v)+'"></div>'+
'<button type="button" class="toggle '+(mm.show?"on":"off")+'" data-measure-toggle="'+x[0]+
'" aria-pressed="'+mm.show+'">'+(mm.show?"Shown ✓":"Hidden")+"</button></div>";
}).join("");
document.querySelectorAll("[data-measure-toggle]").forEach(function(btn){
btn.addEventListener("click", function(){
collectForms();
var mm=draft.measurements[btn.getAttribute("data-measure-toggle")];
mm.show=!mm.show; renderMeasures();
});
});
}
function renderPhotoCards(){
var box=document.getElementById("photogrid");
if(!draft.photos.length){
box.innerHTML='<p style="color:var(--grey)">No photos yet — upload your first photos above.</p>';
return;
}
box.innerHTML=draft.photos.map(function(ph,i){
var primary=ph.cat.split(" ")[0];
var opts=CATS.map(function(c){
return '<option value="'+c[0]+'"'+(c[0]===primary?" selected":"")+">"+c[1]+"</option>"; }).join("");
return '<article class="pcard'+(ph.visible?"":" hidden-photo")+'" draggable="true" data-card="'+ph.id+'">'+
'<img class="pimg" src="'+esc(ph.src)+'" alt="'+esc(ph.title)+'" draggable="false">'+
'<div class="pbadges"><span class="pbadge">'+(i+1)+" / "+draft.photos.length+"</span>"+
(ph.main?'<span class="pbadge main">Main profile photo</span>':"")+
(ph.visible?"":'<span class="pbadge hid">Hidden</span>')+"</div>"+
'<div class="field"><label>Title</label><input type="text" data-photo-title="'+ph.id+'" value="'+esc(ph.title)+'"></div>'+
'<div class="field"><label>Caption on photo</label><input type="text" data-photo-caption="'+ph.id+'" value="'+esc(ph.caption)+'" placeholder="e.g. Shot in Casablanca — 2026"></div>'+
'<div class="field"><label>Category</label><select data-photo-cat="'+ph.id+'">'+opts+"</select></div>"+
'<div class="pactions">'+
'<button type="button" data-act="up" data-id="'+ph.id+'" aria-label="Move up">↑</button>'+
'<button type="button" data-act="down" data-id="'+ph.id+'" aria-label="Move down">↓</button>'+
'<button type="button" class="mainbtn'+(ph.main?" on":"")+'" data-act="main" data-id="'+ph.id+'">'+(ph.main?"★ Main":"☆ Make main")+"</button>"+
'<button type="button" data-act="toggle" data-id="'+ph.id+'">'+(ph.visible?"Hide":"Show")+"</button>"+
'<label for="rep-'+ph.id+'">Replace</label>'+
'<input id="rep-'+ph.id+'" type="file" accept="image/*" hidden data-replace="'+ph.id+'">'+
'<button type="button" class="danger" data-act="delete" data-id="'+ph.id+'">Delete</button>'+
"</div></article>";
}).join("");
box.querySelectorAll("[data-act]").forEach(function(btn){
btn.addEventListener("click", function(){
collectForms();
var id=btn.getAttribute("data-id"), act=btn.getAttribute("data-act"),
idx=draft.photos.findIndex(function(ph){return ph.id===id});
if(idx<0) return;
if(act==="up" && idx>0){ var t=draft.photos[idx-1]; draft.photos[idx-1]=draft.photos[idx]; draft.photos[idx]=t; }
if(act==="down" && idx<draft.photos.length-1){ var t2=draft.photos[idx+1]; draft.photos[idx+1]=draft.photos[idx]; draft.photos[idx]=t2; }
if(act==="main"){ draft.photos.forEach(function(ph){ ph.main=(ph.id===id); });
draft.profile.profilePic=draft.photos[idx].src;
document.getElementById("profilePicPrev").src=draft.profile.profilePic;
say("Main profile photo set ✓ Publish to make it live."); }
if(act==="toggle") draft.photos[idx].visible=!draft.photos[idx].visible;
if(act==="delete"){ draft.photos.splice(idx,1); say("Photo deleted. Publish to make it live."); }
renderPhotoCards();
});
});
box.querySelectorAll("[data-replace]").forEach(function(inp){
inp.addEventListener("change", function(){
var f=inp.files[0]; if(!f) return;
collectForms();
readImage(f,1400).then(function(src){
var ph=byId(inp.getAttribute("data-replace")); if(ph) ph.src=src;
renderPhotoCards(); say("Photo replaced ✓ Publish to make it live.");
}).catch(function(){ say("That file could not be read as a photo."); });
});
});
var dragId=null;
box.querySelectorAll(".pcard").forEach(function(card){
card.addEventListener("dragstart", function(e){
dragId=card.getAttribute("data-card"); card.classList.add("dragging");
if(e.dataTransfer){ e.dataTransfer.effectAllowed="move";
try{ e.dataTransfer.setData("text/plain", dragId); }catch(err){} }
});
card.addEventListener("dragend", function(){
card.classList.remove("dragging");
box.querySelectorAll(".dragover").forEach(function(c){ c.classList.remove("dragover"); });
});
card.addEventListener("dragover", function(e){
e.preventDefault(); if(card.getAttribute("data-card")!==dragId) card.classList.add("dragover");
});
card.addEventListener("dragleave", function(){ card.classList.remove("dragover"); });
card.addEventListener("drop", function(e){
e.preventDefault(); card.classList.remove("dragover");
var targetId=card.getAttribute("data-card");
if(!dragId || dragId===targetId) return;
collectForms();
var from=draft.photos.findIndex(function(ph){return ph.id===dragId}),
to=draft.photos.findIndex(function(ph){return ph.id===targetId});
if(from<0||to<0) return;
var moved=draft.photos.splice(from,1)[0];
draft.photos.splice(to,0,moved);
renderPhotoCards(); say("Order updated ✓ Publish to make it live.");
});
});
}
function readImage(file,max){
return new Promise(function(resolve,reject){
var img=new Image(), url=URL.createObjectURL(file);
img.onload=function(){
var scale=Math.min(1,(max||1400)/Math.max(img.width,img.height));
var cv=document.createElement("canvas");
cv.width=Math.max(1,Math.round(img.width*scale));
cv.height=Math.max(1,Math.round(img.height*scale));
cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
URL.revokeObjectURL(url);
resolve(cv.toDataURL("image/jpeg",0.82));
};
img.onerror=function(){ URL.revokeObjectURL(url); reject(new Error("bad image")); };
img.src=url;
});
}
document.getElementById("multiFile").addEventListener("change", function(e){
var files=Array.prototype.slice.call(e.target.files||[]);
if(!files.length) return;
collectForms();
say("Adding "+files.length+" photo"+(files.length>1?"s":"")+"…");
Promise.all(files.map(function(f){
return readImage(f,1400).then(function(src){
return {id:uid(),src:src,title:f.name.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ")||"Untitled",
cat:"editorial",caption:"",visible:true,main:false};
}).catch(function(){ return null; });
})).then(function(added){
added.filter(Boolean).forEach(function(ph){ draft.photos.push(ph); });
renderPhotoCards();
say(added.filter(Boolean).length+" photo(s) added ✓ Set titles & categories, then Publish.");
e.target.value="";
});
});
document.getElementById("profilePicFile").addEventListener("change", function(e){
var f=e.target.files[0]; if(!f) return;
readImage(f,1200).then(function(src){
draft.profile.profilePic=src;
document.getElementById("profilePicPrev").src=src;
say("Profile picture updated ✓ Publish to make it live.");
}).catch(function(){ say("That file could not be read as a photo."); });
e.target.value="";
});
document.getElementById("heroFile").addEventListener("change", function(e){
var f=e.target.files[0]; if(!f) return;
readImage(f,1800).then(function(src){
draft.profile.hero=src;
document.getElementById("heroPrev").src=src;
say("Hero image updated ✓ Publish to make it live.");
}).catch(function(){ say("That file could not be read as a photo."); });
e.target.value="";
});
document.getElementById("profilePicReset").addEventListener("click", function(){
draft.profile.profilePic="";
document.getElementById("profilePicPrev").src=M[2];
say("Profile picture reset to the original.");
});
document.getElementById("heroReset").addEventListener("click", function(){
draft.profile.hero="";
document.getElementById("heroPrev").src=M[0];
say("Hero image reset to the original.");
});
function updatePubStatus(){
var el=document.getElementById("pubStatus");
el.textContent = published.publishedAt
? "Last published for all visitors: "+new Date(published.publishedAt).toLocaleString()+"."
: "Not published yet — the website shows the original portfolio.";
}
function doSave(){
collectForms();
if(persistDraft()) say("Saved ✓ Your edits are safe on this device. Preview or Publish when ready.");
else say("Could not save — browser storage is full. Delete a large photo or export a backup, then try again.");
}
function doPreview(){
collectForms(); persistDraft();
applyState(draft);
closeAdmin(true);
previewBar.classList.add("on");
window.scrollTo({top:0,behavior:reduced?"auto":"smooth"});
}
function exportBackup(){
collectForms();
var payload={app:"yasser-chkiwa-portfolio",version:2,exportedAt:new Date().toISOString(),state:draft};
var blob=new Blob([JSON.stringify(payload)],{type:"application/json"});
var a=document.createElement("a");
a.href=URL.createObjectURL(blob);
a.download="yasser-chkiwa-portfolio-backup.json";
document.body.appendChild(a); a.click(); a.remove();
setTimeout(function(){ URL.revokeObjectURL(a.href); },4000);
}
function uploadIfData(src){
if(!src||src.indexOf("data:")!==0) return Promise.resolve(src);
return fetch("/api/upload",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",
body:JSON.stringify({dataUrl:src})}).then(function(r){return r.json().then(function(d){
if(!r.ok||!d.url) throw new Error(d.error||"upload failed"); return d.url;});});
}
function doPublish(){
collectForms();
say("Publishing… uploading photos and syncing for all visitors.");
var jobs=[uploadIfData(draft.profile.profilePic).then(function(u){draft.profile.profilePic=u;}),
uploadIfData(draft.profile.hero).then(function(u){draft.profile.hero=u;})]
.concat(draft.photos.map(function(ph){return uploadIfData(ph.src).then(function(u){ph.src=u;});}));
Promise.all(jobs).then(function(){
draft.publishedAt=new Date().toISOString();
var payload=clone(draft); delete payload.auth;
return fetch("/api/state",{method:"PUT",headers:{"Content-Type":"application/json"},credentials:"same-origin",
body:JSON.stringify({state:payload,baseVersion:serverVersion})});
}).then(function(r){return r.json().then(function(d){
if(r.status===409){ say("Someone published a newer version — reload the page, check the changes, then publish again."); return; }
if(!r.ok||!d.ok) throw new Error(d.error||"publish failed");
serverVersion=d.version;
published=clone(draft); persistPublished(); persistDraft();
applyState(published); previewBar.classList.remove("on"); updatePubStatus();
say("Published ✓ Your changes are now live for every visitor.");
});}).catch(function(e){
say("Publish failed: "+(e&&e.message||e)+" — your draft is saved on this device; sign in again and retry.");
persistDraft();
});
}
document.getElementById("saveDraft").addEventListener("click", doSave);
document.getElementById("saveDraftSide").addEventListener("click", doSave);
document.getElementById("previewBtn").addEventListener("click", doPreview);
document.getElementById("publishBtn").addEventListener("click", doPublish);
document.getElementById("exportBtn").addEventListener("click", function(){
exportBackup(); say("Backup downloaded ✓ Keep it private — it contains your photos, details and password settings.");
});
document.getElementById("previewBack").addEventListener("click", function(){
previewBar.classList.remove("on");
applyState(published);
openAdmin(true);
});
document.getElementById("previewPublish").addEventListener("click", function(){
doPublish();
var label=previewBar.querySelector("span");
label.textContent="Publishing… changes sync to every visitor";
previewBar.classList.add("on");
setTimeout(function(){ previewBar.classList.remove("on");
label.textContent="Preview — not published yet"; }, 5200);
window.scrollTo({top:0,behavior:reduced?"auto":"smooth"});
});
document.getElementById("importFile").addEventListener("change", function(e){
var f=e.target.files[0]; if(!f) return;
var reader=new FileReader();
reader.onload=function(){
try{
var data=JSON.parse(reader.result);
var st=normalize(data.state||data);
draft=st; persistDraft(); fillForms();
say("Backup imported ✓ Check everything, then Preview and Publish.");
}catch(err){ say("That file is not a valid portfolio backup."); }
};
reader.readAsText(f);
e.target.value="";
});
function updateSecStatus(){
var el=document.getElementById("secStatus");
el.textContent="Password: managed on the server. Publish syncs your changes to every visitor.";
}
function pinMatches(input){ return fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({action:"login",code:input})}).then(function(r){ return r.ok; }).catch(function(){ return false; }); }
document.getElementById("changePinBtn").addEventListener("click", function(){ say("Password is managed on the server — ask the site owner to rotate it in Vercel (ADMIN_CODE_HASH), then redeploy."); return;
collectForms();
var cur=get("sec-current"), nw=get("sec-new"), cf=get("sec-confirm");
if(nw.length<6){ say("New password must be at least 6 characters."); return; }
if(nw!==cf){ say("The two new passwords don't match."); return; }
pinMatches(cur).then(function(ok){
if(!ok){ say("Current password is wrong."); return; }
return hash(nw).then(function(h){
draft.auth.pinHash=h;
published.auth=clone(draft.auth);
persistDraft(); persistPublished();
val("sec-current",""); val("sec-new",""); val("sec-confirm","");
updateSecStatus();
say("Password changed ✓ Use the new one next time you open the panel.");
});
});
});
document.getElementById("genRecBtn").addEventListener("click", function(){ say("Recovery codes are disabled: the password is managed on the server."); return;
collectForms();
var chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code="YC-";
var rnd=new Uint32Array(8);
if(window.crypto&&crypto.getRandomValues) crypto.getRandomValues(rnd);
else for(var i=0;i<8;i++) rnd[i]=Math.floor(Math.random()*1e9);
for(var j=0;j<8;j++){ if(j===4) code+="-"; code+=chars[rnd[j]%chars.length]; }
hash(code).then(function(h){
draft.auth.recoveryHash=h;
published.auth=clone(draft.auth);
persistDraft(); persistPublished();
var box=document.getElementById("recCodeBox");
box.style.display="";
box.innerHTML="<b>Your recovery code — save it now, it is shown only once:</b><br>"+
'<span style="font-family:var(--serif);font-size:34px;letter-spacing:.12em">'+code+"</span><br>"+
"Screenshot it or write it in your notes. Anyone with this code can reset your password, so keep it private. Generating a new code replaces the old one.";
updateSecStatus();
say("Recovery code created ✓ Save it somewhere safe.");
});
});
document.getElementById("forgotLink").addEventListener("click", function(){
var fv=document.getElementById("forgotView");
fv.style.display = fv.style.display==="none" ? "" : "none";
});
document.getElementById("recGo").addEventListener("click", function(){ var _m=document.getElementById("recMsg"); _m.style.display="block"; _m.textContent="Recovery is disabled: the password is managed on the server. Contact the site owner to rotate it."; return;
var code=get("recCode").toUpperCase(), nw=get("recNewPin"),
msg=document.getElementById("recMsg");
function fail(t){ msg.style.display="block"; msg.style.color="#e8a09a"; msg.textContent=t; }
if(!draft.auth.recoveryHash && !published.auth.recoveryHash){
fail("No recovery code was set on this device. Import your backup file after signing in, or ask Reda to reset the password."); return;
}
if(nw.length<6){ fail("New password must be at least 6 characters."); return; }
hash(code).then(function(h){
if(h!==draft.auth.recoveryHash && h!==published.auth.recoveryHash){
fail("That recovery code is not correct."); return;
}
return hash(nw).then(function(ph){
draft.auth.pinHash=ph; published.auth=clone(draft.auth);
persistDraft(); persistPublished();
msg.style.display="block"; msg.style.color="#a8d8a8";
msg.textContent="Password reset ✓ Now sign in with your new password above.";
val("recCode",""); val("recNewPin","");
});
});
});
function openAdmin(skipPin){ if(!unlocked){ fetch("/api/admin",{credentials:"same-origin"}).then(function(r){ if(r.ok){ unlocked=true; openAdmin(true); } }).catch(function(){}); }
admin.classList.add("open"); admin.setAttribute("aria-hidden","false");
document.body.style.overflow="hidden";
if(skipPin && unlocked){
pinView.style.display="none"; panelView.classList.add("on"); fillForms(); return;
}
pinView.style.display="flex"; panelView.classList.remove("on");
document.getElementById("pinMsg").style.display="none";
document.getElementById("forgotView").style.display="none";
document.getElementById("pinInput").value="";
setTimeout(function(){ document.getElementById("pinInput").focus(); },60);
}
function closeAdmin(keepPreview){
admin.classList.remove("open"); admin.setAttribute("aria-hidden","true");
document.body.style.overflow="";
if(!keepPreview){ previewBar.classList.remove("on"); applyState(published); }
}
/* Hidden owner access: #yc-admin or Ctrl+Shift+A (no public Admin button). */
function hiddenAdmin(){ if(location.pathname==="/admin"||location.pathname==="/admin/"){ openAdmin(false); } else if(location.hash==="#yc-admin"){ history.replaceState(null,"",location.pathname+location.search); openAdmin(false); } }
window.addEventListener("hashchange",hiddenAdmin); hiddenAdmin();
document.addEventListener("keydown",function(e){ if(e.ctrlKey&&e.shiftKey&&(e.key==="A"||e.key==="a")){ e.preventDefault(); openAdmin(false); } });
document.querySelectorAll(".admin-open").forEach(function(b){
b.addEventListener("click", function(){ setMenu(false); openAdmin(false); });
});
admin.querySelectorAll("[data-admin-close]").forEach(function(b){
b.addEventListener("click", function(){ closeAdmin(false); });
});
var pinFails = 0, pinLockUntil = 0;
function tryPin(){
var pinMsg=document.getElementById("pinMsg"), pinGo=document.getElementById("pinGo");
if(Date.now() < pinLockUntil){
pinMsg.textContent = "Too many tries — wait a few seconds and try again.";
pinMsg.style.display="block"; return;
}
var input=document.getElementById("pinInput").value;
pinMatches(input).then(function(ok){
if(ok){
pinFails = 0; unlocked=true;
pinView.style.display="none"; panelView.classList.add("on");
fillForms(); admin.scrollTop=0;
} else {
pinFails++;
if(pinFails >= 5){
pinLockUntil = Date.now() + 30000; pinFails = 0;
pinGo.disabled = true;
setTimeout(function(){ pinGo.disabled = false; }, 30000);
pinMsg.textContent = "Too many tries — wait 30 seconds and try again.";
} else pinMsg.textContent = "Wrong PIN code — try again.";
pinMsg.style.display="block";
}
});
}
document.getElementById("pinGo").addEventListener("click", tryPin);
document.getElementById("pinInput").addEventListener("keydown", function(e){
if(e.key==="Enter") tryPin(); });
document.addEventListener("keydown", function(e){
if(e.key==="Escape" && admin.classList.contains("open")) closeAdmin(false);
});
})();
