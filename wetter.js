/* Wettercheck für Pendeltage und lange Fahrten. Vorhersage: Open-Meteo (ohne Schlüssel).
   Dieselbe Datei liegt in rtp-sync/scripts/wetter.js (Push am Abend): immer beide gleich halten.
   pruefen(text, tag, daten, {jetzt}) -> null (nichts zu melden) oder {stufe:"rolle"|"start"|"warnung", kurz, notiz}
   Nur Hinweise, geändert wird hier nie etwas am Plan. */
const RTPWetter=(()=>{
const G={mmWeg:1,prob:40,nassH:.2,anteil:1/3,langAb:2.5,glatt:1,boeen:65,startUm:9};
const WEGE=[["Hinweg",7,9],["Heimweg",18.25,20.25]];
/* Stadtmitten Köln, Düsseldorf, dazwischen; für lange Fahrten Köln, Bergisches Land, Voreifel */
const ORTE=[[50.94,6.96],[51.22,6.78],[51.08,6.87],[50.98,7.2],[50.7,6.8]],PEND=[0,1,2],LANG=[0,3,4];
const URL="https://api.open-meteo.com/v1/forecast?latitude="+ORTE.map(o=>o[0])+"&longitude="+ORTE.map(o=>o[1])+"&hourly=precipitation,precipitation_probability,temperature_2m,weather_code,wind_gusts_10m&daily=sunrise,sunset&timezone=Europe%2FBerlin&past_days=1&forecast_days=4";
const TG=["So","Mo","Di","Mi","Do","Fr","Sa"],pad=n=>String(n).padStart(2,"0"),de=(n,d=0)=>n.toFixed(d).replace(".",",");
const plus=(k,n)=>{const d=new Date(k+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const uhr=h=>{const m=Math.round(h*60);return Math.floor(m/60)+(m%60?":"+pad(m%60):"")};
const hh=s=>+s.slice(11,13)+ +s.slice(14,16)/60;
const mm=x=>x<9.5?de(x,x<1?1:0):de(x);
/* Welche Fahrt steht draußen an? */
function art(t){t=t||"";
 if(/Rolle|FTP-Test|kein Rad|Skiurlaub|Rennen|START|Abends Start|Durchfahren|Ankunft|Anreise|Aktivierung/.test(t))return null;
 if(/Pendeln/.test(t))return{typ:"pendeln"};
 const h=parseFloat(((t.match(/(\d+(?:,\d+)?)\s*h\b/)||[])[1]||"0").replace(",",".")),km=+((t.match(/(\d{3})\s*km/)||[])[1]||0),dauer=h||km/25;
 return dauer>=G.langAb?{typ:"lang",dauer,tour:!h}:null} /* tour: Termin mit km-Angabe (Eifel, 300 km), keine Rolle als Ersatz */
/* Mittel der Orte je Stunde; Open-Meteo nennt den Regen der vergangenen Stunde */
function stunden(daten,orte){const L=orte.map(i=>daten[i]).filter(Boolean),o=new Map();if(!L.length)return o;
 const av=(f,i)=>{const v=L.map(x=>x.hourly[f]?.[i]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
 L[0].hourly.time.forEach((t,i)=>o.set(t.slice(0,13),{mm:av("precipitation",i+1),p:av("precipitation_probability",i+1),t:av("temperature_2m",i),b:av("wind_gusts_10m",i),
  eis:L.some(x=>[48,56,57,66,67,71,73,75,77,85,86].includes(x.hourly.weather_code?.[i]))}));
 return o}
function fenster(S,tag,von,bis){const r={mm:0,p:0,nass:0,t:99,b:0,glatt:0,fehlt:0,schnee:false};
 for(let h=Math.floor(von);h<bis;h++){const n=Math.min(bis,h+1)-Math.max(von,h);if(n<=0)continue;const x=S.get(plus(tag,Math.floor(h/24))+"T"+pad(h%24));
  if(!x||x.mm==null||x.t==null){r.fehlt+=n;continue}
  let vor=0;for(let k=1;k<=8;k++){const v=h-k,y=S.get(plus(tag,Math.floor(v/24))+"T"+pad((v%24+24)%24));vor+=y?.mm||0}
  r.mm+=x.mm*n;r.p=Math.max(r.p,x.p??100);if(x.mm>=G.nassH&&(x.p??100)>=G.prob)r.nass+=n;r.t=Math.min(r.t,x.t);r.b=Math.max(r.b,x.b||0);
  if(x.t<=G.glatt&&(x.eis||x.mm>=.1||vor>=.3))r.glatt+=n}
 return r}
function pruefen(text,tag,daten,o={}){
 const a=art(text);if(!a||!Array.isArray(daten))return null;
 const heute=(o.jetzt||"").slice(0,10),nun=heute===tag?hh(o.jetzt):-1;if(heute&&tag<heute)return null;
 const wann=heute===tag?"Heute":heute&&plus(heute,1)===tag?"Morgen":TG[new Date(tag+"T12:00:00Z").getUTCDay()];
 const datum=TG[new Date(tag+"T12:00:00Z").getUTCDay()]+" "+tag.slice(8)+"."+tag.slice(5,7)+".",notiz=g=>`Am ${datum} bitte auf die Rolle verlegen (${g}).`;
 if(a.typ==="pendeln"){
  const S=stunden(daten,PEND),W=WEGE.filter(w=>w[1]>nun).map(w=>[w[0],fenster(S,tag,w[1],w[2])]).filter(w=>!w[1].fehlt);if(!W.length)return null;
  const nass=W.filter(([,f])=>f.mm>=G.mmWeg&&f.p>=G.prob),eis=W.filter(([,f])=>f.glatt>0),teile=[];
  if(nass.length)teile.push(nass.length===2?`${mm(nass[0][1].mm)} mm Regen hin, ${mm(nass[1][1].mm)} mm zurück`:`${nass[0][0]} ${mm(nass[0][1].mm)} mm Regen`);
  if(eis.length)teile.push(`Glättegefahr${eis.length===W.length&&W.length===2?"":" "+eis[0][0]}`);
  /* Hinweg schon gefahren: Der Heimweg lässt sich nicht mehr auf die Rolle legen */
  if(teile.length)return nun>=WEGE[0][1]?{stufe:"warnung",kurz:`Heute ${teile.join(", ")}`}:{stufe:"rolle",kurz:`${wann}: ${teile.join(", ")}`,notiz:notiz(teile.join(", "))};
  const b=Math.max(...W.map(w=>w[1].b));return b>=G.boeen?{stufe:"warnung",kurz:`${wann}: Böen bis ${de(b)} km/h`}:null}
 const S=stunden(daten,LANG),d0=daten[0].daily,i=d0.time.indexOf(tag);if(i<0||nun>=G.startUm)return null;
 const auf=Math.ceil(hh(d0.sunrise[i])*2)/2,unter=hh(d0.sunset[i]),D=Math.min(a.dauer,unter-auf),spaet=Math.max(auf,Math.floor((unter-D)*2)/2),erst=Math.min(Math.max(auf,G.startUm),spaet);
 const wert=s=>{const f=fenster(S,tag,s,s+D);return{s,f,q:f.nass/D,z:f.glatt*10+f.nass+f.mm*.1}},gut=x=>!x.f.fehlt&&x.q<=G.anteil&&!x.f.glatt;
 const A=wert(erst);if(A.f.fehlt)return null;
 let B=A;for(let s=auf;s<=spaet+.01;s+=.5){const x=wert(s);if(!x.f.fehlt&&(x.z<B.z-.3))B=x}
 const grund=x=>[x.q>G.anteil?`Regen in ${de(x.f.nass)} von ${de(D)} Std. (${mm(x.f.mm)} mm)`:"",x.f.glatt?"Glättegefahr":""].filter(Boolean).join(", ");
 const ausblick=heute&&plus(heute,1)<tag;
 if(!gut(A)&&!gut(B)){const g=grund(B)||grund(A);const nur=ausblick||a.tour;return{schlecht:true,stufe:nur?"warnung":"rolle",kurz:`${ausblick?"Ausblick "+wann:wann}: ${g}`,...(nur?{}:{notiz:notiz(g)})}}
 if(B!==A&&(!gut(A)||A.q>.2)&&B.q<=Math.min(.15,A.q/2))return{stufe:"start",kurz:`${ausblick?"Ausblick "+wann:wann}: besser um ${uhr(B.s)} Uhr starten, dann ${B.f.nass?"fast ":""}trocken`+(!gut(A)&&A.f.glatt?" und ohne Glätte":"")};
 if(!gut(A))return{stufe:"start",kurz:`${ausblick?"Ausblick "+wann:wann}: besser um ${uhr(B.s)} Uhr starten (${A.f.glatt?"vorher Glättegefahr":"weniger Regen"})`};
 return A.f.b>=G.boeen?{stufe:"warnung",kurz:`${ausblick?"Ausblick "+wann:wann}: Böen bis ${de(A.f.b)} km/h`}:null}
/* Nächster Hinweis: heute, morgen, für lange Fahrten auch übermorgen. texte = {Tag: Tagestext} */
function naechster(texte,daten,jetzt){const h=jetzt.slice(0,10);
 for(const n of[0,1,2]){const k=plus(h,n);if(n===2&&art(texte[k])?.typ!=="lang")continue;const r=pruefen(texte[k],k,daten,{jetzt});if(r)return{...r,tag:k}}
 return null}
const gebraucht=(texte,heute)=>[0,1,2].some(n=>art(texte[plus(heute,n)]));
async function laden(){const r=await fetch(URL,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error("HTTP "+r.status);const d=await r.json();if(!Array.isArray(d)||!d[0]?.hourly)throw new Error("Antwort");return d}
return{pruefen,naechster,gebraucht,laden,art,URL,G}})();
if(typeof module!=="undefined")module.exports=RTPWetter;
