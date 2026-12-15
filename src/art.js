// Original procedural sprites, arena painting, particles and animation for Royale Duel.
// Every figure is drawn from simple generic parts (bodies, tunics, hats, weapons) - no copied artwork.
(function(){
const TEAM=[{m:'#3b82f6',d:'#1e3a8a',l:'#93c5fd',k:'#2563eb'},{m:'#ef4444',d:'#7f1d1d',l:'#fca5a5',k:'#dc2626'}];
const SKIN={s:'#f1c59b',g:'#7cc85a',b:'#ece4cf',d:'#7c5c9c',o:'#9a7b5a',i:'#bfe9ff',p:'#e9a0c4',z:'#c9b8f0'};
// style: body|weapon|hat|skin|accent  (accent: variant colour or element)
const S={
 skel:'skel|sword|none|b', gob:'gob|dagger|none|g', spear:'gob|spear|hood|g', barb:'h|sword|horns|s', bat:'bat', firesp:'spirit|fire',
 golemite:'golem|stone', egolemite:'golem|elixir', eblob:'golem|elixir', brawler:'gob|fists|bandana|g', pup:'drake|lava', recruit:'h|spear|helm|s|shield',
 bushgob:'gob|dagger|leaf|g', chog:'beast|pig', musk:'h|gun|hat|s', egg:'egg', trooper:'skel|sword|helm|b', sneaky:'h|bow|hood|s', general:'skel|sword|crown|b|shield',
 decoy:'gob|dagger|none|g', soldier:'skel|sword|helm|b', cannonB:'cannon', dpmount:'beast|horse|rider', turret:'turret', guardian:'h|sword|helm|s|shield|big',
 monster:'h|fists|none|g|bolt|big', rider:'h|bow|hood|s', runner:'gob|none|bandana|g', tomb:'skel|club|none|b|big', snowman:'snowman', banner:'banner', ghost:'ghost', kami:'gob|bomb|helm|g',
 'electro-spirit':'spirit|elec','ice-spirit':'spirit|ice','heal-spirit':'spirit|heal', berserker:'h|axe|bandana|s', bomber:'skel|bomb|none|b', archers:'h|bow|hood|s',
 cannon:'cannon', firecracker:'h|gun|cap|s|fire', knight:'h|sword|helm|s|shield', minions:'imp', 'minion-horde':'imp', 'skeleton-barrel':'barrelfly', mortar:'mortar',
 'skeleton-dragons':'drake|bone', tesla:'tesla', rascals:'h|club|cap|s||big', 'rascals:1':'h|bow|hair|s', 'elite-barbarians':'h|sword|horns|s|gold', 'royal-giant':'h|gun|none|s||big',
 'ice-golem':'golem|ice', 'suspicious-bush':'bush', 'dart-goblin':'gob|bow|mask|g', 'elixir-golem':'golem|elixir', 'mega-minion':'imp|armor', tombstone:'tombstone',
 'battle-healer':'h|club|hair|s|heal', 'battle-ram':'logram', 'bomb-tower':'bombtower', 'flying-machine':'machine', furnace:'furnace', 'goblin-cage':'cage',
 'goblin-demolisher':'gob|bomb|helm|g', 'goblin-hut':'hut', 'hog-rider':'beast|hog|rider', 'mini-pekka':'robot|small', 'minion-giant':'imp|big', musketeer:'h|gun|hat|s',
 valkyrie:'h|axe|hair|s', zappies:'robot|elec', giant:'h|fists|none|s||big', 'inferno-tower':'inferno', 'royal-hogs':'beast|hog', wizard:'h|staff|wizhat|s|fire',
 'barbarian-hut':'hut', 'elixir-collector':'collector', 'wall-breakers':'skel|keg|none|b', guards:'skel|spear|helm|b|shield', 'baby-dragon':'drake|green',
 'dark-prince':'beast|horse|rider|dark', 'goblin-drill':'drill', hunter:'h|gun|cap|s', 'rune-giant':'h|club|none|z|rune|big', balloon:'balloon', bowler:'h|ball|none|o||big',
 'cannon-cart':'cart', 'electro-dragon':'drake|elec', executioner:'h|axe|mask|s', prince:'beast|horse|rider|lance', witch:'h|staff|wizhat|s|bone', 'giant-skeleton':'skel|bomb|none|b||big',
 'goblin-giant':'h|fists|none|g||big', 'x-bow':'xbow', 'electro-giant':'h|fists|none|s|elec|big', pekka:'robot|big', golem:'golem|stone|big',
 bandit:'h|dagger|mask|s', fisherman:'h|rod|cap|s', 'ice-wizard':'h|staff|wizhat|i|ice', miner:'h|pick|helm|s', princess:'h|bow|crown|s', 'royal-ghost':'ghost',
 'electro-wizard':'h|staff|wizhat|s|elec', 'inferno-dragon':'drake|fire', lumberjack:'h|axe|cap|s', 'magic-archer':'h|bow|hood|s|magic', 'mother-witch':'h|staff|wizhat|d|magic',
 'night-witch':'h|staff|horns|d|magic', phoenix:'bird', 'goblin-machine':'robot|gob', 'ram-rider':'beast|ram|rider', ronin:'h|sword|hat|s', sparky:'cart|elec',
 'spirit-empress':'h|staff|crown|p|magic', 'spirit-empress:air':'spirit|magic|big', 'lava-hound':'drake|lava|big', 'mega-knight':'h|club|helm|s|dark|big',
 'archer-queen':'h|bow|crown|s|magic', 'barbarian-king':'h|sword|crown|s|gold|big', 'little-prince':'h|gun|crown|s', 'golden-knight':'h|sword|helm|s|gold', 'mighty-miner':'h|pick|helm|s||big',
 'skeleton-king':'skel|club|crown|b||big', goblinstein:'gob|staff|goggles|g|elec', monk:'h|fists|none|s', 'boss-bandit':'h|dagger|mask|s|gold',
 king:'h|none|crown|s|gold|big', 'tw:tower-princess':'h|bow|crown|s', 'tw:cannoneer':'h|gun|cap|s', 'tw:dagger-duchess':'h|dagger|crown|s', 'tw:royal-chef':'h|pan|chef|s',
};
const ELEM={fire:['#fb923c','#fde047'],ice:['#7dd3fc','#e0f2fe'],elec:['#67e8f9','#f0f9ff'],heal:['#4ade80','#dcfce7'],magic:['#c084fc','#f5d0fe'],lava:['#f97316','#7c2d12'],
  green:['#4ade80','#166534'],bone:['#e7e5e4','#78716c'],stone:['#a8a29e','#57534e'],elixir:['#d946ef','#701a75'],gold:['#facc15','#a16207'],dark:['#4b5563','#111827'],rune:['#a78bfa','#4c1d95']};
function style(k){ const s=(S[k]||'h|sword|none|s').split('|'); return {body:s[0],w:s[1]||'',hat:s[2]||'',skin:SKIN[s[3]]||s[3]||SKIN.s,acc:s[4]||'',big:(s[5]||s[2])==='big'||s.includes('big')}; }

let ctx=null; const LWM=1.75;
const P=(f)=>{ctx.beginPath();f();};
function circ(x,y,r,fill,stroke,lw){ ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.lineWidth=(lw||1.2)*LWM;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke();} }
function ell(x,y,rx,ry,fill,stroke,lw){ ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.lineWidth=(lw||1.2)*LWM;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke();} }
function rr(x,y,w,h,r,fill,stroke,lw){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.lineWidth=(lw||1.2)*LWM;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke();} }
function line(x1,y1,x2,y2,col,w){ ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.strokeStyle=col; ctx.lineWidth=w; ctx.lineCap='round'; ctx.stroke(); }
function poly(pts,fill,stroke,lw){ ctx.beginPath(); ctx.moveTo(pts[0],pts[1]); for(let i=2;i<pts.length;i+=2) ctx.lineTo(pts[i],pts[i+1]); ctx.closePath(); if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.lineWidth=(lw||1.2)*LWM;ctx.strokeStyle=stroke;ctx.lineJoin='round';ctx.stroke();} }
const OL='#2a1d14';
function shine(x,y,rx,ry,a=.28){ ctx.save(); ctx.globalAlpha*=a; ell(x,y,rx,ry,'#ffffff'); ctx.restore(); }

