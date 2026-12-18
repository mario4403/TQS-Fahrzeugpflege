/* import.js – Import von Fahrzeuglisten (Excel, CSV, PDF) inklusive früherer Maßnahmen */
/* ---------- Fahrzeugliste importieren (Excel .xlsx, CSV oder PDF-Tabelle) ---------- */
const PDFJS_V='6.2.108',PDFJS=`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_V}/legacy/build/pdf.min.mjs`,PDFJS_W=`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_V}/legacy/build/pdf.worker.min.mjs`;
/* Spaltenüberschriften → Felder (Überschrift klein, ohne Leer-/Sonderzeichen) */
const IMPF=[['fin',/fahrgestell|^fin|^vin|identifizierungsnummer/],['brand',/^marke|hersteller|fabrikat/],['model',/modell|bezeichnung|^typ$/],['variant',/variante|ausstattung/],
 ['color',/farbe|lackierung/],['plate',/kennzeichen/],['km',/kilomet|kmstand|laufleistung|^km$/],['ez',/erstzul|^ez$/],['bj',/baujahr|modelljahr|^bj$/],['deliv',/eingang|anliefer|zugang|lagerdatum/],
 ['days',/standtag|standzeit/],['stock',/lagerstand|bestandsstatus/],['fuel',/kraftstoff|treibstoff|antriebsart/],['loc',/standort|filiale/],['spot',/stellplatz|parkplatz/]];
