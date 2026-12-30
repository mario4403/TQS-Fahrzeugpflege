/* bewegung.js – Neu zeichnen ohne Neuaufbau und alle Bewegungen der App.
   Regeln: Bewegung zeigt, was sich geändert hat, und hält nie auf. Alles ist sofort bedienbar, jede Bewegung lässt sich mittendrin
   unterbrechen (die nächste beginnt dort, wo die letzte gerade steht), beim Tippen bewegt sich nichts.
   Bewegt werden nur Lage und Deckkraft (transform, opacity) – das übernimmt die Grafikkarte, auch wenn gerade gerechnet wird.
   „Bewegung reduzieren“ im Gerät schaltet alles ab. */
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const EZ={out:'cubic-bezier(.23,1,.32,1)',io:'cubic-bezier(.77,0,.175,1)',sheet:'cubic-bezier(.32,.72,0,1)'};
const mvOn=()=>!RM()&&!document.hidden&&!!Element.prototype.animate;

/* ---------- Neu zeichnen: nur ändern, was anders ist ----------
   Die Ansichten liefern HTML als Text. morph() vergleicht es mit dem, was schon da ist, und ändert nur die Unterschiede. Bilder laden nicht
   neu, der Fokus und die Rollposition bleiben, laufende Bewegungen laufen weiter. Danach ist der Inhalt genau so, als wäre er neu gebaut.
   Zusammengehörige Teile erkennt morph() an data-k (z. B. „t:…“ für eine Maßnahme) oder an der id.
   data-own: Dieses Element verwaltet ein Skript selbst, morph() rührt es nicht an. data-num: Zahl, die beim Ändern rollt.
   bg: Daten kamen im Hintergrund – was gerade jemand eintippt oder auswählt, bleibt stehen. */
const mTpl=document.createElement('template'),mKey=n=>n.nodeType===1?n.getAttribute('data-k')||n.id||'':'';
let mIdx=null,mNew=null,mBg=false,mSn=null,mNum=[];
function morph(el,html,o={}){mTpl.innerHTML=html;const c=mTpl.content;mBg=!!o.bg;mSn=o.sn||null;mNum=[];mIdx=new Map();mNew=new Set();
 el.querySelectorAll('[data-k],[id]').forEach(n=>mIdx.set(mKey(n),n));c.querySelectorAll('[data-k],[id]').forEach(n=>mNew.add(mKey(n)));
 try{mKids(el,c)}finally{mIdx=mNew=mSn=null;mTpl.innerHTML=''}
 const N=mNum;mNum=[];if(o.roll)N.forEach(x=>roll(...x))}
/* Umsetzen, ohne Fokus und laufende Bewegungen zu verlieren (wo der Browser es kann) */
const mPut=(a,n,o)=>{if(a.moveBefore&&n.isConnected&&a.isConnected)try{return a.moveBefore(n,o)}catch(e){}a.insertBefore(n,o)};
function mKids(a,b){let last=null,want=null;for(let n=b.firstElementChild;n;n=n.nextElementSibling){const k=mKey(n);if(k)(want=want||new Set()).add(k)}
 const cur=()=>{let o=last?last.nextSibling:a.firstChild;for(;o;){const k=o._gh?'':mKey(o);if(!o._gh&&!(k&&!(want&&want.has(k))))break;const x=o.nextSibling;if(!o._gh)mOut(o,a);o=x}return o};
 for(let n=b.firstChild,nx;n;n=nx){nx=n.nextSibling;const o=cur(),k=mKey(n);let h=null;
  if(k){h=mIdx.get(k)||null;if(h&&(h.tagName!==n.tagName||h._gh||h.contains(a)))h=null;if(h)mIdx.delete(k)}
  else if(n.nodeType!==1)h=o&&o.nodeType===n.nodeType?o:null;
  else{const c=n.getAttribute('class');for(let q=o,i=0;q&&i<10;q=q.nextSibling){if(q.nodeType!==1||q._gh)continue;i++;if(q.tagName!==n.tagName||mKey(q))continue;if(q.getAttribute('class')===c){h=q;break}if(!h&&q===o)h=q}}
  if(h){if(h!==o)mPut(a,h,o);mNode(h,n);last=h}else{a.insertBefore(n,o);last=n}}
 for(let o=last?last.nextSibling:a.firstChild,x;o;o=x){x=o.nextSibling;if(!o._gh)mOut(o,a)}}