/* ---------------- weapons ---------------- */
function weapon(w,st,a,T){ // drawn at hand origin, pointing "up-forward" rotated by caller
  const acc=ELEM[st.acc]||ELEM.magic;
  switch(w){
    case 'sword': line(0,0,0,-11,'#e5e7eb',2.4); line(0,-11,0,-12.5,'#fff',1.4); line(-3,-1,3,-1,'#a16207',2); break;
    case 'axe': line(0,2,0,-11,'#7c4a1e',1.8); poly([0,-11,6,-13,7,-7,0,-7],'#d1d5db',OL,.8); break;
    case 'club': line(0,2,0,-9,'#7c4a1e',2.6); circ(0,-10,3.2,st.acc==='rune'?'#a78bfa':'#8b5a2b',OL,.8); break;
    case 'spear': line(0,4,0,-14,'#8b5a2b',1.4); poly([0,-18,-1.8,-13,1.8,-13],'#d1d5db',OL,.6); break;
    case 'dagger': line(0,0,0,-6,'#e5e7eb',1.8); line(-2,0,2,0,'#78350f',1.6); break;
    case 'pick': line(0,2,0,-10,'#7c4a1e',1.8); ctx.beginPath(); ctx.arc(0,-6,6,-2.5,-.6); ctx.strokeStyle='#9ca3af'; ctx.lineWidth=2.2; ctx.stroke(); break;
    case 'staff': { line(0,5,0,-12,'#6b3f1d',1.6); const p=1+.25*Math.sin(T/150); ctx.save(); ctx.shadowColor=acc[0]; ctx.shadowBlur=8*p; circ(0,-13.5,2.6*p,acc[0]); circ(0,-13.5,1.2,acc[1]); ctx.restore(); break; }
    case 'bow': { ctx.beginPath(); ctx.arc(-3,-4,8,-1.1,1.1); ctx.strokeStyle='#8b5a2b'; ctx.lineWidth=1.8; ctx.stroke(); const pull=a>0&&a<.6?3*(1-a):0; line(-3+8*Math.cos(-1.1),-4+8*Math.sin(-1.1),-3-pull,-4,'#f5f5f4',.6); line(-3-pull,-4,-3+8*Math.cos(1.1),-4+8*Math.sin(1.1),'#f5f5f4',.6); if(pull) line(-3-pull,-4,8,-4,'#fef3c7',1); break; }
    case 'gun': rr(-1.5,-11,3,11,1,'#57534e',OL,.6); rr(-2,-2,4,4,1,'#7c4a1e'); if(a>0&&a<.3){ ctx.save(); ctx.shadowColor='#fde047'; ctx.shadowBlur=10; poly([0,-11,-3,-16,0,-14,3,-16],'#fde047'); ctx.restore(); } break;
    case 'rod': line(0,2,0,-15,'#a16207',1.2); line(0,-15,5,-6,'#e5e7eb',.5); break;
    case 'pan': line(0,2,0,-5,'#57534e',1.5); ell(0,-8,4,3,'#374151',OL,.6); ell(0,-9,2.5,1.3,'#fcd34d'); break;
    case 'bomb': circ(0,-4,4,'#1f2937',OL,.8); line(0,-8,1.5,-10,'#a16207',1); circ(1.5,-10.5,1+Math.random(),'#fde047'); break;
    case 'keg': rr(-5,-9,10,10,2,'#8b5a2b',OL,.8); line(-5,-6,5,-6,'#57534e',1); line(-5,-2,5,-2,'#57534e',1); circ(0,-10,1.3,'#fde047'); break;
    case 'ball': circ(0,-4,4.8,'#4b5563',OL,.8); circ(-1.5,-5.5,.8,'#111'); circ(1.2,-5.8,.8,'#111'); break;
    case 'lance': line(0,4,0,-16,'#e5e7eb',2); poly([0,-19,-2,-15,2,-15],'#facc15'); break;
  }
}
/* ---------------- hats ---------------- */
function hat(h,st,tm){
  switch(h){
    case 'helm': ctx.beginPath(); ctx.arc(0,-10,5,Math.PI,0); ctx.lineTo(5,-9); ctx.lineTo(-5,-9); ctx.closePath(); ctx.fillStyle=st.acc==='gold'?'#facc15':st.acc==='dark'?'#374151':'#9ca3af'; ctx.fill(); ctx.strokeStyle=OL; ctx.lineWidth=.8; ctx.stroke(); line(-5,-9.5,5,-9.5,'#6b7280',1); break;
    case 'hood': poly([-5.2,-8,0,-17,5.2,-8,4,-6,-4,-6],tm.d,OL,.8); break;
    case 'crown': poly([-4,-13,-4,-17,-2,-15,0,-18,2,-15,4,-17,4,-13],'#facc15',OL,.7); circ(0,-15.5,.8,'#ef4444'); break;
    case 'wizhat': poly([-6.5,-12,6.5,-12,1,-24,-1,-23],tm.d,OL,.8); line(-6,-12.3,6,-12.3,'#facc15',1.4); break;
    case 'horns': ctx.beginPath(); ctx.arc(0,-10,5,Math.PI,0); ctx.fillStyle='#9ca3af'; ctx.fill(); poly([-4.5,-12,-8.5,-17,-5.5,-11],'#f5f5f4',OL,.6); poly([4.5,-12,8.5,-17,5.5,-11],'#f5f5f4',OL,.6); break;
    case 'cap': ctx.beginPath(); ctx.arc(0,-11,4.8,Math.PI,0); ctx.fillStyle=tm.k; ctx.fill(); rr(1,-12,6,1.6,.8,tm.d); break;
    case 'hair': ell(-2,-9,5.5,6,'#92400e'); break;
    case 'bandana': rr(-4.8,-13,9.6,2.6,1,tm.k); line(-4.8,-12,-8,-10,tm.k,1.4); break;
    case 'mask': rr(-4.6,-11.6,9.2,2.4,1,'#111827'); circ(1.6,-10.4,.6,'#fff'); break;
    case 'hat': ell(0,-12.5,8,1.8,tm.d,OL,.6); rr(-3.6,-17,7.2,5,2,tm.d); break;
    case 'chef': rr(-3.5,-18,7,6,2,'#fff',OL,.5); circ(-2.5,-18,2.4,'#fff'); circ(2.5,-18,2.4,'#fff'); circ(0,-19.5,2.6,'#fff'); break;
    case 'goggles': rr(-4.6,-12,9.2,2.6,1,'#78350f'); circ(1.3,-10.7,1.5,'#a5f3fc',OL,.5); circ(-1.9,-10.7,1.5,'#a5f3fc',OL,.5); break;
    case 'leaf': ell(0,-14,4,2,'#22c55e'); break;
  }
}
/* ---------------- humanoid ---------------- */
function humanoid(st,tm,an,T){
  const walk=an.moving?Math.sin(an.ph*10):0, bob=an.moving?Math.abs(Math.cos(an.ph*10))*1.2:Math.sin(T/400+an.seed)*.4;
  const a=an.atk; // 0..1 progress of attack anim, -1 if none
  const big=st.big, goblin=st.body==='gob', skel=st.body==='skel';
  ctx.translate(0,-bob);
  // legs
  const legC=skel?'#e7e5e4':tm.d;
  ctx.save(); ctx.translate(-2,3); ctx.rotate(walk*.6); rr(-1.4,0,2.8,6.5,1.2,legC,OL,.6); rr(-1.8,5.5,3.6,1.8,.8,'#3f2a1a'); ctx.restore();
  ctx.save(); ctx.translate(2,3); ctx.rotate(-walk*.6); rr(-1.4,0,2.8,6.5,1.2,legC,OL,.6); rr(-1.8,5.5,3.6,1.8,.8,'#3f2a1a'); ctx.restore();
  // back arm
  ctx.save(); ctx.translate(-4.5,-3.5); ctx.rotate(-walk*.5+.2); rr(-1.3,0,2.6,6,1.2,skel?'#e7e5e4':st.skin,OL,.5); ctx.restore();
  // torso
  if(skel){ rr(-3.8,-5.5,7.6,8.5,3,'#e7e5e4',OL,.7); for(let i=0;i<3;i++) line(-2.5,-3.5+i*2.2,2.5,-3.5+i*2.2,'#a8a29e',.8); rr(-4,-6.2,8,2,1,tm.k); }
  else { rr(-5,-6,10,9.5,3.6,tm.m,OL,.8); shine(-1.8,-3.6,2.4,1.6,.25); rr(-5,1,10,1.8,.6,'#78350f'); if(st.acc==='gold') line(-4,-5,4,1,'#facc15',1.2); if(st.acc==='dark') rr(-4.6,-6,9.2,4,2,'#374151'); }
  if(st.acc==='shield'||st.w==='sword'&&st.hat==='helm'&&!big){ ctx.save(); ctx.translate(-5,-1); circ(0,0,4,tm.k,OL,.8); circ(0,0,1.6,'#facc15'); ctx.restore(); }
  // head
  if(st.hat==='hair') hat('hair',st,tm);
  const hy=-10.5;
  if(skel){ circ(0,hy,5.6,'#f5f5f4',OL,.8); shine(-1.6,hy-2.2,2.6,1.6); ell(2,hy-.2,1.5,1.8,'#2a1d14'); ell(-1.4,hy-.2,1.3,1.6,'#2a1d14'); rr(-1.8,hy+2.8,4,1.4,.5,'#d6d3d1'); }
  else { if(goblin){ poly([-4,hy,-9.5,hy-3.5,-4.5,hy+2],st.skin,OL,.6); poly([4,hy,9.5,hy-3.5,4.5,hy+2],st.skin,OL,.6); }
    circ(0,hy,5.6,st.skin,OL,.8); shine(-1.8,hy-2.4,2.6,1.6,.3);
    ell(2.3,hy-.3,1.25,1.55,'#fff'); ell(-.9,hy-.3,1.15,1.45,'#fff'); circ(2.6,hy-.1,.72,'#2a1d14'); circ(-.6,hy-.1,.66,'#2a1d14');
    line(1.2,hy-2.1,3.4,hy-2.5,'#3f2a1a',.8); line(-2,hy-2.4,.1,hy-2.1,'#3f2a1a',.8);
    if(an.hurt>0) line(.4,hy+3,2.8,hy+2.6,'#7f1d1d',.9); else { ctx.beginPath(); ctx.arc(1.4,hy+2.2,1.3,.2,2.6); ctx.strokeStyle='#7f1d1d'; ctx.lineWidth=.7; ctx.stroke(); }
    circ(4.2,hy+1.2,.9,'rgba(244,114,128,.35)'); }
  hat(st.hat,st,tm);
  if(st.acc==='bolt'){ line(-4,hy-1,-1,hy-4,'#67e8f9',1); }
  // front arm + weapon
  let ang=walk*.5-.3;
  if(a>=0){ const melee=['sword','axe','club','dagger','pick','fists','pan','lance','spear'].includes(st.w);
    if(melee) ang=a<.35?-2.2+a/.35*.4:-1.8+(a-.35)/.65*3.1; else ang=-1.45-(a<.2?a*1.5:0); }
  else if(['bow','gun','staff'].includes(st.w)) ang=-1.2+walk*.2;
  ctx.save(); ctx.translate(4.5,-3.5); ctx.rotate(ang);
  rr(-1.3,0,2.6,6,1.2,skel?'#e7e5e4':st.skin,OL,.5);
  ctx.translate(0,6); ctx.rotate(Math.PI); if(st.w==='fists'){ circ(0,0,2,skel?'#e7e5e4':st.skin,OL,.6); } else weapon(st.w,st,a,T);
  ctx.restore();
  if(st.acc&&ELEM[st.acc]&&['elec','fire','ice','magic','heal','rune'].includes(st.acc)&&st.w!=='staff'&&Math.random()<.15) spark(an.wx,an.wy-.6,ELEM[st.acc][0]);
}
/* ---------------- creatures ---------------- */
function beast(st,tm,an,T){
  const kind=st.w, walk=an.moving?Math.sin(an.ph*12):0;
  const col={hog:'#f2a7a1',pig:'#9d7bd8',ram:'#f5f5f4',horse:st.acc==='dark'?'#374151':'#8b5a2b'}[kind]||'#a16207';
  for(const [lx,s] of [[-5,1],[-2,-1],[3,1],[6,-1]]){ ctx.save(); ctx.translate(lx,3); ctx.rotate(walk*.5*s); rr(-1.1,0,2.2,6,1,kind==='ram'?'#57534e':col,OL,.5); ctx.restore(); }
  ell(0,0,9,5.5,col,OL,.9); shine(-2,-2.4,4,1.6);
  if(kind==='ram'){ for(let i=-6;i<=6;i+=3) circ(i,-3,2.6,'#fff'); }
  if(kind==='horse'){ rr(-7,-3,14,4,2,tm.m); line(6,-6,9,-1,'#1f2937',2); }
  // head
  ctx.save(); ctx.translate(9,-3);
  if(kind==='horse'){ rr(-2,-6,5,9,2,col,OL,.8); circ(1.5,-4,.8,'#111'); rr(-1,-8,2,3,1,'#1f2937'); }
  else { circ(0,0,4.5,col,OL,.8); ell(3.6,1,2.3,1.8,kind==='ram'?'#d6d3d1':'#f9c6c0',OL,.5); circ(4.2,.6,.5,'#111'); circ(1,-1.6,.8,'#111');
    if(kind==='hog'||kind==='pig') poly([2.5,2.5,4.5,5,3.5,2],'#fff');
    if(kind==='ram'){ ctx.beginPath(); ctx.arc(-1,-1,3.6,-2.8,.8); ctx.strokeStyle='#a8a29e'; ctx.lineWidth=2; ctx.stroke(); } }
  ctx.restore();
  ell(0,-4.5,4,1.6,tm.k);
  if(st.hat==='rider'){ ctx.save(); ctx.translate(-.5,-8); ctx.scale(.7,.7); humanoid({body:'h',w:st.acc==='lance'?'lance':kind==='ram'?'bow':'club',hat:kind==='horse'?'helm':'hood',skin:SKIN.s,acc:st.acc==='dark'?'dark':''},tm,{...an,moving:false},T); ctx.restore(); }
}
function wings(x,y,span,flap,col,dark){ for(const s of [-1,1]){ ctx.save(); ctx.translate(x,y); ctx.scale(s,1); ctx.rotate(-.3+flap*.6); poly([0,0,span,-span*.6,span*.75,0,span*.9,span*.35,span*.3,span*.2],col,dark,.7); ctx.restore(); } }
function drake(st,tm,an,T){
  const e=ELEM[st.w]||ELEM.green, flap=Math.sin(T/110+an.seed);
  wings(-1,-2,10,flap,e[0],OL);
  ctx.beginPath(); ctx.moveTo(-6,1); ctx.quadraticCurveTo(-13,4+Math.sin(T/200)*2,-15,-1); ctx.strokeStyle=e[0]; ctx.lineWidth=2.5; ctx.stroke();
  ell(0,0,7,5,e[0],OL,.9); shine(-1.6,-2.2,3,1.4); ell(0,1.5,4.5,2.6,tm.l);
  circ(7,-4,4,e[0],OL,.8); circ(8.5,-5,.9,'#111'); poly([5.5,-7.5,4,-11,7,-8],e[1]); rr(9,-3.5,3,2,1,e[0]);
  if(an.atk>=0&&an.atk<.5){ const c=st.w==='elec'?'#a5f3fc':st.w==='fire'||st.w==='lava'?'#fb923c':'#86efac'; circ(13,-3,2.5+an.atk*4,c); }
  ell(0,-4.5,2.5,1,tm.k);
}
function imp(st,tm,an,T){
  const flap=Math.sin(T/80+an.seed), big=st.w==='big', armor=st.w==='armor';
  wings(0,-2,9,flap,tm.d,OL);
  circ(0,0,6,tm.m,OL,.9); if(armor){ ctx.beginPath(); ctx.arc(0,-1,6,Math.PI,0); ctx.fillStyle='#6b7280'; ctx.fill(); }
  poly([-4,-4,-6,-9,-2,-5],'#f5f5f4'); poly([4,-4,6,-9,2,-5],'#f5f5f4');
  circ(2,-1,1.2,'#fde047'); circ(-1,-1,1.1,'#fde047'); if(an.atk>=0&&an.atk<.4) circ(8,1,2+an.atk*5,tm.l);
}
function bat(st,tm,an,T){ const f=Math.sin(T/60+an.seed); wings(0,0,7,f,'#3f3f46',OL); circ(0,0,3.4,'#52525b',OL,.7); circ(1.2,-.6,.7,'#f87171'); circ(-1,-.6,.6,'#f87171'); poly([-2,-2.5,-3,-5,-.8,-3],'#52525b'); poly([2,-2.5,3,-5,.8,-3],'#52525b'); ell(0,3,1.6,.8,tm.k); }
function bird(st,tm,an,T){ const f=Math.sin(T/90+an.seed); wings(0,-1,11,f,'#f97316','#7c2d12'); ell(0,0,5,4,'#fb923c',OL,.8); circ(5,-3,3,'#fdba74',OL,.7); poly([7.5,-3.5,10,-2.5,7.5,-1.8],'#facc15'); circ(5.8,-3.6,.7,'#111');
  for(let i=0;i<3;i++) circ(-6-i*2,1+Math.sin(T/100+i)*1.5,2-i*.5,i?'#fde047':'#f97316'); ell(0,-3.5,2,1,tm.k); }
