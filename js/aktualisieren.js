/* aktualisieren.js – Animation beim Aktualisieren über das Logo: Die weißen Teile fließen zusammen, verschmelzen zu einem Punkt,
   der sich zum Aktualisierungspfeil aufzieht und dreht; am Ende läuft alles rückwärts wieder ins Logo.
   Jedes Bild ist eine reine Funktion der Uhrzeit seit dem Klick (t0). Dadurch dreht der Pfeil nach dem Neuladen der Seite
   an derselben Stelle im selben Winkel weiter (Übergabe über sessionStorage, siehe Anfang von <body> in index.html). */
const RL_T=800,RL_V=.45,RL_K='fzRl',RL_R=32,RL_W=13,RL_SW=268;let RL=null;
const rlC=x=>Math.max(0,Math.min(1,x)),rlS=x=>{x=rlC(x);return x*x*x*(x*(6*x-15)+10)},rlO=x=>1-Math.pow(1-rlC(x),3),rlM=(a,b,t)=>a+(b-a)*t;
/* Drehwinkel: beschleunigt weich bis RL_T, danach gleichmäßig eine Umdrehung in 800 ms */
const rlPhi=e=>e<RL_T?RL_V*e*e/(2*RL_T):RL_V*RL_T/2+RL_V*(e-RL_T);
/* Punkt (u=0) bis Pfeil (u=1) in den Einheiten der Logo-Gruppe, Mitte 60/60 */
function rlArrow(u,phi,w){const R=RL_R*u,h=(phi-90)*Math.PI/180,sw=Math.max(.01,RL_SW*u)*Math.PI/180,P=(a,r)=>[(60+r*Math.cos(a)).toFixed(2),(60+r*Math.sin(a)).toFixed(2)],a=P(h-sw,R),b=P(h,R);
 const d=R<.05?'M60 60h.01':`M${a}A${R.toFixed(2)} ${R.toFixed(2)} 0 ${sw>Math.PI?1:0} 1 ${b}`,k=rlS((u-.35)/.65),cx=60+R*Math.cos(h),cy=60+R*Math.sin(h),tx=-Math.sin(h),ty=Math.cos(h),nx=Math.cos(h),ny=Math.sin(h),q=(f,s)=>`${(cx+(tx*f+nx*s)*k).toFixed(2)} ${(cy+(ty*f+ny*s)*k).toFixed(2)}`;
 return{d,w,t:k<.02?'':`M${q(20,0)}L${q(-3,-17)}L${q(-3,17)}Z`}}
const rlSvgIn=c=>`<g transform="translate(13.2 13.2) scale(.78)">${c}</g>`;
function rlEl(){const el=document.createElement('span');el.className='mk rlx';const seg=[...LOGO.matchAll(/<path d="([^"]+Z)" fill="(#\w+)"\/>/g)];
 const ar=rlArrow(1,0,RL_W);
 el.innerHTML=`<svg viewBox="0 0 120 120" aria-hidden="true"><defs><filter id="rlgoo" filterUnits="userSpaceOnUse" x="-17" y="-17" width="154" height="154" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 16 -7"/></filter></defs><rect width="120" height="120" rx="27" fill="#0c6fa4"/>${rlSvgIn(`<g class="rl-g">${seg.map(m=>`<path class="rl-s" d="${m[1]}" fill="${m[2]}"/>`).join('')}<path class="rl-d" fill="none" stroke="#fff" stroke-linecap="round"/><path class="rl-h" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></g><path class="rl-c" d="M45.5 61l9.5 9.5 20-21" fill="none" stroke="#0c6fa4" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>`)}</svg>
 <span class="rla" hidden><svg viewBox="0 0 120 120" aria-hidden="true">${rlSvgIn(`<path d="${ar.d}" fill="none" stroke="#fff" stroke-width="${RL_W}" stroke-linecap="round"/><path d="${ar.t}" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`)}</svg></span>`;
 const q=s=>el.querySelector(s);
 return{el,seg:[...el.querySelectorAll('.rl-s')].map((n,i)=>({n,a:(30*i-90)*Math.PI/180,o:/f2a93b/i.test(n.getAttribute('fill'))})),g:q('.rl-g'),d:q('.rl-d'),h:q('.rl-h'),c:q('.rl-c'),blur:q('feGaussianBlur'),rla:q('.rla')}}
/* s(i): 0 = Teil an seinem Platz, 1 = im Punkt · disc = Radius der weißen Fläche · u: Punkt → Pfeil · chk: Haken · goo: Verschmelzung */
function rlDraw(o){const L=RL.dom;
 L.seg.forEach((g,i)=>{const s=o.s(i),cx=47*Math.cos(g.a),cy=47*Math.sin(g.a);g.n.style.display=s>=1?'none':'';if(s>=1)return;
  g.n.setAttribute('transform',`translate(60 60) rotate(${(o.dir*150*s).toFixed(2)}) translate(${(cx*(1-s)).toFixed(2)} ${(cy*(1-s)).toFixed(2)}) scale(${(1-.55*s).toFixed(3)}) translate(${(-60-cx).toFixed(2)} ${(-60-cy).toFixed(2)})`);
  if(g.o){const f=rlC(s*1.6),m=(a,b)=>Math.round(rlM(a,b,f));g.n.setAttribute('fill',`rgb(${m(242,255)},${m(169,255)},${m(59,255)})`)}});
 const a=rlArrow(o.u,o.phi,rlM(2*o.disc,RL_W,rlC(o.u*1.15)));L.d.setAttribute('d',a.d);L.d.setAttribute('stroke-width',a.w.toFixed(2));L.h.setAttribute('d',a.t||'M60 60');L.h.style.display=a.t?'':'none';
 L.c.style.display=o.chk>.01?'':'none';
 if(o.dir>0){const k=o.chk;L.c.setAttribute('transform',`translate(60 60) rotate(${((1-k)*60).toFixed(1)}) scale(${k.toFixed(3)}) translate(-60 -60)`);L.c.removeAttribute('stroke-dasharray')}
 else{L.c.removeAttribute('transform');L.c.setAttribute('stroke-dasharray',`${o.chk.toFixed(3)} 2`)}
 if(o.goo>.06){L.blur.setAttribute('stdDeviation',o.goo.toFixed(2));L.g.setAttribute('filter','url(#rlgoo)')}else L.g.removeAttribute('filter')}
/* Gleichmäßiges Drehen übernimmt der Browser selbst (ruckelt auch nicht, während Skripte laden) */
function rlSpin(on){const r=RL.dom.rla;if(on===!r.hidden)return;r.hidden=!on;RL.dom.g.style.display=on?'none':'';if(on){RL.dom.c.style.display='none';RL.an=r.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:360/RL_V,iterations:Infinity});RL.an.currentTime=(rlPhi(Date.now()-RL.t0)%360)/RL_V}else if(RL.an){RL.an.cancel();RL.an=null}}
function rlTick(){if(!RL)return;const e=Date.now()-RL.t0;
 if(!RL.tE&&RL.end&&e>=RL_T+150)RL.tE=Date.now();
 if(RL.tE){const f=Date.now()-RL.tE;if(f>=960)return rlOff();rlSpin(false);
  const b=rlC((f-260)/470);rlDraw({dir:-1,phi:rlPhi(e),u:1-rlS(f/430),disc:rlM(16,33,rlS(b))+Math.sin(Math.PI*b)*2.2*b,s:i=>1-rlO((f-290-9*i)/540),chk:rlO((f-560)/340),goo:3.4*rlS((f-200)/120)*(1-rlS((f-520)/330))})}
 else if(e<RL_T){rlDraw({dir:1,phi:rlPhi(e),u:rlS((e-215)/(RL_T-215)),disc:rlM(33,16,rlS(e/440)),s:i=>rlS((e-9*i)/430),chk:1-rlS(e/270),goo:3.4*rlS(e/110)*(1-rlS((e-520)/230))})}
 else rlSpin(true);
 RL.raf=requestAnimationFrame(rlTick)}
