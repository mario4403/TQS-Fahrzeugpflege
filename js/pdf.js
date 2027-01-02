/* pdf.js – Pflegeprotokoll als PDF (eigener PDF-Erzeuger) */
/* ---------- PDF-Protokoll (eigener PDF-Erzeuger, ohne externe Bibliothek) ---------- */
const PDFW={r:[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],b:[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};
const WIN={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159};
/* Die eingebaute PDF-Schrift kennt nur westeuropäische Zeichen. Andere lateinische Buchstaben verlieren ihr Häkchen (Đurić → Duric),
   Emoji fallen weg, fremde Schriften (z. B. Arabisch) bleiben als Fragezeichen erkennbar. */
const PDF_L={đ:'d',Đ:'D',ł:'l',Ł:'L',ı:'i',ħ:'h',Ħ:'H',ŧ:'t',Ŧ:'T',ŋ:'n',Ŋ:'N',ẞ:'SS','−':'-','‑':'-','‐':'-','″':'"','′':"'"};
function winBytes(s){s=String(s==null?'':s).normalize('NFC').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/→/g,'->').replace(/[\u202f\u2009]/g,' ')
  .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200b-\u200f\ufe0e\ufe0f\u20e3]/gu,c=>c==='©'||c==='®'||c==='™'?c:'');
 const o=[],an=c=>c>=32&&c<127?c:c>=160&&c<=255?c:WIN[c]||0;
 for(const ch of s){const b=an(ch.codePointAt(0));if(b){o.push(b);continue}
  for(const x of(PDF_L[ch]||ch.normalize('NFD').replace(/\p{M}/gu,'')||'?'))o.push(an(x.codePointAt(0))||63)}return o}