const hkey=h=>String(h||'').toLowerCase().replace(/[^a-zäöüß0-9]/g,'');
function impCols(hs){const m={};hs.forEach((h,i)=>{const k=hkey(h);if(!k)return;const f=IMPF.find(([n,re])=>!(n in m)&&re.test(k));if(f)m[f[0]]=i});return m}
/* Mehrzeilige Zellen (PDF): Wörter mit Leerzeichen, getrennte Wörter („e-“ / „Hybrid“) ohne */
const jl=t=>String(t||'').split('\n').map(s=>s.trim()).filter(Boolean).reduce((a,s)=>a?(/-$/.test(a)?a+s:a+' '+s):s,'');
const jc=t=>String(t||'').replace(/\s+/g,'');
const IMPB={vw:'Volkswagen',volkswagen:'Volkswagen',vwn:'VW Nutzfahrzeuge',vwnutzfahrzeuge:'VW Nutzfahrzeuge',audi:'Audi',skoda:'Škoda',škoda:'Škoda',seat:'Seat',cupra:'Cupra',porsche:'Porsche',bentley:'Bentley'};
const MODEL2=/^(sp|combi|variant|avant|sportback|sportstourer|sportsvan|allspace|alltrack|kombi|coupe|coupé|st|sportwagon|cross|gte|gti|gtd|r|e-tron)$/i;
const titleW=w=>/^[A-ZÄÖÜŠ]{4,}$/.test(w)&&!/^(TDI|TSI|TFSI|DSG|GTI|GTD|GTE|HYBRID|QUATTRO|MOTION)$/.test(w)?w[0]+w.slice(1).toLowerCase():w;
/* Datum aus 31.01.2024 / 2024-01-31 / Excel-Seriennummer */
function impDate(t){t=String(t||'').trim();let m;
 if((m=t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/))){const y=m[3].length===2?'20'+m[3]:m[3];return`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
 if((m=t.match(/^(\d{4})-(\d{2})-(\d{2})/)))return`${m[1]}-${m[2]}-${m[3]}`;
 if(/^\d{4,5}(\.\d+)?$/.test(t)&&+t>20000&&+t<80000){const d=new Date(Date.UTC(1899,11,30)+Math.floor(+t)*864e5);return d.toISOString().slice(0,10)}
 return''}
const impNum=t=>{const s=jc(t).replace(/km$/i,'').replace(/[.'](?=\d{3}(\D|$))/g,'').replace(',','.');return/^\d+(\.\d+)?$/.test(s)?Math.round(+s):null};
/* Eine Tabellenzeile → Fahrzeugdaten */
function impRow(cells,m,T){const g=k=>m[k]!=null?cells[m[k]]:'';
 const fin=jc(g('fin')).toUpperCase().replace(/[OQ]/g,'0').replace(/I/g,'1');
 const bRaw=jl(g('brand')),brand=brandCanon(IMPB[hkey(bRaw)]||bRaw);
 let name=jl(g('model'));const bw=name.split(' ');if(bw.length>1&&(IMPB[hkey(bw[0])]||hkey(bw[0])===hkey(bRaw)))name=bw.slice(1).join(' ');
 const ws=name.split(' ').filter(Boolean);let n=1;while(n<ws.length&&n<3&&MODEL2.test(ws[n]))n++;
 const model=ws.slice(0,n).map(titleW).join(' '),variant=jl(g('variant'))||ws.slice(n).join(' ');
 const stockT=jc(g('stock')).toLowerCase(),stock=/^erw/.test(stockT)?'Erwartet':/^auf|bestand/.test(stockT)?'Auf Bestand':jl(g('stock'));
 const fuel=jl(g('fuel')),days=impNum(g('days')),km=impNum(g('km'));
 let deliv=impDate(jc(g('deliv')));if(!deliv&&days!=null&&stock!=='Erwartet')deliv=addD(T,-days);
 return{fin,brand,model,variant,color:jl(g('color')),plate:jl(g('plate')),km,ez:impDate(jc(g('ez'))),bj:(String(jc(g('bj'))||'').match(/(19[5-9]\d|20\d\d)/)||[])[1]||'',deliv,stock,fuel,
  ev:/elektro|electric|^bev/i.test(fuel),hyb:/hybr/i.test(fuel),loc:jl(g('loc')),spot:jl(g('spot'))}}
/* Was bei einem importierten Fahrzeug fehlt (verschwindet, sobald es ergänzt ist) */
function missingOf(v){if(!v||!v.imp)return[];const m=[];if(!v.brand||!v.model)m.push('Marke/Modell');if(!okDeliv(v.deliv))m.push('Eingangsdatum');if(!hasKm(v))m.push('Kilometerstand');if(!v.color)m.push('Farbe');return m}
const missTag=v=>{const m=missingOf(v);return m.length?`<span class="tag tag-miss" title="Fehlt: ${E(m.join(', '))}">fehlende Daten</span>`:''};

/* --- CSV --- */
function csvRows(txt){txt=txt.replace(/^﻿/,'');const first=txt.split(/\r?\n/)[0]||'',d=[';','\t',','].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
 const rows=[];let row=[],c='',q=false;for(let i=0;i<txt.length;i++){const ch=txt[i];
  if(q){if(ch==='"'){if(txt[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
  else if(ch==='"')q=true;else if(ch===d){row.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&txt[i+1]==='\n')i++;row.push(c);rows.push(row);row=[];c=''}else c+=ch}
 if(c||row.length){row.push(c);rows.push(row)}return rows}
/* --- Excel (.xlsx): ZIP mit Bordmitteln des Browsers entpacken, erstes Tabellenblatt lesen --- */
async function xlsxSheets(buf){const u=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder();let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
 if(e<0)throw new Error('Keine gültige Excel-Datei (.xlsx). Ältere .xls-Dateien bitte in Excel als .xlsx speichern.');
 const n=dv.getUint16(e+10,true),files={};let p=dv.getUint32(e+16,true);
 for(let i=0;i<n;i++){const fl=dv.getUint16(p+28,true),name=td.decode(u.subarray(p+46,p+46+fl));files[name]={m:dv.getUint16(p+10,true),cs:dv.getUint32(p+20,true),lo:dv.getUint32(p+42,true)};p+=46+fl+dv.getUint16(p+30,true)+dv.getUint16(p+32,true)}
 const read=async name=>{const f=files[name];if(!f)return null;const st=f.lo+30+dv.getUint16(f.lo+26,true)+dv.getUint16(f.lo+28,true),data=u.subarray(st,st+f.cs);
  if(f.m===0)return td.decode(data);if(!window.DecompressionStream)throw new Error('Dieser Browser kann Excel-Dateien nicht öffnen. Bitte als CSV speichern.');
  return td.decode(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())};
 const X=s=>new DOMParser().parseFromString(s,'application/xml'),tx=el=>[...el.getElementsByTagName('t')].map(t=>t.textContent).join('');
 const ssx=await read('xl/sharedStrings.xml'),ss=ssx?[...X(ssx).getElementsByTagName('si')].map(tx):[];
 /* alle sichtbaren Blätter in der Reihenfolge der Mappe */
 let list=[];try{const wb=X(await read('xl/workbook.xml')),rel=X(await read('xl/_rels/workbook.xml.rels')),rs={};
  [...rel.getElementsByTagName('Relationship')].forEach(r=>rs[r.getAttribute('Id')]=r.getAttribute('Target')||'');
  list=[...wb.getElementsByTagName('sheet')].filter(x=>!/hidden/i.test(x.getAttribute('state')||'')).map(x=>{const t=rs[x.getAttribute('r:id')]||'';return{name:x.getAttribute('name')||'',path:t.startsWith('/')?t.slice(1):'xl/'+t.replace(/^\.\//,'')}}).filter(x=>files[x.path])}catch(err){}
 if(!list.length)list=Object.keys(files).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/))).map(p=>({name:p,path:p}));
 if(!list.length)throw new Error('Kein Tabellenblatt gefunden.');
 const col=r=>{let c=0;for(const ch of r.replace(/\d+$/,''))c=c*26+ch.charCodeAt(0)-64;return c-1};
 const out=[];for(const sh of list){const sx=await read(sh.path);if(!sx)continue;
  out.push({name:sh.name,rows:[...X(sx).getElementsByTagName('row')].map(r=>{const a=[];for(const c of r.getElementsByTagName('c')){const t=c.getAttribute('t'),v=c.getElementsByTagName('v')[0];
   a[col(c.getAttribute('r')||'A1')]=t==='s'?(ss[+(v&&v.textContent)]||''):t==='inlineStr'?tx(c):(v?v.textContent:'')}return Array.from(a,x=>x==null?'':String(x))})})}
 return out}
/* --- PDF: Text mit Position lesen und Tabelle anhand der Spaltenüberschriften rekonstruieren --- */
async function pdfItems(buf){const lib=await import(PDFJS);lib.GlobalWorkerOptions.workerSrc=PDFJS_W;
 const doc=await lib.getDocument({data:new Uint8Array(buf)}).promise,pages=[];
 for(let i=1;i<=doc.numPages;i++){const pg=await doc.getPage(i),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
  pages.push({h:vp.height,items:tc.items.filter(it=>it.str&&it.str.trim()).map(it=>({s:it.str,x:it.transform[4],y:vp.height-it.transform[5]}))})}
 return pages}
function pdfTable(pages){const KEY=/fahrgest|^fin|^vin|modell|marke|kilomet|erstzul|kennzeichen|farbe/i;let cols=null;const recs=[];
 pages.forEach((pg,pi)=>{const its=pg.items.slice().sort((a,b)=>a.y-b.y||a.x-b.x),lines=[];
  for(const it of its){const l=lines[lines.length-1];if(l&&Math.abs(it.y-l.y)<2.5)l.its.push(it);else lines.push({y:it.y,its:[it]})}
  const gaps=lines.slice(1).map((l,i)=>l.y-lines[i].y).filter(g=>g>3).sort((a,b)=>a-b),sp=gaps[Math.floor(gaps.length*.3)]||9,blocks=[];let cur=null;
  lines.forEach((l,i)=>{if(!cur||l.y-lines[i-1].y>sp*1.45){cur=[];blocks.push(cur)}cur.push(l)});
  let start=0;const hi=blocks.findIndex(b=>b.flatMap(l=>l.its).filter(it=>KEY.test(it.s.trim())).length>=2);
  if(hi>=0){const top=blocks[hi][0].its.slice().sort((a,b)=>a.x-b.x);cols=top.map(it=>({x:it.x,name:''}));
   blocks[hi].forEach(l=>l.its.forEach(it=>{const c=colOf(cols,it.x);if(c>=0)cols[c].name+=it.s.trim()}));start=hi+1}
  else if(!cols)return;
  blocks.slice(start).forEach((b,bi)=>{const txt=b.flatMap(l=>l.its.map(i=>i.s)).join(' ');if(/page \d+ of \d+|seite \d+ (von|\/) \d+/i.test(txt)||b[0].y>pg.h-30)return;
   const cells=cols.map(()=>[]);b.forEach(l=>{const pl={};l.its.forEach(it=>{const c=colOf(cols,it.x);if(c>=0)(pl[c]=pl[c]||[]).push(it.s.trim())});Object.entries(pl).forEach(([c,a])=>cells[c].push(a.join(' ')))});
   /* Zeile über den Seitenumbruch: Rest ohne eigene Hauptdaten an die vorige Zeile anhängen */
   const filled=cells.filter(c=>c.length).length;
   if(pi>0&&bi===0&&recs.length&&filled<cols.length*.4){const p=recs[recs.length-1];cells.forEach((c,i)=>{if(c.length)p[i]=(p[i]?p[i]+'\n':'')+c.join('\n')})}
   else recs.push(cells.map(c=>c.join('\n')))})});
 if(!cols)return null;return{head:cols.map(c=>c.name),rows:recs}}
function colOf(cols,x){let c=-1;for(let i=0;i<cols.length;i++)if(x>=cols[i].x-2)c=i;return c}
/* ---------- Bisherige Maßnahmen aus der Liste ----------
   Erkannt werden drei Formen, auch gemischt über mehrere Tabellenblätter:
   · eine Zeile je Fahrzeug, Spalten je Maßnahme („Batterie geladen“, „Reifendruck“ …) mit Datum in der Zelle
   · eine Zeile je Maßnahme (FIN · Maßnahme · Datum · erledigt von · Messwert · Bemerkung), z. B. der Export der App
   · Fahrzeuge als Spalten (FIN oben, Maßnahmen darunter) oder ein Blatt je Fahrzeug */
const FINH=/fahrgestell|^fin|^vin|identifizierungsnummer/;
const vinN=t=>jc(t).toUpperCase().replace(/[OQ]/g,'0').replace(/I/g,'1');
const isVin=t=>{const x=vinN(t);return/^[A-HJ-NPR-Z0-9]{17}$/.test(x)&&/\d{3}/.test(x)&&/[A-Z]/.test(x)};
const HCAT=[['hv',/hv|hochvolt|traktionsbatt|antriebsbatt|ladezustand/],['b12',/12v|12volt|starterbatt|bordnetz|batter|akku|spannung|geladen|ladung|ctek|erhaltungsl/],
 ['reifen',/reifen|luftdruck|fülldruck|fuelldruck|druck/],['bremse',/brems/],['folie',/folie/],['reinigung',/wäsche|waesche|gewaschen|wasch|reinig|säuber|saeuber|schmutz|staub|saug|innenraum|aufbereit|polier|politur/]];
const catTxt=t=>{const k=hkey(t);if(!k)return'';const f=HCAT.find(([c,re])=>re.test(k));return f?f[0]:''};
const TTL={b12:'12V-Batterie prüfen / laden',hv:'HV-Batterie prüfen / laden',reifen:'Reifendruck kontrollieren',bremse:'Bremsen freibremsen',folie:'Folie applizieren',reinigung:'Fahrzeugschmutz entfernen (Säuberung)'};
const CHK=/^(x|✓|✔|☑|ja|j|ok|erledigt|gemacht|done|yes|wahr|true)$/i;
const ACTH=/^(maßnahme|massnahme|tätigkeit|taetigkeit|arbeit|leistung|kategorie|durchgeführtearbeit|durchgefuehrtearbeit)/;
const FREEH=/^(maßnahmen|massnahmen|pflege|wartung|historie|verlauf|protokoll|letzte|erledigtemaßnahmen)/;
const DATEH=[/^(erledigtam|durchgeführtam|durchgefuehrtam|erledigungsdatum|datumdererledigung|ausgeführtam)$/,/^(prüfdatum|pruefdatum|kontrolldatum|datum|am|wann)$/,/^(erledigt|durchgeführt|durchgefuehrt)$/];
/* Datumsangaben in einer Zelle: 03.05.2026 · 3.5.26 · 2026-05-03 · Excel-Datum; nur bis heute */
function datesIn(t){t=String(t==null?'':t).trim();if(!t)return[];const T=TD(),ok=d=>{const x=new Date(d+'T12:00:00');return!isNaN(x)&&x.toISOString().slice(0,10)===d&&d>='2000-01-01'&&d<=T};
 if(/^\d{5}(\.\d+)?$/.test(t)){const d=impDate(t);return d&&ok(d)?[d]:[]}
 const out=[];for(const m of t.matchAll(/(?<!\d)(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})(?!\d)|(?<!\d)(\d{4})-(\d{2})-(\d{2})/g)){
  const d=m[4]?`${m[4]}-${m[5]}-${m[6]}`:`${m[3].length===2?'20'+m[3]:m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;if(ok(d)&&!out.includes(d))out.push(d)}
 return out}