function golem(st,tm,an,T){
  const e=ELEM[st.w]||ELEM.stone, walk=an.moving?Math.sin(an.ph*6):0, slam=an.atk>=0?Math.sin(an.atk*Math.PI):0;
  rr(-6,3,4,6,2,e[1]); rr(2,3,4,6,2,e[1]);
  ctx.save(); ctx.translate(-8,-3); ctx.rotate(.3+walk*.3-slam*1.2); rr(-2.5,0,5,9,2.5,e[0],OL,.8); ctx.restore();
  ctx.save(); ctx.translate(8,-3); ctx.rotate(-.3-walk*.3-slam*1.2); rr(-2.5,0,5,9,2.5,e[0],OL,.8); ctx.restore();
  poly([-7,-8,-2,-12,5,-11,8,-5,7,4,-6,5,-8,-1],e[0],OL,1); shine(-2,-8,3.4,1.8);
  line(-3,-6,0,-2,e[1],.9); line(2,-1,5,2,e[1],.9);
  ctx.save(); ctx.shadowColor=st.w==='lava'?'#f97316':st.w==='elixir'?'#f0abfc':st.w==='ice'?'#e0f2fe':'#fde047'; ctx.shadowBlur=6;
  circ(-1.6,-7,1.3,ctx.shadowColor); circ(2.4,-7,1.3,ctx.shadowColor); ctx.restore();
  rr(-3,-.5,6,2,1,tm.k);
}
function spirit(st,tm,an,T){
  const e=ELEM[st.w]||ELEM.fire, bob=Math.sin(T/160+an.seed)*1.5;
  ctx.translate(0,-3+bob);
  ctx.save(); ctx.shadowColor=e[0]; ctx.shadowBlur=12; circ(0,0,5.5,e[0]); ctx.restore();
  circ(0,0,3.4,e[1]); circ(1.4,-.8,.8,'#111'); circ(-1,-.8,.7,'#111');
  for(let i=0;i<3;i++){ const a=T/200+i*2.1; circ(Math.cos(a)*7,Math.sin(a)*3.5,1.2,e[0]); }
  ell(0,6.5,2.5,.8,tm.k);
}
function robot(st,tm,an,T){
  const big=st.w==='big', small=st.w==='small', walk=an.moving?Math.sin(an.ph*9):0, gob=st.w==='gob', el=st.w==='elec';
  rr(-4.5,2,3,7,1,'#4b5563',OL,.6); rr(1.5,2,3,7,1,'#4b5563',OL,.6);
  if(gob){ rr(-7,-6,14,9,3,'#6b7280',OL,.9); circ(-4,3,3,'#374151',OL,.6); circ(4,3,3,'#374151',OL,.6); ctx.save(); ctx.translate(0,-9); ctx.scale(.6,.6); humanoid({body:'gob',w:'none',hat:'goggles',skin:SKIN.g},tm,{...an,moving:false},T); ctx.restore(); }
  else { rr(-5.5,-7,11,10,3,'#4b5563',OL,.9); rr(-4.5,-13,9,6,2.5,'#374151',OL,.8);
    ctx.save(); ctx.shadowColor=el?'#67e8f9':'#f472b6'; ctx.shadowBlur=6; rr(-3,-11,6,1.8,.8,el?'#67e8f9':'#f472b6'); ctx.restore(); }
  rr(-5.5,-2,11,2,.6,tm.m);
  const ang=an.atk>=0?(-2+an.atk*3):-.4+walk*.4;
  ctx.save(); ctx.translate(5.5,-5); ctx.rotate(ang); rr(-1.5,0,3,7,1,'#6b7280',OL,.6); if(!el&&!gob){ ctx.translate(0,7); ctx.rotate(Math.PI); line(0,0,0,-10,'#d1d5db',2.4);} else if(el&&an.atk>=0&&an.atk<.4) circ(0,8,2.5,'#a5f3fc'); ctx.restore();
}
function ghost(st,tm,an,T){ ctx.globalAlpha*=.75; const w=Math.sin(T/200+an.seed);
  ctx.beginPath(); ctx.moveTo(-6,6); ctx.quadraticCurveTo(-7,-12,0,-12); ctx.quadraticCurveTo(7,-12,6,6); for(let i=0;i<4;i++) ctx.lineTo(4.5-i*3.5,6+((i+(T/150|0))%2?2.5:0)); ctx.closePath(); ctx.fillStyle='#e0e7ff'; ctx.fill(); ctx.strokeStyle=OL; ctx.lineWidth=.7; ctx.stroke();
  circ(1.8,-6,1.2,'#1e1b4b'); circ(-1.2,-6,1,'#1e1b4b'); ell(0,-11,4,1.2,tm.k);
  ctx.save(); ctx.translate(5,-2); ctx.rotate(an.atk>=0?-2+an.atk*3:-.3+w*.1); ctx.rotate(Math.PI); weapon('sword',st,an.atk,T); ctx.restore(); }
function bush(st,tm,an,T){ const w=Math.sin(T/250+an.seed)*.6; for(const [x,y,r] of [[-4,1,4.5],[3,0,5],[0,-3,5],[-1,3,4]]) circ(x+w,y,r,'#16a34a',OL,.6); circ(-1,-1,1,'#fde047'); circ(2,-1,1,'#fde047'); ell(0,6,3,1,tm.k); }
function egg(st,tm,an,T){ ctx.rotate(Math.sin(T/120)*.15); ell(0,0,4.5,6,'#fde68a',OL,.8); circ(-1,-2,1,'#f97316'); circ(1.5,1.5,.8,'#f97316'); ell(0,6,2.5,.8,tm.k); }
function barrelFly(st,tm,an,T){ rr(-5,-4,10,9,2.5,'#8b5a2b',OL,.8); line(-5,-1,5,-1,'#57534e',1); line(-5,2.5,5,2.5,'#57534e',1); line(0,-4,0,-8,'#57534e',1);
  const sp=T/30; line(-6*Math.cos(sp),-8,6*Math.cos(sp),-8,'#d1d5db',1.5); circ(0,-1,1.6,'#f5f5f4'); rr(-2,4.5,4,1.4,.6,tm.k); }
function balloon(st,tm,an,T){ const sw=Math.sin(T/400+an.seed)*1.2; ctx.translate(sw,0);
  ell(0,-7,8,9,tm.m,OL,1); for(const x of [-4,0,4]) { ctx.beginPath(); ctx.ellipse(0,-7,Math.abs(x)+1,9,0,0,Math.PI*2); ctx.strokeStyle=tm.d; ctx.lineWidth=.7; ctx.stroke(); }
  line(-4,1,-3,5,'#78350f',.7); line(4,1,3,5,'#78350f',.7); rr(-4,5,8,4,1,'#8b5a2b',OL,.7); circ(0,10.5,2.2,'#1f2937'); }