/* In die (bei jeder Datenänderung neu gezeichnete) Navigation einsetzen */
function rlAttach(){if(!RL)return;const m=document.querySelector('#nav .brand-r .mk');if(m&&m!==RL.dom.el)m.replaceWith(RL.dom.el)}
function rlOff(){if(!RL)return;cancelAnimationFrame(RL.raf);if(RL.an)RL.an.cancel();const el=RL.dom.el;RL=null;if(el.parentNode){const t=document.createElement('template');t.innerHTML=LOGO;el.replaceWith(t.content.firstChild)}}
function rlStart(t0){if(RL)return;RL={t0:t0||Date.now(),dom:null,end:false,tE:0};RL.dom=rlEl();rlAttach();rlTick()}
const rlEnd=()=>{if(RL)RL.end=true};
/* Vor dem Neuladen: Hinflug zu Ende laufen lassen und Lage von Leiste und Logo an die neue Seite übergeben */
async function rlHandover(){if(!RL)return;const w=RL_T+60-(Date.now()-RL.t0);if(w>0)await new Promise(r=>setTimeout(r,w));
 const nav=$('nav'),R=x=>{const r=x.getBoundingClientRect();return[r.left,r.top,r.width,r.height]},b=document.querySelector('#nav .brand-r b'),bs=b&&getComputedStyle(b);
 try{sessionStorage.setItem(RL_K,JSON.stringify({t0:RL.t0,at:Date.now(),nav:R(nav),bg:getComputedStyle(nav).backgroundColor,mk:R(RL.dom.el),mc:getComputedStyle(RL.dom.el.querySelector('rect')).fill,rad:getComputedStyle(RL.dom.el).borderRadius,html:RL.dom.rla.innerHTML,v:360/RL_V,txt:b&&b.offsetWidth?{r:R(b),f:bs.font,c:bs.color,l:bs.letterSpacing,t:b.textContent}:null}))}catch(e){}}
/* Nach dem Neuladen: weiterdrehen, bis die Daten frisch vom Server da sind */
(()=>{const h=window.__rl;if(!h)return;const T0=Date.now(),iv=setInterval(()=>{const ov=$('rlov'),app=!$('app').hidden,mk=app&&document.querySelector('#nav .brand-r .mk'),other=$('boot').hidden&&!app;
 if(mk&&mk.getBoundingClientRect().width&&!RL){rlStart(h.t0);if(ov)ov.remove()}
 if(RL&&(!syncWait.size||Date.now()-T0>12000)){rlEnd();clearInterval(iv)}
 if(other||Date.now()-T0>15000){if(ov)ov.remove();clearInterval(iv)}},40)})();