/* Messwert im Text: 12,6 V bzw. 68 % */
function valIn(t,c){if(!isMeas(c))return'';const x=String(t==null?'':t).replace(/\d{1,2}\.\s?\d{1,2}\.\s?(\d{4}|\d{2})|\d{4}-\d{2}-\d{2}/g,' ');let m;
 if(c==='b12')m=x.match(/(\d{1,2}[.,]\d{1,3})\s*v(?![a-zäöü])/i)||x.match(/(?<![\d.,])((?:1[0-5]|9)[.,]\d{1,2})(?![\d.,])/);else m=x.match(/(\d{1,3}(?:[.,]\d)?)\s*%/);
 if(!m)return'';const n=pnum(m[1]);return valOk(c,n)?String(n):''}
const valCell=(t,c)=>{if(!isMeas(c))return'';const n=pnum(String(t==null?'':t).replace(/[^\d.,-]/g,''));return n!=null&&valOk(c,n)?String(n):''};
/* Einträge aus einer Zelle (auch mehrere, getrennt durch Zeilenumbruch oder Strichpunkt) */
function entsFrom(t,fc,fd,o,acc){const out=[];
 for(const p of String(t==null?'':t).split(/\n|;|\|/).map(x=>x.trim()).filter(Boolean)){const ds=datesIn(p);let c=catTxt(p)||fc;
  if(!ds.length){if(fd&&c&&!/^(nein|n|-|–|0|false|falsch)$/i.test(p))ds.push(fd);else{if(fc&&(CHK.test(p)||valIn(p,fc)))acc.undated++;continue}}
  if(!c){if(o.sonst)c='sonst';else{acc.nocat+=ds.length;continue}}
  const tt=c==='sonst'?p.replace(/(\d{1,2}\.\s?\d{1,2}\.\s?(\d{4}|\d{2}))|(\d{4}-\d{2}-\d{2})/g,'').replace(/\s+/g,' ').trim().slice(0,80):'';
  ds.forEach(d=>out.push({fin:o.fin,cat:c,date:d,val:ds.length===1?valIn(p,c):'',who:o.who||'',note:o.note||'',title:o.title||tt||TTL[c]||'Maßnahme'}))}
 return out}
