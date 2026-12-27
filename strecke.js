/* Streckenvorschläge für lange Fahrten: Anzeige und GPX. Berechnet in rtp-sync scripts/strecke.py, abgelegt als privates NOTE-Event
   „app-strecke-JJJJ-MM-TT“ in intervals.icu. Die Strecke bleibt auf dem Gerät; nie Streckendaten in dieses öffentliche Repository legen. */
const RTPStrecke=(()=>{
function lies(s){const o=[];let l=0,r=0,b=0;for(const c of s||""){const v=c.charCodeAt(0)-63;r+=(v&31)*2**b;b+=5;if(v<32){l+=r%2?-(r+1)/2:r/2;o.push(l);r=b=0}}return o}
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const punkte=d=>{const a=lies(d.a),o=lies(d.o),z=lies(d.z);return a.map((x,i)=>[x/1e5,o[i]/1e5,z[i]])};
const gpx=d=>`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="RTP Trainingskalender" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(d.name)}</name><trkseg>\n${punkte(d).map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[2]}</ele></trkpt>`).join("\n")}\n</trkseg></trk></gpx>\n`;
const ausEvents=evs=>{const o={};for(const e of evs)if((e.external_id||"").startsWith("app-strecke-"))try{const d=JSON.parse((e.description||"").split("=== Strecke\n")[1]);if(d&&d.a&&d.tag)o[d.tag]=d}catch(x){}return o};
const pfeil=(x,y,w)=>`<path d="M-4 -3.4L4 0L-4 3.4Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${w.toFixed(0)})" fill="var(--ink)"/>`;
function karte(d){const p=punkte(d);if(p.length<10)return"";
 const la=p.map(x=>x[0]),lo=p.map(x=>x[1]),mn=a=>a.reduce((x,y)=>Math.min(x,y)),mx=a=>a.reduce((x,y)=>Math.max(x,y)),x0=mn(lo),x1=mx(lo),y0=mn(la),y1=mx(la),c=Math.cos((y0+y1)/2*Math.PI/180),q=Math.min(280/((x1-x0)*c),230/(y1-y0)),W=(x1-x0)*c*q,H=(y1-y0)*q;
 const X=p.map(x=>[(x[1]-x0)*c*q,(y1-x[0])*q]);let s="",L=[0];for(let i=1;i<X.length;i++)L.push(L[i-1]+Math.hypot(X[i][0]-X[i-1][0],X[i][1]-X[i-1][1]));
 for(const f of[.12,.37,.63,.88]){const i=L.findIndex(v=>v>=f*L.at(-1)),j=Math.min(X.length-1,i+6),k=Math.max(0,i-6);s+=pfeil(X[i][0],X[i][1],Math.atan2(X[j][1]-X[k][1],X[j][0]-X[k][0])*180/Math.PI)}
 const z=p.map(x=>x[2]),D=[0];for(let i=1;i<p.length;i++)D.push(D[i-1]+Math.hypot((p[i][0]-p[i-1][0])*111.2,(p[i][1]-p[i-1][1])*111.2*c));const h0=mn(z),h1=Math.max(mx(z),h0+50);
 return`<svg viewBox="-10 -10 ${(W+20).toFixed(0)} ${(H+20).toFixed(0)}" style="display:block;width:100%;max-height:300px" role="img" aria-label="Verlauf der Runde"><path d="M${X.map(x=>x[0].toFixed(1)+" "+x[1].toFixed(1)).join("L")}" fill="none" stroke="var(--red)" stroke-width="2.4" stroke-linejoin="round"/>${s}<circle cx="${X[0][0].toFixed(1)}" cy="${X[0][1].toFixed(1)}" r="5" fill="var(--ink)"/></svg>`
 +`<svg viewBox="0 0 100 24" preserveAspectRatio="none" style="display:block;width:100%;height:56px;margin-top:8px" role="img" aria-label="Höhenprofil"><path fill="var(--blue)" d="M0 24${p.map((x,i)=>`L${(D[i]/D.at(-1)*100).toFixed(2)} ${(23-(x[2]-h0)/(h1-h0)*21).toFixed(2)}`).join("")}L100 24Z"/></svg>`}
const zahl=x=>(+x).toLocaleString("de-DE");
const block=d=>`<div class="blk"><h4>Streckenvorschlag</h4><p style="margin:6px 0 10px"><b>${esc(d.name)}</b><br>${zahl(d.km)} km · ${zahl(d.hm)} hm · ca. ${zahl(d.h)} h Fahrzeit${d.orte?.length?"<br>"+d.orte.map(esc).join(" → "):""}</p>${karte(d)}<button type="button" class="go" data-gpx="${esc(d.tag)}" data-an="coros" style="width:100%;margin-top:12px">An COROS senden</button><p data-hin role="status" style="margin:10px 0 0" hidden></p><button type="button" class="lk" data-gpx="${esc(d.tag)}">Nur GPX-Datei laden</button><p style="font-size:13px;color:var(--mut);margin:8px 0 0">Nur Wege, die du schon gefahren bist. Andere Runde gewünscht? Schreib Claude eine Notiz.</p></div>`;
/* COROS hat keine offene Schnittstelle für Strecken. Kann das Handy GPX-Dateien teilen (iPhone), öffnet sich das Teilen-Menü mit COROS;
   sonst (Android-Chrome erlaubt kein Teilen von GPX) wird die Datei geladen und der letzte Schritt erklärt. Rückgabe: Hinweistext */
async function coros(d){const f=new File([gpx(d)],`Eifelrunde ${d.tag}.gpx`,{type:"application/gpx+xml"});
 if(navigator.canShare&&navigator.canShare({files:[f]}))try{await navigator.share({files:[f]});return"In COROS auf „Speichern“ tippen und dann mit dem Gerät synchronisieren."}catch(e){if(e&&e.name==="AbortError")return""}
 sichern(d);return"Datei geladen. Jetzt in der Download-Meldung auf „Öffnen“ tippen, COROS wählen und dort „Speichern“. Danach mit dem Gerät synchronisieren."}
function sichern(d){const u=window.URL.createObjectURL(new Blob([gpx(d)],{type:"application/gpx+xml"})),a=document.createElement("a");a.href=u;a.download=`Eifelrunde ${d.tag}.gpx`;document.body.append(a);a.click();a.remove();setTimeout(()=>window.URL.revokeObjectURL(u),6e4)}
return{lies,punkte,gpx,ausEvents,karte,block,sichern,coros}})();
if(typeof module!=="undefined")module.exports=RTPStrecke;