function logram(st,tm,an,T){ const walk=an.moving?Math.sin(an.ph*12):0; rr(-10,-3,20,6,3,'#92400e',OL,.9); ell(10,0,2,3,'#d97706',OL,.6); circ(10,0,1,'#92400e');
  for(const lx of [-6,4]){ ctx.save(); ctx.translate(lx,0); ctx.scale(.55,.55); ctx.translate(0,-2); humanoid({body:'h',w:'fists',hat:'horns',skin:SKIN.s},tm,{...an,atk:-1},T); ctx.restore(); } line(-10,-1,10,-1,tm.k,1); }
function machine(st,tm,an,T){ rr(-8,-2,16,6,3,'#a16207',OL,.8); line(-8,-2,-10,-8,'#78350f',1.2); const sp=T/25; line(-10-6*Math.cos(sp),-8,-10+6*Math.cos(sp),-8,'#e5e7eb',1.6);
  rr(2,-6,7,3,1,'#57534e',OL,.6); if(an.atk>=0&&an.atk<.3) circ(10,-4.5,2,'#fde047'); ctx.save(); ctx.translate(-2,-3); ctx.scale(.45,.45); humanoid({body:'h',w:'none',hat:'goggles',skin:SKIN.s},tm,{...an,moving:false,atk:-1},T); ctx.restore(); rr(-8,2,16,1.6,.6,tm.k); }
function cart(st,tm,an,T){ const sp=an.moving?an.ph*8:0; rr(-8,-3,16,6,2,'#78350f',OL,.8); for(const x of [-5,5]){ circ(x,4,3,'#57534e',OL,.7); line(x-3*Math.cos(sp),4-3*Math.sin(sp),x+3*Math.cos(sp),4+3*Math.sin(sp),'#a8a29e',.8); }
  if(st.w==='elec'){ const ch=an.atk>=0?0:Math.min(1,(T%4000)/4000); rr(-3,-11,6,8,2,'#4b5563',OL,.7); for(let i=0;i<3;i++) ell(0,-12-i*2.5,4-i,1.2,'#9ca3af',OL,.5); ctx.save(); ctx.shadowColor='#67e8f9'; ctx.shadowBlur=10; circ(0,-20,2+2*Math.sin(T/80),'#a5f3fc'); ctx.restore(); }
  else { ctx.save(); ctx.translate(0,-4); ctx.rotate(-.25); rr(-2,-2,13,4,2,'#374151',OL,.7); if(an.atk>=0&&an.atk<.25) circ(13,0,2.5,'#fde047'); ctx.restore(); }
  rr(-8,-3,16,1.5,.6,tm.k); }
function snowman(){ circ(0,3,5,'#f8fafc',OL,.7); circ(0,-4,3.6,'#f8fafc',OL,.7); circ(1,-4.5,.6,'#111'); circ(-1,-4.5,.6,'#111'); poly([0,-3.5,3,-3,0,-3],'#f97316'); }
function banner(st,tm,an,T){ line(0,6,0,-12,'#78350f',1.4); const w=Math.sin(T/150)*1.5; poly([0,-12,8,-11+w,8,-5+w,0,-6],tm.m,OL,.6); }

/* ---------------- buildings & towers ---------------- */
function stoneBase(w,h,tm){ rr(-w/2,-h/2,w,h,2,'#a8a29e',OL,1); for(let y=-h/2+3;y<h/2;y+=4) line(-w/2+1,y,w/2-1,y,'#78716c',.6); rr(-w/2,h/2-2.5,w,2.5,1,tm.k); }
function building(k,tm,an,T,face,hid){
  const fl=an.atk>=0&&an.atk<.25;
  switch(k){
    case 'cannon': case 'cannonB': stoneBase(14,10,tm); ctx.save(); ctx.translate(0,-3); ctx.rotate(an.aim); rr(-3,-3,14,6,3,'#374151',OL,.8); if(fl){ ctx.save(); ctx.shadowColor='#fde047'; ctx.shadowBlur=10; circ(13,0,3,'#fde047'); ctx.restore(); } ctx.restore(); circ(0,-3,4,'#4b5563',OL,.8); break;
    case 'turret': stoneBase(10,8,tm); rr(-3,-12,6,9,1,'#6b7280',OL,.7); ctx.save(); ctx.translate(0,-12); ctx.rotate(an.aim); rr(0,-1.5,8,3,1,'#374151'); ctx.restore(); break;
    case 'tesla': stoneBase(12,8,tm); if(hid){ circ(0,-2,3,'#4b5563'); break; } rr(-2,-16,4,13,1,'#6b7280',OL,.7); for(let i=0;i<3;i++) ell(0,-8-i*3.5,5-i,1.5,'#9ca3af',OL,.5); ctx.save(); ctx.shadowColor='#67e8f9'; ctx.shadowBlur=fl?18:8; circ(0,-19,3,'#a5f3fc'); ctx.restore(); break;
    case 'inferno': stoneBase(14,10,tm); poly([-5,-3,-3,-18,3,-18,5,-3],'#57534e',OL,.8); ctx.save(); ctx.shadowColor='#f97316'; ctx.shadowBlur=10+5*Math.sin(T/90); poly([0,-27,-3.5,-20,0,-17,3.5,-20],'#fb923c'); ctx.restore(); break;
    case 'bombtower': stoneBase(14,12,tm); rr(-5,-14,10,9,2,'#78716c',OL,.8); circ(0,-15,4,'#1f2937',OL,.7); if(fl) circ(0,-20,3,'#fde047'); break;
    case 'xbow': stoneBase(14,8,tm); ctx.save(); ctx.translate(0,-6); ctx.rotate(an.aim); rr(-2,-2,16,4,1,'#78350f',OL,.7); ctx.beginPath(); ctx.arc(10,0,8,-1.3,1.3); ctx.strokeStyle='#57534e'; ctx.lineWidth=2.4; ctx.stroke(); ctx.restore(); break;
    case 'mortar': stoneBase(14,9,tm); ctx.save(); ctx.translate(0,-5); ctx.rotate(-.9+(fl?-.15:0)); rr(-3,-4,12,8,3,'#4b5563',OL,.8); ctx.restore(); break;
    case 'hut': stoneBase(16,10,tm); poly([-10,-4,0,-17,10,-4],'#ca8a04',OL,.8); for(let i=-6;i<=6;i+=3) line(i,-5,i*0.3,-14,'#a16207',.6); rr(-2.5,-2,5,6,1.5,'#3f2a1a'); break;
    case 'tombstone': rr(-6,-12,12,17,6,'#9ca3af',OL,1); line(0,-9,0,-1,'#6b7280',1.6); line(-3,-6,3,-6,'#6b7280',1.6); rr(-6,3,12,2,1,tm.k); ell(0,6,8,2,'#78350f'); break;
    case 'collector': stoneBase(14,8,tm); ell(0,-8,6,7,'#e0f2fe',OL,.8); ctx.save(); ctx.beginPath(); ctx.ellipse(0,-8,6,7,0,0,Math.PI*2); ctx.clip(); const lvl=(T%15000)/15000; ctx.fillStyle='#d946ef'; ctx.fillRect(-7,-1-12*lvl,14,14); ctx.restore(); circ(0,-15.5,1.8,'#78350f'); if(Math.random()<.05) spark(an.wx,an.wy-1,'#f0abfc'); break;
    case 'cage': stoneBase(14,8,tm); rr(-6,-15,12,13,1,'#00000033',OL,.8); for(let x=-4;x<=4;x+=2.7) line(x,-15,x,-2,'#57534e',1.2); ctx.save(); ctx.translate(0,-6); ctx.scale(.5,.5); humanoid({body:'gob',w:'fists',hat:'bandana',skin:SKIN.g},tm,{...an,moving:false,atk:-1},T); ctx.restore(); break;
    case 'drill': ell(0,5,9,3,'#78350f'); ctx.save(); ctx.rotate(Math.sin(T/50)*.08); poly([-6,2,6,2,0,-14],'#9ca3af',OL,.9); for(let i=0;i<3;i++) line(-5+i*1.5,-1-i*4,5-i*1.5,1-i*4,'#57534e',1); ctx.restore(); rr(-6,1,12,2,1,tm.k); break;
    case 'furnace': stoneBase(14,12,tm); rr(-4,-4,8,6,3,'#1f2937'); ctx.save(); ctx.shadowColor='#f97316'; ctx.shadowBlur=10; ell(0,-1,3,2,'#fb923c'); ctx.restore(); rr(2,-14,3,8,1,'#57534e'); if(Math.random()<.1) spark(an.wx+.2,an.wy-.9,'#9ca3af'); break;
  }
}
const BLD={cannon:'cannon',cannonB:'cannon',turret:'turret',tesla:'tesla',inferno:'inferno',bombtower:'bombtower',xbow:'xbow',mortar:'mortar',hut:'hut',tombstone:'tombstone',collector:'collector',cage:'cage',drill:'drill',furnace:'furnace'};
function tower(e,tm,an,T,isKing){
  const w=isKing?24:17, h=isKing?17:15, top=-h+2;
  ell(0,4,w/2+2,4.5,'rgba(0,0,0,.28)');
  // cylinder body with side shading
  const g=ctx.createLinearGradient(-w/2,0,w/2,0); g.addColorStop(0,'#d9d4cc'); g.addColorStop(.45,'#c3bdb3'); g.addColorStop(1,'#8f877c');
  ctx.beginPath(); ctx.moveTo(-w/2,top); ctx.lineTo(-w/2,2); ctx.ellipse(0,2,w/2,3.6,0,Math.PI,0,true); ctx.lineTo(w/2,top); ctx.closePath(); ctx.fillStyle=g; ctx.fill(); ctx.lineWidth=1.1*LWM; ctx.strokeStyle=OL; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle='rgba(90,80,70,.35)'; ctx.lineWidth=.6;
  for(let y=top+3.5,row=0;y<4;y+=3.4,row++){ ctx.beginPath(); ctx.ellipse(0,y,w/2,3.2,0,0,Math.PI); ctx.stroke(); for(let x=-w/2+(row%2?2.4:0);x<w/2;x+=4.8){ ctx.beginPath(); ctx.moveTo(x,y+2.4*Math.cos(x/w*3)); ctx.lineTo(x,y+3.4+2.4*Math.cos(x/w*3)); ctx.stroke(); } }
  ctx.restore();
  // team cloth band
  ctx.beginPath(); ctx.ellipse(0,top+4.2,w/2+.4,3.2,0,0,Math.PI); ctx.lineTo(-w/2-.4,top+1.6); ctx.ellipse(0,top+1.6,w/2+.4,3.2,0,Math.PI,0,true); ctx.closePath(); ctx.fillStyle=tm.m; ctx.fill(); ctx.lineWidth=.9*LWM; ctx.strokeStyle=OL; ctx.stroke();
  for(let i=-2;i<=2;i++){ const x=i*w/5.5; poly([x-1.6,top+5.8,x+1.6,top+5.8,x,top+8.6],tm.k,OL,.5); }
  // top platform + crenellations
  ell(0,top,w/2+1.2,4.2,'#a39b90',OL,1); ell(0,top-.3,w/2-1.6,2.8,'#7f776c');
  for(let k=0;k<8;k++){ const a=Math.PI+k/7*Math.PI; const x=Math.cos(a)*(w/2+.4), y=top+Math.sin(a)*3.6; rr(x-1.7,y-3.6,3.4,3.6,.8,'#cfc9c0',OL,.5); }
  // flag pole
  const fw=Math.sin(T/180+an.seed)*1.3; line(w/2-1,top-1,w/2-1,top-13,'#5b4636',1.2); poly([w/2-1,top-13,w/2+7,top-11+fw,w/2-1,top-8.5],tm.m,OL,.5);
  // occupant
  ctx.save(); ctx.translate(0,top-.6); ctx.scale(isKing?.56:.48,isKing?.56:.48);
  if(isKing&&an.sleep){ humanoid(style('king'),tm,{...an,moving:false,atk:-1},T); ctx.restore(); ctx.fillStyle='#fff'; ctx.font='bold 6px system-ui'; ctx.fillText('z',5,top-14-((T/300)%4)); ctx.fillText('Z',8,top-19-((T/300)%4)); return; }
  humanoid(style(e.sk),tm,an,T); ctx.restore();
}