function accVeh(acc,x){if(!x||!x.fin)return;const o=acc.vehs.get(x.fin);if(!o){acc.vehs.set(x.fin,x);return}
 for(const k in x)if((o[k]===''||o[k]==null||o[k]===false)&&x[k]!==''&&x[k]!=null)o[k]=x[k]}
/* Tabelle mit Überschriftenzeile: Zeile je Fahrzeug oder Zeile je Maßnahme */
function tblParse(head,rows,acc,fixed){const H=head.map(hkey),T=TD(),fi=re=>H.findIndex(h=>h&&re.test(h));
 const finC=fixed?-1:H.findIndex(h=>FINH.test(h)),actC=H.map((h,i)=>ACTH.test(h)?i:-1).filter(i=>i>=0);
 let dateC=-1;for(const re of DATEH){dateC=fi(re);if(dateC>=0)break}
 const long=actC.length&&dateC>=0;
 const whoC=long?fi(/^(erledigtvon|durchgeführtvon|durchgefuehrtvon|mitarbeiter|von|wer|name|kürzel|kuerzel|techniker|bearbeiter|prüfer|pruefer)/):-1,valC=long?fi(/^(messwert|wert|spannung|ladezustand|volt|soc|messung)/):-1,
  noteC=long?fi(/^(bemerkung|notiz|kommentar|anmerkung|hinweis)/):-1,statC=long?fi(/^status/):-1,rmC=long?fi(/^entfernt/):-1,dueC=long?fi(/fällig|faellig|geplant/):-1;
 const skip=new Set(long?[...actC,dateC,whoC,valC,noteC,statC,rmC,dueC].filter(i=>i>=0):[]);
 /* Zeile je Fahrzeug: Spalten mit Maßnahme im Titel (oder Datum als Titel) */
 const meas=[],vals={},free=[];
 if(!long){const m0=impCols(head),vc=new Set(Object.values(m0));
  H.forEach((h,i)=>{if(!h||i===finC||vc.has(i))return;const c=catTxt(head[i]),hd=datesIn(head[i])[0]||'';
   if(c&&/wert|spannung|volt|ladezustand|soc|prozent|messung/.test(h)&&!rows.some(r=>datesIn(r[i]).length)){vals[c]=i;skip.add(i);return}
   if(c||hd){meas.push({i,c,hd});skip.add(i);return}
   if(ACTH.test(h)||FREEH.test(h)){free.push(i);skip.add(i)}})}
 const m=impCols(head.map((h,i)=>skip.has(i)?'':h));
 for(const r of rows){let fin=fixed;
  if(!fixed){const x=impRow(r,m,T);fin=x.fin;if(!fin)continue;accVeh(acc,x)}
  if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(fin))continue;
  if(long){if(rmC>=0&&/^(wahr|true|1|ja|x)$/i.test(String(r[rmC]||'').trim()))continue;
   const st=String(statC>=0?r[statC]||'':'').trim(),txt=actC.map(i=>r[i]||'').join(' ').trim(),ds=datesIn(r[dateC]);
   if(!txt)continue;if(!ds.length){if(/erledigt|done|ok|abgeschlossen/i.test(st)||CHK.test(String(r[dateC]||'').trim()))acc.undated++;continue}
   if(st&&!/erledigt|done|ok|ja|abgeschlossen|durchgeführt/i.test(st))continue;
   const c=catTxt(txt)||'sonst',ti=actC.map(i=>[H[i],String(r[i]||'').trim()]).filter(x=>x[1]),main=(ti.find(x=>!/^kategorie/.test(x[0]))||ti[0])[1];
   const val=valC>=0?valCell(r[valC],c):valIn(txt,c);
   ds.forEach(d=>acc.ents.push({fin,cat:c,date:d,val:ds.length===1?val:'',who:String(whoC>=0?r[whoC]||'':'').trim().slice(0,60),note:String(noteC>=0?r[noteC]||'':'').trim().slice(0,300),title:(c==='sonst'?main:(main.length>3&&catTxt(main)===c?main:TTL[c])).slice(0,80)}))}
  else{const got=[];meas.forEach(({i,c,hd})=>got.push(...entsFrom(r[i],c,hd,{fin},acc)));free.forEach(i=>got.push(...entsFrom(r[i],'','',{fin},acc)));
   for(const c in vals){const es=got.filter(e=>e.cat===c);if(es.length===1&&!es[0].val)es[0].val=valCell(r[vals[c]],c)}
   acc.ents.push(...got)}}}
