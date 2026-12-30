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
/* Ein einzelnes Element (samt seinen Attributen) auf neuen Stand bringen */
function morphEl(e,html,o={}){mTpl.innerHTML=html;const y=mTpl.content.firstElementChild;mBg=!!o.bg;mSn=null;mNum=[];mIdx=new Map();mNew=new Set();try{if(y)mNode(e,y)}finally{mIdx=mNew=null;mTpl.innerHTML=''}const N=mNum;mNum=[];if(o.roll)N.forEach(x=>roll(...x))}
/* Umsetzen, ohne Fokus und laufende Bewegungen zu verlieren (wo der Browser es kann) */
const mPut=(a,n,o)=>{if(a.moveBefore&&n.isConnected&&a.isConnected)try{return a.moveBefore(n,o)}catch(e){}a.insertBefore(n,o)};
/* Ohne Kennung zählt die Klasse, aber ohne Zustände: Der gewählte Knopf eines Umschalters bleibt derselbe Knopf, auch wenn er es nicht mehr ist */
const mCls=n=>(n.getAttribute('class')||'').replace(/(^| )(on|open|off|sel|picked|dirty|st-\w+)(?= |$)/g,'').trim();
function mKids(a,b){let last=null,want=null;for(let n=b.firstElementChild;n;n=n.nextElementSibling){const k=mKey(n);if(k)(want=want||new Set()).add(k)}
 const cur=()=>{let o=last?last.nextSibling:a.firstChild;for(;o;){const k=o._gh?'':mKey(o);if(!o._gh&&!(k&&!(want&&want.has(k))))break;const x=o.nextSibling;if(!o._gh)mOut(o,a);o=x}return o};
 for(let n=b.firstChild,nx;n;n=nx){nx=n.nextSibling;const o=cur(),k=mKey(n);let h=null;
  if(k){h=mIdx.get(k)||null;if(h&&(h.tagName!==n.tagName||h._gh||h.contains(a)))h=null;if(h)mIdx.delete(k)}
  else if(n.nodeType!==1)h=o&&o.nodeType===n.nodeType?o:null;
  else{const c=mCls(n);for(let q=o,i=0;q&&i<10;q=q.nextSibling){if(q.nodeType!==1||q._gh)continue;i++;if(q.tagName!==n.tagName||mKey(q))continue;if(mCls(q)===c){h=q;break}if(!h&&q===o)h=q}}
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
const fadeIn=(e,ms,delay,von,ez)=>e.animate([{opacity:von||0},{opacity:1}],{duration:ms,delay:delay||0,easing:ez||'ease',fill:'backwards'});
let mvOhne=''; /* dieses Element (data-k) gleitet nicht: ein losgelassenes Auto im Hofplan, dessen Abbild sich gerade selbst hinsetzt */
function snap(m){const H=innerHeight,M=new Map(),q=m.getBoundingClientRect();M.set(m,{x:q.left,y:q.top,w:q.width,h:q.height});m.querySelectorAll(MV).forEach(e=>{if(e._gh)return;const r=e.getBoundingClientRect();if(!r.width||r.bottom<-H||r.top>2*H)return;const s={x:r.left,y:r.top,w:r.width,h:r.height};M.set(e,s);const k=e.getAttribute('data-k');if(k)M.set(k,s)});return M}
function flip(m,sn){[...mvRun].forEach(a=>a.cancel());const H=innerHeight,D=new Map(),go=[],neu=[];
 m.querySelectorAll(MV).forEach(e=>{if(e._gh)return;const r=e.getBoundingClientRect();if(!r.width||r.bottom<-H||r.top>2*H)return;const k=e.getAttribute('data-k');if(k&&k===mvOhne)return;const s=sn.get(e)||(k&&sn.get(k)),vis=r.bottom>0&&r.top<H;
  if(!s){/* „Als Nächstes“ steht sofort da, der erledigte Kasten blendet darüber aus */if(k&&vis&&!e.dataset.nx&&!neu.some(n=>n.contains(e)))neu.push(e);return}
  const x=s.x-r.left,y=s.y-r.top;D.set(e,[x,y]);let p=e.parentNode;while(p&&p!==m&&!D.has(p))p=p.parentNode;const q=D.get(p)||[0,0],X=x-q[0],Y=y-q[1];
  if((Math.abs(X)>.5||Math.abs(Y)>.5)&&(vis||(s.y<H&&s.y+s.h>0))&&Math.abs(Y)<H*1.5)go.push([e,X,Y])});
 if(go.length>160)return;
 go.forEach(([e,x,y])=>mvGo(e,[{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:300,easing:EZ.out}));
 neu.forEach(e=>{if(e.matches('.selbar'))e.animate([{transform:'translateY(calc(100% + 90px))'},{transform:'none'}],{duration:280,easing:EZ.sheet});else fadeIn(e,200,go.length?60:0)})}
/* Seitenteil im Hofplan am Handy: kommt von unten, geht nach unten */
const pnl=m=>innerWidth<=1100?m.querySelector('.hpanel.open'):null;
function pnlMv(m,alt,bild){const neu=pnl(m);if(!alt&&neu)neu.animate([{transform:'translateY(calc(100% + 96px))'},{transform:'none'}],{duration:340,easing:EZ.sheet});
 else if(alt&&!neu&&bild){const h=m.querySelector('.hof');if(!h)return;bild._gh=1;bild.inert=true;bild.setAttribute('data-gh','');bild.setAttribute('aria-hidden','true');bild.querySelectorAll('[id],[data-k]').forEach(e=>{e.removeAttribute('id');e.removeAttribute('data-k')});h.append(bild);bild.animate([{transform:bild.style.transform||'none'},{transform:'translateY(calc(100% + 96px))'}],{duration:mGo>0?Math.max(130,Math.min(240,bild.offsetHeight/mGo)):220,easing:mGo>0?'cubic-bezier(.3,.55,.5,1)':EZ.sheet,fill:'forwards'}).finished.catch(()=>{}).then(()=>bild.remove())}}
/* Was verschwindet, bleibt kurz an seinem Platz stehen und blendet aus, während der Rest schon nachrückt */
function ghost(e,par){const s=mSn.get(e),p=mSn.get(par);if(!s||!p||s.y+s.h<0||s.y>innerHeight||getComputedStyle(par).position==='static')return false;
 e._gh=1;e.inert=true;e.setAttribute('aria-hidden','true');e.setAttribute('data-gh','');[e,...e.querySelectorAll('[id],[data-k]')].forEach(n=>{n.removeAttribute('id');n.removeAttribute('data-k')});
 Object.assign(e.style,{position:'absolute',left:s.x-p.x-par.clientLeft+'px',top:s.y-p.y-par.clientTop+'px',width:s.w+'px',height:s.h+'px',margin:'0',boxSizing:'border-box',pointerEvents:'none',zIndex:'0'});
 e.animate([{opacity:getComputedStyle(e).opacity},{opacity:0}],{duration:160,easing:'ease',fill:'forwards'}).finished.catch(()=>{}).then(()=>e.remove());return true}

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
let erstT=0;function erst(m,an){clearTimeout(erstT);m.classList.toggle('erst',an);if(an)erstT=setTimeout(()=>leer(()=>m.classList.remove('erst')),260)}
function pageDraw(html,pv,o={}){const m=$('main'),an=mvOn()&&!o.still&&!(KEYIN&&pv!==pgPv);
 if(pv===pgPv){const sn=an?snap(m):null,p=an&&pnl(m),b=p?p.cloneNode(true):null;morph(m,html,{bg:o.bg,sn,roll:an});if(sn){flip(m,sn);pnlMv(m,p,b)}return false}
 const first=!pgPv,card=an&&S.view==='veh'&&Date.now()-tapT<1500&&tapE&&tapE.closest&&tapE.closest('[data-f]'),from=card&&card.dataset.f===S.sel?rOf(card.querySelector('.vk-w,.hp-car')):an&&pgFin&&S.view!=='veh'?rOf(m.querySelector('.vs-w')):null,fin=S.view==='veh'?S.sel:pgFin;
 [...mvRun].forEach(a=>a.cancel());const alt=pgPv.split('|');erst(m,!o.scroll&&!from&&!navScroll);m.innerHTML=html;pgPv=pv;pgFin=S.view==='veh'?S.sel:'';
 /* Neue Seite beginnt oben, „Zurück“ führt an die alte Stelle. Beim Wechsel zwischen zwei Plätzen im Hofplan bleibt der Rollstand */
 if(o.scroll)o.scroll();else if(!first&&(alt[0]!==S.view||S.view==='veh'))scrollTo(0,0);if(an&&!o.nat){if(first)[...m.children].forEach(e=>fadeIn(e,180));else pageIn(m,o.dir!==undefined?o.dir:S.view==='veh'?1:0,from,fin)}return true}
function pageIn(m,dir,from,fin){const w=innerWidth<=760,X=w?dir*22:0,Y=X?0:6;
 const to=from&&(S.view==='veh'?m.querySelector('.vs-w'):[...m.querySelectorAll('[data-f]')].filter(e=>e.dataset.f===fin).map(e=>e.querySelector('.vk-w')).find(rOf)),r=rOf(to);
 [...m.children].forEach(e=>{if(e.matches('.selbar,.demobar,.devbar,.abobar,.vtop')&&!e.matches('.vtop'))return;
  if(r&&e.contains(to)){/* Der Bereich mit dem Bild steht still, nur das Bild wächst. Was sonst zu sehen ist, blendet ein. */
   for(let q=to;q.parentNode!==m;q=q.parentNode)[...q.parentNode.children].forEach(s=>{if(s!==q&&rOf(s))fadeIn(s,220)});return}
  /* beginnt nicht ganz leer und steigt schnell an: So blitzt beim Seitenwechsel nichts auf */
  fadeIn(e,200,0,.2,EZ.out);mvGo(e,[{transform:`translate(${X}px,${Y}px)`},{transform:'none'}],{duration:220,easing:EZ.out})});
 if(r){const k=from.width/r.width;to.style.zIndex='6';mvGo(to,[{transform:`translate(${from.left-r.left}px,${from.top-r.top}px) scale(${k})`,transformOrigin:'0 0'},{transform:'none',transformOrigin:'0 0'}],{duration:340,easing:EZ.sheet}).finished.catch(()=>{}).then(()=>{to.style.zIndex=''})}}

/* ---------- Fenster ----------
   Auf und zu gilt sofort. Beim Schließen übernimmt ein Abbild (geist) den Inhalt und fährt hinaus, das echte Fenster ist da schon zu und kann
   gleich wieder aufgehen. So wartet nie jemand auf eine Bewegung, und Schließen mitten im Öffnen geht von dort aus weiter, wo es gerade steht.
   Wer mit der Tastatur arbeitet, bekommt Fenster ohne Bewegung. */
let KEYIN=false,mGo=0;addEventListener('keydown',e=>{if(!/^(Shift|Control|Alt|Meta)$/.test(e.key))KEYIN=true},true);addEventListener('pointerdown',()=>{KEYIN=false},{passive:true,capture:true});
const mUp=()=>innerWidth<=760; /* Handy: Fenster kommen von unten */
function mShow(m,b){b.style.transform='';if(!mvOn()||KEYIN||m.classList.contains('still'))return;/* Schließt gerade ein Fenster, geht es von dort weiter, wo es steht: Hintergrund und Blatt springen nicht zurück an den Anfang */
 const g=document.querySelector('.mgh'),gs=g&&g.lastElementChild,gb=g&&g.querySelector('.hgr'),bo=gb?+getComputedStyle(gb).opacity:0,so=gs?+getComputedStyle(gs).opacity:0,gy=gs?gs.getBoundingClientRect().top:0;if(g)g.remove();
 m.querySelector('.hgr').animate([{opacity:bo},{opacity:1}],{duration:220*(1-bo)+1,easing:'ease'});
 if(mUp()){const h=b.offsetHeight,y=gs?Math.max(0,Math.min(h,gy-b.getBoundingClientRect().top)):h;b.animate([{transform:`translateY(${y}px)`},{transform:'none'}],{duration:Math.max(220,380*Math.sqrt(y/h)),easing:EZ.sheet})}
 else{b.animate([{transform:gs?'translateY(3px) scale(.99)':'translateY(10px) scale(.975)'},{transform:'none'}],{duration:220,easing:EZ.out});b.animate([{opacity:so},{opacity:1}],{duration:110,easing:'ease'})}}
function geist(m,b){const c=getComputedStyle(b),von={transform:c.transform==='none'?'translateY(0px)':c.transform,opacity:c.opacity},d=m.querySelector('.hgr'),bo=getComputedStyle(d).opacity,sy=m.scrollTop,roll=[...b.querySelectorAll('*')].filter(e=>e.scrollTop>0).map(e=>[e,e.scrollTop]);
 const g=m.cloneNode(false),s=b.cloneNode(false),k=d.cloneNode(false);g.hidden=false;g.className='mgh';g.inert=true;g.setAttribute('aria-hidden','true');while(b.firstChild)s.append(b.firstChild);s.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
 /* steht hinter dem echten Fenster im Dokument, damit $('mod') und $('mb') immer das echte finden */
 g.append(k,s);m.after(g);g.scrollTop=sy;roll.forEach(([e,y])=>{e.scrollTop=y});
 const h=s.offsetHeight,y=new DOMMatrixReadOnly(c.transform==='none'?'':c.transform).f,ms=mUp()?mGo>0?Math.max(130,Math.min(260,(h-y)/mGo)):260:120;
 k.animate([{opacity:bo},{opacity:0}],{duration:mUp()?ms:150,easing:'ease',fill:'forwards'});
 s.animate(mUp()?[von,{transform:'translateY(100%)',opacity:1}]:[von,{transform:'translateY(4px) scale(.985)',opacity:0}],{duration:ms,easing:mUp()&&mGo>0?'cubic-bezier(.3,.55,.5,1)':mUp()?EZ.sheet:'ease',fill:'forwards'}).finished.catch(()=>{}).then(()=>g.remove());mGo=0}
function mClose(m,b){if(!m.hidden&&b.firstChild&&mvOn()&&!KEYIN&&!m.classList.contains('still'))geist(m,b);b.getAnimations().forEach(a=>a.cancel());m.hidden=true;b.innerHTML='';b.style.transform='';bdOf(m).style.opacity=''}
const bdOf=m=>m.querySelector('.hgr'),mHide=()=>mClose($('mod'),$('mb')),aHide=()=>mClose($('alrt'),$('ab'));

/* ---------- Feder ----------
   Nach dem Loslassen übernimmt eine Feder mit dem Tempo des Fingers. Die Bahn wird vorab berechnet und dem Browser als Bilder übergeben:
   So läuft sie auf der Grafikkarte und ruckelt auch nicht, wenn gerade gerechnet wird. x, v: Abstand zum Ziel und Tempo (px, px/ms) */
function feder(x,v,z=1){const k=.00042,c=2*Math.sqrt(k)*z,L=[];let t=0;while(t<1100){L.push(x);for(let i=0;i<4;i++){v+=(-k*x-c*v)*4;x+=v*4}t+=16;if(Math.abs(x)<.4&&Math.abs(v)<.02)break}L.push(0);return L}
function springTo(e,x,v,css,z){if(RM())return null;const L=feder(x,v,z);return e.animate(L.map(q=>({transform:css(q)})),{duration:(L.length-1)*16,easing:'linear'})}
/* Tempo des Fingers aus den letzten 90 ms (px/ms) */
const tempo=P=>{const e=P[P.length-1];if(!e)return 0;const a=P.find(p=>e[0]-p[0]<=90)||P[0];return e[0]>a[0]?(e[1]-a[1])/(e[0]-a[0]):0};
const gummi=(x,h)=>x*.55/(x/h*.55+1); /* über den Rand hinaus: Der Weg wird immer kürzer, hört aber nie abrupt auf */

/* ---------- Am Handy nach unten wegziehen: Fenster und das Seitenteil im Hofplan ----------
   Am Kopf jederzeit, im Inhalt erst, wenn er ganz oben steht. Ein Formular, das nur über „Abbrechen“ schließt, gibt nur wie Gummi nach.
   hole(e) nennt das Blatt: {b: Element, bd: dunkler Hintergrund, sb: rollender Inhalt, fest: lässt sich nicht schließen, zu: schließen} */
function blatt(root,hole){let W=null;
 const zieh=y=>{W.b.style.transform=`translateY(${y}px)`;if(W.bd)W.bd.style.opacity=String(Math.max(0,1-y/W.h))};
 root.addEventListener('touchstart',e=>{if(W&&e.touches.length>1)return;/* weitere Finger zählen nicht */W=null;if(!mUp()||e.touches.length>1||e.target.closest('input[type=range],canvas,video,.hscroll,.scroll,.hl-grid,.hl-xg,.crop'))return;const g=hole(e);if(!g)return;const t=e.touches[0],c=getComputedStyle(g.b).transform,y=c==='none'?0:new DOMMatrixReadOnly(c).f;
  W={...g,x:t.clientX,y:t.clientY,y0:0,on:0,h:g.b.offsetHeight,P:[]};
  if(y>2){/* mitten in der Bewegung aufgefangen */W.b.getAnimations().forEach(a=>a.cancel());if(W.bd)W.bd.getAnimations().forEach(a=>a.cancel());W.on=1;W.y0=W.now=y;zieh(y)}},{passive:true});
 root.addEventListener('touchmove',e=>{if(!W)return;const t=e.touches[0],dx=t.clientX-W.x,dy=t.clientY-W.y;
  if(!W.on){if(Math.abs(dx)<7&&Math.abs(dy)<7)return;if(dy<=0||Math.abs(dx)>dy||(W.sb&&W.sb.scrollTop>0)){W=null;return}W.on=1;W.y=t.clientY;const f=document.activeElement;if(f&&f!==W.b&&W.b.contains(f))f.blur()}
  if(e.cancelable)e.preventDefault();let y=W.y0+t.clientY-W.y;y=y<0?-gummi(-y,W.h)*.4:W.fest?gummi(y,W.h)*.6:y;W.P.push([e.timeStamp,t.clientY]);W.now=y;zieh(y)},{passive:false});
 const los=ab=>{if(!W)return;const w=W;W=null;if(!w.on)return;const v=tempo(w.P),y=w.now||0;
  if(!ab&&!w.fest&&(y>w.h*.4||(v>.4&&y>12))&&v>-.2){mGo=Math.max(v,.4);w.zu();mGo=0;return}
  w.b.style.transform='';springTo(w.b,y,v,q=>`translateY(${q}px)`);if(w.bd){w.bd.style.opacity='';if(!RM())w.bd.animate([{opacity:Math.max(0,1-y/w.h)},{opacity:1}],{duration:200,easing:'ease'})}};
 root.addEventListener('touchend',()=>los());root.addEventListener('touchcancel',()=>los(1))}
{const m=$('mod'),b=$('mb');blatt(m,e=>b.contains(e.target)?{b,bd:bdOf(m),fest:modalLock,sb:e.target.closest('.sb,.cm-l,textarea'),zu:closeM}:null)}

/* ---------- Foto groß ansehen ----------
   Das Bild wächst aus der Akte heraus und kehrt beim Schließen dorthin zurück. q: Lage des Bildes in der Akte, r: Lage im großen Fenster */
let lbT=0;const lbQ=()=>{const e=document.querySelector('#main .vs-w img.photo'),r=rOf(e);return r?{e,r}:null};
const lbQ1=weg=>{const q=lbQ();if(q)q.e.style.visibility=weg?'hidden':''}; /* solange das Bild am Finger hängt, ist sein Platz in der Akte leer */
const lbLage=(q,r)=>{const w=Math.min(q.width,q.height*r.width/r.height);return`translate(${q.left+q.width/2-r.left-r.width/2}px,${q.top+q.height/2-r.top-r.height/2}px) scale(${w/r.width})`};
function lbAuf(im){const q=lbQ();if(!mvOn()||KEYIN)return;im.parentNode.parentNode.querySelectorAll('.hgr,.lb-top,.lb-hint').forEach(e=>fadeIn(e,220));if(!q)return void fadeIn(im,180);
 im.style.visibility='hidden';im.decode().catch(()=>{}).then(()=>{im.style.visibility='';const r=im.getBoundingClientRect();if(!im.isConnected||!r.width)return;im.animate([{transform:lbLage(q.r,r)},{transform:'none'}],{duration:320,easing:EZ.sheet});q.e.style.visibility='hidden';lbT=setTimeout(()=>{q.e.style.visibility=''},260)})}
/* Größeres Foto nachgeladen: ohne Sprung in der Größe */
function lbTausch(im,src){const a=im.getBoundingClientRect(),i=new Image();i.src=src;i.decode().catch(()=>{}).then(()=>{if(!im.isConnected)return;im.src=src;return im.decode().catch(()=>{}).then(()=>{const b=im.getBoundingClientRect();if(mvOn()&&!im.style.transform&&b.width&&Math.abs(a.width-b.width)>2)im.animate([{transform:lbLage(a,b)},{transform:'none'}],{duration:220,easing:EZ.out})})})}
function lbZu(o,im){const r=im.getBoundingClientRect(),q=lbQ(),g=document.createElement('div'),bd=o.querySelector('.hgr'),bo=getComputedStyle(bd).opacity;g.className='lbg';g.inert=true;g.setAttribute('aria-hidden','true');
 im.removeAttribute('id');im.getAnimations().forEach(a=>a.cancel());im.style.cssText=`position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;max-width:none;max-height:none`;g.append(bd,im);document.body.append(g);clearTimeout(lbT);
 bd.animate([{opacity:bo},{opacity:0}],{duration:200,easing:'ease',fill:'forwards'});if(q)q.e.style.visibility='hidden';
 (q?im.animate([{transform:'none'},{transform:lbLage(q.r,r)}],{duration:260,easing:EZ.sheet,fill:'forwards'}):im.animate([{transform:'none',opacity:1},{transform:'scale(.95)',opacity:0}],{duration:150,easing:EZ.out,fill:'forwards'})).finished.catch(()=>{}).then(()=>{if(q)q.e.style.visibility='';g.remove()})}

/* ---------- Meldungen ----------
   Mehrere stapeln sich: Die neueste liegt vorn, ältere schauen dahinter hervor. Maus darüber oder Antippen fächert sie auf, jede behält ihr
   eigenes „Rückgängig“. Nach unten oder zur Seite wischen räumt eine weg. Solange aufgefächert ist oder die App im Hintergrund liegt, läuft
   keine Zeit ab. */
const TS=[];let tsAuf=false;
function toast(text,undo){const box=$('toast'),alt=!undo&&TS.find(t=>!t.weg&&!t.undo&&t.text===text);if(alt){tsStop(alt);alt.rest=alt.ms;tsZeit(alt);return}
 const e=document.createElement('div'),s=document.createElement('span'),ms=undo?8000:Math.max(3600,1600+text.length*42),t={e,text,undo,ms,rest:ms,weg:false};e.className='ts';s.textContent=text;e.append(s);
 if(undo){const b=document.createElement('button');b.type='button';b.className='undo';b.textContent='Rückgängig';b.onclick=()=>{if(t.weg)return;tsWeg(t);Promise.resolve().then(undo).catch(()=>toast('Rückgängig nicht möglich.'))};e.append(b)}
 box.hidden=false;box.append(e);TS.unshift(t);if(mvOn()){e.style.transition='none';e.style.transform='translate(-50%,calc(100% + 16px))';e.style.opacity='0';e.offsetHeight;e.style.transition=''}
 while(TS.filter(x=>!x.weg).length>6)tsWeg(TS.filter(x=>!x.weg).pop());tsLage();tsZeit(t);tsWisch(t)}
/* Lage: gestapelt oder aufgefächert. CSS-Übergänge führen von der jetzigen Lage weiter, auch wenn mittendrin die nächste Meldung kommt */
/* Am Handy kann unten das Seitenteil des Hofplans liegen: Dann stehen die Meldungen darüber und verdecken seine Knöpfe nicht */
function tsHoch(){const p=innerWidth<=1100&&S.view==='hof'&&document.querySelector('#main .hpanel.open'),x=$('toast');x.style.translate=p&&innerWidth<=760?`0 ${-Math.round(p.offsetHeight+6)}px`:''}
function tsLage(){const L=TS.filter(t=>!t.weg);if(L.length)tsHoch();let y=0;if(L.length<2)tsAuf=false;const G=L.map(t=>[t.e.offsetWidth,t.e.offsetHeight]);$('toast').classList.toggle('auf',tsAuf);
 /* Im Stapel sind alle so groß wie die vorderste (nur gestreckt, ihr Text ist dabei ausgeblendet) */
 L.forEach((t,i)=>{const s=t.e.style,k=1-.05*i,[w,h]=G[i];t.e.classList.toggle('hin',!tsAuf&&i>0);s.zIndex=String(60-i);s.opacity=tsAuf||i<3?'1':'0';s.transform=tsAuf?`translate(-50%,${-y}px)`:`translate(-50%,${-9*i}px) scale(${(G[0][0]/w*k).toFixed(4)},${(G[0][1]/h*k).toFixed(4)})`;y+=h+8});
 $('toast').style.height=(tsAuf?y:G[0]?G[0][1]:0)+'px'}
const tsStop=t=>{clearTimeout(t.to);if(t.ab){t.rest-=Date.now()-t.ab;t.ab=0}},tsZeit=t=>{clearTimeout(t.to);if(tsAuf||document.hidden||t.weg)return;t.ab=Date.now();t.to=setTimeout(()=>tsWeg(t),Math.max(400,t.rest))};
const tsAlle=()=>TS.forEach(t=>{tsStop(t);tsZeit(t)});
function tsWeg(t,wie){if(t.weg)return;t.weg=true;clearTimeout(t.to);const s=t.e.style;t.e.inert=true;s.opacity='0';if(!RM())s.transform=wie||`translate(-50%,${tsAuf?new DOMMatrixReadOnly(getComputedStyle(t.e).transform).f:14}px) scale(.96)`;
 setTimeout(()=>{t.e.remove();TS.splice(TS.indexOf(t),1);if(!TS.length){$('toast').hidden=true;tsAuf=false}},RM()?0:240);tsLage()}
function tsFalt(an){if(tsAuf===an||(an&&TS.filter(t=>!t.weg).length<2))return;tsAuf=an;tsLage();tsAlle()}
{const x=$('toast');x.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')tsFalt(true)});x.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')tsFalt(false)});
 x.addEventListener('focusin',()=>{if(KEYIN)tsFalt(true)});x.addEventListener('focusout',e=>{if(!x.contains(e.relatedTarget)&&!x.matches(':hover'))tsFalt(false)});
 addEventListener('pointerdown',e=>{if(tsAuf&&e.pointerType!=='mouse'&&!x.contains(e.target))tsFalt(false)},{passive:true,capture:true});document.addEventListener('visibilitychange',tsAlle)}