const pw=(s,sz,b)=>winBytes(s).reduce((a,c)=>a+(PDFW[b?'b':'r'][c-32]||556),0)*sz/1000;
function PDFDoc(W,H){const pages=[],imgs=[];let cur=null;
 const n=v=>String(Math.round(v*100)/100);
 const esc=b=>b.map(c=>c===40||c===41||c===92?'\\'+String.fromCharCode(c):String.fromCharCode(c)).join('');
 const col=h=>{h=h.replace('#','');return[0,2,4].map(i=>(parseInt(h.substr(i,2),16)/255).toFixed(3)).join(' ')};
 const api={
  page(){cur=[];pages.push(cur)},
  goto(i){cur=pages[i]},
  get count(){return pages.length},
  fit(s,w,sz,b){s=String(s==null?'':s);if(pw(s,sz,b)<=w)return s;while(s.length&&pw(s+'…',sz,b)>w)s=s.replace(/.$/su,'');return s+'…'},
  wrap(s,w,sz,b,max){const ws=String(s||'').split(/\s+/).filter(Boolean),ls=[];let l='';
   for(const wd of ws){const t=l?l+' '+wd:wd;if(pw(t,sz,b)<=w)l=t;else{if(l)ls.push(l);l=pw(wd,sz,b)>w?api.fit(wd,w,sz,b):wd}}
   if(l)ls.push(l);if(max&&ls.length>max){ls.length=max;ls[max-1]=api.fit(ls[max-1]+' …',w,sz,b)}return ls.length?ls:['']},
  text(x,y,s,o={}){const sz=o.size||9;const str=o.maxW?api.fit(s,o.maxW,sz,o.bold):String(s==null?'':s),w=pw(str,sz,o.bold);
   const xx=o.align==='right'?x-w:o.align==='center'?x-w/2:x;
   cur.push(`BT /${o.bold?'F2':'F1'} ${n(sz)} Tf ${col(o.color||'#14202b')} rg ${n(xx)} ${n(H-y)} Td (${esc(winBytes(str))}) Tj ET`);return w},
  /* JPEG-Bild (Bytes als Uint8Array) einbetten */
  img(x,y,w,h,jpg,iw,ih){imgs.push({jpg,iw,ih});cur.push(`q ${n(w)} 0 0 ${n(h)} ${n(x)} ${n(H-y-h)} cm /Im${imgs.length} Do Q`)},
  rect(x,y,w,h,fill,stroke,lw){cur.push(`${fill?col(fill)+' rg ':''}${stroke?col(stroke)+' RG '+n(lw||.5)+' w ':''}${n(x)} ${n(H-y-h)} ${n(w)} ${n(h)} re ${fill&&stroke?'B':fill?'f':'S'}`)},
  line(pts,color,lw,dash){cur.push(`${col(color||'#000000')} RG ${n(lw||.5)} w ${dash?'['+dash.join(' ')+'] 0 d ':''}${pts.map((p,i)=>`${n(p[0])} ${n(H-p[1])} ${i?'l':'m'}`).join(' ')} S [] 0 d`)},
  dot(x,y,r,fill){const k=.5523*r,Y=H-y;cur.push(`${col(fill)} rg ${n(x+r)} ${n(Y)} m ${n(x+r)} ${n(Y+k)} ${n(x+k)} ${n(Y+r)} ${n(x)} ${n(Y+r)} c ${n(x-k)} ${n(Y+r)} ${n(x-r)} ${n(Y+k)} ${n(x-r)} ${n(Y)} c ${n(x-r)} ${n(Y-k)} ${n(x-k)} ${n(Y-r)} ${n(x)} ${n(Y-r)} c ${n(x+k)} ${n(Y-r)} ${n(x+r)} ${n(Y-k)} ${n(x+r)} ${n(Y)} c f`)},
  bytes(title){const objs=[],add=s=>{objs.push(s);return objs.length};
   const cat=add(''),pg=add(''),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
   const xo=imgs.map(im=>{let b='';for(let i=0;i<im.jpg.length;i+=8192)b+=String.fromCharCode.apply(null,im.jpg.subarray(i,i+8192));
    return add(`<< /Type /XObject /Subtype /Image /Width ${im.iw} /Height ${im.ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpg.length} >>\nstream\n${b}\nendstream`)}),
    xres=xo.length?` /XObject << ${xo.map((o,i)=>`/Im${i+1} ${o} 0 R`).join(' ')} >>`:'';
   const info=add(`<< /Title (${esc(winBytes(title||''))}) /Producer (Fahrzeugpflege) >>`),kids=[];
   for(const p of pages){const s=p.join('\n'),c=add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pg} 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >>${xres} >> /Contents ${c} 0 R >>`))}
   objs[cat-1]=`<< /Type /Catalog /Pages ${pg} 0 R >>`;objs[pg-1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${kids.length} >>`;
   let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const offs=[];objs.forEach((o,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
   const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xr}\n%%EOF`;
   const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return u}};
 return api}
function pdfChart(doc,x,y,w,h,[title,rs,o],C){
 doc.rect(x,y,w,h,'#ffffff',C.bd,.6);doc.text(x+10,y+16,title,{size:9.5,bold:true});{const tx=x+18+pw(title,9.5,true);doc.line([[tx,y+13],[tx+16,y+13]],C.ba,.8,[3,2]);doc.text(tx+20,y+15.5,`${o.gl||'Ladegrenze'} ${nf(o.thr,o.td??(o.d===2?1:0))} ${o.u}`,{size:7,color:C.ba})}
 const per=o.chg||[],cur=per.find(p=>p.open);
 if(cur)doc.text(x+w-10,y+16,`am Ladegerät seit ${fmt(cur.a)} (${nf(CHG_V,2)} V)`,{size:8,bold:true,color:C.ok,align:'right'});
 else if(rs.length){const l=rs[rs.length-1];doc.text(x+w-10,y+16,`zuletzt ${nf(l.v,o.d)} ${o.u} (${fmt(l.d)})`,{size:8,bold:true,color:low(l)?C.ba:C.ok,align:'right'})}
 const px=x+40,py=y+28,pW=w-54,pH=h-56;
 if(!rs.length&&!per.length){doc.text(x+w/2,y+h/2+4,'Noch keine Messwerte erfasst.',{size:9,color:C.mu,align:'center'});return}
 const A=chgMerge(rs,per),vs=A.map(r=>r.v),lo=Math.floor(Math.min(o.min,...vs)/o.step)*o.step,hi=Math.ceil(Math.max(o.max,...vs)/o.step)*o.step;
 const Y=v=>py+pH-(v-lo)/(hi-lo||1)*pH;
 for(let v=lo;v<=hi+1e-9;v+=o.step){doc.line([[px,Y(v)],[px+pW,Y(v)]],'#e6ebf0',.4);doc.text(px-5,Y(v)+2.5,nf(v,o.step<1?1:0),{size:6.5,color:C.mu,align:'right'})}
 const tm=d=>new Date(d+'T12:00:00').getTime(),am=A.map(r=>tm(r.d)),t0=Math.min(...am),t1=Math.max(...am),ms=rs.map(r=>tm(r.d));
 const X=t=>t1===t0?px+pW/2:px+8+(t-t0)/(t1-t0)*(pW-16);
 doc.line([[px,Y(o.thr)],[px+pW,Y(o.thr)]],C.ba,.8,[3,2]);
 if(A.length>1)doc.line(A.map(r=>[X(tm(r.d)),Y(r.v)]),C.ac,1.4);
 /* Zeiträume am Ladegerät: kräftige grüne Linie bei 12,76 V mit Beschriftung */
 per.forEach(p=>{const a=X(tm(p.a)),b=X(tm(p.b)),yy=Y(CHG_V);doc.line([[a,yy],[b,yy]],C.ok,3);doc.dot(a,yy,2.2,C.ok);if(!p.open)doc.dot(b,yy,2.2,C.ok);
  const lb=`am Ladegerät ${nf(CHG_V,2)} V${p.open?' (bis heute)':''}`;doc.text(Math.max(px+4,Math.min((a+b)/2,px+pW-60)),yy-6,lb,{size:6.5,bold:true,color:C.ok,align:'center'});
  doc.text(a,py+pH+12,fmt(p.a).slice(0,6)+fmt(p.a).slice(8),{size:6.5,color:C.ok,align:'center'});if(b-a>40)doc.text(b,py+pH+12,p.open?'heute':fmt(p.b).slice(0,6)+fmt(p.b).slice(8),{size:6.5,color:C.ok,align:'center'})});
 const lbl=rs.length<=14;let lastX=-99;
 rs.forEach((r,i)=>{const cx=X(ms[i]),cy=Y(r.v);doc.dot(cx,cy,2.6,low(r)?C.ba:C.ok);
  if(lbl)doc.text(cx,cy-5,nf(r.v,o.d),{size:6.5,color:C.tx,align:'center'});
  if(cx-lastX>=44||i===rs.length-1&&cx-lastX>=30){doc.text(cx,py+pH+12,fmt(r.d).slice(0,6)+fmt(r.d).slice(8),{size:6.5,color:C.mu,align:'center'});lastX=cx}});
 doc.line([[px,py],[px,py+pH],[px+pW,py+pH]],'#9aa6b2',.6)}
/* Fahrzeugfoto fürs PDF: große Version, falls vorhanden, sonst das kleine; immer als JPEG */
async function pdfPhoto(v,maxW,q){if(!okPhoto(v.photo))return null;let src=v.photo;
 if(v.photoL){try{let d=PHL[v.fin];if(!d){const s=await Promise.race([db.doc('photos/'+v.fin).get(),new Promise((_,no)=>setTimeout(no,4000))]);d=s.exists&&s.data().data;if(okPhotoL(d))PHL[v.fin]=d;else d=null}if(d)src=d}catch(e){}}
 const im=new Image();im.src=src;await im.decode();const w=Math.min(im.naturalWidth,maxW||1200),h=Math.round(w*im.naturalHeight/im.naturalWidth);
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);
 const b=atob(c.toDataURL('image/jpeg',q||.88).split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return{jpg:u,w,h}}
async function pdfProtokoll(fin){const v=veh(fin);if(!v.fin)return;
 let ph=null;try{ph=await pdfPhoto(v)}catch(e){console.warn('Foto fürs PDF',e)}
 try{const doc=PDFDoc(842,595);protoPages(doc,v,ph);
 const T=TD(),blob=new Blob([doc.bytes(`Pflegeprotokoll ${v.fin}`)],{type:'application/pdf'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=`Pflegeprotokoll_${v.fin}_${T}.pdf`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
 toast('PDF-Protokoll wird heruntergeladen.')
 }catch(e){console.error(e);toast('PDF konnte nicht erstellt werden.')}}
/* Protokollseiten eines Fahrzeugs an ein PDF anhängen (Einzel-PDF und Sammel-PDF im Export). Fußzeile zählt nur die eigenen Seiten. */
function protoPages(doc,v,ph){const fin=v.fin,P0=doc.count;
 {const T=TD(),W=842,H=595,M=36;
 const C={tx:'#14202b',mu:'#5b6877',bd:'#d6dde4',ac:'#0b6a96',hd:'#132029',ok:'#1b8a4c',ba:'#c42b2b',wa:'#9a6a00',z:'#f4f7fb',okb:'#e0f3e8',bab:'#fbe3e1',wab:'#fdf0cc',grb:'#e8ecf0'};
 const ts=S.tasks.filter(t=>t.fin===fin&&(t.due<=T||t.status==='Erledigt')).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:(a.done||'')<(b.done||'')?-1:1);
 const nDone=ts.filter(t=>t.status==='Erledigt').length,nLate=ts.filter(t=>t.status!=='Erledigt'&&t.due<T).length;
 /* Erhaltungsladung als eigene Zeilen in der Auflistung (zählen nicht als Maßnahme) */
 const wkP=Math.round((+S.cfg.wk||42)/7),dd=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
 const rows=[...ts];chgPeriods(v).forEach(p=>{rows.push({_chg:'a',due:p.a,done:p.a,title:'Erhaltungsladung: Ladegerät angesteckt',when:'12V-Batterie am Ladegerät',val:String(CHG_V),
   note:p.open?`läuft noch (Stand ${fmt(T)}, ${dd(p.a,T)} Tage) · Spannung konstant ${nf(CHG_V,2)} V · keine 12V-Ladetermine`:`bis ${fmt(p.b)} (${dd(p.a,p.b)} Tage) · Spannung konstant ${nf(CHG_V,2)} V · keine 12V-Ladetermine`});
  if(!p.open)rows.push({_chg:'b',due:p.b,done:p.b,title:'Erhaltungsladung beendet: Ladegerät abgesteckt',when:'12V-Batterie am Ladegerät',val:String(CHG_V),note:`Zeitraum ${fmt(p.a)} – ${fmt(p.b)} · danach 12V-Pflege alle ${wkP} Wochen`})});
 rows.sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:(a._chg==='b'?-1:b._chg==='b'?1:a._chg==='a'?1:b._chg==='a'?-1:0));
 let y=0;
 const head=()=>{doc.page();doc.rect(0,0,W,6,C.ac);y=M;
  doc.text(M,y+12,'Pflegeprotokoll · Fahrzeughistorie',{size:16,bold:true});
  doc.text(W-M,y+4,'TQS Fahrzeugpflege',{size:8,bold:true,color:C.ac,align:'right'});
  doc.text(W-M,y+15,`Stand ${fmt(T)}`,{size:8,color:C.mu,align:'right'});y+=24};
 head();
 doc.text(M,y+10,[`${v.brand||''} ${v.model||''}`.trim()+vroleT(v),v.variant].filter(Boolean).join(' · '),{size:12,bold:true,maxW:W-2*M});y+=18;
 const info=[['FIN',v.fin],['Eingang',fmt(v.deliv)],['Standort',siteOf(v)],['Stellplatz',place(v)||'–'],['Kennzeichen',v.plate||'–'],['Interne Nr.',v.nr||'–'],['Kilometerstand',kmTxt(v)],...(v.bj?[['Baujahr',v.bj]]:[]),...(v.ez?[['Erstzulassung',fmt(v.ez)]]:[]),['Antrieb',v.ev?'Elektro':v.hyb?'Hybrid':'Verbrenner'],['Fahrzeugart',artL(v)],['Verwendung',roleL(v)],...(v.used?[]:[['Übergabe',handTxt(v)]]),['Erhaltungsladung',chgTxt(v)],['Farbe',v.color||'–']];
 /* mit Foto: Bild links, Stammdaten rechts daneben in 3 Spalten; ohne Foto wie bisher 4 Spalten über die ganze Breite */
 const nc=ph?3:4,ih=Math.ceil(info.length/nc)*23+4,pwid=ph?Math.min(260,ih*ph.w/ph.h):0,ix=M+(ph?pwid+10:0),cw=(W-M-ix)/nc;
 if(ph){doc.rect(M,y,pwid,ih,C.z);const s=Math.min(pwid/ph.w,ih/ph.h),dw=ph.w*s,dh=ph.h*s;doc.img(M+(pwid-dw)/2,y+(ih-dh)/2,dw,dh,ph.jpg,ph.w,ph.h);doc.rect(M,y,pwid,ih,null,C.bd,.6)}
 doc.rect(ix,y,W-M-ix,ih,C.z);
 info.forEach((x,i)=>{const cx=ix+10+(i%nc)*cw,cy=y+4+Math.floor(i/nc)*23;doc.text(cx,cy+8,x[0].toUpperCase(),{size:6.5,bold:true,color:C.mu});doc.text(cx,cy+19,x[1],{size:9.5,maxW:cw-16})});y+=ih+12;
 doc.text(M,y+8,`${ts.length} Maßnahmen bis ${fmt(T)}  ·  ${nDone} erledigt  ·  ${ts.length-nDone} nicht erledigt${nLate?` (davon ${nLate} überfällig)`:''}`,{size:9,color:C.mu});
 /* Sollwerte rechts über der Tabelle */
 {const hvP=v.hyb||v.ev||S.tasks.some(t=>t.fin===fin&&catOf(t)==='hv'),sv=`12V-Batterie mind. ${nf(S.cfg.v12,1)} V${hvP?`  ·  HV-Batterie mind. ${nf(S.cfg.hv)} %`:''}  ·  Reifendruck mind. ${nf(MEAS.reifen.thr(v),1)} bar${moved(v)?` (${ROLES[v.role][0]})`:''}`,sw=pw(sv,8.5,false);
  doc.text(W-M,y+8,sv,{size:8.5,color:C.tx,align:'right'});doc.text(W-M-sw-6,y+8,'Sollwerte:',{size:8.5,bold:true,color:C.tx,align:'right'})}
 y+=16;
 const cols=[['Geplant',58],['Maßnahme',150],['Intervall / Herkunft',128],['Status',70],['Erledigt am',62],['Mitarbeiter:in',90],['Batterie',56],['Reifendruck',62],['Bemerkung',0]];
 cols[8][1]=W-2*M-cols.slice(0,8).reduce((a,c)=>a+c[1],0);
 const thead=()=>{doc.rect(M,y,W-2*M,18,C.hd);let x=M;cols.forEach(c=>{doc.text(x+5,y+12,c[0],{size:7.5,bold:true,color:'#ffffff'});x+=c[1]});y+=18};
 thead();
 if(!ts.length){doc.text(M+5,y+16,'Bis heute war noch keine Maßnahme fällig.',{size:9,color:C.mu});y+=26}
 rows.forEach((t,i)=>{const c=t._chg?'b12':catOf(t),dn=!!t._chg||t.status==='Erledigt',lt=!dn&&t.due<T;
  const sx=t._chg==='a'?['Am Ladegerät',C.ok,C.okb]:t._chg==='b'?['Abgesteckt',C.mu,C.grb]:dn?['Erledigt',C.ok,C.okb]:lt?['Überfällig',C.ba,C.bab]:t.status==='In Bearbeitung'?['In Bearbeitung',C.wa,C.wab]:['Offen',C.mu,C.grb];
  const mn=pnum(t.val),bv=t._chg?`${nf(CHG_V,2)} V konst.`:mn!=null&&(c==='b12'||c==='hv')?valTxt(c,mn):'–',tv=mn!=null&&c==='reifen'?valTxt(c,mn):'–',bl=lowV(c,mn,v);
  const tl=doc.wrap(t.title,cols[1][1]-10,8.5,true,2),wl=doc.wrap(t.when||'',cols[2][1]-10,7.5,false,2),nl=doc.wrap(t.note||'',cols[8][1]-10,7.5,false,4);
  const h=Math.max(20,10+Math.max(tl.length*10,wl.length*9,nl.length*9));
  if(y+h>H-M-44){head();thead()}
  if(i%2)doc.rect(M,y,W-2*M,h,C.z);
  let x=M;const ty=y+13;
  doc.text(x+5,ty,fmt(t.due),{size:8.5});x+=cols[0][1];
  tl.forEach((l,j)=>doc.text(x+5,ty+j*10,l,{size:8.5,bold:true}));x+=cols[1][1];
  wl.forEach((l,j)=>doc.text(x+5,ty+j*9,l,{size:7.5,color:C.mu}));x+=cols[2][1];
  doc.rect(x+5,y+4.5,pw(sx[0],7.5,true)+10,12,sx[2]);doc.text(x+10,y+13,sx[0],{size:7.5,bold:true,color:sx[1]});x+=cols[3][1];
  doc.text(x+5,ty,dn&&t.done?fmt(t.done):'–',{size:8.5,color:dn?C.tx:C.mu});x+=cols[4][1];
  doc.text(x+5,ty,t.who||'–',{size:8,maxW:cols[5][1]-10,color:t.who?C.tx:C.mu});x+=cols[5][1];
  doc.text(x+5,ty,bv,{size:8.5,bold:bl&&bv!=='–',color:bv==='–'?C.mu:bl?C.ba:C.tx});x+=cols[6][1];
  doc.text(x+5,ty,tv,{size:8.5,bold:bl&&tv!=='–',color:tv==='–'?C.mu:bl?C.ba:C.tx});x+=cols[7][1];
  nl.forEach((l,j)=>doc.text(x+5,ty+j*9,l,{size:7.5,color:C.mu}));
  doc.line([[M,y+h],[W-M,y+h]],C.bd,.4);y+=h});
 const rs=readings(fin).filter(r=>r.d<=T),r12=rs.filter(r=>r.cat==='b12'),rhv=rs.filter(r=>r.cat==='hv'),rti=rs.filter(r=>r.cat==='reifen'),hasHv=v.hyb||v.ev||rhv.length>0;
 const c12=['12V-Batterie · Spannung (Volt)',r12,{min:11.8,max:13.2,thr:S.cfg.v12,u:'V',d:2,step:.2,chg:chgPeriods(v)}],
  cHv=['HV-Batterie · Ladezustand (%)',rhv,{min:0,max:100,thr:S.cfg.hv,u:'%',d:0,step:20}],
  cTi=['Reifendruck (bar)',rti,{...tireAx(v),thr:MEAS.reifen.thr(v),u:'bar',d:1,td:1,step:.5,gl:'Untergrenze'}];
 /* Messwerte-Block bleibt immer zusammen auf einer Seite: oben 12V über die volle Breite, darunter Reifendruck (mit HV-Batterie: beide nebeneinander) */
 const bot=H-M-44,gap=12,need=h=>22+18+h*2+gap;let chH=Math.min(190,Math.floor((bot-y-22-18-gap)/2));
 if(chH<130){head();chH=Math.min(190,Math.floor((bot-y-18-gap)/2))}else y+=22;
 doc.text(M,y+10,'Messwerte',{size:12,bold:true});doc.text(M+pw('Messwerte',12,true)+10,y+10,'grün = in Ordnung, rot = unter dem Grenzwert',{size:7.5,color:C.mu});y+=18;
 const full=W-2*M,half=(full-16)/2;
 pdfChart(doc,M,y,full,chH,c12,C);y+=chH+gap;
 if(hasHv){pdfChart(doc,M,y,half,chH,cHv,C);pdfChart(doc,M+half+16,y,half,chH,cTi,C)}else pdfChart(doc,M,y,full,chH,cTi,C);
 const N=doc.count;for(let i=P0;i<N;i++){doc.goto(i);
  doc.text(M,H-16,`TQS Fahrzeugpflege · ${v.fin} · erstellt am ${fmt(T)} von ${me()}`,{size:7,color:C.mu});
  doc.text(W-M,H-16,`Seite ${i-P0+1} von ${N-P0}`,{size:7,color:C.mu,align:'right'});
  /* Unterschriftsfeld unten rechts auf jeder Seite */
  const sw=250,sh=30,sx=W-M-sw,sy=H-58;
  doc.rect(sx,sy,sw,sh,'#ffffff',C.bd,.7);doc.line([[sx+10,sy+19],[sx+sw-10,sy+19]],C.mu,.5);
  doc.text(sx+10,sy+27,'Datum, Unterschrift',{size:6.5,color:C.mu});doc.text(sx+sw-10,sy+27,'geprüft',{size:6.5,color:C.mu,align:'right'})}
 }}