/* Fahrzeuge als Spalten: Zeile vr enthält die FINs, Spalte lc die Beschriftungen */
function colParse(rows,vr,lc,acc){const W=Math.max(0,...rows.map(r=>r.length)),T=TD();
 for(let j=0;j<W;j++){if(j===lc||!isVin(rows[vr][j]))continue;const fin=vinN(rows[vr][j]),lab=i=>lc>=0?String(rows[i][lc]||''):'';
  const head=rows.map((r,i)=>i===vr?'FIN':lab(i)),col=rows.map(r=>r[j]||''),m=impCols(head.map(h=>catTxt(h)?'':h)),fr=new Set(Object.values(m));
  accVeh(acc,{...impRow(col,m,T),fin});
  rows.forEach((r,i)=>{if(i===vr||fr.has(i))return;const L=lab(i);acc.ents.push(...entsFrom(col[i],catTxt(L),datesIn(L)[0]||'',{fin},acc))})}}
const tblHead=r=>r.some(c=>ACTH.test(hkey(c)))&&r.some(c=>DATEH.some(re=>re.test(hkey(c))));
function sheetParse(rows0,acc){const rows=rows0.map(r=>Array.from(r||[],c=>c==null?'':String(c)));if(!rows.length)return;
 let hi=-1,ci=-1;for(let i=0;i<rows.length&&hi<0;i++){const k=rows[i].findIndex(c=>FINH.test(hkey(c)));if(k>=0){hi=i;ci=k}}
 const colMode=(vr,lc)=>{const n=rows[vr].filter(isVin).length,t=rows.findIndex((r,i)=>i>vr&&tblHead(r));
  if(n===1&&t>0){colParse(rows.slice(0,t),vr,lc,acc);tblParse(rows[t],rows.slice(t+1),acc,vinN(rows[vr].find(isVin)))}else colParse(rows,vr,lc,acc)};
 if(hi>=0){const right=rows[hi].slice(ci+1).filter(isVin).length,below=rows.slice(hi+1).filter(r=>isVin(r[ci])).length;
  if(right>below)return colMode(hi,ci);return tblParse(rows[hi],rows.slice(hi+1),acc)}
 /* ohne Überschrift „FIN“: Spalte voller FINs oder Zeile mit FINs */
 const byCol={};rows.forEach((r,i)=>r.forEach((c,j)=>{if(isVin(c))(byCol[j]=byCol[j]||[]).push(i)}));
 const best=Object.entries(byCol).sort((a,b)=>b[1].length-a[1].length)[0];
 if(best&&best[1].length>=2){const j=+best[0],h=Math.max(0,best[1][0]-1),head=best[1][0]>0?rows[h].slice():[];head[j]='FIN';return tblParse(head,rows.slice(best[1][0]),acc)}
 let vr=-1,vn=0;rows.forEach((r,i)=>{const n=r.filter(isVin).length;if(n>vn){vn=n;vr=i}});
 if(vr>=0){const f=rows[vr].findIndex(isVin);colMode(vr,f>0?0:-1)}}
/* Datei → {vehs:[…], ents:[…], undated, nocat} */
async function impParse(file){const name=file.name.toLowerCase(),buf=await file.arrayBuffer(),acc={vehs:new Map(),ents:[],undated:0,nocat:0};
 if(/\.pdf$/.test(name)||file.type==='application/pdf'){const pages=await pdfItems(buf),t=pdfTable(pages);
  if(!t||!t.rows.length){const all=pages.flatMap(p=>p.items.map(i=>i.s)).join(' ');[...new Set((all.toUpperCase().replace(/\s+/g,'').match(/[A-HJ-NPR-Z0-9]{17}/g)||[]))].forEach(f=>accVeh(acc,impRow([f],{fin:0},TD())))}
  else tblParse(t.head,t.rows,acc)}
 else if(/\.(xlsx|xlsm)$/.test(name)){for(const sh of await xlsxSheets(buf))sheetParse(sh.rows,acc)}
 else if(/\.(csv|txt)$/.test(name)){let x=new TextDecoder('utf-8').decode(buf);if(x.includes('�'))x=new TextDecoder('windows-1252').decode(buf);sheetParse(csvRows(x),acc)}
 else if(/\.xls$/.test(name))throw new Error('Alte Excel-Dateien (.xls) bitte in Excel als .xlsx oder CSV speichern.');
 else throw new Error('Bitte eine Excel- (.xlsx), CSV- oder PDF-Datei wählen.');
 if(!acc.vehs.size)throw new Error('In der Datei wurde keine Spalte „FIN“ bzw. „Fahrgestellnummer“ und keine gültige FIN gefunden.');
 /* doppelte Einträge (gleiches Fahrzeug, Bereich und Tag) nur einmal */
 const sn=new Set();acc.ents=acc.ents.filter(e=>{const k=e.fin+'|'+e.cat+'|'+e.date+'|'+(e.cat==='sonst'?e.title:'');if(sn.has(k))return false;sn.add(k);return true});
 return acc}
/* Ergebnis prüfen: neu / schon vorhanden / ungültig */
function impCheck(acc){const have=new Set(RAW.veh.map(v=>v.fin)),T=TD();
 return[...acc.vehs.values()].map(x=>{x.st=!/^[A-HJ-NPR-Z0-9]{17}$/.test(x.fin)?'bad':have.has(x.fin)?'have':'new';x.ents=acc.ents.filter(e=>e.fin===x.fin);
  if(x.st==='have'){const dn=new Set(RAW.tasks.filter(t=>t.fin===x.fin&&t.status==='Erledigt').map(t=>catOf(t)+'|'+t.done));x.ents=x.ents.filter(e=>!dn.has(e.cat+'|'+e.date))}
  x.miss=missingOf({...x,imp:1});return x})}