function tsWisch(t){const e=t.e;let G=null;
 e.addEventListener('pointerdown',v=>{if(t.weg||v.button||v.target.closest('button'))return;G={x:v.clientX,y:v.clientY,m:new DOMMatrixReadOnly(getComputedStyle(e).transform),on:0,P:[],Q:[]};try{e.setPointerCapture(v.pointerId)}catch(x){}});
 e.addEventListener('pointermove',v=>{if(!G)return;const dx=v.clientX-G.x,dy=v.clientY-G.y;if(!G.on){if(Math.hypot(dx,dy)<5)return;G.on=Math.abs(dx)>Math.abs(dy)?'x':'y';tsStop(t)}
  G.P.push([v.timeStamp,v.clientX]);G.Q.push([v.timeStamp,v.clientY]);e.style.transition='none';G.dx=G.on==='x'?dx:0;G.dy=G.on==='y'?dy>0?dy:-gummi(-dy,60)*.5:0;e.style.transform=`translate(${G.m.e+G.dx}px,${G.m.f+G.dy}px)`;e.style.opacity=String(Math.max(.25,1-Math.abs(G.dx)/260-Math.max(0,G.dy)/120))});
 const los=()=>{if(!G)return;const g=G;G=null;e.style.transition='';if(!g.on){tsFalt(!tsAuf);return}const vx=tempo(g.P),vy=tempo(g.Q);
  if(g.on==='x'&&(Math.abs(g.dx)>90||(Math.abs(vx)>.3&&vx*g.dx>0)))return tsWeg(t,`translate(calc(-50% + ${g.dx>0?'':'-'}110%),${g.m.f}px)`);if(g.on==='y'&&(g.dy>36||(vy>.3&&g.dy>4)))return tsWeg(t,`translate(-50%,calc(100% + 24px))`);tsLage();tsZeit(t)};
 e.addEventListener('pointerup',los);e.addEventListener('pointercancel',()=>{if(G){G=null;e.style.transition='';tsLage();tsZeit(t)}})}

