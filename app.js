const $=i=>document.getElementById(i),v=$("v");
let picos=null,dur=0,fps=30,quedan=[],cortes=[],ver=16,ini=0,turno=0,pistas=[],file,mp4;
const di=s=>$("sub").textContent=s,mm=x=>Math.floor(x/60)+":"+(x%60).toFixed(1).padStart(4,"0");
const trozo=(a,b)=>file.slice(a,b).arrayBuffer();
async function abrirMp4(){
 mp4=MP4Box.createFile();let info=null,pos=0;mp4.onReady=i=>info=i;mp4.onError=()=>{};
 while(!info&&pos<file.size){const b=await trozo(pos,pos+1048576);b.fileStart=pos;const n=mp4.appendBuffer(b);pos=n>pos?n:pos+b.byteLength}
 if(!info)throw Error("no es MP4/MOV");return info}
function asc(t){
 let d;try{d=mp4.getTrackById(t.id).mdia.minf.stbl.stsd.entries[0].esds.esd.descs[0].descs[0].data}catch(e){}
 if(d)return d;
 const i=[96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000].indexOf(t.audio.sample_rate);
 return new Uint8Array([16|i>>1,(i&1)<<7|t.audio.channel_count<<3])}
async function analizaMp4(t,n){
 const m=mp4.getTrackById(t.id).samples,p=new Float32Array(Math.ceil(dur*100)+200);let fallo=null,buf=new Float32Array(0);
 const dec=new AudioDecoder({error:e=>fallo=e,output:a=>{
  const N=a.numberOfFrames,sr=a.sampleRate,t0=a.timestamp/1e6;if(buf.length<N)buf=new Float32Array(N);
  for(let c=0;c<a.numberOfChannels;c++){a.copyTo(buf,{planeIndex:c,format:"f32-planar"});
   for(let i=0;i<N;i++){const k=(t0+i/sr)*100|0,x=Math.abs(buf[i]);if(x>p[k])p[k]=x}}
  a.close()}});
 dec.configure({codec:t.codec.startsWith("mp4a")?(t.codec=="mp4a"?"mp4a.40.2":t.codec):t.codec.toLowerCase(),sampleRate:t.audio.sample_rate,numberOfChannels:t.audio.channel_count,description:t.codec.startsWith("mp4a")?asc(t):undefined});
 for(let i=0;i<m.length;){
  const a=m[i].offset;let j=i+1;while(j<m.length&&m[j].offset>=a&&m[j].offset+m[j].size-a<=4194304)j++;
  const b=await trozo(a,m[j-1].offset+m[j-1].size);if(n!=turno){dec.close();return}
  for(;i<j;i++){const s=m[i];dec.decode(new EncodedAudioChunk({type:"key",timestamp:Math.round(s.cts/s.timescale*1e6),data:new Uint8Array(b,s.offset-a,s.size)}))}
  while(dec.decodeQueueSize>40&&!fallo)await new Promise(r=>setTimeout(r,5));
  if(fallo)throw fallo;di("Analizando audio "+Math.round(i/m.length*100)+" %")}
 await dec.flush();dec.close();return p.subarray(0,Math.ceil(dur*100))}
async function analizaSimple(){
 if(file.size>300e6)throw Error("formato no compatible para un video tan grande; prueba un MP4 con audio AAC");
 di("Analizando audio…");const x=new AudioContext(),a=await x.decodeAudioData(await file.arrayBuffer());x.close();
 dur=a.duration;const p=new Float32Array(Math.ceil(dur*100));
 for(let c=0;c<a.numberOfChannels;c++){const d=a.getChannelData(c);for(let i=0;i<d.length;i++){const k=i/a.sampleRate*100|0,y=Math.abs(d[i]);if(y>p[k])p[k]=y}}
 return p}
let manual=[],zm={lista:[],pct:120,dur:0,x:.5,y:.5},sel=null,hist=[],futu=[],nom="",pistaSel=0,tab="cortes",hasta=null,extra={};
const P=["db","min","pad"],clave=()=>"cortar:"+nom+":"+(file?file.size:0);
function auto(){const u=10**($("db").value/20),mn=$("min").value/fps,m=$("pad").value/fps,q=[];if(!picos)return q;let cur=0,s=-1;
 for(let k=0;k<=picos.length;k++){if(k<picos.length&&picos[k]<=u){if(s<0)s=k;continue}if(s<0)continue;
  const a=s/100;let e=k/100;s=-1;if(e-a<mn)continue;const fin=e>=dur-.05;if(fin)e=dur;if(e-a<=2*m)continue;
  if(a+m-cur>.05)q.push([cur,a+m]);cur=fin?dur:Math.max(cur,e-m)}
 if(dur-cur>.05)q.push([cur,dur]);return q}
