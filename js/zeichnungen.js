/* zeichnungen.js: neue Fahrzeugskizzen aus dem Design-Entwurf vom 30.12.2026.
   ZEICHNUNG.seite(form, farbe) = Seitenansicht, viewBox 10 14 380 142, Front links
   ZEICHNUNG.oben(form, farbe)  = Draufsicht, viewBox 0 0 60 118, Front oben
   form: kompakt | kombi | limousine | suv | van | coupe | pickup (gleiche Schlüssel wie BODIES in basis.js)
   farbe: Hex-Farbe (#rgb, #rrggbb oder #rrggbbaa); alles andere wird zu Grau, es gelangt also kein fremder Text ins SVG.
   Jeder Aufruf vergibt eigene Kennungen für Verläufe, damit viele Autos auf einer Seite sich nicht gegenseitig umfärben.
   Helle Lacke bekommen eine feine Kontur, damit sie auf hellem Grund sichtbar bleiben. */
const ZEICHNUNG=(()=>{
let n=0;
const hex6=h=>{h=String(h||'');if(/^#[0-9a-f]{3,4}$/i.test(h))return'#'+[...h.slice(1,4)].map(x=>x+x).join('');return/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(h)?h.slice(0,7):'#9aa3ad'};
const lum=h=>{const n=parseInt(h.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};
const W={ // Radmitten und Radius
 kompakt:{f:88,r:298,R:25}, kombi:{f:84,r:304,R:25}, limousine:{f:82,r:306,R:25}, suv:{f:88,r:302,R:28.5}, van:{f:82,r:306,R:25.5}, coupe:{f:84,r:304,R:26}, pickup:{f:80,r:312,R:28.5}};
const B={
 kompakt:{body:'M31 122C28 112 29 101 34 95C42 86 78 76 121 71C142 57 162 44 184 39C216 33 262 33 292 39C314 47 330 58 341 70C352 75 359 86 360 98L362 118C362 126 357 131 350 132L40 131C35 130 32 127 31 122Z',
  glass:'M136 71C152 58 169 48 187 44C214 39.500 256 39.500 284 44C299 50 312 59 321 69C262 72 196 73 136 71Z',pil:[[214,40,216,73,5],[283,42,300,71,8]],door:[[214,73,212,126],[288,73,292,98]],han:[[196,84],[270,83]],line:'M46 94C120 84 260 82 356 90',lf:'M33 98C42 91 54 88 66 88C60 95 48 101 34 104Z',lr:'M340 74C350 77 357 84 359 94C349 93 339 87 334 80Z'},
 kombi:{body:'M27 122C24 112 25 102 30 96C38 87 74 78 117 73C138 59 158 46 180 41C214 35 280 35 322 40C338 48 350 62 357 78C363 84 365 92 365 100L366 118C366 126 361 131 354 132L36 131C31 130 28 127 27 122Z',
  glass:'M132 73C148 60 165 50 183 46C214 41.500 274 41 314 45C326 52 334 61 340 72C268 75 194 75 132 73Z',pil:[[212,42,214,75,5],[277,41,284,75,6]],door:[[212,75,210,126],[286,75,292,98]],han:[[194,86],[270,85]],line:'M42 96C118 86 264 84 362 92',lf:'M29 100C38 93 50 90 62 90C56 97 44 103 30 106Z',lr:'M346 78C356 80 363 86 365 97C354 96 343 90 338 83Z',rail:'M196 39C236 34.500 284 34.500 318 38'},
 limousine:{body:'M25 122C22 112 23 103 28 97C36 88 74 80 118 75C140 60 160 47 182 42C206 37 238 37 258 41C282 48 302 62 316 71C336 73 354 76 364 82C369 90 370 100 370 118C370 126 365 131 358 132L34 131C29 130 26 127 25 122Z',
  glass:'M133 75C150 61 167 51 185 47C208 42.500 234 42.500 253 46C272 53 288 63 298 72C240 76 186 77 133 75Z',pil:[[212,43,212,77,5]],door:[[211,77,209,126],[278,75,288,98]],han:[[193,88],[262,87]],line:'M40 98C118 88 262 86 366 93',lf:'M27 101C36 94 48 91 60 91C54 98 42 104 28 107Z',lr:'M338 80C350 79 360 81 366 87C366 92 364 96 362 97C352 95 342 89 338 80Z'},
 suv:{body:'M29 119C27 108 28 92 33 85C42 77 78 70 116 66C134 49 152 35 172 30C208 24 278 24 318 30C332 40 344 55 350 70C358 76 361 86 361 96L362 116C362 124 357 129 350 130L40 129C34 128 30 125 29 119Z',
  glass:'M130 66C145 51 160 40 176 36C208 31 270 31 309 36C320 45 328 54 333 65C264 68 190 68 130 66Z',pil:[[210,32,212,68,5.500],[275,31,284,68,8]],door:[[210,68,208,122],[284,68,288,92]],han:[[192,80],[266,79]],line:'M44 87C118 78 262 76 357 84',lf:'M32 89C42 82 54 79 67 79C61 87 48 93 32 96Z',lr:'M341 72C351 74 358 81 360 92C349 91 339 85 334 77Z',rail:'M188 28.500C230 24 280 24 312 29',clad:1},
 van:{body:'M27 120C25 106 27 90 33 82C42 73 66 66 92 62C108 44 124 28 144 23C196 17 296 17 346 22C356 24 361 40 364 62L367 114C367 124 362 130 354 131L38 130C31 129 28 126 27 120Z',
  glass:'M108 62C120 47 133 34 149 30C200 25 292 25 341 29C347 36 351 48 353 62C276 65 188 65 108 62Z',pil:[[180,26,178,64,6],[262,24,264,64,6]],door:[[178,64,176,124],[264,64,266,104]],han:[[162,78],[250,78]],line:'M42 86C110 77 268 74 364 80',lf:'M31 86C40 77 52 73 64 72C60 82 48 91 31 95Z',lr:'M356 64L364 64L366 96L358 95C356 84 355 74 356 64Z',slide:'M268 71L352 70'},
 coupe:{body:'M23 123C20 113 22 105 27 99C36 90 78 82 126 78C150 62 174 50 200 47C228 45 262 50 290 62C314 70 342 74 360 80C367 88 369 100 368 118C368 126 363 131 356 132L32 131C27 130 24 127 23 123Z',
  glass:'M143 78C162 65 181 55 202 52.500C228 51 256 56 278 66C284 70 286 74 284 76C238 79 190 80 143 78Z',pil:[[240,51,256,79,4]],door:[[252,79,256,122],[150,80,146,122]],han:[[232,89]],line:'M38 100C124 90 262 88 364 92',lf:'M25 103C35 96 47 93 60 93C54 100 42 106 26 109Z',lr:'M330 80C346 79 358 81 364 87C364 92 362 95 360 96C348 95 336 89 330 80Z'},
 pickup:{body:'M23 118C21 107 22 91 27 84C36 76 74 69 112 65C128 49 144 35 162 31C188 27 220 27 238 31C246 42 250 54 252 66L374 67C377 78 378 92 378 112C378 121 373 127 366 128L34 128C28 127 24 124 23 118Z',
  glass:'M126 65C140 51 152 40 167 36.500C190 33 216 33 232 36.500C237 46 240 56 241 66C204 68 164 68 126 65Z',pil:[[194,33,194,68,5]],door:[[193,68,191,120],[246,68,248,120]],han:[[176,79],[230,79]],line:'M38 86C110 77 262 75 374 78',lf:'M26 88C36 81 48 78 61 78C55 86 42 92 26 95Z',lr:'M366 70L375 70L377 92L369 92C366 85 365 77 366 70Z',clad:1}};
function autoSeite(t,col){t=B[t]?t:"kompakt";col=hex6(col);const b=B[t],w=W[t],id='zs'+(++n),dark=lum(col)<.22,ln=dark?'#fff':'#0b0f14',lo=dark?.2:.22,R=w.R,a=R+4.5;
 const arch=x=>`<path d="M${x-a} 134V${150-R}a${a} ${a} 0 0 1 ${2*a} 0V134Z" fill="#14181d"/>`;
 const wheel=x=>`<g transform="translate(${x} ${150-R})"><circle r="${R}" fill="#15181c"/><circle r="${R*.72}" fill="#c9ced4"/><circle r="${R*.72}" fill="none" stroke="#8d949c" stroke-width="1.200"/>${[0,72,144,216,288].map(d=>`<path transform="rotate(${d})" d="M${-R*.1} ${-R*.2}L${-R*.27} ${-R*.64}A${R*.69} ${R*.69} 0 0 0 ${-R*.5} ${-R*.47}L${-R*.2} ${-R*.12}ZM${R*.1} ${-R*.2}L${R*.27} ${-R*.64}A${R*.69} ${R*.69} 0 0 1 ${R*.5} ${-R*.47}L${R*.2} ${-R*.12}Z" fill="#2a2f36"/>`).join('')}<circle r="${R*.13}" fill="#6d747c"/></g>`;
 return `<svg viewBox="10 14 380 142"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${dark?.3:.42}"/><stop offset=".34" stop-color="#fff" stop-opacity="${dark?.1:.1}"/><stop offset=".56" stop-color="#000" stop-opacity=".02"/><stop offset="1" stop-color="#000" stop-opacity="${dark?.35:.3}"/></linearGradient><linearGradient id="${id}g" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#4c5a68"/><stop offset="1" stop-color="#1c232b"/></linearGradient><clipPath id="${id}k"><path d="${b.body}"/></clipPath><clipPath id="${id}w"><path d="${b.glass}"/></clipPath></defs>
<ellipse cx="197" cy="150.500" rx="176" ry="4" fill="#000" opacity=".2"/>
${b.rail?`<path d="${b.rail}" fill="none" stroke="#3a4048" stroke-width="2.600" stroke-linecap="round"/>`:''}
<path d="${b.body}" fill="${col}"${lum(col)>.72?' stroke="#59616a" stroke-width="1.4"':''}/><path d="${b.body}" fill="url(#${id}a)"/>
<g clip-path="url(#${id}k)"><path d="${b.line}" fill="none" stroke="#fff" stroke-opacity="${dark?.28:.5}" stroke-width="1.400"/><path d="M20 ${b.clad?115:121}H380V140H20Z" fill="#1b1f24" opacity="${b.clad?.92:.55}"/>
${b.door.map(d=>`<path d="M${d[0]} ${d[1]}L${d[2]} ${d[3]}" stroke="${ln}" stroke-opacity="${lo}" stroke-width="1.300"/>`).join('')}${b.slide?`<path d="${b.slide}" stroke="${ln}" stroke-opacity="${lo+.1}" stroke-width="2"/>`:''}
<path d="${b.lf}" fill="#eef4f8" stroke="#0b0f14" stroke-opacity=".35" stroke-width=".8"/><path d="${b.lr}" fill="#b3201c"/>
<path d="M22 106h20l6 12H22Z" fill="#14181d" opacity=".8"/>${arch(w.f)}${arch(w.r)}</g>
<path d="${b.glass}" fill="url(#${id}g)"/><g clip-path="url(#${id}w)">${b.pil.map(p=>`<path d="M${p[0]} ${p[1]}L${p[2]} ${p[3]}" stroke="#11151a" stroke-width="${p[4]}"/>`).join('')}<path d="M150 80L190 20h16L166 80Z" fill="#fff" opacity=".1"/></g>
${b.han.map(h=>`<rect x="${h[0]-7}" y="${h[1]}" width="15" height="2.800" rx="1.400" fill="${ln}" fill-opacity="${dark?.35:.4}"/>`).join('')}
<path d="M${t==='van'?128:t==='pickup'?148:156} ${t==='van'?62:t==='suv'||t==='pickup'?65:t==='coupe'?78:72}q-10 -8 -17 -4q-3 4 1 8Z" fill="${col}" stroke="${ln}" stroke-opacity=".25" stroke-width=".8"/>
${wheel(w.f)}${wheel(w.r)}</svg>`}
function autoOben(t,col){t=B[t]?t:"kompakt";col=hex6(col);const id="zo"+(++n),d=lum(col)<.22,big=t==='van'||t==='suv'||t==='pickup',w=big?50:46,L=t==='kompakt'?100:t==='van'?112:108,x=(60-w)/2,y=(118-L)/2,r=x+w,b=y+L,st=d?'#000':'#59616a';
 const ws=t==='van'?[y+17,y+31]:[y+30,y+45],rw=t==='limousine'||t==='coupe'?[b-32,b-20]:t==='pickup'?[y+66,y+72]:[b-15,b-7],roof=[ws[1],rw[0]];
 return `<svg viewBox="0 0 60 118"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".18" stop-color="#fff" stop-opacity="${d?.12:.18}"/><stop offset=".5" stop-color="#fff" stop-opacity="${d?.16:.3}"/><stop offset=".82" stop-color="#fff" stop-opacity="${d?.1:.12}"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>
<rect x="${x+1}" y="${y+3}" width="${w}" height="${L}" rx="13" fill="#000" opacity=".22"/>
<path d="M${x-1} ${ws[1]-6}l-4.500 2q-1 4 1.500 5l4 -2ZM${r+1} ${ws[1]-6}l4.500 2q1 4 -1.500 5l-4 -2Z" fill="${col}" stroke="${st}" stroke-width=".6"/>
<path d="M${x+12} ${y+1}Q30 ${y-3} ${r-12} ${y+1}Q${r-1} ${y+4} ${r} ${y+18}L${r} ${b-14}Q${r-1} ${b-2} ${r-10} ${b-1}Q30 ${b+1} ${x+10} ${b-1}Q${x+1} ${b-2} ${x} ${b-14}L${x} ${y+18}Q${x+1} ${y+4} ${x+12} ${y+1}Z" fill="${col}" stroke="${st}" stroke-width=".9"/>
<path d="M${x+12} ${y+1}Q30 ${y-3} ${r-12} ${y+1}Q${r-1} ${y+4} ${r} ${y+18}L${r} ${b-14}Q${r-1} ${b-2} ${r-10} ${b-1}Q30 ${b+1} ${x+10} ${b-1}Q${x+1} ${b-2} ${x} ${b-14}L${x} ${y+18}Q${x+1} ${y+4} ${x+12} ${y+1}Z" fill="url(#${id})"/>
<path d="M${x+5} ${ws[0]+3}Q30 ${ws[0]-6} ${r-5} ${ws[0]+3}L${r-9} ${ws[1]+1}Q30 ${ws[1]-4} ${x+9} ${ws[1]+1}Z" fill="#1d252e"/>
<path d="M${x+9} ${rw[0]}Q30 ${rw[0]+3} ${r-9} ${rw[0]}L${r-6} ${rw[1]}Q30 ${rw[1]+4} ${x+6} ${rw[1]}Z" fill="#1d252e"/>
<path d="M${x+3.5} ${ws[0]+9}L${x+7} ${roof[0]+3}L${x+7} ${roof[1]-2}L${x+3.5} ${rw[1]-3}ZM${r-3.5} ${ws[0]+9}L${r-7} ${roof[0]+3}L${r-7} ${roof[1]-2}L${r-3.5} ${rw[1]-3}Z" fill="#26303a"/>
${t==='pickup'?`<rect x="${x+5}" y="${rw[1]+2}" width="${w-10}" height="${b-rw[1]-7}" rx="2" fill="#22272d"/>`:''}
<path d="M${x+9} ${ws[0]-5}L${x+13} ${y+5}M${r-9} ${ws[0]-5}L${r-13} ${y+5}" stroke="${d?'#fff':'#000'}" stroke-opacity=".16" stroke-width="1"/>
<path d="M${x+2.5} ${y+9}q2 -5 7 -6l1 2.500q-5 1.500 -7 5ZM${r-2.5} ${y+9}q-2 -5 -7 -6l-1 2.500q5 1.500 7 5Z" fill="#f3f7fa" stroke="#6b737b" stroke-width=".4"/>
<path d="M${x+3} ${b-5}q3 3 8 3.200v-2.500q-5 -.6 -7.500 -3ZM${r-3} ${b-5}q-3 3 -8 3.200v-2.500q5 -.6 7.500 -3Z" fill="#c02a22"/></svg>`}
return{seite:autoSeite,oben:autoOben}})();