/* ---------- Vorgeschichte in den Pflegeplan übernehmen ----------
   ents: bisherige Maßnahmen; jede hakt den nächstgelegenen offenen Termin desselben Bereichs ab (bis 30 Tage vorgezogen),
   sonst wird sie als eigene, erledigte Maßnahme eingetragen.
   Vergangene Termine ohne Eintrag: catch = ablegen und je Bereich EIN Nachholtermin in 7 Tagen · skip = nur ablegen · over = überfällig lassen.
   Nachgeholt wird nur die Batterie (12V bzw. HV): Bremsen, Reifendruck und Säuberung sind ohnehin bald wieder regulär dran.
   Termine vor dem letzten belegten Eintrag eines Bereichs gelten immer als erledigt vor der Übernahme. */
const PASTM=[['catch','Ablegen und zum Start eine Batterieprüfung in den nächsten 7 Tagen einplanen (empfohlen)'],['skip','Nur ablegen – der Pflegeplan läuft ab heute regulär weiter'],['over','Als überfällig anzeigen']];
function pastShow(){const w=$('vpw'),d=$('vd');if(w&&d)w.hidden=!(okDeliv(d.value)&&d.value<=addD(TD(),-14))}
async function applyHistory(v,ents,mode,src){const T=TD(),now=new Date().toISOString(),fin=v.fin,ops=[],res={done:0,extra:0,old:0,catch:0},mine=RAW.tasks.filter(t=>t.fin===fin);
 const cand=new Map();planFor(v).filter(x=>x.due>=(v.pvAt||'')).forEach(x=>cand.set(fin+'_'+x.k,{id:fin+'_'+x.k,cat:x.cat,due:x.due,title:x.t}));
 mine.forEach(t=>{if(t.status==='Erledigt'||(t.removed&&t.removedBy!=='Übernahme')){cand.delete(t._id);return}cand.set(t._id,{id:t._id,cat:catOf(t),due:t.due,title:t.title,manual:!!t.manual,rm:!!t.removed})});
 const dn=mine.filter(t=>t.status==='Erledigt'&&!t.removed&&t.done),seen=new Set(dn.map(t=>catOf(t)+'|'+t.done)),last={};
 dn.forEach(t=>{const c=catOf(t);if(!last[c]||t.done>last[c])last[c]=t.done});
 const es=ents.slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0).filter(e=>{const k=e.cat+'|'+e.date+(e.cat==='sonst'?'|'+e.title:'');if(seen.has(k))return false;seen.add(k);return true});
 es.forEach(e=>{if(!last[e.cat]||e.date>last[e.cat])last[e.cat]=e.date});
 const used=new Set();
 for(const e of es){let best=null;
  if(e.cat!=='sonst')for(const c of cand.values()){if(used.has(c.id)||c.cat!==e.cat||c.due>addD(e.date,30))continue;const d=Math.abs(new Date(c.due)-new Date(e.date));if(!best||d<best.d)best={c,d}}
  const data={status:'Erledigt',done:e.date,who:e.who||'',val:e.val||'',note:e.note||'',imp:src||'Liste'};
  if(best){used.add(best.c.id);res.done++;const id=best.c.id,up=best.c.rm?{...data,removed:false,removedAt:'',removedBy:''}:data;ops.push(()=>db.doc('tasks/'+id).update(up))}
  else{res.extra++;const k='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
   ops.push(()=>db.doc('tasks/'+fin+'_'+k).set({fin,k,cat:e.cat,title:e.title||TTL[e.cat]||'Maßnahme',when:'Vor der Übernahme durchgeführt',manual:true,due:e.date,...data,by:me(),created:now}))}}
 const miss={};
 for(const c of cand.values()){if(used.has(c.id)||c.due>=T||c.manual||c.rm)continue;const cov=last[c.cat]&&c.due<=addD(last[c.cat],30);
  if(!cov&&mode==='over')continue;res.old++;ops.push(()=>db.doc('tasks/'+c.id).update({removed:true,removedAt:now,removedBy:'Übernahme'}));
  if(!cov&&mode==='catch'&&((c.cat==='b12'&&!v.chg)||c.cat==='hv')&&(!miss[c.cat]||c.due>miss[c.cat].due))miss[c.cat]=c}
 for(const c of Object.values(miss)){if([...cand.values()].some(x=>!used.has(x.id)&&x.cat===c.cat&&x.due>=T&&x.due<=addD(T,14)))continue;
  res.catch++;const k='n'+c.cat;ops.push(()=>db.doc('tasks/'+fin+'_'+k).set({fin,k,cat:c.cat,title:c.title,when:'Nachholtermin nach der Übernahme',manual:true,catchup:true,due:addD(T,7),status:'Offen',done:'',who:'',val:'',note:'',by:me(),created:now}))}
 await pool(ops.map(f=>async()=>{try{await f()}catch(e){console.warn(e)}}),6);
 const p=[];if(res.done+res.extra)p.push(`${res.done+res.extra} bisherige ${res.done+res.extra===1?'Maßnahme':'Maßnahmen'} übernommen`);if(res.old)p.push(`${res.old} ${res.old===1?'Termin':'Termine'} vor der Übernahme abgelegt`);if(res.catch)p.push(`${res.catch} ${res.catch===1?'Nachholtermin':'Nachholtermine'} eingeplant`);
 if(p.length)log(fin,'Pflegeplan an die Vorgeschichte angepasst: '+p.join(', '));return res}