/* ---------------- arena ---------------- */
let arenaCanvas=null, arenaKey='';
function tree(g,x,y,r,rnd){ g.fillStyle='rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x+r*.25,y+r*.95,r*.95,r*.38,0,0,7); g.fill();
  g.fillStyle='#6b4423'; g.beginPath(); g.roundRect(x-r*.16,y+r*.2,r*.32,r*.8,r*.1); g.fill();
  const cols=['#2f7d32','#3f9a3a','#57b34a']; const blobs=[[0,-.25,1],[-.55,.1,.72],[.55,.1,.72],[0,.25,.8]];
  for(const [dx,dy,k] of blobs){ g.fillStyle=cols[0]; g.beginPath(); g.arc(x+dx*r,y+dy*r,r*k*.62+1.2,0,7); g.fill(); }
  for(const [dx,dy,k] of blobs){ g.fillStyle=cols[1]; g.beginPath(); g.arc(x+dx*r,y+dy*r-1,r*k*.6,0,7); g.fill(); }
  g.fillStyle=cols[2]; g.beginPath(); g.arc(x-r*.25,y-r*.45,r*.34,0,7); g.fill(); g.fillStyle='rgba(255,255,255,.18)'; g.beginPath(); g.arc(x-r*.32,y-r*.55,r*.16,0,7); g.fill(); }
function rock(g,x,y,r){ g.fillStyle='rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x+2,y+r*.45,r*1.05,r*.4,0,0,7); g.fill();
  g.fillStyle='#8d949b'; g.beginPath(); g.moveTo(x-r,y+r*.3); g.lineTo(x-r*.7,y-r*.5); g.lineTo(x+r*.1,y-r*.8); g.lineTo(x+r*.9,y-r*.3); g.lineTo(x+r,y+r*.35); g.closePath(); g.fill();
  g.fillStyle='#b9bfc5'; g.beginPath(); g.moveTo(x-r*.65,y-r*.45); g.lineTo(x+r*.1,y-r*.75); g.lineTo(x+r*.6,y-r*.35); g.lineTo(x-r*.1,y-r*.2); g.closePath(); g.fill(); }
function paintArena(W,H,tile,side,PX,PY){
  const key=W+'x'+H+'@'+tile.toFixed(2)+':'+side+':'+PX+':'+PY; if(key===arenaKey) return arenaCanvas; arenaKey=key;
  const dpr=window.devicePixelRatio||1; const c=arenaCanvas||document.createElement('canvas'); arenaCanvas=c;
  const CW=(W+2*PX)*tile, CH=(H+2*PY)*tile;
  c.width=Math.round(CW*dpr); c.height=Math.round(CH*dpr); const g=c.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0);
  let seed=11; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  // meadow outside the field
  g.fillStyle='#4c9a3c'; g.fillRect(0,0,CW,CH);
  for(let i=0;i<CW*CH/60;i++){ g.fillStyle=rnd()<.5?'#468f37':'#58a647'; g.fillRect(rnd()*CW,rnd()*CH,2,3); }
  const ox=PX*tile, oy=PY*tile, fw=W*tile, fh=H*tile;
  // sandy frame + field
  g.fillStyle='rgba(0,0,0,.18)'; g.beginPath(); g.roundRect(ox-tile*.22+3,oy-tile*.22+4,fw+tile*.44,fh+tile*.44,tile*.35); g.fill();
  g.fillStyle='#dcb36e'; g.beginPath(); g.roundRect(ox-tile*.22,oy-tile*.22,fw+tile*.44,fh+tile*.44,tile*.35); g.fill();
  g.fillStyle='#c4955a'; g.fillRect(ox-2,oy-2,fw+4,fh+4);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){ g.fillStyle=(x+y)%2?'#a3d46f':'#98ca64'; g.fillRect(ox+x*tile,oy+y*tile,tile+.5,tile+.5); }
  for(let i=0;i<W*H*1.2;i++){ g.fillStyle=rnd()<.5?'rgba(80,140,50,.35)':'rgba(255,255,255,.18)'; g.fillRect(ox+rnd()*fw,oy+rnd()*fh,1.4,2.6); }
  g.fillStyle='rgba(120,90,50,.10)'; for(const lx of [3.5,14.5]) g.fillRect(ox+(lx-.8)*tile,oy+3.2*tile,1.6*tile,25.6*tile);
  // river with banks
  const ry=oy+15*tile; g.fillStyle='#8a5a2e'; g.fillRect(ox,ry-tile*.18,fw,2*tile+tile*.36);
  const grd=g.createLinearGradient(0,ry,0,ry+2*tile); grd.addColorStop(0,'#2c69ad'); grd.addColorStop(.5,'#3f86cf'); grd.addColorStop(1,'#2c69ad'); g.fillStyle=grd; g.fillRect(ox,ry,fw,2*tile);
  g.fillStyle='rgba(255,255,255,.25)'; g.fillRect(ox,ry,fw,2); g.fillRect(ox,ry+2*tile-2,fw,2);
  // river runs out into the forest
  g.fillStyle='#8a5a2e'; g.fillRect(0,ry-tile*.18,ox,2*tile+tile*.36); g.fillRect(ox+fw,ry-tile*.18,CW-ox-fw,2*tile+tile*.36);
  g.fillStyle=grd; g.fillRect(0,ry,ox,2*tile); g.fillRect(ox+fw,ry,CW-ox-fw,2*tile);
  for(const b of [3.5,14.5]){ const bx=ox+(side===1?18-b:b)*tile, bw=2.3*tile, by=ry-tile*.42, bh=2.84*tile;
    g.fillStyle='rgba(0,0,0,.25)'; g.fillRect(bx-bw/2+3,by+4,bw,bh);
    g.fillStyle='#a8743f'; g.fillRect(bx-bw/2,by,bw,bh);
    for(let i=0;i<8;i++){ const yy=by+i*bh/8; g.fillStyle=i%2?'#b98448':'#a8743f'; g.fillRect(bx-bw/2,yy,bw,bh/8-1.2); g.fillStyle='rgba(60,35,15,.55)'; g.fillRect(bx-bw/2,yy+bh/8-1.4,bw,1.4); g.fillStyle='rgba(60,35,15,.6)'; g.beginPath(); g.arc(bx-bw/2+4,yy+bh/16,1,0,7); g.arc(bx+bw/2-4,yy+bh/16,1,0,7); g.fill(); }
    g.fillStyle='#6b4423'; g.fillRect(bx-bw/2-3,by-2,4,bh+4); g.fillRect(bx+bw/2-1,by-2,4,bh+4); }
  // trees & rocks around the border (never on the field)
  const spots=[];
  for(let i=0;i<70;i++){ const edge=rnd(); let x,y;
    if(edge<.5){ x=(rnd()<.5? rnd()*ox : ox+fw+rnd()*(CW-ox-fw)); y=rnd()*CH; } else { x=rnd()*CW; y=rnd()<.5? rnd()*oy : oy+fh+rnd()*(CH-oy-fh); }
    if(Math.abs(y-(ry+tile))<tile*1.3) continue; spots.push([x,y]); }
  spots.sort((a,b)=>a[1]-b[1]);
  for(const [x,y] of spots){ if(rnd()<.22) rock(g,x,y,tile*(.35+rnd()*.3)); else tree(g,x,y,tile*(.75+rnd()*.5),rnd); }
  return c;
}
function river(W,tile,T,side){ const ry=15*tile; ctx.save(); ctx.beginPath(); ctx.rect(-tile*4,ry,W*tile+tile*8,2*tile); ctx.clip(); ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1.2;
  for(let i=0;i<14;i++){ const x=((i*53+T/30)%(W*tile+40))-20, y=ry+((i*7)%(2*tile-6))+3; ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+6,y-2,x+12,y); ctx.stroke(); } ctx.restore(); }

/* ---------------- particles ---------------- */
let parts=[], texts=[];
function spark(wx,wy,col){ parts.push({wx,wy,vx:(Math.random()-.5)*.6,vy:-Math.random()*.8,life:.6,max:.6,col,size:1.6,g:0}); }
function burst(wx,wy,n,col,speed=3,size=2.5,life=.6,grav=0,kind){ for(let i=0;i<n;i++){ const a=Math.random()*6.28,s=speed*(.3+Math.random()*.7); parts.push({wx,wy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:life*(.6+Math.random()*.4),max:life,col:Array.isArray(col)?col[i%col.length]:col,size:size*(.6+Math.random()*.6),g:grav,kind}); } }
function ringP(wx,wy,r,col,life=.4){ parts.push({wx,wy,ring:r,vx:0,vy:0,life,max:life,col}); }
function dmgText(wx,wy,v,col){ texts.push({wx,wy,v:Math.round(v),life:.8,col}); }