/* Entfernen. Verschwindet etwas Sichtbares wirklich (und zieht nicht nur um), blendet es an seinem alten Platz aus */
function mOut(o,a){const k=mKey(o);if(mSn&&k&&!mNew.has(k)&&ghost(o,a))return;o.remove()}
const mForm=/^(INPUT|SELECT|TEXTAREA)$/,mTick=x=>x.type==='checkbox'||x.type==='radio';
const mVal=x=>x.tagName==='SELECT'?x.selectedIndex:mTick(x)?x.checked:x.value;
const mDef=x=>x.tagName==='SELECT'?Math.max(0,[...x.options].findIndex(o=>o.defaultSelected)):mTick(x)?x.defaultChecked:x.defaultValue;
function mCtl(x,y,keep){if(keep||x.type==='file')return;const v=mVal(y);if(x.indeterminate)x.indeterminate=false;if(mVal(x)!==v){if(x.tagName==='SELECT')x.selectedIndex=v;else if(mTick(x))x.checked=v;else x.value=v}}
function mNode(x,y){if(x.nodeType!==1){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue;return}
 if(x.hasAttribute('data-own')&&y.hasAttribute('data-own')||mBg&&x.matches('.dd.open'))return; /* offenes Menü nicht unter der Hand austauschen */
 if(x.isEqualNode(y)){if(mForm.test(x.tagName))mCtl(x,y,mBg);else if(x.firstElementChild){const q='input,select,textarea',l=x.querySelectorAll(q);if(l.length&&!mBg){const m=y.querySelectorAll(q);l.forEach((e,i)=>mCtl(e,m[i],0))}}return}
 const f=mForm.test(x.tagName),keep=f&&mBg&&mDef(x)===mDef(y);
 mAttr(x,y);
 if(y.hasAttribute('data-num')){const v=y.textContent,w=x._n===undefined?x.textContent:x._n;if(v!==w){x.textContent=v;x._n=v;mNum.push([x,w,v])}return}
 if(x.tagName!=='TEXTAREA')mKids(x,y);else if(x.defaultValue!==y.defaultValue)x.defaultValue=y.defaultValue;
 if(f)mCtl(x,y,keep)}
function mAttr(x,y){const a=y.attributes,b=x.attributes;
 for(let i=0;i<a.length;i++){const{name,value}=a[i];if(x.getAttribute(name)!==value)x.setAttribute(name,value)}
 if(b.length!==a.length)for(let i=b.length-1;i>=0;i--){const n=b[i].name;if(!y.hasAttribute(n)&&n!=='maxlength')x.removeAttribute(n)}}

/* ---------- Gleiten: Jeder sieht, wohin etwas gewandert ist ----------
   Vor dem Zeichnen die sichtbare Lage merken (snap), danach vergleichen und die Differenz ausgleiten lassen (flip). Weil die sichtbare Lage zählt,
   geht eine laufende Bewegung ohne Sprung in die nächste über. */