let impData=null;
function importModal(){if(demoFull())return;impData=null;
 modal(`<header><div style="flex:1"><h3>Fahrzeugliste importieren</h3><span class="muted">Excel (.xlsx), CSV oder PDF – z. B. die Fahrzeugliste aus dem Gebrauchtwagen-Portal</span></div><button class="x" onclick="closeM()" aria-label="Schließen">×</button></header>
 <div class="sb" id="impb"><label class="drop" id="impd"><input type="file" id="impf" accept=".xlsx,.xlsm,.csv,.txt,.pdf,application/pdf,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
  ${IC.up||IC.plus}<b>Datei auswählen</b><span class="muted">oder hierher ziehen</span></label>
  <p class="hint">Stehen in der Liste schon <b>bisherige Maßnahmen</b> (z. B. Spalten „Batterie geladen“, „Reifendruck“ mit Datum, eine Zeile je Maßnahme oder ein Blatt je Fahrzeug), werden sie als erledigt übernommen. Fahrzeuge, deren FIN schon in der App ist, werden nicht doppelt angelegt. Was in der Liste fehlt, bleibt leer und das Fahrzeug bekommt den roten Hinweis <span class="tag tag-miss">fehlende Daten</span>, bis es ergänzt ist. Eingangsdatum: aus „Eingang“ oder aus den Standtagen berechnet.</p>
  <p class="msg err" id="imperr"></p></div>
 <footer><button class="btn" onclick="closeM()">Abbrechen</button><button class="btn p" id="impsv" disabled onclick="impSave()">Fahrzeuge anlegen</button></footer>`);$('mb').classList.add('wide');
 const f=$('impf'),d=$('impd');f.onchange=()=>f.files[0]&&impLoad(f.files[0]);
 d.addEventListener('dragover',e=>{e.preventDefault();d.classList.add('on')});d.addEventListener('dragleave',()=>d.classList.remove('on'));
 d.addEventListener('drop',e=>{e.preventDefault();d.classList.remove('on');const x=e.dataTransfer.files[0];if(x)impLoad(x)})}
async function impLoad(file){const err=$('imperr');err.textContent='';$('impd').classList.add('busy');$('impd').querySelector('b').textContent='Wird gelesen …';
 try{const t=await impParse(file),rs=impCheck(t);impData={file:file.name,rs,acc:t};impShow()}
 catch(e){console.error(e);err.textContent=e&&e.message&&!/import|fetch|module/i.test(e.message)?e.message:'Die Datei konnte nicht gelesen werden'+(/pdf/i.test(file.name)?' (für PDF ist eine Internetverbindung nötig).':'.');
  $('impd').classList.remove('busy');$('impd').querySelector('b').textContent='Datei auswählen'}}
function impShow(){const{rs,file,acc}=impData,nw=rs.filter(r=>r.st==='new'),hv=rs.filter(r=>r.st==='have'),hve=hv.filter(r=>r.ents.length),bad=rs.filter(r=>r.st==='bad').length;
 const en=rs.filter(r=>r.st!=='bad').flatMap(r=>r.ents),bc={};en.forEach(e=>bc[e.cat]=(bc[e.cat]||0)+1);
 const lab={have:'schon vorhanden',bad:'keine gültige FIN'};
 $('impb').innerHTML=`<p style="margin:0 0 8px"><b>${E(file)}</b>: ${rs.length} ${rs.length===1?'Fahrzeug':'Fahrzeuge'} · <b>${nw.length} neu</b>${hv.length?` · ${hv.length} schon vorhanden`:''}${bad?` · ${bad} ohne gültige FIN`:''}</p>
 ${en.length?`<div class="imp-hist"><b>${en.length} bisherige ${en.length===1?'Maßnahme':'Maßnahmen'} erkannt</b> – werden mit Datum als erledigt übernommen:<br><span class="muted">${Object.entries(bc).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`${E(CAT[c]||c)} ${n}`).join(' · ')}</span>${acc.undated?`<br><span class="muted">${acc.undated} ${acc.undated===1?'Eintrag':'Einträge'} ohne Datum (z. B. nur „x“) ${acc.undated===1?'wird':'werden'} nicht übernommen.</span>`:''}${hve.length?`<br><span class="muted">Bei ${hve.length} schon vorhandenen ${hve.length===1?'Fahrzeug':'Fahrzeugen'} werden nur die Maßnahmen ergänzt.</span>`:''}</div>`
  :`<div class="imp-hist"><b>In der Liste sind keine bisherigen Maßnahmen eingetragen.</b><br><span class="muted">Damit Fahrzeuge, die schon länger stehen, nicht mit vielen überfälligen Terminen starten, wähle unten, was mit den Terminen vor heute passiert.</span></div>`}
 <label class="chk"><input type="checkbox" id="impu" ${S.cfg.usedDef||rs.some(r=>r.ez)?'checked':''}> Als <b>Gebrauchtwagen</b> anlegen (sonst Neuwagen)</label>
 <label class="f" style="max-width:320px">Standort für die neuen Fahrzeuge<select id="imps">${SITES().map(x=>`<option ${(S.site!=='*'?S.site:SITES()[0])===x?'selected':''}>${E(x)}</option>`).join('')}</select></label>
 <fieldset class="imp-past"><legend>Pflegetermine vor heute${en.length?', die nicht in der Liste stehen':''}</legend>
  ${PASTM.map(([k,l],i)=>`<label class="chk"><input type="radio" name="impm" value="${k}" ${i?'':'checked'}><span>${l.replace(/ \(empfohlen\)$/,' <span class="pill s-ok" style="font-size:11px">empfohlen</span>')}</span></label>`).join('')}
  <span class="hint">Abgelegte Termine stehen im Pflegeplan des Fahrzeugs unter „Gelöscht“ mit dem Hinweis „vor Übernahme“ und lassen sich wiederherstellen.</span></fieldset>
 <div class="scroll imp-t"><table class="tbl"><tr><th><input type="checkbox" id="impall" checked aria-label="Alle"></th><th>Fahrzeug</th><th>FIN</th><th>Eingang · km</th></tr>
 ${rs.map((r,i)=>{const sel=r.st==='new'||(r.st==='have'&&r.ents.length),ne=r.ents.length;return`<tr class="${sel?'':'off'}"><td>${sel?`<input type="checkbox" class="impc" data-i="${i}" checked>`:''}</td><td><b>${E([r.brand,r.model].filter(Boolean).join(' '))||(r.st==='have'?E(vname(veh(r.fin))):'–')}${r.st==='have'?vrole(veh(r.fin)):''}</b> <span class="muted">${E(r.variant||'')}${r.stock?` · ${E(r.stock)}`:''}</span><br>
  ${r.st==='have'?`<span class="muted">${lab.have}${ne?` · nur Maßnahmen ergänzen`:''}</span>`:r.st!=='new'?`<span class="muted">${lab[r.st]}</span>`:r.miss.length?`<span class="tag tag-miss">fehlt: ${E(r.miss.join(', '))}</span>`:'<span class="pill s-ok">vollständig</span>'}
  ${ne&&r.st!=='bad'?` <span class="pill s-gr" title="${E(r.ents.slice().sort((a,b)=>a.date<b.date?-1:1).map(e=>fmt(e.date)+' '+(CAT[e.cat]||'')+(e.val?' '+valTxt(e.cat,e.val):'')).join('\n'))}">${ne} ${ne===1?'Maßnahme':'Maßnahmen'}</span>`:''}</td>
  <td class="mono">${E(r.fin)||'–'}</td><td style="white-space:nowrap">${r.deliv?fmt(r.deliv):'–'}<br><span class="muted">${r.km!=null&&r.km!==''?kmFmt(r.km)+' km':'–'}</span></td></tr>`}).join('')}</table></div>
 <p class="msg err" id="imperr"></p>`;
 const upd=()=>{const c=[...document.querySelectorAll('.impc:checked')].map(x=>rs[+x.dataset.i]),n=c.filter(r=>r.st==='new').length,h=c.length-n;$('impsv').disabled=!c.length;
  $('impsv').textContent=!c.length?'Nichts ausgewählt':[n?`${n} ${n===1?'Fahrzeug':'Fahrzeuge'} anlegen`:'',h?`Maßnahmen bei ${h} ${h===1?'Fahrzeug':'Fahrzeugen'} ergänzen`:''].filter(Boolean).join(' · ')};
 document.querySelectorAll('.impc').forEach(c=>c.onchange=upd);$('impall').onchange=e=>{document.querySelectorAll('.impc').forEach(c=>c.checked=e.target.checked);upd()};upd()}