/* ---------------- per-entity animation state ---------------- */
const st=new Map(); let lastT=0, seenFx=new Set(), rubble=[];
function animFor(e,T,dt,sx,sy){
  let a=st.get(e.id);
  if(!a){ a={x:e.x,y:e.y,ph:Math.random()*6,seed:Math.random()*10,hp:e.hp,atkT:-1e9,wasAtk:0,born:T,moving:false,face:1,flash:0,aim:-Math.PI/2,acc:0}; st.set(e.id,a);
    if(!e.tower){ burst(e.x,e.y+e.r*.6,4,['#d6c7a1','#b8a47a'],1.2,1.8,.35,0); if(e.deploy) ringP(e.x,e.y,e.r*1.4,'rgba(255,255,255,.6)',.4); } }
  const dx=e.x-a.x, dy=e.y-a.y, sp=Math.hypot(dx,dy)/Math.max(dt,1e-3);
  a.moving=sp>.15&&!e.bld&&!e.tower; if(a.moving) a.ph+=dt*Math.min(2.2,sp);
  if(Math.abs(dx)>.004) a.face=dx>0?1:-1; if(e.f&65536) a.face=-1; else if(e.f&32768||!a.moving) a.face=(e.f&65536)?-1:a.face;
  if(e.atk&&!a.wasAtk) a.atkT=T; a.wasAtk=e.atk;
  if(e.hp<a.hp){ const d=a.hp-e.hp; a.flash=.12; a.acc+=d; } a.hp=e.hp;
  if(a.acc>0&&(a.acc>=25||(T-(a.accT||0))>350)){ a.acc=0; a.accT=T; }
  if(a.flash>0) a.flash-=dt;
  a.x=e.x; a.y=e.y; a.seen=T;
  return a;
}