const MV=':scope>*,section,section>*,[data-k],.tl,.vfg,.tzs',mvRun=new Set();
function mvGo(e,kf,o){const a=e.animate(kf,o);mvRun.add(a);a.finished.then(()=>mvRun.delete(a),()=>mvRun.delete(a));return a}
const fadeIn=(e,ms,delay)=>e.animate([{opacity:0},{opacity:1}],{duration:ms,delay:delay||0,easing:'ease',fill:'backwards'});
function snap(m){const H=innerHeight,M=new Map();m.querySelectorAll(MV).forEach(e=>{if(e._gh)return;const r=e.getBoundingClientRect();if(!r.width||r.bottom<-H||r.top>2*H)return;const s={x:r.left,y:r.top,w:r.width,h:r.height};M.set(e,s);const k=e.getAttribute('data-k');if(k)M.set(k,s)});return M}
function flip(m,sn){[...mvRun].forEach(a=>a.cancel());const H=innerHeight,D=new Map(),go=[],neu=[];
 m.querySelectorAll(MV).forEach(e=>{if(e._gh)return;const r=e.getBoundingClientRect();if(!r.width||r.bottom<-H||r.top>2*H)return;const k=e.getAttribute('data-k'),s=sn.get(e)||(k&&sn.get(k)),vis=r.bottom>0&&r.top<H;
  if(!s){if(k&&vis&&!neu.some(n=>n.contains(e)))neu.push(e);return}
  const x=s.x-r.left,y=s.y-r.top;D.set(e,[x,y]);let p=e.parentNode;while(p&&p!==m&&!D.has(p))p=p.parentNode;const q=D.get(p)||[0,0],X=x-q[0],Y=y-q[1];
  if((Math.abs(X)>.5||Math.abs(Y)>.5)&&(vis||(s.y<H&&s.y+s.h>0))&&Math.abs(Y)<H*1.5)go.push([e,X,Y])});
 if(go.length>160)return;
 go.forEach(([e,x,y])=>mvGo(e,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:300,easing:EZ.out}));
 neu.forEach(e=>fadeIn(e,200,go.length?60:0))}