function finales(){let t=auto();for(const m of manual){if(m.z)continue;const n=[];for(const[a,b]of t){if(a<m.a)n.push([a,Math.min(b,m.a)]);if(b>m.b)n.push([Math.max(a,m.b),b])}
 if(m.keep)n.push([m.a,m.b]);n.sort((x,y)=>x[0]-y[0]);t=[];for(const s of n){const u=t[t.length-1];if(u&&s[0]<=u[1]+.001)u[1]=Math.max(u[1],s[1]);else t.push(s)}}return t}
const proyecto=()=>({...extra,nombre:nom,tam:file.size,dur,fps,db:$("db").value,min:$("min").value,pad:$("pad").value,pista:pistaSel,manual,zm,fecha:Date.now()});
function calcula(){
 $("o_db").textContent=$("db").value+" dB";for(const i of["min","pad"])$("o_"+i).textContent=$(i).value+" fr · "+($(i).value/fps).toFixed(2)+" s";
 quedan=finales();cortes=[];let c=0;for(const[a,b]of quedan){if(a>c)cortes.push([c,a]);c=b}if(c<dur)cortes.push([c,dur]);
 if(picos){try{localStorage.setItem(clave(),JSON.stringify(proyecto()));localStorage.setItem("cortar:ultimo",clave());$("sub").textContent=nom+" · Guardado"}catch(e){$("sub").textContent=nom+" · Sin guardar"}}
 pinta()}
function pinta(){
 const c=$("c"),r=devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight,g=c.getContext("2d");c.width=W*r;c.height=H*r;g.scale(r,r);
 $("t").textContent=mm(v.currentTime||0);$("td").textContent=" / "+mm(dur);zoomVista();if(!picos)return;
 ver=Math.min(Math.max(ver,2),Math.max(dur,2));ini=Math.max(0,Math.min(ini,dur-ver));
 const X=t=>(t-ini)/ver*W,T=26,M=T+(H-T)/2,alto=a=>Math.max(0,(20*Math.log10(a||1e-5)+70)/70)*(H-T-8)/2;
 g.font="11px system-ui";const paso=[.5,1,2,5,10,30,60,120,300].find(p=>p/ver*W>55)||600;
 g.fillStyle="#969fb3";for(let t=Math.ceil(ini/paso)*paso;t<ini+ver;t+=paso){g.fillRect(X(t),12,1,10);g.fillText(mm(t).replace(/\.0$/,""),X(t)+4,11)}
 for(const[a,b]of quedan){if(b<ini||a>ini+ver)continue;g.beginPath();g.roundRect(X(a),T,Math.max(2,X(b)-X(a)),H-T-1,9);g.fillStyle="#232a45";g.fill();g.strokeStyle="#46558c";g.stroke();
  const z=zm.lista.find(z=>Math.min(b,z.b)-Math.max(a,z.a)>.01);if(z){g.fillStyle="#ffb020";g.fillText(z.tipo=="seco"?"Zoom":"Dinám.",X(a)+5,H-6)}}
 let k=0;for(let x=0;x<W;x+=4){const a=ini+x/W*ver,b=ini+(x+4)/W*ver;let m=0;for(let i=a*100|0;i<=b*100&&i<picos.length;i++)m=Math.max(m,picos[i]);
  while(k<quedan.length&&quedan[k][1]<a)k++;g.fillStyle=k<quedan.length&&quedan[k][0]<=a?"#7c9cff":"#596174";const h=Math.max(1,alto(m));g.fillRect(x,M-h,2,2*h)}
 if(sel){g.fillStyle="#ffffff33";g.fillRect(X(sel[0]),T,X(sel[1])-X(sel[0]),H-T)}
 const u=alto(10**($("db").value/20));g.strokeStyle="#ffb020";g.setLineDash([8,6]);for(const y of[M-u,M+u]){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}g.setLineDash([]);
 g.fillStyle="#ffb020";g.fillRect(6,T+8,56,18);g.fillStyle="#10131c";g.fillText($("db").value+" dB",13,T+21);
 const x=X(v.currentTime);g.fillStyle="#fff";g.fillRect(x-1,8,2,H);g.beginPath();g.moveTo(x-8,2);g.lineTo(x+8,2);g.lineTo(x,13);g.fill()}
