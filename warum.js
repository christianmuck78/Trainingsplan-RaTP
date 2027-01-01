/* „Warum?“: kurze Erklärung je Training, was es für das Race Through Poland bringt (Vorbild: wozu() in Haltija).
   Rechnet nur aus Tagestext, Woche und Phase. So passt die Erklärung auch, wenn ein Tag geändert wird.
   rad(t, w, phase) = Text zur Fahrt, kraft(t, w) = Text zum Kettlebell-Teil, sonst "". Keine Gesundheitsdaten: Die App ist öffentlich. */
const RTPWarum=(()=>{
const BERG=["am Loser (km 1.046, rund 950 Höhenmeter)","am Rossfeld (km 914, im Schnitt 10 %)","am Jauerling (ab km 1.284, bis 15 %)","am Kitzbüheler Horn (km 810, 8 km mit 13 %)"];
const STEIL=[BERG[3],BERG[1],BERG[2]],eins=(L,w)=>L[w%L.length];
const std=t=>parseFloat((t.match(/(\d+(?:,\d+)?)\s*h(?![\wäöüß])/)||[])[1]?.replace(",",".")||0);
function rad(t,w,phase){
 if(/START|^Rennen|Skiurlaub|^Anreise/.test(t)&&!/Rolle/.test(t))return"";
 if(!/\d\s*h(?![\wäöüß])|\d{3} km|Pendeln|Rolle|Z2|locker|FTP|Aktivierung|\d+×\d+'/.test(t))return""; /* Ruhe oder nur Kraft */
 const taper=/Taper/.test(phase),ruhig=/Entlastung|Erholung/.test(phase),h=std(t),pend=/Pendeln/.test(t),iv=/\d+×\d+'/.test(t),opt=/Ruhe oder|Wenn Lust/.test(t);
 if(/FTP-Test/.test(t))return"Der Test zeigt, wie viel du gerade leisten kannst. Danach stimmen die Wattbereiche wieder und jedes Training trifft den richtigen Reiz.";
 if(/Aktivierung/.test(t))return"Kurz wach werden, mehr nicht. So fühlen sich die Beine am Start nicht schwer an, und du merkst, ob am Rad alles passt.";
 /* Schlüsselfahrten */
 if(/300 km/.test(t)&&/Generalprobe/.test(phase))return/Ankunft/.test(t)?"Der wichtigste Teil der Probe: nach kurzem Schlaf früh losfahren und noch einmal einen ganzen Tag fahren. So geht es dir im Rennen fünfmal. Danach weißt du, ob Tempo, Essen und Sitzposition auch müde passen.":"Der Tag läuft wie eine Etappe im Rennen: früh starten, bis spät fahren, im Quartier schlafen. So probst du Tempo, Verpflegung, Gepäck und die Abläufe zu zweit, solange du noch etwas ändern kannst.";
 if(/300 km/.test(t))return"Mit 300 km fährst du fast so weit wie an einem Renntag, das sind im Schnitt 325 km. Der Start in der Nacht gewöhnt dich an Licht, Kälte und Müdigkeit. Zu zweit findet ihr euer gemeinsames Tempo.";
 if(/Eifel/.test(phase)&&/\d{3} km/.test(t))return/Karfreitag/.test(t)?"Drei lange Bergtage hintereinander kommen dem Rennen am nächsten. Heute zählt Zurückhaltung: Wer am ersten Tag zu schnell klettert, bezahlt es an den nächsten.":/Ostersonntag/.test(t)?"Heute zeigt sich, ob du am dritten Tag noch gleichmäßig klettern kannst. Hält die Leistung, darfst du ab April an Anstiegen 240–260 W fahren. Sonst bleibt es bei höchstens 240 W.":"Der zweite Tag übt, mit müden Beinen wieder aufs Rad zu steigen und sauber weiterzuessen. Im Rennen fährst du sechs Tage am Stück.";
 if(/^1\. Mai/.test(t))return"Der letzte sehr lange Tag, drei Wochen vor dem Start. Die Anstiege am Ende zeigen dir, was du mit müden Beinen noch treten kannst. Danach wird der Umfang kleiner und du erholst dich.";
 if(/gepackt/.test(t))return"Mit Gepäck fährt sich das Rad anders, vor allem bergab und im Wiegetritt. Heute findest du heraus, ob Taschen, Licht und Sitzposition passen. Danach ist noch Zeit für kleine Änderungen.";
 /* Taper und Rennwoche */
 if(/Rennwoche/.test(phase))return iv||/Antritt/.test(t)?"Kurze Reize halten die Beine wach, ohne dich müde zu machen. Die Ausdauer hast du schon, jetzt zählt Erholung.":"Ganz locker die Beine bewegen. Jetzt zählen Erholung und Schlaf mehr als Training.";
 if(taper){
  if(iv)return"Du fährst weniger, aber die Intensität bleibt. So baut der Körper die Müdigkeit ab und behält die Form, die du dir erarbeitet hast.";
  return h>=4?"Noch einmal ein paar ruhige Stunden im Sattel, damit die Ausdauer bleibt. Kürzer als sonst, damit du erholt am Start stehst.":"Eine kurze, ruhige Fahrt hält dich in Bewegung. Der kleinere Umfang sorgt dafür, dass du erholt am Start stehst."}
 if(pend&&opt)return ruhig?"Diese Woche ist leicht, damit dein Körper das Training verarbeitet. Fahr nur, wenn du dich frisch fühlst. Ein Ruhetag ist hier genauso gut.":w===12?"Freiwillig. Morgen ist der FTP-Test, dafür sollen die Beine frisch sein. Wenn du fährst, dann ganz locker.":w===14?"Freiwillig. In zwei Tagen kommen die 300 km, da hilft Erholung mehr als noch eine Fahrt.":"Freiwillig. Zwei Pendeltage und das Wochenende reichen für dein Ziel. Der dritte bringt zusätzliche Ausdauer, wenn du dich frisch fühlst.";
 if(opt)return ruhig?"Lockeres Rollen kann gegen schwere Beine helfen. Ein Ruhetag ist genauso gut.":"Nach der Pause kommst du so wieder in den Tritt. Lass es weg, wenn du müde bist.";
 /* Intervalle */
 if(/letzte \d+'/.test(t)&&iv)return"Die Anstiege kommen am Ende, wenn die Beine müde sind. Genau das brauchst du im Rennen: Der Jauerling kommt ab km 1.284 und die letzten 1.000 Höhenmeter erst ab km 1.718.";
 if(/VO2/.test(t))return ruhig?"Diese Woche ist leicht, damit dein Körper das Training verarbeitet. Die kurzen, harten Abschnitte halten die Form, ohne dich sehr müde zu machen.":`Die harten Abschnitte trainieren, wie viel Sauerstoff dein Körper nutzen kann. Das gibt dir Reserve an steilen Stellen, zum Beispiel ${eins(STEIL,w)}.`;
 if(/\d'\s*Schwelle/.test(t))return`Die Schwelle ist die Leistung, die du etwa eine Stunde halten kannst. Steigt sie, kosten dich dieselben Watt weniger Kraft, zum Beispiel ${eins(BERG,w)}.`;
 if(/Kitzbüheler Horn|Rennübersetzung/.test(t)||/240–260 W und 45–55 rpm/.test(t))return"Am Kitzbüheler Horn kletterst du über eine Stunde mit etwa 13 % Steigung, auch im kleinsten Gang mit wenig Umdrehungen. Hier übst du diesen langen, langsamen Druck. Hör auf, wenn die Knie schmerzen.";
 if(/K3|\d rpm/.test(t)&&iv&&!/hohe TF/.test(t))return"An steilen Rampen mit Gepäck trittst du auch im kleinsten Gang nur langsam. Das übst du hier, mit ruhigem Oberkörper. Hör auf, wenn die Knie schmerzen.";
 if(/SST/.test(t))return`Im Rennen trittst du über rund 89 Stunden möglichst gleichmäßig. Sweetspot erhöht die Leistung, die du lange halten kannst, und macht weniger müde als ganz harte Intervalle. Das hilft dir ${eins(BERG,w)}.`;
 if(/215–230|220–240|240–260/.test(t)&&iv)return`Hier übst du dein Tempo für lange Anstiege: im Sitzen, gleichmäßig und nie schneller als geplant. So kommst du auch ${eins(BERG,w)} gut an.`;
 if(/Tempo/.test(t)&&iv)return"Die zügigen Abschnitte üben, mitten in einer langen Fahrt Druck zu halten. Das brauchst du im Rennen an langen Anstiegen und bei Gegenwind.";
 if(/hohe TF/.test(t))return"Wer auch schnell treten kann, braucht weniger Kraft pro Tritt. Das schont die Muskeln an langen Tagen.";
 if(/Antritt/.test(t))return"Die kurzen Antritte schulen schnelles, sauberes Treten und machen kaum müde. So bleiben die Beine trotz vieler ruhiger Stunden spritzig.";
 /* Fahrten ohne Intervalle */
 if(/Anstiege/.test(t))return"Viele Stunden mit langen Anstiegen, aber mit fester Obergrenze. So lernst du, dir die Kraft einzuteilen: Im Rennen warten 25.300 Höhenmeter.";
 if(h>=7)return w===7?"Die erste 7-Stunden-Fahrt in diesem Plan. Sie gewöhnt dich an langes Sitzen und an regelmäßiges Essen. Beides ist im Rennen oft wichtiger als ein paar Watt.":"Ein langer, ruhiger Tag baut die Ausdauer auf, von der du im Rennen lebst. Üb dabei die Verpflegung wie geplant, damit dein Magen sich daran gewöhnt.";
 if(h>=3.5)return/hügelig/.test(t)?"Lange, ruhige Fahrten bauen deine Ausdauer auf. An den Hügeln übst du, im Sitzen und mit wenig Kraft hochzufahren.":"Lange, ruhige Fahrten bauen deine Ausdauer auf. Du übst langes Sitzen und regelmäßiges Essen.";
 if(ruhig)return"Diese Woche ist leicht, damit dein Körper das Training verarbeitet. Ruhiges Fahren hält dich in Bewegung, ohne neue Müdigkeit.";
 if(/Skiurlaub|locker/.test(t)&&!pend)return w===12?"Nach einer Woche ohne Rad kommst du so wieder in den Tritt. Der FTP-Test folgt erst am Mittwoch, damit er dein echtes Niveau zeigt.":"Lockeres Fahren hilft bei der Erholung und hält dich in Bewegung.";
 if(pend){
  if(/locker/.test(t))return"Ganz locker, damit du für die nächste wichtige Einheit frisch bist.";
  if(/Eifel|Generalprobe/.test(phase))return"Ruhige Kilometer vor den langen Tagen am Wochenende. Spar dir die Kraft, heute zählt nur Bewegung.";
  return"Ruhige Kilometer bauen Ausdauer auf und machen wenig müde. Der Arbeitsweg bringt dir so rund 3,5 Stunden Training, ohne dass ein freier Tag dafür weg ist."}
 if(/Z2|\d\s*h|Rolle|locker/.test(t)&&!/^Ruhe/.test(t))return"Ruhiges Fahren baut Ausdauer auf und macht wenig müde. Davon lebst du im Rennen über rund 89 Stunden Fahrzeit.";
 return""}
function kraft(t,w){
 if(!/Kraft|Kettlebell/.test(t))return"";
 if(/letzte/.test(t))return"Die letzte Krafteinheit vor dem Rennen. Ab jetzt haben die Beine Zeit, sich ganz zu erholen.";
 if(/leicht/.test(t))return"Ein Satz weniger als sonst: So bleibt die Kraft erhalten, ohne dass die Beine für die nächsten Tage schwer werden.";
 if(/(Kettlebell|Kraft) B/.test(t))return"Rumpf, Schultern und Nacken halten dich im Rennen über rund 89 Stunden auf dem Rad. Sind sie kräftig, sitzt du länger ruhig.";
 if(/(Kettlebell|Kraft) A/.test(t)||w<9)return"Hüfte und Beine tragen dich über 25.300 Höhenmeter, oft mit Gepäck und langsamem Tritt. Im Winter passt Krafttraining am besten, weil die langen Testfahrten erst später kommen.";
 return"Einmal pro Woche reicht, um die Kraft aus dem Winter zu halten. So bleibt mehr Erholung für die langen Fahrten."}
return{rad,kraft}})();
if(typeof module!=="undefined")module.exports=RTPWarum;