/* Was verschwindet, bleibt kurz an seinem Platz stehen und blendet aus, während der Rest schon nachrückt */
function ghost(e,par){const s=mSn.get(e),p=mSn.get(par);if(!s||!p||s.y+s.h<0||s.y>innerHeight||getComputedStyle(par).position==='static')return false;
 e._gh=1;e.inert=true;e.setAttribute('aria-hidden','true');e.setAttribute('data-gh','');[e,...e.querySelectorAll('[id],[data-k]')].forEach(n=>{n.removeAttribute('id');n.removeAttribute('data-k')});
 Object.assign(e.style,{position:'absolute',left:s.x-p.x-par.clientLeft+'px',top:s.y-p.y-par.clientTop+'px',width:s.w+'px',height:s.h+'px',margin:'0',boxSizing:'border-box',pointerEvents:'none',zIndex:'0'});
 e.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease',fill:'forwards'}).finished.catch(()=>{}).then(()=>e.remove());return true}

/* ---------- Zahlen rollen wie ein Zählwerk ---------- */
function roll(e,a,b){if(!mvOn()||!/\d/.test(a)||!/\d/.test(b)||b.length>6)return;const r=e.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;
 const up=(parseInt(b.replace(/\D/g,''))||0)>=(parseInt(a.replace(/\D/g,''))||0)?1:-1,off=a.length-b.length,A=[];e.textContent='';
 [...b].forEach((c,i)=>{const old=a[i+off]||'';if(old===c){e.append(c);return}const d=document.createElement('span'),n=document.createElement('span');d.className='rd';n.textContent=c;d.append(n);
  const T={duration:380,easing:EZ.out,delay:i*40,fill:'backwards'};A.push(n.animate([{transform:`translateY(${up*90}%)`,opacity:0},{transform:'none',opacity:1}],T));
  if(old){const o=document.createElement('span');o.className='rd-o';o.setAttribute('aria-hidden','true');o.textContent=old;d.append(o);A.push(o.animate([{transform:'none',opacity:1},{transform:`translateY(${-up*90}%)`,opacity:0}],{...T,fill:'both'}))}
  e.append(d)});
 const id=e._r=(e._r||0)+1;Promise.all(A.map(x=>x.finished)).catch(()=>{}).then(()=>{if(e._r===id)e.textContent=e._n===undefined?b:e._n})}

/* ---------- Markierung gleitet zur neuen Auswahl (Umschalter, Reiter, Menüleiste) ----------
   Die Markierung ist ::before des aktiven Knopfs. Beim Wechsel startet sie dort, wo sie gerade zu sehen ist. */
const SEG='.pf-seg,.th-seg,.tabs,.chips,.nl,#tabbar,.hztabs';
function segRect(b){const r=b.getBoundingClientRect(),t=getComputedStyle(b,'::before').transform;if(!t||t==='none')return{x:r.left,y:r.top,w:r.width,h:r.height};const m=new DOMMatrixReadOnly(t);return{x:r.left+m.e,y:r.top+m.f,w:r.width*m.a,h:r.height*m.d}}
function segSnap(){const M=new Map();document.querySelectorAll(SEG).forEach(g=>{const b=g.querySelector(':scope>.on');if(b)M.set(g,[b,segRect(b)])});return M}
function segPlay(M){M.forEach(([old,s],g)=>{if(!g.isConnected)return;const b=g.querySelector(':scope>.on');if(!b||b===old)return;const r=b.getBoundingClientRect();if(!r.width||!s.w)return;
 try{b.animate([{transform:`translate(${s.x-r.left}px,${s.y-r.top}px) scale(${s.w/r.width},${s.h/r.height})`},{transform:'none'}],{duration:240,easing:EZ.out,pseudoElement:'::before'})}catch(e){}})}

/* ---------- Seite zeichnen ----------
   Gleiche Seite: nur Änderungen, der Rest gleitet. Andere Seite: neu aufbauen und kurz einblenden; das Bild des Fahrzeugs wächst dabei
   von der Karte in die Akte und wieder zurück. o.still: Eingabe über die Tastatur, nichts bewegen. o.dir: 1 = tiefer hinein, -1 = zurück. */
let pgPv='',pgFin='',tapE=null,tapT=0;addEventListener('pointerdown',e=>{tapE=e.target;tapT=Date.now()},{passive:true,capture:true});
const rOf=e=>{if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight?r:null};
function pageDraw(html,pv,o={}){const m=$('main'),an=mvOn()&&!o.still;
 if(pv===pgPv){const sn=an?snap(m):null;morph(m,html,{bg:o.bg,sn,roll:an});if(sn)flip(m,sn);return false}
 const first=!pgPv,card=an&&S.view==='veh'&&Date.now()-tapT<1500&&tapE&&tapE.closest&&tapE.closest('[data-f]'),from=card&&card.dataset.f===S.sel?rOf(card.querySelector('.vk-w,.hp-car')):an&&pgFin&&S.view!=='veh'?rOf(m.querySelector('.vs-w')):null,fin=S.view==='veh'?S.sel:pgFin;
 [...mvRun].forEach(a=>a.cancel());const alt=pgPv.split('|');m.innerHTML=html;pgPv=pv;pgFin=S.view==='veh'?S.sel:'';
 /* Neue Seite beginnt oben, „Zurück“ führt an die alte Stelle. Beim Wechsel zwischen zwei Plätzen im Hofplan bleibt der Rollstand */
 if(o.scroll)o.scroll();else if(!first&&(alt[0]!==S.view||S.view==='veh'))scrollTo(0,0);if(an&&!o.nat){if(first)[...m.children].forEach(e=>fadeIn(e,180));else pageIn(m,o.dir!==undefined?o.dir:S.view==='veh'?1:0,from,fin)}return true}
function pageIn(m,dir,from,fin){const w=innerWidth<=760,X=w?dir*22:0,Y=X?0:6;
 const to=from&&(S.view==='veh'?m.querySelector('.vs-w'):[...m.querySelectorAll('[data-f]')].filter(e=>e.dataset.f===fin).map(e=>e.querySelector('.vk-w')).find(rOf)),r=rOf(to);
 [...m.children].forEach(e=>{if(e.matches('.selbar,.demobar,.devbar,.abobar'))return;
  if(r&&e.contains(to)){/* Der Bereich mit dem Bild steht still, nur das Bild wächst. Was sonst zu sehen ist, blendet ein. */
   for(let q=to;q.parentNode!==m;q=q.parentNode)[...q.parentNode.children].forEach(s=>{if(s!==q&&rOf(s))fadeIn(s,220)});return}
  fadeIn(e,180);mvGo(e,[{transform:`translate(${X}px,${Y}px)`},{transform:'none'}],{duration:220,easing:EZ.out})});
 if(r){const k=from.width/r.width;to.style.zIndex='6';mvGo(to,[{transform:`translate(${from.left-r.left}px,${from.top-r.top}px) scale(${k})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:340,easing:EZ.sheet}).finished.catch(()=>{}).then(()=>{to.style.zIndex=''})}}