function zoomVista(){const t=v.currentTime,k=quedan.find(([a,b])=>t>=a-.02&&t<b),z=k&&zm.lista.find(z=>Math.min(k[1],z.b)-Math.max(k[0],z.a)>.01);let e=1;
 if(z){const m=zm.pct/100;e=z.tipo=="seco"?m:1+(m-1)*Math.max(0,Math.min(1,(t-k[0])/(zm.dur||k[1]-k[0])))}
 v.style.transformOrigin=zm.x*100+"% "+zm.y*100+"%";v.style.transform=e>1?`scale(${e})`:""}
const foto=()=>JSON.stringify([manual,zm]);
function cambia(f){hist.push(foto());futu=[];f();calcula()}
function vuelve(de,a){if(!de.length)return;a.push(foto());[manual,zm]=JSON.parse(de.pop());calcula()}
const avisa=s=>{const a=$("aviso");a.textContent=s;a.hidden=false;clearTimeout(a.t);a.t=setTimeout(()=>a.hidden=true,3000)};
const con=f=>()=>sel?f(...sel):avisa("Toca un clip, o mantén pulsado y arrastra para seleccionar.");
const marca=keep=>con((a,b)=>cambia(()=>manual=[...manual,{a,b,keep}]));
function zoomea(tipo){return con((a,b)=>cambia(()=>{const toca=z=>Math.min(b,z.b)-Math.max(a,z.a)>.01,ya=zm.lista.some(z=>toca(z)&&z.tipo==tipo),resto=zm.lista.filter(z=>!toca(z));
 zm={...zm,lista:ya?resto:[...resto,{a,b,tipo}]}}))}
$("cortar").onclick=marca(false);$("guardar").onclick=marca(true);$("zseco").onclick=zoomea("seco");$("zdin").onclick=zoomea("din");
$("oir").onclick=con((a,b)=>{v.currentTime=a;hasta=b;v.play()});
$("silencio").onclick=con((a,b)=>{let m=0;for(let i=a*100|0;i<b*100&&i<picos.length;i++)m=Math.max(m,picos[i]);$("db").value=Math.ceil(20*Math.log10(m||1e-5))+1;calcula()});
$("limpiar").onclick=()=>cambia(()=>{manual=[];zm={...zm,lista:[]};sel=null});
$("undo").onclick=()=>vuelve(hist,futu);$("redo").onclick=()=>vuelve(futu,hist);
for(const i of P)$(i).oninput=calcula;
$("zpct").oninput=e=>{zm={...zm,pct:+e.target.value};$("o_z").textContent=zm.pct+"%";calcula()};
$("mini").onclick=e=>{const r=$("mini").getBoundingClientRect();zm={...zm,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};$("punto").style.cssText=`left:${zm.x*100}%;top:${zm.y*100}%`;calcula()};
function pistasUI(){$("pistas").innerHTML="";(pistas.length?pistas:[0]).forEach((_,k)=>{const b=document.createElement("button");b.textContent=k+1;b.className=k==pistaSel?"on":"";b.onclick=()=>{pistaSel=k;pistasUI();analiza()};$("pistas").append(b)})}
async function analiza(){const n=++turno;picos=null;calcula();try{const t=pistas[pistaSel];const p=t&&window.AudioDecoder?await analizaMp4(t,n):await analizaSimple();if(n!=turno)return;picos=p;ver=Math.min(dur,16);calcula()}catch(e){if(n==turno)di("No se pudo analizar: "+e.message)}}
function carga(p){if(!p)return;extra=p;for(const i of P){if(p[i]==null)continue;const c=$(i);c.min=Math.min(+c.min,+p[i]);c.max=Math.max(+c.max,+p[i]);c.value=p[i]}manual=p.manual||[];zm=p.zm||zm;pistaSel=p.pista||0;$("zpct").value=zm.pct;$("o_z").textContent=zm.pct+"%"}
$("arch").onchange=async e=>{if(!e.target.files[0])return;file=e.target.files[0];const n=++turno;nom=file.name;picos=null;pistas=[];dur=0;fps=30;ini=0;sel=null;hist=[];futu=[];manual=[];zm={lista:[],pct:120,dur:0,x:.5,y:.5};pistaSel=0;extra={};
 URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(file);$("vacio").hidden=true;di("Abriendo…");
 try{const i=await abrirMp4();dur=i.duration/i.timescale;pistas=i.audioTracks;const t=i.videoTracks[0];if(t)fps=t.nb_samples/(t.samples_duration/t.timescale)||30}catch(x){}
 if(n!=turno)return;let p=pendiente;pendiente=null;if(p&&(p.tam!=file.size||Math.abs(p.dur-dur)>.5||p.nombre!=nom)){avisa("Ese proyecto es de otro video.");p=null}
 try{p=p||JSON.parse(localStorage.getItem(clave()))}catch(x){}carga(p);pistasUI();analiza()};