/* ---------- Zeilen am Handy wischen (Pflegeplan und Notizen) ----------
   Nach rechts erledigen, nach links löschen. Die farbige Fläche wächst mit dem Finger; sobald Loslassen etwas auslöst, springt das Zeichen
   auf volle Größe und das Wort erscheint. Senkrecht rollen übernimmt weiter der Browser (touch-action: pan-y), der linke Bildschirmrand
   gehört der Zurück-Geste. */
const SWA={done:['ok','check','Erledigt',id=>quickDone(id)],del:['ba','trash','Löschen',id=>removeTasks([id])],ndel:['ba','trash','Löschen',id=>delNote(id)],nedit:['ac','edit','Bearbeiten',id=>noteEdit(id)]};
function swLage(r,d,k){const [c,ic,w]=SWA[k],t=k==='done'&&S.tasks.find(x=>x._id===r.dataset.sw),l=t&&isMeas(catOf(t))?'Messwert':w,e=document.createElement('div');e.className=`sw-l ${c} ${d>0?'r':'l'}`;e._gh=1;e.setAttribute('data-gh','');e.setAttribute('aria-hidden','true');e.innerHTML=`<span>${IC[ic]}<b>${l}</b></span>`;
 Object.assign(e.style,{top:r.offsetTop+'px',height:r.offsetHeight+'px'});r.before(e);r.classList.add('swi');r.parentNode.style.overflowX='clip';/* die Seite wird durch die Zeile nicht breiter */return e}
