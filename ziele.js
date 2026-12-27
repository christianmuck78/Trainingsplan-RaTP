/* Notizen an Claude und Ziele (GPX). Ablage als NOTE-Events „app-…“ im intervals.icu-Kalender; Format wie rtp-sync scripts/notizen.py */
const RTPZiele=(()=>{
const NOTIZ="app-notiz-",ZIELE="app-ziele",A="athlete/i90124/",pad=n=>String(n).padStart(2,"0"),iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const START="2026-12-07"; /* fester Kalendertag für die Ziele, damit rtp-sync und App sie immer finden */
const RTP={id:"rtp2027",name:"Race Through Poland 2027",von:"2027-05-22",bis:"2027-05-27",km:1788,hm:25300};
const sauber=t=>(t||"").trim().replace(/^===/gm,"––");
function lesen(e){const n={id:e.external_id,ev:e.id,datum:(e.start_date_local||"").slice(0,10),text:"",status:"offen",antwort:"",beantwortet:null,vorschlag:null,entscheidung:null,umgesetzt:null},b={text:[],antwort:[],vorschlag:[]};let teil="text";
 for(const l of (e.description||"").split("\n")){const m=l.match(/^=== (Antwort|Vorschlag|Entscheidung|Umgesetzt)\b(.*)$/);if(!m){if(b[teil])b[teil].push(l);continue}
  const w=m[2].split("|").slice(1).map(x=>x.trim());
  if(m[1]==="Antwort"){teil="antwort";n.status=w[0]||"erledigt";n.beantwortet=w[1]||null}else if(m[1]==="Vorschlag")teil="vorschlag";
  else if(m[1]==="Entscheidung"){teil="";n.entscheidung=w[0]||null}else{teil="";n.umgesetzt=w[0]||"ja"}}
 n.text=b.text.join("\n").trim();n.antwort=b.antwort.join("\n").trim();if(b.vorschlag.length)try{const v=JSON.parse(b.vorschlag.join("\n"));if(v&&typeof v==="object")n.vorschlag=v}catch(e){}
 return n}
function schreiben(n){const o=[sauber(n.text)];if(n.status!=="offen")o.push(`=== Antwort | ${n.status} | ${n.beantwortet||""}`,sauber(n.antwort));
 if(n.vorschlag)o.push("=== Vorschlag",JSON.stringify(n.vorschlag));if(n.entscheidung)o.push(`=== Entscheidung | ${n.entscheidung}`);if(n.umgesetzt)o.push(`=== Umgesetzt | ${n.umgesetzt}`);return o.join("\n")}
const note=n=>({category:"NOTE",external_id:n.id,name:"Notiz an Claude",start_date_local:n.datum+"T00:00:00",description:schreiben(n)});
const put=(api,ev)=>api(A+"events/bulk?upsert=true",{method:"POST",body:[ev]});
const ausEvents=evs=>{const z=evs.find(e=>e.external_id===ZIELE);let ziele=null;if(z)try{ziele=JSON.parse(z.description)}catch(e){}
 return{notizen:evs.filter(e=>(e.external_id||"").startsWith(NOTIZ)).map(lesen).sort((a,b)=>a.id<b.id?1:-1),ziele,strecken:typeof RTPStrecke!=="undefined"?RTPStrecke.ausEvents(evs):{}}};
const laden=async api=>{const m=new Date();m.setDate(m.getDate()+14);return ausEvents(await api(`${A}events?oldest=${START}&newest=${iso(m)}`))};
const senden=(api,text)=>{const d=new Date();return put(api,note({id:NOTIZ+iso(d).replace(/-/g,"")+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds()),datum:iso(d),text:text.slice(0,2000),status:"offen"}))};
async function entscheiden(api,id,ja){const n=(await laden(api)).notizen.find(x=>x.id===id);if(!n||!n.vorschlag||n.umgesetzt)return;n.entscheidung=ja?"ja":"nein";await put(api,note(n))}
const loeschen=(api,n)=>api(`${A}events/${n.ev}`,{method:"DELETE"});
const zieleSpeichern=(api,z)=>put(api,{category:"NOTE",external_id:ZIELE,name:"Ziele der Trainings-App",start_date_local:START+"T00:00:00",description:JSON.stringify(z)});

/* GPX -> km, hm, Anstiege, Höhenprofil. Höhen alle 50 m, über 250 m geglättet; hm zählt ab 4 m Gegenbewegung */
function gpx(xml){
 const doc=typeof xml==="string"?new DOMParser().parseFromString(xml,"application/xml"):xml;if(doc.getElementsByTagName("parsererror").length)throw new Error("Das ist keine lesbare GPX-Datei.");
 const all=t=>[...doc.getElementsByTagNameNS("*",t)];let segs=all("trkseg").map(s=>[...s.getElementsByTagNameNS("*","trkpt")]);if(!segs.some(s=>s.length>1))segs=[all("rtept")];
 const nm=all("trk")[0]||all("rte")[0]||all("metadata")[0],name=nm?[...nm.children].find(c=>c.localName==="name")?.textContent.trim()||"":"";
 const pts=segs.flat().map(p=>[+p.getAttribute("lat"),+p.getAttribute("lon"),parseFloat([...p.children].find(c=>c.localName==="ele")?.textContent)]).filter(p=>isFinite(p[0])&&isFinite(p[1]));
 return{name,...strecke(pts)}}
function strecke(pts){
 if(pts.length<2)throw new Error("In der Datei steckt keine Strecke.");
 const R=6371e3,r=Math.PI/180,D=[0];for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1],[c,d]=pts[i],s=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;D.push(D[i-1]+2*R*Math.asin(Math.sqrt(s)))}
 const L=D[D.length-1],km=Math.round(L/100)/10,E=pts.map((p,i)=>[D[i],p[2]]).filter(x=>isFinite(x[1]));
 if(km<1)throw new Error("Die Strecke ist kürzer als 1 km.");if(E.length<pts.length*.5)return{km,hm:null,anstiege:[],profil:[]};
 const st=50,n=Math.floor(L/st)+1,h=new Array(n);let j=0;for(let i=0;i<n;i++){const x=i*st;while(j<E.length-2&&E[j+1][0]<x)j++;const[a,ha]=E[j],[b,hb]=E[Math.min(j+1,E.length-1)];h[i]=b>a?ha+(hb-ha)*Math.max(0,Math.min(1,(x-a)/(b-a))):ha}
 const g=h.map((_,i)=>{let s=0,c=0;for(let k=Math.max(0,i-2);k<=Math.min(n-1,i+2);k++){s+=h[k];c++}return s/c});
 let hm=0,lo=g[0],hi=g[0];for(const x of g){if(x>hi)hi=x;if(hi-x>=4){hm+=Math.max(0,hi-lo);lo=hi=x}else if(x<lo&&hi-lo<4)lo=hi=x}hm+=Math.max(0,hi-lo);
 /* Anstieg: vom Tal zum Gipfel, endet nach 40 m bzw. 20 % Höhenverlust; ab 100 hm und 3 % */
 const cl=[],a1=()=>a;let a=0,t=0;const zu=()=>{/* flaches Stück vor dem Berg abschneiden */const a0=a1(),b=g[a0]+Math.max(8,.05*(g[t]-g[a0]));let a2=a0;for(let i=a0;i<t;i++)if(g[i]<=b)a2=i;const up=g[t]-g[a2],len=(t-a2)*st;if(up>=100&&len&&up/len>=.03)cl.push({km:Math.round(a2*st/100)/10,l:Math.round(len/100)/10,hm:Math.round(up),p:Math.round(up/len*1000)/10})};
 for(let i=1;i<n;i++){if(g[i]>g[t])t=i;const ab=g[t]-g[i];if(ab>Math.max(40,.2*(g[t]-g[a]))){zu();a=t=i}else if(g[i]<=g[a])a=t=i}zu();
 const P=80,profil=Array.from({length:P+1},(_,i)=>Math.round(g[Math.min(n-1,Math.round(i*(n-1)/P))]));
 return{km,hm:Math.round(hm),anstiege:cl.sort((x,y)=>y.hm-x.hm).slice(0,10),zahl:cl.length,profil}}
return{RTP,lesen,schreiben,ausEvents,laden,senden,entscheiden,loeschen,zieleSpeichern,gpx,strecke}})();
if(typeof module!=="undefined")module.exports=RTPZiele;