let pendiente=null;
$("json").onchange=async e=>{try{pendiente=JSON.parse(await e.target.files[0].text());avisa("Ahora elige el video "+pendiente.nombre)}catch(x){avisa("Ese archivo no es un proyecto.")}e.target.value=""};
const nombreP=()=>nom.replace(/\.\w+$/,"")+".cortar.json";
function bajar(){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(proyecto())],{type:"application/json"}));a.download=nombreP();a.click()}
$("exportar").onclick=()=>picos?$("exporta").showModal():avisa("Primero abre un video.");
$("cierra").onclick=()=>$("exporta").close();
$("bajar").onclick=()=>{bajar();$("exporta").close()};
$("compartir").onclick=async()=>{const f=new File([JSON.stringify(proyecto())],nombreP()+".txt",{type:"text/plain"});$("exporta").close();
 try{if(!navigator.canShare?.({files:[f]}))throw Error();await navigator.share({files:[f]})}catch(e){if(e.name!="AbortError"){bajar();avisa("No se pudo compartir; lo guardé en el teléfono.")}}};
$("reabre").onchange=e=>{if(!e.target.files[0])return;$("seguir").close();$("arch").onchange(e)};
$("nuevo").onclick=()=>$("seguir").close();
try{const u=JSON.parse(localStorage.getItem(localStorage.getItem("cortar:ultimo")));if(u){const m=u.fecha?Math.round((Date.now()-u.fecha)/60000):null;
 $("ultimo").textContent=u.nombre+(m==null?"":" · hace "+(m<60?m+" min":m<1440?Math.round(m/60)+" h":Math.round(m/1440)+" días"));$("seguir").showModal()}}catch(e){}
const c=$("c"),dedos=new Map();let g0=null;
const tiempo=x=>Math.max(0,Math.min(dur,ini+(x-c.getBoundingClientRect().left)/c.clientWidth*ver));
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);dedos.set(e.pointerId,e.clientX);
 if(dedos.size==2){clearTimeout(g0.l);const[a,b]=[...dedos.values()];g0={pz:Math.abs(a-b)||1,ver,mid:ini+ver/2};return}
 g0={x:e.clientX,ini,m:false};g0.l=setTimeout(()=>{g0.s=tiempo(g0.x);sel=[g0.s,g0.s];navigator.vibrate?.(20);pinta()},400)};
c.onpointermove=e=>{if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,e.clientX);if(!g0)return;
 if(g0.pz){const[a,b]=[...dedos.values()];ver=g0.ver*g0.pz/(Math.abs(a-b)||1);ini=g0.mid-ver/2}
 else if(g0.s!=null){const t=tiempo(e.clientX);sel=[Math.min(g0.s,t),Math.max(g0.s,t)]}
 else if(Math.abs(e.clientX-g0.x)>8){clearTimeout(g0.l);g0.m=true;ini=g0.ini-(e.clientX-g0.x)/c.clientWidth*ver}else return;pinta()};
c.onpointerup=c.onpointercancel=e=>{dedos.delete(e.pointerId);if(!g0)return;clearTimeout(g0.l);
 if(e.type=="pointerup"&&!g0.pz&&!g0.m&&g0.s==null){const t=tiempo(e.clientX);v.currentTime=t;sel=quedan.find(([a,b])=>t>=a&&t<b)||cortes.find(([a,b])=>t>=a&&t<b)||null}g0=null;pinta()};
$("play").onclick=()=>{hasta=null;v.paused?v.play():v.pause()};
const vel=[1,1.5,2,.5];$("vel").onclick=()=>{const x=vel[(vel.indexOf(v.playbackRate)+1)%4];v.playbackRate=x;$("vel").textContent=x+"x"};
function paso(){if(v.paused)return;const t=v.currentTime;
 if(hasta!=null){if(t>=hasta){v.pause();hasta=null}}
 else if($("concortes").checked){const x=cortes.find(([a,b])=>t>=a&&t<b-.02);if(x){if(x[1]>=dur-.05)v.pause();else if(!v.seeking)v.currentTime=x[1]}}
 if(t<ini||t>ini+ver*.85)ini=t-ver*.3;pinta();requestAnimationFrame(paso)}
v.onplay=()=>{$("play").innerHTML='<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';paso()};v.onpause=()=>$("play").innerHTML='<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>';v.onseeked=pinta;
for(const b of document.querySelectorAll("nav button"))b.onclick=()=>{for(const x of document.querySelectorAll("nav button"))x.classList.toggle("on",x==b);for(const s of document.querySelectorAll(".sec"))s.hidden=s.id!=b.dataset.s};
new ResizeObserver(pinta).observe(c);pistasUI();calcula();
if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js");