/* ---------------- public: draw a frame ---------------- */
function frame(c,o){
  ctx=c; const {view,E,tile,mySide,sx,sy,W,H,underlay,byId}=o; const T=performance.now(); const dt=Math.min(.1,(T-(lastT||T))/1000); lastT=T;
  const flipX=mySide===1?-1:1;
  const PX=o.PX||0, PY=o.PY||0; ctx.drawImage(paintArena(W,H,tile,mySide,PX,PY),0,0,(W+2*PX)*tile,(H+2*PY)*tile); ctx.save(); ctx.translate(PX*tile,PY*tile); river(W,tile,T,mySide);
  for(const r of rubble){ ctx.save(); ctx.translate(sx(r.x),sy(r.y)); const k=tile/10; ctx.scale(k,k); ell(0,2,12,7,'#78716c'); for(let i=0;i<7;i++) rr(-9+i*2.6,-3+(i*5)%6,3.5,3,1,'#a8a29e',OL,.5); ctx.restore(); }
  if(underlay) underlay();
  if(!view){ ctx.restore(); return; }
  // zones
  for(const z of view.zones){ const [x,y,r,kind,side,x2,y2]=z; const X=sx(x),Y=sy(y),R=r*tile;
    if(kind==='link'){ ctx.save(); ctx.shadowColor='#67e8f9'; ctx.shadowBlur=12; ctx.strokeStyle='#a5f3fc'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(X,Y); const X2=sx(x2),Y2=sy(y2); for(let i=1;i<8;i++){ const t=i/8; ctx.lineTo(X+(X2-X)*t+(Math.random()-.5)*8,Y+(Y2-Y)*t+(Math.random()-.5)*8);} ctx.lineTo(X2,Y2); ctx.stroke(); ctx.restore(); continue; }
    const col={poison:'rgba(132,204,22,.25)',earthquake:'rgba(120,80,40,.3)','goblin-curse':'rgba(147,51,234,.22)',rage:'rgba(217,70,239,.2)',tornado:'rgba(203,213,225,.22)',void:'rgba(30,27,75,.45)',vines:'rgba(34,197,94,.22)',fireworks:'rgba(251,146,60,.22)'}[kind]||'rgba(255,255,255,.15)';
    ctx.save(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(X,Y,R,0,7); ctx.fill(); ctx.strokeStyle=col.replace(/[\d.]+\)$/,'.7)'); ctx.lineWidth=2; ctx.stroke(); ctx.restore();
    if(kind==='tornado'){ ctx.strokeStyle='rgba(241,245,249,.7)'; ctx.lineWidth=2; for(let k=0;k<4;k++){ ctx.beginPath(); ctx.arc(X,Y,R*(.2+k*.22),T/150+k,T/150+k+3.8); ctx.stroke(); } }
    if(kind==='void'){ ctx.strokeStyle='rgba(167,139,250,.6)'; ctx.lineWidth=2; for(let k=0;k<3;k++){ ctx.beginPath(); ctx.arc(X,Y,R*(1-((T/700+k/3)%1)),0,7); ctx.stroke(); } }
    if(kind==='earthquake'){ ctx.strokeStyle='rgba(60,40,20,.7)'; ctx.lineWidth=1.5; for(let k=0;k<6;k++){ const a=k*1.05; ctx.beginPath(); ctx.moveTo(X,Y); ctx.lineTo(X+Math.cos(a)*R*.5+(Math.random()-.5)*3,Y+Math.sin(a)*R*.5); ctx.lineTo(X+Math.cos(a+.2)*R*.9,Y+Math.sin(a+.2)*R*.9); ctx.stroke(); } }
    const pc={poison:'#bef264',rage:'#f0abfc','goblin-curse':'#c084fc',vines:'#4ade80',fireworks:'#fdba74',earthquake:'#a16207'}[kind];
    if(pc&&Math.random()<.18){ const a=Math.random()*6.28,d=Math.sqrt(Math.random())*r; parts.push({wx:x+Math.cos(a)*d,wy:y+Math.sin(a)*d,vx:0,vy:-.6,life:.7,max:.7,col:pc,size:2.2,g:0,kind:kind==='poison'?'bubble':''}); }
  }
  // fx: spawn particles for new ones, draw markers
  for(const f of view.fx){ const [x,y,r,t,kind,side,x2,y2,id]=f;
    if(!seenFx.has(id)){ seenFx.add(id); spawnFx(kind,x,y,r,side,x2,y2,mySide); }
    if(kind==='target'||kind==='grave'){ ctx.save(); ctx.strokeStyle=side===mySide?'rgba(147,197,253,.9)':'rgba(252,165,165,.9)'; ctx.setLineDash([6,5]); ctx.lineDashOffset=-T/40; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(sx(x),sy(y),r*tile,0,7); ctx.stroke(); ctx.restore(); }
    if(kind==='freeze'){ ctx.fillStyle=`rgba(186,230,253,${.35*(1-t)})`; ctx.beginPath(); ctx.arc(sx(x),sy(y),r*tile,0,7); ctx.fill(); }
    if(kind==='link'&&x2!=null){ ctx.save(); ctx.strokeStyle=`rgba(165,243,252,${1-t})`; ctx.lineWidth=2.5; ctx.shadowColor='#67e8f9'; ctx.shadowBlur=8; ctx.beginPath(); ctx.moveTo(sx(x),sy(y)); for(let i=1;i<5;i++){ const k=i/5; ctx.lineTo(sx(x+(x2-x)*k)+(Math.random()-.5)*6,sy(y+(y2-y)*k)+(Math.random()-.5)*6); } ctx.lineTo(sx(x2),sy(y2)); ctx.stroke(); ctx.restore(); }
  }
  if(seenFx.size>4000) seenFx=new Set([...seenFx].slice(-1000));
  // entities
  const alive=new Set();
  const list=E.map(e=>({e,a:animFor(e,T,dt,sx,sy)}));
  for(const {e} of list) alive.add(e.id);
  for(const [id,a] of st){ if(!alive.has(id)){ st.delete(id); deathFx(a); } }
  list.sort((p,q)=>((p.e.fly?1:0)-(q.e.fly?1:0))||(sy(p.e.y)-sy(q.e.y)));
  // beams (inferno) behind units
  for(const {e} of list){ if(!e.beam) continue; const t=byId(e.beam); if(!t) continue; ctx.save(); ctx.shadowColor='#f97316'; ctx.shadowBlur=10; ctx.strokeStyle='#fdba74'; ctx.lineWidth=2+Math.sin(T/40); ctx.beginPath(); ctx.moveTo(sx(e.x),sy(e.y)-(e.fly?e.r*tile:e.r*tile*.8)); ctx.lineTo(sx(t.x),sy(t.y)); ctx.stroke(); ctx.restore(); }
  for(const {e,a} of list) drawEnt(e,a,T,tile,sx,sy,mySide,flipX,byId);
  // lines
  for(const l of view.lines){ const [x,y,w,kind,side,id,dx,dy]=l; const X=sx(x),Y=sy(y);
    ctx.save(); ctx.translate(X,Y); const k=tile/10; ctx.scale(k,k);
    if(kind==='log'||kind==='barrel'||kind==='snow'){ const L=w*10; const roll=T/60;
      if(kind==='log'){ rr(-L,-4,2*L,8,4,'#92400e',OL,1); for(let i=-L+3;i<L;i+=5) line(i,-4,i+((roll+i)%3),4,'#78350f',.8); ell(L,0,2.2,4,'#d97706',OL,.6); if(Math.random()<.6) burst(x+(Math.random()-.5)*w*2,y,1,'#a16207',1,1.8,.4); }
      else if(kind==='barrel'){ ctx.rotate(roll/3); rr(-5,-5,10,10,3,'#8b5a2b',OL,.8); line(-5,0,5,0,'#57534e',1); }
      else { circ(0,0,L*.45,'#f8fafc',OL,.8); } }
    else if(kind==='axe'){ ctx.rotate(T/40); weapon('axe',{acc:''},-1,T); }
    else if(kind==='bowl'){ circ(0,0,5,'#4b5563',OL,.8); if(Math.random()<.5) burst(x,y,1,'#a8a29e',.8,2,.4); }
    else { ctx.rotate(Math.atan2((mySide===1?-dy:dy),(mySide===1?-dx:dx))); line(-6,0,4,0,'#e9d5ff',1.4); poly([6,0,3,-1.8,3,1.8],'#c084fc'); ctx.restore(); ctx.save(); ctx.globalAlpha=.4; line(X-dx*tile*(mySide===1?-1:1),Y-dy*tile*(mySide===1?-1:1),X,Y,'#e9d5ff',2); }
    ctx.restore(); }
  // projectiles
  const nowP=new Map();
  for(const p of view.projs){ const [x,y,kind,side,id]=p; const prev=projPrev.get(id); nowP.set(id,[x,y]); const X=sx(x),Y=sy(y);
    let ang=0; if(prev){ const px=sx(prev[0]),py=sy(prev[1]); ang=Math.atan2(Y-py,X-px); }
    ctx.save(); ctx.translate(X,Y); const k=tile/10;
    switch(kind){
      case 'fireball': ctx.save(); ctx.shadowColor='#f97316'; ctx.shadowBlur=14; circ(0,0,k*7,'#fb923c'); circ(0,0,k*4,'#fde047'); ctx.restore(); burst(x,y,2,['#f97316','#fde047','#78716c'],.8,2.5,.4); break;
      case 'rocket': ctx.rotate(ang); ctx.scale(k,k); rr(-8,-2.5,14,5,2,'#e5e7eb',OL,.7); poly([6,-2.5,10,0,6,2.5],'#ef4444'); burst(x,y,2,['#f97316','#9ca3af'],.6,3,.5); break;
      case 'arrows': ctx.scale(k,k); for(let i=0;i<7;i++){ const ox=Math.cos(i*2.4)*8,oy=Math.sin(i*2.4)*5; line(ox,oy-4,ox,oy+4,'#fef3c7',1.2); } break;
      case 'giant-snowball': circ(0,0,k*6,'#f8fafc',OL,.8); break;
      case 'goblin-barrel': ctx.scale(k,k); ctx.rotate(T/90); rr(-5,-5,10,10,3,'#8b5a2b',OL,.8); line(-5,-1.5,5,-1.5,'#57534e',1); break;
      case 'ball': ctx.save(); ctx.shadowColor='#fb923c'; ctx.shadowBlur=8; circ(0,0,k*2.6,'#fb923c'); ctx.restore(); if(Math.random()<.5) burst(x,y,1,'#fdba74',.4,1.6,.25); break;
      case 'zap': ctx.save(); ctx.shadowColor='#67e8f9'; ctx.shadowBlur=10; circ(0,0,k*2.2,'#cffafe'); ctx.restore(); break;
      case 'bolt': ctx.rotate(ang); ctx.scale(k,k); line(-5,0,3,0,side===mySide?'#bfdbfe':'#fecaca',1.6); poly([5,0,2,-1.6,2,1.6],'#e5e7eb'); break;
      default: if(Sim.C[kind]?.t==='spell') spell(ctx,kind,0,0,tile*1.5); else if(Sim.C[kind]){ ctx.font=`${tile*1.1}px serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(Sim.C[kind].ic,0,0); }
        else { ctx.rotate(ang); ctx.scale(k,k); line(-5,0,3,0,'#a16207',1.2); poly([5,0,2,-1.6,2,1.6],'#e5e7eb'); line(-5,0,-6.5,-1.5,'#f5f5f4',1); line(-5,0,-6.5,1.5,'#f5f5f4',1); }
    }
    ctx.restore(); }
  projPrev=nowP;
  // particles
  for(const p of parts){ p.life-=dt; p.wx+=p.vx*dt; p.wy+=p.vy*dt; p.vy+=(p.g||0)*dt; p.vx*=.96; p.vy*=p.g?1:.96;
    const a=Math.max(0,p.life/p.max); const X=sx(p.wx),Y=sy(p.wy);
    if(p.ring){ ctx.strokeStyle=p.col; ctx.globalAlpha=a; ctx.lineWidth=2.5*a; ctx.beginPath(); ctx.arc(X,Y,p.ring*tile*(1.15-a*.6),0,7); ctx.stroke(); ctx.globalAlpha=1; continue; }
    ctx.globalAlpha=a; if(p.kind==='bubble'){ circ(X,Y,p.size*(1.2-a*.5),null,p.col,1); } else if(p.kind==='bone'){ ctx.save(); ctx.translate(X,Y); ctx.rotate(p.wx*9); rr(-p.size,-.8,p.size*2,1.6,.8,p.col); ctx.restore(); } else circ(X,Y,p.size*(.5+a*.5),p.col); ctx.globalAlpha=1; }
  parts=parts.filter(p=>p.life>0); if(parts.length>900) parts.splice(0,parts.length-900);
  // damage numbers
  ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const t of texts){ t.life-=dt; t.wy-=dt*.9; const a=Math.min(1,t.life*2); ctx.globalAlpha=a; ctx.font=`bold ${Math.round(tile*.52+(t.v>500?4:0))}px system-ui`; ctx.lineWidth=3; ctx.strokeStyle='#1f1a17'; ctx.strokeText('-'+t.v,sx(t.wx),sy(t.wy)); ctx.fillStyle=t.col===mySide?'#fecaca':'#fff'; ctx.fillText('-'+t.v,sx(t.wx),sy(t.wy)); ctx.globalAlpha=1; }
  texts=texts.filter(t=>t.life>0); if(texts.length>60) texts.splice(0,texts.length-60);
  ctx.restore();
}
let projPrev=new Map();
function spawnFx(kind,x,y,r,side,x2,y2){
  switch(kind){
    case 'blast': burst(x,y,Math.min(14,4+r*4),['#f97316','#fde047','#fb923c','#78716c'],r*3,3,.55); ringP(x,y,r,'rgba(253,224,71,.9)',.35); break;
    case 'boom': burst(x,y,50,['#f97316','#fde047','#a8a29e','#57534e'],6,4,1,3); ringP(x,y,r*1.2,'rgba(255,255,255,.9)',.6); rubble.push({x,y}); break;
    case 'zap': burst(x,y,14,['#a5f3fc','#fff','#67e8f9'],r*3,2,.35); ringP(x,y,r,'rgba(165,243,252,.9)',.3); break;
    case 'freeze': burst(x,y,24,['#e0f2fe','#bae6fd','#fff'],r*1.5,2.4,.9); ringP(x,y,r,'rgba(224,242,254,.9)',.5); break;
    case 'arrows': for(let i=0;i<10;i++){ const a=Math.random()*6.28,d=Math.random()*r; burst(x+Math.cos(a)*d,y+Math.sin(a)*d,1,'#fef3c7',.5,1.6,.3); } break;
    case 'bolt': burst(x,y,14,['#fef9c3','#fff','#fde047'],3,2.2,.45); ringP(x,y,1,'rgba(254,249,195,.9)',.3); break;
    case 'heal': for(let i=0;i<10;i++){ const a=Math.random()*6.28,d=Math.random()*r; parts.push({wx:x+Math.cos(a)*d,wy:y+Math.sin(a)*d,vx:0,vy:-1.2,life:.8,max:.8,col:'#86efac',size:2.6,g:0}); } break;
    case 'rage': burst(x,y,16,['#f0abfc','#d946ef'],r*1.5,2.4,.7); break;
    case 'clone': burst(x,y,18,['#93c5fd','#e0f2fe'],r*1.5,2.2,.7); break;
    case 'elixir': for(let i=0;i<6;i++) parts.push({wx:x+(Math.random()-.5)*.6,wy:y,vx:0,vy:-1.4,life:.7,max:.7,col:'#e879f9',size:2.4,g:0}); break;
    case 'spark': burst(x,y,6,['#fdba74','#fde047'],2,2,.35); break;
    case 'ability': burst(x,y,20,['#fde047','#facc15','#fff'],3,2.4,.6); ringP(x,y,r,'rgba(250,204,21,.9)',.45); break;
    case 'void': burst(x,y,14,['#4c1d95','#a78bfa'],-r,2.4,.5); break;
    case 'parry': ringP(x,y,.8,'rgba(255,255,255,.95)',.25); burst(x,y,6,'#fff',2.5,1.6,.25); break;
    case 'ring': ringP(x,y,r,'rgba(255,255,255,.7)',.35); break;
    case 'rune': burst(x,y,8,['#c4b5fd','#8b5cf6'],1.5,2,.4); break;
    case 'net': ringP(x,y,.8,'rgba(226,232,240,.9)',.6); break;
  }
}
function deathFx(a){ if(!a.e) return; const e=a.e; const s=style(a.sk);
  if(e.tower) return;
  if(s.body==='skel') burst(e.x,e.y,9,['#f5f5f4','#d6d3d1'],2.5,2.4,.7,4,'bone');
  else if(e.bld) { burst(e.x,e.y,22,['#a8a29e','#78716c','#57534e'],3,3,.8,3); }
  else if(s.body==='spirit') burst(e.x,e.y,12,ELEM[s.w]?ELEM[s.w]:['#fff'],2.5,2.2,.5);
  else { burst(e.x,e.y,14,['#e5e7eb','#d1d5db','#f8fafc'],1.8,3.2,.7,-.4); burst(e.x,e.y,6,e.side===0?'#93c5fd':'#fca5a5',2,2,.5); }
}

function drawEnt(e,a,T,tile,sx,sy,mySide,flipX,byId){
  a.e=e; a.sk=e.sk;
  const X=sx(e.x),Y=sy(e.y), tm=TEAM[e.side===mySide?0:1];
  const s=style(e.sk), r=e.r*tile;
  const atk=(T-a.atkT)<320?(T-a.atkT)/320:-1;
  const an={moving:a.moving,ph:a.ph,seed:a.seed,atk,hurt:a.flash,wx:e.x,wy:e.y,sleep:e.sleep};
  // aim for turrets toward nearest enemy direction (face)
  a.aim+=( (a.face*flipX>0?-.35:-2.8) - a.aim)*.1; an.aim=a.aim;
  const hiddenEnemy=e.hid&&e.side!==mySide;
  let alpha=e.deploy?.55:1; if(e.hid) alpha=hiddenEnemy?.12:.45;
  // drop-in on deploy
  const age=(T-a.born)/1000; const drop=e.deploy&&!e.tower&&!e.bld?Math.max(0,1-age*2.2)*tile*1.6:0;
  const air=(e.fly?r*1.1+Math.sin(T/300+a.seed)*2:0);
  // shadow
  ctx.globalAlpha=alpha*.5; ell(X,Y+r*.55,r*.95,r*.42,'#00000066'); ctx.globalAlpha=alpha;
  const scale=e.tower?(e.type==='king'?tile*3.5/22:tile*2.7/17):e.bld?r/6:r/(s.big?8:6.6);
  ctx.save(); ctx.translate(X,Y-air-drop);
  if(e.frz) ctx.filter='saturate(.3) brightness(1.3) hue-rotate(160deg)';
  if(a.flash>0) ctx.filter='brightness(2.2)';
  ctx.scale(scale,scale);
  if(!e.tower&&!e.bld) ctx.scale(a.face*flipX,1);
  if(e.tower) tower(e,tm,an,T,e.type==='king');
  else if(BLD[s.body]) building(s.body,tm,an,T,a.face,e.hid&&!hiddenEnemy?1:0);
  else switch(s.body){
    case 'h': case 'gob': case 'skel': humanoid(s,tm,an,T); break;
    case 'beast': beast(s,tm,an,T); break; case 'drake': drake(s,tm,an,T); break; case 'imp': imp(s,tm,an,T); break; case 'bat': bat(s,tm,an,T); break; case 'bird': bird(s,tm,an,T); break;
    case 'golem': golem(s,tm,an,T); break; case 'spirit': spirit(s,tm,an,T); break; case 'robot': robot(s,tm,an,T); break; case 'ghost': ghost(s,tm,an,T); break;
    case 'bush': bush(s,tm,an,T); break; case 'egg': egg(s,tm,an,T); break; case 'barrelfly': barrelFly(s,tm,an,T); break; case 'balloon': balloon(s,tm,an,T); break;
    case 'logram': logram(s,tm,an,T); break; case 'machine': machine(s,tm,an,T); break; case 'cart': cart(s,tm,an,T); break; case 'snowman': snowman(); break; case 'banner': banner(s,tm,an,T); break;
    default: ctx.font='16px serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(e.ic,0,0);
  }
  ctx.restore(); ctx.filter='none';
  // status overlays
  const top=Y-air-drop-(e.tower?tile*2:r*(s.big?2.3:2.6));
  if(e.stun&&!e.frz){ for(let i=0;i<3;i++){ const a2=T/200+i*2.1; circ(X+Math.cos(a2)*r*.7,top+Math.sin(a2)*3,2,'#fde047'); } }
  if(e.rage&&Math.random()<.08) parts.push({wx:e.x+(Math.random()-.5)*e.r*1.6,wy:e.y,vx:0,vy:-1,life:.5,max:.5,col:'#e879f9',size:2,g:0});
  if(e.chg&&Math.random()<.5) burst(e.x,e.y+e.r*.5,1,'#d6c7a1',.8,2,.35);
  if(e.inv){ ctx.strokeStyle=`rgba(255,255,255,${.5+.3*Math.sin(T/80)})`; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(X,Y-air-r*.3,r*1.2,0,7); ctx.stroke(); }
  if(e.evo&&!e.tower){ ctx.strokeStyle=`rgba(217,70,239,${.5+.3*Math.sin(T/150)})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(X,Y+r*.55,r*1.05,r*.45,0,0,7); ctx.stroke(); }
  if(e.champ){ ctx.strokeStyle='rgba(250,204,21,.85)'; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(X,Y+r*.55,r*1.1,r*.48,0,0,7); ctx.stroke(); }
  ctx.globalAlpha=1;
  // bars
  if(hiddenEnemy) return;
  if(e.tower){ const w=tile*(e.type==='king'?3.2:2.5), by=Y+tile*(e.type==='king'?1.95:1.55); bar(X,by,w,e.hp/e.maxhp,e.side===mySide,0,true); ctx.fillStyle='#fff'; ctx.font=`bold ${Math.max(9,tile*.4|0)}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineWidth=3; ctx.strokeStyle='#1f1a17'; ctx.strokeText(e.hp,X,by+tile*.55); ctx.fillText(e.hp,X,by+tile*.55); }
  else if(e.hp<e.maxhp||e.sh) bar(X,top-6,Math.max(18,r*2),e.hp/e.maxhp,e.side===mySide,e.sh?Math.min(1,e.sh/Math.max(1,e.maxhp*.3)):0);
}
function bar(x,y,w,frac,mine,shield,big){ const h=big?6:4.5; rr(x-w/2-1,y-1,w+2,h+2,2,'#1f1a17'); rr(x-w/2,y,w*Math.max(0,Math.min(1,frac)),h,1.5,mine?'#60a5fa':'#f87171');
  if(shield) rr(x-w/2,y-4,w*Math.min(1,shield),3,1,'#e5e7eb'); }

// gallery helper (for previews)
function sample(c,sk,side,x,y,size,T){ ctx=c; const s=style(sk); const tm=TEAM[side]; const an={moving:true,ph:T/300,seed:1,atk:((T/900)%1)<.35?((T/900)%1)/.35:-1,hurt:0,wx:0,wy:0,aim:-.4};
  ctx.save(); ctx.translate(x,y); ctx.scale(size,size);
  if(sk==='king'||sk.startsWith('tw:')) tower({sk},tm,an,T,sk==='king'); else if(BLD[s.body]) building(s.body,tm,an,T,1,0);
  else ({h:humanoid,gob:humanoid,skel:humanoid,beast,drake,imp,bat,bird,golem,spirit,robot,ghost,bush,egg,barrelfly:barrelFly,balloon,logram,machine,cart,snowman,banner}[s.body]||humanoid)(s,tm,an,T);
  ctx.restore(); }

// Spell portraits and placement previews must work without a color emoji font.
function spell(c,key,x,y,size){
  const previous=ctx; ctx=c;
  ctx.save(); ctx.translate(x,y); ctx.scale(size/80,size/80);
  const ice='#91e7ff', gold='#ffc44d', wood='#b56529', purple='#b77aff';
  const disk=(x,y,r,color)=>circ(x,y,r,color,OL,2);
  const box=(x,y,w,h,r,color)=>rr(x,y,w,h,r,color,OL,2);
  const shape=(points,color)=>poly(points,color,OL,2);
  const glint=(x,y,r)=>poly([x,y-r,x+r*.25,y-1,x+r,y,x+1,y+1,x,y+r,x-1,y+1,x-r,y,x-1,y-1],'white');
  switch(key){
    case 'giant-snowball':
      disk(-3,3,27,'#80baff'); circ(-5,-1,23,'#d5f5ff'); circ(-10,-7,15,'white');
      for(const [a,b,r] of [[-29,-22,3],[24,18,3],[29,8,2],[13,-27,2],[10,13,3],[4,18,2]])
        circ(a,b,r,'#b6deff');
      glint(23,-17,10); break;
    case 'barbarian-barrel': case 'goblin-barrel': {
      const gob=key==='goblin-barrel';
      ctx.rotate(.36);
      box(-22,-27,44,55,10,wood);
      for(const a of [-12,0,12]) line(a,-24,a,24,'#703918',2);
      line(-17,-20,-17,20,'#ffb457',4);
      for(const b of [-21,12]){
        box(-24,b,48,9,3,gob?'#83d536':'#adbbce');
        for(const a of [-16,16]) circ(a,b+4,2,OL);
      }
      if(gob){disk(0,0,10,'#99e446'); line(-5,-3,-3,1,OL,3); line(5,-3,3,1,OL,3);}
      else shape([0,-3,-7,-6,-17,4,-5,6,0,3,5,6,17,4,7,-6],gold);
      break;
    }
    case 'the-log':
      ctx.rotate(-.48); box(-30,-14,56,30,8,wood);
      line(-25,-5,15,-5,'#ffb457',3);
      for(const a of [-20,-4,10]) shape([a-5,-13,a,-24,a+5,-13],'#cedae2');
      disk(22,1,15,'#ffd593'); circ(22,1,8,null,wood,3); break;
    case 'fireball':
      shape([-29,7,-19,-16,-17,-6,15,-31,11,-17,33,-28,19,8,-2,26],'#ff6622');
      disk(-9,9,21,'#ff8622'); circ(-12,11,15,'#ffe051'); circ(-16,14,8,'#fff8cb'); break;
    case 'zap': case 'lightning':
      if(key==='lightning') for(const a of [-15,0,15]) disk(a,a?-12:-20,15,'#95caff');
      shape([4,-28,21,-28,7,-6,23,-6,-12,32,-5,6,-21,6],gold);
      glint(-20,-12,7); glint(19,15,6); break;
    case 'arrows':
      ctx.rotate(.7);
      for(const a of [-16,0,16]){
        const b=a?0:-7;
        line(a,b-14,a,b+26,OL,7); line(a,b-14,a,b+26,gold,3);
        shape([a-8,b-10,a,b-25,a+8,b-10],'#f5fbff');
        shape([a-6,b+17,a,b+11,a+6,b+17,a+6,b+29,a,b+24,a-6,b+29],'#ff5757');
      } break;
    case 'rocket':
      ctx.rotate(.7); shape([-20,20,0,-10,20,20],'#ee4455');
      box(-11,-22,22,42,6,'#e4f3ff'); shape([-12,-15,0,-34,12,-15],'#ff5050');
      disk(0,0,6,ice); shape([-8,20,0,36,8,20],gold); break;
    case 'royal-delivery':
      box(-25,-25,50,52,5,wood);
      for(const d of [-1,1]) line(-20,20*d,20,-20*d,'#f4ac4d',7);
      shape([-16,-8,-7,-1,0,-13,7,-1,16,-8,12,11,-12,11],gold); break;
    case 'mirror':
      ctx.rotate(.26); box(-21,-30,42,60,18,gold); box(-16,-25,32,50,14,ice);
      line(-10,4,7,-15,'white',5); line(-6,13,10,-5,'white',2); glint(19,-21,10); break;
    case 'clone':
      for(const a of [-12,12]){
        box(a-15,-1,30,25,10,a<0?purple:ice); disk(a,-11,14,a<0?purple:ice);
        for(const d of [-5,5]) circ(a+d,-10,2,OL);
      } break;
    case 'freeze':
      disk(0,0,29,'#328bdb');
      for(let i=0;i<6;i++){
        ctx.rotate(Math.PI/3); line(0,0,0,-24,'white',4);
        for(const d of [-8,8]) line(0,-12,d,-19,ice,4);
      } break;
    case 'poison': case 'rage': {
      const rage=key==='rage';
      box(-10,-30,20,22,3,wood); disk(0,6,24,rage?'#db4dff':'#ec7333');
      box(-14,-22,28,8,3,gold);
      if(rage) shape([0,-10,12,-10,3,3,13,3,-8,23,-4,10,-13,10],'white');
      else {disk(0,5,14,'#fffde3'); rr(-7,12,14,10,2,'#fffde3'); for(const a of [-6,6]) circ(a,5,4,OL);}
      break;
    }
    case 'graveyard':
      ctx.rotate(-.2); box(-21,-27,42,55,15,'#aaa3c7');
      line(0,-16,0,12,OL,6); line(-10,-6,10,-6,OL,6); box(-27,20,54,9,3,'#726a91'); break;
    case 'tornado':
      ctx.rotate(-.18);
      for(let i=0;i<5;i++) box(-29+i*6,-26+i*11,58-i*11,13,6,i%2?ice:'#e4f3ff');
      break;
    case 'vines':
      for(const d of [-1,1]){
        line(0,26,d*15,-19,'#5ece40',6);
        shape([d*14,-10,d*5,-22,d*23,-31,d*24,-15],'#a7ed45');
        shape([d*5,14,d*15,-1,d*30,-3,d*23,12],'#5ece40');
      } break;
    case 'earthquake':
      disk(0,0,29,wood); shape([-4,-30,9,-30,-2,-6,13,-5,-6,29,0,5,-15,6],gold); break;
    case 'goblin-curse':
      shape([-32,0,0,-24,32,0,0,24],'white'); disk(0,0,16,'#85df30');
      rr(-4,-12,8,24,4,OL); glint(8,-6,6); break;
    case 'void':
      disk(0,0,28,purple); disk(0,0,20,'#140f26'); glint(-19,-16,10); glint(20,13,7); break;
    default: disk(0,0,22,purple); glint(0,0,15);
  }
  ctx.restore(); ctx=previous;
}

globalThis.Art={spell,frame,sample,style,S};
})();