async function impSave(){if(!impData)return;const all=[...document.querySelectorAll('.impc:checked')].map(c=>impData.rs[+c.dataset.i]);
 const sel=all.filter(r=>r.st==='new'&&!RAW.veh.some(v=>v.fin===r.fin)),add=all.filter(r=>r.st==='have'&&r.ents.length);
 if(DEMO&&RAW.veh.length+sel.length>1)return $('imperr').textContent='In der Demo-Version kann nur 1 Fahrzeug angelegt werden – bitte nur ein Fahrzeug auswählen oder anmelden/registrieren.';
 const used=$('impu').checked,mode=(document.querySelector('input[name="impm"]:checked')||{}).value||'catch',site=$('imps').value,T=TD();
 if(!sel.length&&!add.length)return;if(sel.length>vFree()){const f=vFree();$('imperr').innerHTML=(f?`Dein Abo erlaubt noch <b>${f}</b> ${f===1?'Fahrzeug':'Fahrzeuge'} – du hast ${sel.length} neue ausgewählt. Bitte höchstens ${f} auswählen`:`Dein Limit von ${vLimit()} Fahrzeugen ist erreicht`)+` oder <a href="#" onclick="event.preventDefault();limitModal()">ein Upgrade anfragen</a>.`;return}
 const b=$('impsv');b.disabled=true;let done=0,fail=0,step=0;const sum={done:0,extra:0,old:0,catch:0},tot=sel.length+add.length,src=impData.file.slice(0,80);
 const ac=r=>{for(const k in sum)sum[k]+=r[k]||0};
 const docs=sel.map(r=>({v:{fin:r.fin,brand:r.brand,model:modelCanon(brandCanon(r.brand),r.model),variant:r.variant,body:'',color:r.color,colorHex:'',loc:r.loc,spot:r.spot,plate:r.plate,nr:'',km:r.km==null?'':r.km,kmAt:r.km==null?'':T,
  deliv:r.deliv,ez:r.ez,bj:r.bj||'',fuel:r.fuel,solar:false,hyb:r.hyb&&!r.ev,ev:r.ev,used,role:'',chg:false,chgOn:'',chgIv:[],pv:2,archived:false,site,photo:'',photoL:0,imp:{at:T,file:impData.file,stock:r.stock||''}},ents:r.ents}));
 await pool(docs.map(({v,ents})=>async()=>{try{await db.doc('vehicles/'+v.fin).set(v);log(v.fin,`Fahrzeug importiert aus „${impData.file}“`);if(v.deliv)await sync(v);
   if(ents.length||(v.deliv&&mode!=='over'))ac(await applyHistory(v,ents,mode,src));done++}catch(e){console.error(e);fail++}
  b.textContent=`Übernehmen … ${++step} / ${tot}`}),4);
 await pool(add.map(r=>async()=>{const v=RAW.veh.find(x=>x.fin===r.fin);try{if(v)ac(await applyHistory(v,r.ents,'over',src))}catch(e){console.error(e);fail++}b.textContent=`Übernehmen … ${++step} / ${tot}`}),4);
 if(!done&&!add.length)return $('imperr').textContent='Speichern nicht möglich: keine Schreibrechte.';
 const nm=sum.done+sum.extra;
 log('',`Fahrzeugliste importiert aus „${impData.file}“: ${done} ${done===1?'Fahrzeug':'Fahrzeuge'}${nm?`, ${nm} bisherige Maßnahmen`:''}${sum.old?`, ${sum.old} Termine vor der Übernahme abgelegt`:''}${sum.catch?`, ${sum.catch} Nachholtermine`:''}`);$('mod').hidden=true;$('mb').innerHTML='';
 const miss=docs.filter(d=>missingOf(d.v).length).length;S.view='veh_l';S.fl=miss?'miss':'';render();
 toast([done?`${done} ${done===1?'Fahrzeug':'Fahrzeuge'} angelegt`:'',nm?`${nm} ${nm===1?'Maßnahme':'Maßnahmen'} übernommen`:'',sum.catch?`${sum.catch} ${sum.catch===1?'Nachholtermin':'Nachholtermine'} in den nächsten 7 Tagen`:'',miss?`${miss} mit fehlenden Daten`:'',fail?`${fail} fehlgeschlagen`:''].filter(Boolean).join(' · ')+'.')}
