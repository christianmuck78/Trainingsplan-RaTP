/* Aktueller Stand direkt aus intervals.icu (nur lesen; schreiben nur Notizen und Ziele, siehe ziele.js). Rechnet wie rtp-sync: plan_app.py (Tagestexte, Haken),
   fatigue_score.py (Erholung/Fatigue), workout_accuracy.py (Genauigkeit). Ändern sich dort Regeln, hier nachziehen.
   live(server, get, now): server = data/plan.json, get(pfad) = JSON von /api/v1/, Ergebnis = Daten im Format von plan.json */
const RTPLive=(()=>{
const pad=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const pd=s=>{const[y,m,d]=s.slice(0,10).split("-").map(Number);return new Date(y,m-1,d)},plus=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const ts=a=>new Date(a.start_date_local.slice(0,19)).getTime(),dayOf=a=>(a.start_date_local||"").slice(0,10),isRide=a=>a.type==="Ride"||a.type==="VirtualRide";
const hours=t=>{const m=t.match(/(\d+(?:,\d+)?)\s*h(?![\wäöüß])/);return m?parseFloat(m[1].replace(",",".")):0};
const r1=x=>Math.round(x*10)/10,mean=a=>a.reduce((x,y)=>x+y,0)/a.length;

/* ---- Tagestext -> Namen der Workouts (rtp_to_intervals.py day_events) */
function ivs(t){const o=[];for(const m of t.matchAll(/(\d+)×(\d+)(''|')\s*([^,;+(]*)/g)){const desc=m[4].trim(),s=desc+" "+t;
 const type=/hohe TF/.test(desc)?"tf":/Antritt/.test(desc)?"sprint":/SST/.test(desc)?"SST":/VO2/.test(desc)?"VO2":/Schwelle/.test(desc)?"Schwelle":/240–260|220–240|215–230/.test(s)?"race":"Tempo";
 o.push({n:+m[1],len:+m[2],sec:m[3]==="''",type,cad:/\d+–\d+ rpm/.test(s)||/K3/.test(s)})}return o}
const SKIP=/^(Heiligabend: |1\. Feiertag: |Neujahr: |Pfingsten: )?Ruhe(,.*| *)$|^Skiurlaub(?! .*Rolle)|^Anreise$|^Ruhe, /;
function dayEvents(t,w){
 const ev=[],opt=/Ruhe oder|Wenn Lust/.test(t)?" (optional)":"";
 const title=t.replace(/^(Ruhe oder |Wenn Lust: )/,"").replace(/^(Heiligabend|Silvester|Neujahr|Karfreitag|Ostersonntag|Ostermontag|Christi Himmelfahrt|Pfingstmontag|Pfingsten|1\. Mai|[12]\. Feiertag): /,"").replace(/^(Ruhe oder |Wenn Lust: )/,"");
 const kbT=/Kraft|Kettlebell/.test(t);
 if(SKIP.test(t)&&!kbT)return ev;
 if(/\d{3} km|Durchfahren|Abends Start|Ankunft|START|^Rennen$/.test(t)&&!hours(t)||/Ankunft|Durchfahren/.test(t))return[{kind:"note",name:title.slice(0,60)}];
 const rt=t.replace(/\s*\+?\s*(abends )?(Kraft|Kettlebell)[^,]*$/,"").replace(/^[ +,]+|[ +,]+$/g,"").replace(/^(\d\. Feiertag: )?Kettlebell.*/,"");
 if(rt&&/Pendeln|\d\s*h(?![\wäöüß])|Rolle|locker|Z2|FTP|Aktivierung|'/.test(rt)){
  const iv=ivs(rt),race=/215–230/.test(rt)?"215–230 W":/220–240/.test(rt)?"220–240 W":"240–260 W",q=i=>i.n+"×"+i.len+(i.sec?"''":"'")+" ";
  if(/Pendeln/.test(rt)){const l=/locker/.test(rt);
   ev.push({kind:"ride",name:"Pendeln Hinweg "+(l?"locker":"Z2")+opt},{kind:"ride",name:(iv.length?"Pendeln Heimweg "+iv.map(i=>q(i)+({race,tf:"hohe TF",Tempo:i.cad?"K3":"Tempo"}[i.type]||i.type)).join(", "):"Pendeln Heimweg "+(l?"locker":"Z2"))+opt})}
  else if(/FTP-Test/.test(rt))ev.push({kind:"ride",name:"FTP-Test 20'",min:71});
  else{const h=hours(rt),tot=h?h*60:/45'/.test(rt)?45:60;let nm=title.split(", ")[0].split(" + ")[0],min=tot;
   if(iv.length){nm=(/Rolle/.test(rt)?"Rolle ":"")+(h?String(h).replace(".",",")+" h ":"")+iv.map(i=>q(i)+({race,tf:"hohe TF",sprint:"Antritte"}[i.type]||(i.type==="Tempo"&&i.cad?"K3":i.type))).join(", ");
    if(!/letzte \d+'/.test(rt)){const ov=rt.match(/(\d+)' Pause/),blk=iv.reduce((a,i)=>a+i.n*(i.sec?i.len/60:i.len)+(i.n-1)*(ov?+ov[1]:{Schwelle:Math.max(4,Math.round(i.len/2)),VO2:Math.min(i.len,5),race:10,tf:2,SST:i.len<=10?4:5}[i.type]||5),0)+(iv.length-1)*5;min=Math.max(tot,25+blk)}}
   ev.push({kind:"ride",name:(nm+opt).slice(0,60),min})}}
 if(kbT){let nm=/Kettlebell A|Kraft A/.test(t)?"Kettlebell A: Beine & Hüfte":/Kettlebell B|Kraft B/.test(t)?"Kettlebell B: Rumpf & Oberkörper":w<9?"Kettlebell A: Beine & Hüfte":"Kettlebell Erhalt";
  const x=[];if(/leicht/.test(t))x.push("leicht: je 1 Satz weniger");if(/kurz/.test(t))x.push("kurz");if(/letzte/.test(t))x.push("letzte Einheit vor dem Rennen");
  ev.push({kind:"strength",name:nm+(x.length?` (${x.join(", ")})`:"")})}
 return ev}
function namesMatch(gen,have){const a=gen.map(e=>e.name).sort(),b=have.map(e=>e.name||"").sort();
 return a.length===b.length&&a.every((x,i)=>x===b[i]||x.startsWith(b[i].trim())||b[i].startsWith(x.trim()))}
/* old = bisheriger Text; gilt an Tagen ohne Workout, wenn er selbst keines verlangt (Ruhe, Skiurlaub …) oder der Tag vorbei ist */
function dayText(evs,w,old,past){
 evs=evs.filter(e=>!(e.external_id||"").startsWith("app-")); /* Notizen und Ziele (ziele.js) gehören nicht zum Plan */
 const rtp=evs.filter(e=>(e.external_id||"").startsWith("rtp-")),parts=[];
 if(rtp.length){const f=[...new Set(rtp.map(e=>(e.description||"").split("\n")[0].trim()))],t=f.length===1?f[0]:"";
  if(t&&namesMatch(dayEvents(t,w),rtp))parts.push(t);else parts.push(...[...rtp].sort((a,b)=>a.external_id<b.external_id?-1:1).map(e=>e.name||""))}
 parts.push(...evs.filter(e=>!rtp.includes(e)).map(e=>e.name||""));
 const s=parts.filter(Boolean).join(" + ");if(s)return s;
 return old&&(past||!dayEvents(old,w).length)?old:"Ruhe"}

/* ---- Fahrten eines Tages, Kopien (Coros/Garmin) nur einmal */
function dedupe(list){const keep=[];
 for(const a of [...list].sort((x,y)=>(y.icu_average_watts?1:0)-(x.icu_average_watts?1:0)||(y.moving_time||0)-(x.moving_time||0))){
  const s=ts(a),e=s+(a.elapsed_time||a.moving_time||0)*1e3;
  if(!keep.some(b=>{const s2=ts(b),e2=s2+(b.elapsed_time||b.moving_time||0)*1e3;return Math.min(e,e2)-Math.max(s,s2)>.5*Math.max(1e3,Math.min(e-s,e2-s2))}))keep.push(a)}
 return keep}
function check(t,w,rides,acts){
 const evs=t?dayEvents(t,w):[],R=evs.filter(e=>e.kind==="ride"||e.kind==="note"&&/\d{3} km|km \//.test(t)),S=evs.some(e=>e.kind==="strength");
 if(!R.length&&!S)return{};
 let r=true;const min=rides.reduce((a,x)=>a+(x.moving_time||0),0)/60,km=rides.reduce((a,x)=>a+(x.distance||0),0)/1e3;
 if(R.some(e=>/Pendeln/.test(e.name)))r=rides.filter(a=>(a.distance||0)>=3e4||(a.moving_time||0)>=3600).length>=2;
 else if(R.length){const pm=R.reduce((a,e)=>a+(e.min??hours(t)*60),0),pk=+(t.match(/(\d{3})\s*km/)||[])[1]||0;r=!!rides.length&&!!(pm&&min>=.75*pm||pk&&km>=.75*pk)}
 const s=!S||acts.some(a=>a.type==="WeightTraining"&&(a.moving_time||0)>=900);
 return{ride:R.length?r:false,done:r&&s}}

/* ---- Erholung und Fatigue */
const lin=(v,bad,good)=>v==null?null:Math.max(0,Math.min(100,good>bad?(v-bad)/(good-bad)*100:(bad-v)/(bad-good)*100));
function fatigue(rows,day,acts,now,ftp){
 const by=Object.fromEntries(rows.map(r=>[r.id,r])),get=(k,o)=>(by[plus(day,-o)]||{})[k],t=by[day]||{},rng=(k,a,b)=>{const o=[];for(let i=a;i<b;i++){const v=get(k,i);if(v)o.push(v)}return o};
 const base=rng("hrv",1,61).map(Math.log);let z=null,un=false,basis=null;
 if(t.hrv&&base.length>=14){const mu=mean(base),sd=Math.sqrt(mean(base.map(x=>(x-mu)**2)))||.05;z=(Math.log(t.hrv)-mu)/sd;basis=Math.round(Math.exp(mu));const l7=rng("hrv",0,7).map(Math.log);un=l7.length>0&&mean(l7)<mu-.75*sd}
 const rb=rng("restingHR",1,31),dr=t.restingHR&&rb.length>=7?t.restingHR-mean(rb):null;
 const ss=t.sleepScore,sec=t.sleepSecs,ctl=t.ctl,atl=t.atl,form=ctl?(ctl-atl)/ctl*100:null;let fr=null,hart=false;
 if(ctl){let rest=0;for(const a of acts){if(!a.start_date_local)continue;const st=ts(a),h=(now-st)/36e5-(a.elapsed_time||a.moving_time||0)/3600,tss=a.icu_training_load||0;if(st>now||h>48||!tss)continue;
   const f=(a.icu_intensity||0)/100||(a.icu_weighted_avg_watts||0)/ftp||.7;rest+=tss*(1+2*Math.max(0,f-.75))*Math.exp(-Math.max(0,h)/(18+30*Math.max(0,f-.7)));if(h<=24&&f>=.9&&tss>=50)hart=true}
  fr=rest/ctl;if(fr>=2.5)hart=true}
 const p=[[lin(z,-2,-.5),.25],[lin(dr,6,1),.1],[ss!=null?ss:lin(sec?sec/3600:null,5,8),.15],[lin(form,-50,-10),.1],[lin(fr,4,1),.25]].filter(x=>x[0]!=null);
 if(!p.length)return null;const ee=r1(p.reduce((a,[s,w])=>a+s*w,0)/p.reduce((a,x)=>a+x[1],0)),sig=[];
 if(z!=null&&z<-1)sig.push("hfv_niedrig");if(un)sig.push("hfv_unausgegl");if(dr!=null&&dr>=5)sig.push("ruhepuls_hoch");if(ss!=null?ss<60:sec&&sec<21600)sig.push("schlaf_schlecht");
 if(form!=null&&form<-30)sig.push("form_tief");if(ctl&&atl/ctl>1.5)sig.push("last_hoch");if(ee<40)sig.push("ee_niedrig");if(hart)sig.push("kurz_hart");
 const f={score:Math.round(100-ee),date:day,hfv:t.hrv,hfv_basis:basis,hfv_teil:z==null?null:Math.round(lin(z,-2,-.5)),hfv_status:z==null?null:un?"unausgeglichen":"ausgeglichen",ruhepuls_diff:dr==null?null:r1(dr),schlaf:ss,form:form==null?null:Math.round(form),kurzfristig:fr==null?null:Math.round(fr*100)/100,signale:sig};
 for(const k in f)if(f[k]==null)delete f[k];
 return{ee,f}}

/* ---- Genauigkeit */
function steps(desc){let out=[],blk=[],rep=0;const flush=()=>{for(let i=0;i<Math.max(rep,1);i++)out.push(...blk);blk=[];rep=0};
 for(const l of (desc||"").split("\n")){const s=l.trim(),r=s.match(/^(\d+)x$/);if(r){flush();rep=+r[1];continue}
  if(s.startsWith("- ")){const p=s.match(/(\d+)-(\d+)%/),d=s.slice(2).replace(/^[^\d]*?(?=\d+[hms])/,"").match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?(?=\s)/);
   const sec=d?(+d[1]||0)*3600+(+d[2]||0)*60+(+d[3]||0):0;if(p&&sec)(rep?blk:out).push([sec,+p[1],+p[2]]);continue}
  if(!s)flush()}
 flush();return out}
function accuracy(st,s,ftp){
 const plan=st.reduce((a,x)=>a+x[0],0),t=s.time||[],d=s.distance||[],w=s.watts||[],mv=[];let last=0;
 for(let i=0;i<t.length;i++){const di=d[i]??last;if(i&&di>last+.5&&t[i]-t[i-1]<=5)mv.push((w[i]||0)*100/ftp);last=Math.max(last,di)}
 if(!plan||!mv.length)return null;
 const avg=(a,b,easy)=>{let g=mv.slice(Math.max(0,a),Math.max(0,Math.min(b,mv.length)));if(easy)g=g.filter(x=>x>5);return g.length?mean(g):null};
 const sc=(v,lo,hi)=>v==null?0:Math.max(0,100-(v<lo?lo-v:v>hi?v-hi:0)*100/15);let tot=0,ws=0,pos=0;
 for(const[n,lo,hi]of st){let v;if(lo>=76){v=0;for(let o=-180;o<=180;o+=15)v=Math.max(v,sc(avg(pos+o,pos+o+n),lo,hi))}else v=sc(avg(pos,pos+n,true),lo,hi);const g=n*(lo>=76?2:1);tot+=v*g;ws+=g;pos+=n}
 const da=Math.max(0,100-100*Math.abs(mv.length-plan)/plan),zi=tot/ws;
 return{score:Math.round(.25*da+.75*zi),dauer:Math.round(da),zielbereich:Math.round(zi),soll_min:Math.round(plan/60),ist_min:Math.round(mv.length/60)}}

async function live(server,get,now=new Date()){
 const A="athlete/i90124/",today=iso(now),P=server.plan,start=P[0][1],end=plus(P[P.length-1][1],6);
 const[evs,acts,well,ss]=await Promise.all([get(`${A}events?oldest=${start}&newest=${end}`),get(`${A}activities?oldest=${start}&newest=${today}`),get(`${A}wellness?oldest=${plus(today,-70)}&newest=${today}`),get(`${A}sport-settings`)]);
 if(![evs,acts,well].every(Array.isArray))throw Object.assign(new Error("Antwort"),{code:"daten"});
 const ftp=(Array.isArray(ss)?ss.find(s=>(s.types||[]).includes("Ride")):null)?.ftp||server.ftp;
 const eBy={},aBy={};for(const e of evs)(eBy[dayOf(e)]??=[]).push(e);for(const a of acts)if(a.start_date_local)(aBy[dayOf(a)]??=[]).push(a);
 const rd=new Set(server.rides_done||[]),dn=new Set(server.done||[]);let ist=0,soll=0;
 const plan=P.map(([w,mo,ph,so,fo,tx])=>{if(w<=21)soll+=+so||0;return[w,mo,ph,so,fo,tx.map((old,i)=>{const k=plus(mo,i),t=dayText(eBy[k]||[],w,old,k<today);
  if(k<=today){const day=aBy[k]||[],rides=dedupe(day.filter(isRide)),c=check(t,w,rides,day),sec=rides.reduce((a,x)=>a+(x.moving_time||0),0);
   /* von Hand bestätigte Fahrten (plan/erledigt.json) haben in intervals.icu keine Dauer: geplante Zeit zählt */
   ist+=sec?sec/3600:rd.has(k)?(/Pendeln/.test(t)?3.5:dayEvents(t,w).reduce((a,e)=>a+(e.min||0),0)/60):0;
   if(c.ride)rd.add(k);if(c.done)dn.add(k)}
  return t})]});
 const z=(a,b)=>[Math.round(ftp*a/100),Math.round(ftp*b/100)];
 const out={...server,stand:`${today}T${pad(now.getHours())}:${pad(now.getMinutes())}`,ftp,plan,rides_done:[...rd].sort(),done:[...dn].sort(),
  zones:ftp===server.ftp?server.zones:{...server.zones,Z1:[0,z(0,55)[1]],Z2:z(56,75),Tempo:z(76,87),SST:z(88,94),Schwelle:z(95,105),VO2:z(106,120),Flach:z(60,68),Berg:[z(80,0)[0],260]}};
 /* Readiness */
 const clean=[...dedupe(acts.filter(a=>isRide(a)&&a.start_date_local)),...acts.filter(a=>!isRide(a))];
 /* Belastung doppelt vorhandener Fahrten aus CTL und ATL herausrechnen (löscht sonst erst der Abendabgleich) */
 for(const c of acts.filter(a=>isRide(a)&&a.start_date_local&&!clean.includes(a)&&a.icu_training_load))for(const x of well){const n=Math.round((pd(x.id)-pd(dayOf(c)))/864e5);if(n<0)continue;
  for(const[k,q]of[["ctl",42],["atl",7]])if(x[k]!=null)x[k]=Math.max(0,x[k]-c.icu_training_load*(1-Math.exp(-1/q))*Math.exp(-n/q))}
 const wt=well.find(x=>x.id===today),wy=well.find(x=>x.id===plus(today,-1));
 /* Liefert intervals.icu gestern und heute keine Erholungswerte (Sperre der Garmin-Daten), gelten Readiness und Fatigue des letzten
    Abendabgleichs weiter: Er ergänzt sie direkt von Garmin, das Handy kann das nicht */
 const leer=x=>!x||["hrv","restingHR","sleepScore","sleepSecs"].every(k=>x[k]==null),ausfall=leer(wt)&&leer(wy)&&server.fatigue?.score!=null;
 if((wt||wy)&&!ausfall){const tss=clean.filter(a=>dayOf(a)===today).reduce((a,x)=>a+(x.icu_training_load||0),0),ctl=wt?.ctl??(wy?.ctl!=null?wy.ctl+(tss-wy.ctl)/42:null);
  const fa=fatigue(well,today,clean,now.getTime(),ftp);
  if(fa&&ctl!=null){const fo=r1(Math.min(100,100*ist/(soll||1))),fi=r1(Math.min(100,100*ctl/95)),score=Math.round(.35*fo+.4*fi+.25*fa.ee),o=server.readiness;
   const delta=o&&o.score!=null?score-(o.score-(o.delta||0)):0;
   out.readiness={score,fortschritt:fo,fitness:fi,erholung:fa.ee,date:today,delta,trend:delta>=3?"up":delta<=-3?"down":"flat"};out.fatigue=fa.f}}
 /* Genauigkeit der letzten Wattfahrt mit Workout am selben Tag (Pendeln: ab 14 Uhr das zweite) */
 const last=clean.filter(a=>isRide(a)&&a.icu_average_watts&&dayOf(a)>=plus(today,-7)).sort((a,b)=>ts(b)-ts(a));
 for(const a of last){const we=(eBy[dayOf(a)]||[]).filter(e=>e.category!=="NOTE"&&isRide(e)).sort((x,y)=>(x.external_id||"")<(y.external_id||"")?-1:1);if(!we.length)continue;
  if(dayOf(a)<(server.accuracy?.date||""))break;
  const e=we[1]&&new Date(ts(a)).getHours()>=14?we[1]:we[0],s=await get(`activity/${a.id}/streams?types=time,distance,watts`).catch(()=>null);
  const r=Array.isArray(s)&&accuracy(steps(e.description),Object.fromEntries(s.map(x=>[x.type,x.data])),ftp);
  if(r)out.accuracy={...r,name:e.name,date:dayOf(a)};break}
 return out}

/* Direktabruf (live) und veröffentlichte Datei zusammenführen: der neuere Plan gilt; Kennzahlen aus dem Direktabruf bleiben,
   bis der Abendabgleich andere veröffentlicht. base = Kennzahlen der Datei zum Zeitpunkt des Abrufs */
const KZ=["readiness","fatigue","accuracy"],J=JSON.stringify;
const base=s=>Object.fromEntries(KZ.map(k=>[k,s[k]]));
function merge(server,l){if(!l||!l.data)return server;const newer=server.stand>l.data.stand,o={...(newer?server:l.data)};
 for(const k of KZ)o[k]=J(server[k])===J(l.base[k])?l.data[k]:server[k];
 for(const k of["rides_done","done"])o[k]=[...new Set([...(server[k]||[]),...(l.data[k]||[])])].sort();
 o.kb=server.kb||o.kb;if(server.verlauf)o.verlauf=server.verlauf;return o}
const client=key=>async(path,o)=>{let r;try{r=await fetch("https://intervals.icu/api/v1/"+path,{method:o?.method||"GET",body:o?.body?J(o.body):undefined,headers:{Authorization:"Basic "+btoa("API_KEY:"+key),...(o?.body?{"Content-Type":"application/json"}:{})},cache:"no-store",signal:AbortSignal.timeout(30000)})}catch(e){throw Object.assign(new Error("Netz"),{code:"netz"})}
 if(!r.ok)throw Object.assign(new Error("HTTP "+r.status),{code:r.status});return o?.method==="DELETE"?null:r.json()};
return{live,merge,base,client,dayEvents,steps,accuracy,fatigue}})();
if(typeof module!=="undefined")module.exports=RTPLive;
