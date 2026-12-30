/* verlauf.js – Zurück-Taste und Wischgeste: Jede Seite ist ein Eintrag im Verlauf des Browsers, ein offenes Fenster ebenfalls.
   „Zurück“ schließt also zuerst das Fenster und führt dann zur vorigen Seite, an dieselbe Stelle, an der man war.
   render() ruft nach jedem Zeichnen histSync() auf, die einzelnen Ansichten müssen nichts davon wissen.
   Ein Eintrag: {i: laufende Nummer, k: Kennung der Seite, v: Ansicht, s: FIN, z: Platz im Hofplan, o: 1 = Fenster offen} */
const pKey=()=>S.view+'|'+(S.view==='veh'?S.sel:'')+'|'+(S.view==='hof'?S.hofZ:'');
/* Was gerade über der Seite liegt, das Oberste zuerst, und wie man es schließt */
const LAYERS=[[()=>!$('alrt').hidden,()=>closeA()],[()=>$('lb')&&!$('lb').hidden,()=>photoClose()],[()=>!$('mod').hidden,()=>modalLock?modalNudge():closeM()],
 [()=>S.view==='hof'&&S.hofMove,()=>hofMoveEnd()],[()=>S.view==='hof'&&S.hofSel&&!wideNav(),()=>{S.hofSel=null;render()}],[()=>S.selMode,()=>selEnd()]];
const layer=()=>LAYERS.find(l=>l[0]());
let HS=null,VL=ls.get('tqsHist',1)||[],HM={};/* aktueller Eintrag · Liste aller Einträge (bleibt beim Neuladen) · Rollstand und Reiter je Eintrag */
try{history.scrollRestoration='manual'}catch(e){}
function histPut(neu,o){const e={i:HS?HS.i+(neu?1:0):(history.state&&history.state.tqs)|0,u:S.acct.uid+'|'+(TEN?TEN.id:''),k:pKey(),v:S.view,s:S.view==='veh'?S.sel:'',z:S.view==='hof'?S.hofZ:'',o};HS=e;VL=VL.slice(0,e.i);VL[e.i]=e;ls.set('tqsHist',VL,1);if(e.s)recAdd(e.s);
 try{history[neu?'pushState':'replaceState']({...e,tqs:e.i},'')}catch(x){}}
function histSync(){if(!S.acct||S.pickSite||$('app').hidden)return;const o=layer()?1:0;
 if(!HS)return histPut(0,o);
 /* Neue Seite. War zuletzt ein Fenster offen (jetzt zu), wird dessen Eintrag weiterverwendet */
 if(HS.k!==pKey())return histPut(!HS.o,0);
 if(o&&!HS.o)histPut(1,1)}
/* Rollstand und Reiter merken, bevor die Seite wechselt (danach sind sie weg) */
const histKeep=()=>{if(HS&&HS.k===pgPv)for(let j=HS.i;j>=0&&(j===HS.i||VL[j]&&VL[j].k===HS.k);j--)HM[j]={y:scrollY,tab:S.tab}};
addEventListener('scroll',()=>{if(HS&&HS.k===pgPv&&$('mod').hidden)histKeep()},{passive:true});
addEventListener('popstate',e=>{const st=e.state;if(!S.acct||$('app').hidden||!HS)return;if(!st||st.tqs==null)return;const dir=st.i<HS.i?-1:1,l=dir<0&&layer();
 if(l){HS=st;l[1]();if(layer())histPut(1,1);return}
 if(st.k===pKey()){HS=st;/* übrig gebliebener Eintrag eines Fensters, das schon zu ist: überspringen */if(dir<0&&st.i>0)history.back();return}
 if(st.u!==HS.u){HS={...HS,i:st.i};return}/* Eintrag einer früheren Anmeldung */
 HS=st;if(st.v==='veh'&&S.ready.veh&&!RAW.veh.some(v=>v.fin===st.s)&&st.i>0)return history.go(dir);/* Fahrzeug gibt es nicht mehr */
 const m=HM[st.i]||{};S.view=st.v;if(st.v==='veh'){S.sel=st.s;S.tab=m.tab||'plan'}if(st.v==='hof'){S.hofZ=st.z||'';S.hofSel=S.hofMove=null}S.selMode=false;S.pick=new Set();
 render({dir,nat:e.hasUAVisualTransition,scroll:()=>scrollTo(0,m.y||0)})});
/* Seite, von der man gekommen ist (für „zurück“ in der Fahrzeugakte) */
const prevPage=()=>{const k=pKey();if(HS)for(let j=HS.k===k?HS.i-1:HS.i;j>=0;j--)if(VL[j]&&VL[j].k!==k)return VL[j];return null};
const PAGES={dash:'Start',tour:'Rundgang',hof:'Hofplan',cal:'Kalender',veh_l:'Alle Fahrzeuge',pk:'Pickerl',prob:'Probleme',notes:'Notizen',set:'Einstellungen',stat:'Auswertung',team:'Mitarbeiter',veh:'Zurück'};
const backL=()=>{const p=prevPage();return p&&p.v!=='veh_l'?PAGES[p.v]||'Zurück':'Alle<i> Fahrzeuge</i>'};
/* Nur springen, wenn Browser und App denselben Eintrag meinen (sonst führte es aus der App hinaus), und nie um 0: Das würde neu laden */
function vBack(){const p=prevPage();if(p&&p.i<HS.i&&history.state&&history.state.tqs===HS.i)history.go(p.i-HS.i);else go(p&&p.v!=='veh'?p.v:'veh_l')}
/* Fenster öffnen sich auch ohne Neuzeichnen der Seite */
['mod','alrt'].forEach(id=>new MutationObserver(()=>{if(!$(id).hidden)histSync()}).observe($(id),{attributes:true,attributeFilter:['hidden']}));
const histEnd=()=>{HS=null;HM={};VL=[];ls.del('tqsHist');ls.del('tqsRec')};