const swWeg=(r,l)=>{const p=l.parentNode;l.remove();r.classList.remove('swi');if(p)p.style.overflowX=''};
{let W=null,zuK=0;const SCHW=w=>Math.min(118,w*.32);
 document.addEventListener('pointerdown',e=>{if(W||e.pointerType!=='touch'||!mUp()||S.selMode||e.clientX<24||e.clientX>innerWidth-16)return;const r=e.target.closest&&e.target.closest('#main [data-sw]');if(!r||e.target.closest('textarea,input,select,.dd.open'))return;W={r,id:e.pointerId,x:e.clientX,y:e.clientY,w:r.offsetWidth,on:0,P:[]}},{passive:true});
 document.addEventListener('pointermove',e=>{if(!W||e.pointerId!==W.id)return;const dx=e.clientX-W.x,dy=e.clientY-W.y;
  if(!W.on){if(Math.abs(dx)<9&&Math.abs(dy)<9)return;const k=dx>0?W.r.dataset.swr:W.r.dataset.swl;if(Math.abs(dy)>Math.abs(dx)*.7||!k||!W.r.isConnected){W=null;return}
   W.on=1;W.k=k;W.d=dx>0?1:-1;W.x=e.clientX;W.r.getAnimations().forEach(a=>a.cancel());W.l=swLage(W.r,W.d,k);W.s=W.l.firstChild;try{W.r.setPointerCapture(e.pointerId)}catch(x){}holdR=Date.now()+6e4}
  let x=(e.clientX-W.x)*W.d;x=x<0?-gummi(-x,60)*.4:x;W.P.push([e.timeStamp,e.clientX]);W.q=x;const t=SCHW(W.w),p=Math.max(0,Math.min(1,x/t)),an=x>=t;
  W.r.style.transform=`translateX(${x*W.d}px)`;W.s.style.transform=`translateX(${W.d*Math.max(0,x/2-24)}px) scale(${an?1:.55+p*.3})`;W.l.style.opacity=String(.35+p*.65);if(an!==W.an){W.an=an;W.l.classList.toggle('an',an);if(an)try{navigator.vibrate&&navigator.vibrate(8)}catch(x){}}},{passive:true});
 const los=(e,ab)=>{if(!W||e.pointerId!==W.id)return;const w=W,r=w.r;W=null;if(!w.on)return;zuK=Date.now()+350;const v=tempo(w.P)*w.d,x=w.q||0,go=!ab&&r.isConnected&&(w.an||(v>.55&&x>30)),id=r.dataset.sw,tu=SWA[w.k],n=w.k==='ndel'&&RAW.notes.find(q=>q._id===id);holdR=0;
  if(go&&tu[0]==='ba'&&!RM()&&!(n&&n.uid!==S.acct.uid)){/* Löschen: ganz hinausschieben, dann schließt sich die Lücke. Klappt es nicht, kommt die Zeile wieder. */
   const z=`translateX(${w.d*w.w}px)`;holdR=Date.now()+400;r.animate([{transform:`translateX(${x*w.d}px)`},{transform:z}],{duration:Math.max(110,Math.min(220,(w.w-x)/Math.max(v,1.6))),easing:'cubic-bezier(.3,.6,.4,1)'}).finished.catch(()=>{}).then(()=>{r.style.transform=z;tu[3](id);
    w.l.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'}).finished.catch(()=>{}).then(()=>swWeg(r,w.l));setTimeout(()=>{if(r.isConnected&&!r._gh&&r.style.transform===z){r.style.transform='';springTo(r,w.d*w.w,0,q=>`translateX(${q}px)`)}},1500)});return}
  /* zurückfedern mit dem Tempo des Fingers; solange nichts neu zeichnen */
  r.style.transform='';const a=springTo(r,x*w.d,v*w.d,q=>`translateX(${q}px)`),fertig=()=>{swWeg(r,w.l);if(!go){holdR=0;soon()}};if(!go)holdR=Date.now()+1200;if(a)a.finished.catch(()=>{}).then(fertig);else fertig();if(go)tu[3](id)};
 document.addEventListener('pointerup',e=>los(e));document.addEventListener('pointercancel',e=>{if(W&&!W.on)W=null;los(e,1)});
 document.addEventListener('click',e=>{if(Date.now()<zuK&&e.target.closest&&e.target.closest('#main [data-sw]')){e.preventDefault();e.stopPropagation()}},true)}
/* Einmal je Gerät zeigen, dass man wischen kann: Die erste Zeile rückt kurz zur Seite und wieder zurück */
function swZeig(){if(!mUp()||!mvOn()||ls.get('tqsWisch')||!matchMedia('(pointer:coarse)').matches||S.view!=='veh'||S.selMode||!$('mod').hidden||Date.now()-tapT<600)return;const r=[...document.querySelectorAll('#main .tl [data-swr="done"]')].find(e=>{const q=e.getBoundingClientRect();return q.top>60&&q.bottom<innerHeight-90});if(!r)return;ls.set('tqsWisch',1);
 const l=swLage(r,1,'done');l.style.opacity='.8';l.firstChild.style.transform='scale(.8)';r.animate([{transform:'none'},{transform:'translateX(54px)',offset:.32},{transform:'translateX(54px)',offset:.62},{transform:'none'}],{duration:1100,easing:EZ.io}).finished.catch(()=>{}).then(()=>swWeg(r,l))}

/* ---------- Fertig: Kreis, Haken, ein Puls ----------
   Nur in dem Moment, in dem die letzte offene Maßnahme verschwindet, danach steht das Zeichen still. k: Ort (Rundgang, Start), offen: Anzahl */
const okM={};function okIc(k,offen){const o=okM[k]=okM[k]||{};if(o.n>0&&!offen)o.t=Date.now();o.n=offen;return`<span class="okr${Date.now()-(o.t||0)<2500?' neu':''}">${IC.check}</span>`}

/* ---------- Kalender: vor und zurück gleitet in die Richtung, in die man blättert ---------- */
let calV='',calD='';function calMv(still){const V=S.cv,D=S.cd,dir=V===calV&&calD&&D!==calD?D>calD?1:-1:0;calV=V;calD=D;if(!dir||still||!mvOn()||KEYIN)return;
 document.querySelectorAll('#main>.cal,#main>.yr,#main>.panel.wl,#main .cbar h3').forEach(e=>{fadeIn(e,200,0,.3,EZ.out);mvGo(e,[{transform:`translateX(${dir*18}px)`},{transform:'none'}],{duration:220,easing:EZ.out})})}

/* ---------- Hell und dunkel: Der neue Ton breitet sich vom angetippten Knopf aus ---------- */
const dunkel=()=>{const t=document.documentElement.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
let tonV=null,tonF=[];function tonWisch(ziel,fn){
 /* Der Browser schaltet erst mit dem nächsten Bild um. Kommt bis dahin noch ein Wunsch, gilt der letzte. */
 if(tonF.length)return void tonF.push(fn);if(!document.startViewTransition||!mvOn()||KEYIN||dunkel()===ziel)return fn();
 const b=tapE&&Date.now()-tapT<1500&&tapE.getBoundingClientRect?tapE.getBoundingClientRect():null,x=b?b.left+b.width/2:innerWidth/2,y=b?b.top+b.height/2:innerHeight/2,h=document.documentElement;
 Object.entries({'--tx':x,'--ty':y,'--tr':Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))}).forEach(([k,v])=>h.style.setProperty(k,Math.ceil(v)+'px'));
 /* Der Kreis läuft über CSS (@keyframes tonK). Mit animate() auf dem Übergang stürzt Chrome 158 ab, sobald währenddessen noch einmal umgeschaltet wird. */
 h.classList.add('ton');tonF=[fn];const v=tonV=document.startViewTransition(()=>{const L=tonF;tonF=[];L.forEach(f=>f())});v.finished.catch(()=>{}).then(()=>{if(tonV===v){tonV=null;h.classList.remove('ton')}})}
