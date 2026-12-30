// Sincronización con Dropbox (celular). Usa las variables de app.js.
const CLAVE="diyhj0xf92ikdqe",VUELTA=new URL("./",location.href).href,L=localStorage;
let acc="",vence=0,ocupado=false,mirado="",hora=0;
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const azar=()=>b64(crypto.getRandomValues(new Uint8Array(48)));
const conectado=()=>!!L.getItem("nube:token");
function boton(){$("nube").classList.toggle("on",conectado());$("nube").title=conectado()?"Sincronizar ahora":"Conectar Dropbox"}
async function pideToken(d){const r=await fetch("https://api.dropboxapi.com/oauth2/token",{method:"POST",body:new URLSearchParams({...d,client_id:CLAVE})});
 if(!r.ok){if(r.status==400&&d.refresh_token){L.removeItem("nube:token");boton()}throw Error("Dropbox "+r.status)}const j=await r.json();acc=j.access_token;vence=Date.now()+(j.expires_in-120)*1000;return j}
async function conectar(){const v=azar(),estado=azar();L.setItem("nube:pkce",JSON.stringify({v,estado}));
 const reto=b64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)));
 location.href="https://www.dropbox.com/oauth2/authorize?"+new URLSearchParams({client_id:CLAVE,response_type:"code",redirect_uri:VUELTA,state:estado,code_challenge:reto,code_challenge_method:"S256",token_access_type:"offline"})}
async function vuelta(){const q=new URLSearchParams(location.search);if(!q.get("code"))return;history.replaceState(null,"",VUELTA);
 try{const k=JSON.parse(L.getItem("nube:pkce"));if(q.get("state")!=k.estado)throw Error("respuesta no válida");
  const j=await pideToken({grant_type:"authorization_code",code:q.get("code"),code_verifier:k.v,redirect_uri:VUELTA});L.setItem("nube:token",j.refresh_token);L.removeItem("nube:pkce");avisa("Dropbox conectado. Abre tu video.")}
 catch(e){avisa("No se pudo conectar: "+e.message)}boton()}
async function api(url,arg,cuerpo){if(Date.now()>=vence)await pideToken({grant_type:"refresh_token",refresh_token:L.getItem("nube:token")});
 const h={Authorization:"Bearer "+acc};if(arg){h["Dropbox-API-Arg"]=JSON.stringify(arg).replace(/[\u007f-\uffff]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));h["Content-Type"]="application/octet-stream"}else h["Content-Type"]="application/json";
 const r=await fetch(url,{method:"POST",headers:h,body:cuerpo,cache:"no-store"});if(r.ok)return r.json();if(r.status==401)vence=0;
 const t=await r.text();if(r.status==409&&t.includes("not_found"))return null;throw Error("Dropbox "+r.status)}
const subir=(path,p)=>api("https://content.dropboxapi.com/2/files/upload",{path,mode:"overwrite",mute:true},JSON.stringify(p));
// el más reciente que termine así: se busca por tamaño porque Android cambia el nombre del video
const revision=final=>api("https://api.dropboxapi.com/2/files/list_folder",null,JSON.stringify({path:""})).then(r=>
 r.entries.filter(x=>x.name.endsWith(final)).sort((a,b)=>b.server_modified.localeCompare(a.server_modified))[0]?.rev);
const bajarRev=rev=>api("https://content.dropboxapi.com/2/files/download",{path:"rev:"+rev});
function huella(p){const z=p.zm||{},r=x=>Math.round(+x*1000)/1000;
 return JSON.stringify([r(p.db),r(p.min),r(p.pad),+(p.pista||0),(p.manual||[]).filter(m=>!m.z).map(m=>[r(m.a),r(m.b),!!m.keep]),
 (z.lista||[]).map(i=>[r(i.a),r(i.b),i.tipo]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),[r(z.pct??120),r(z.dur??0),r(z.x??.5),r(z.y??.5)]])}
const VACIO=huella({db:-35,min:12,pad:3});
function aplica(p){const otra=+(p.pista||0)!=+pistaSel;hist.push(foto());futu=[];sel=null;carga({...p,manual:(p.manual||[]).filter(m=>!m.z)});
 if(otra){pistasUI();analiza()}else calcula();
 const m=p.fecha?Math.max(0,Math.round((Date.now()-p.fecha)/60000)):0,mezcla=p.mz&&(p.mz.ver=="todas"||(p.mz.vol||[]).some(x=>x!=100));
 avisa("Desde tu PC - hace "+(m<60?m+" min":Math.round(m/60)+" h")+(mezcla?". Allí cambiaste el audio: revisa los cortes.":""))}
async function sincroniza(forzar){
 if(ocupado||!conectado()||!picos||!navigator.onLine||document.hidden)return;
 const p=proyecto(),mia=huella(p),yo=file;if(!forzar&&mia===mirado&&Date.now()-hora<20000)return;ocupado=true;
 try{const base="/"+p.nombre+"_"+p.tam,k="nube:"+base,s=JSON.parse(L.getItem(k)||"{}"),anota=x=>L.setItem(k,JSON.stringify(Object.assign(s,x)));
  const igual=()=>file===yo&&picos&&huella(proyecto())===mia;
  let subirMia=true;const rev=await revision("_"+p.tam+".pc.json");
  if(rev&&rev!==s.visto){const otro=await bajarRev(rev),suya=huella(otro);if(!igual())return;
   if(Math.abs((otro.dur??p.dur)-p.dur)>.5){anota({visto:rev});avisa("El proyecto de la PC es de otro video.")}
   else if(suya===mia||suya===s.base)anota({visto:rev,base:suya});
   else if(mia===s.base||(!s.base&&mia===VACIO)){aplica(otro);anota({visto:rev,base:suya});subirMia=false}
   else{const usar=confirm("Este video se editó en la PC y en el celular.\n\nAceptar: usar la versión de la PC.\nCancelar: quedarte con la del celular.\n\nLa otra se guarda como copia.");
    await subir("/copias"+base+"_"+Date.now()+".json",usar?p:otro);
    if(usar){if(file!==yo)return;aplica(otro);anota({visto:rev,base:suya});subirMia=false}else anota({visto:rev,base:suya})}}
  if(subirMia&&mia!==s.base&&!(!s.base&&mia===VACIO)){await subir(base+".cel.json",p);anota({base:mia});avisa("Subido a la nube.")}
  else if(forzar==="boton")avisa("Todo al día.");
  mirado=mia;hora=Date.now()}
 catch(e){if(forzar==="boton")avisa("No se pudo sincronizar: "+e.message)}finally{ocupado=false}}
$("nube").onclick=()=>!conectado()?conectar():picos?sincroniza("boton"):avisa("Abre un video para sincronizar.");
setInterval(()=>sincroniza(false),5000);addEventListener("online",()=>sincroniza(true));
document.addEventListener("visibilitychange",()=>sincroniza(true));
boton();vuelta();
