{
const {W,H,RIVER,BRIDGES,C,U,TOWERS}=Sim;
const TICK=1/30, SEND_EVERY=0.05, PREFIX='royaleduel-v2-';
const ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]};
// Optional relay (TURN) for networks that block direct connections. Get a free key at https://www.metered.ca/tools/openrelay/
// and paste it in the menu ("Connection help") or set it here.
const DEFAULT_RELAY_KEY='';
function relayKey(){ try{ return localStorage.getItem('rd-relay')||DEFAULT_RELAY_KEY; }catch(e){ return DEFAULT_RELAY_KEY; } }
async function getIce(){
  const key=relayKey(); if(!key) return ICE;
  try{ const url=/^https:\/\//.test(key)?key:'https://openrelayproject.metered.ca/api/v1/turn/credentials?apiKey='+encodeURIComponent(key); const r=await fetch(url); const extra=await r.json();
    if(Array.isArray(extra)&&extra.length) return {iceServers:[...ICE.iceServers,...extra]}; }catch(e){}
  return ICE;
}
/* ---- Relay fallback: MQTT over secure WebSocket via a free public broker ----
   Used automatically when the direct WebRTC link is blocked. Works through almost any firewall. */
const RELAYS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'];
let relay=null, relayVia=false;
function relayStart(code,role,onMsgRaw,onReady,attempt=0){
  if(!window.mqtt){ onReady&&onReady(false); return null; }
  const url=RELAYS[attempt%RELAYS.length], base='royaleduel/v2/'+code+'/';
  const cl=mqtt.connect(url,{clientId:'rd'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});
  const r={cl,base,sid:Math.random().toString(36).slice(2,10),peer:null,ok:false,
    send(o){ if(r.peer) cl.publish(base+r.peer,JSON.stringify(o),{qos:0}); },
    end(){ try{cl.end(true);}catch(e){} }};
  let failT=setTimeout(()=>{ if(!r.ok){ r.end(); if(attempt+1<RELAYS.length){ const n=relayStart(code,role,onMsgRaw,onReady,attempt+1); if(relay===r) relay=n; } else onReady&&onReady(false); } },9000);
  cl.on('connect',()=>{ r.ok=true; clearTimeout(failT); cl.subscribe(base+(role==='host'?'h':'g-'+r.sid),{qos:0},()=>onReady&&onReady(true)); });
  cl.on('message',(t,buf)=>{ let m; try{ m=JSON.parse(buf.toString()); }catch(e){ return; } onMsgRaw(m,r); });
  return r;
}
const BLOCKED_MSG='Could not connect through the direct link or the relay. Check both devices are online, then create a new invite link, try a phone hotspot, or add a relay key under "Connection help".';
const $=id=>document.getElementById(id);
const picCache=new Map();
function cardPic(k){ if(picCache.has(k)) return picCache.get(k); const c=C[k]; const cv2=document.createElement('canvas'); cv2.width=cv2.height=96; const x=cv2.getContext('2d');
  const grd=x.createLinearGradient(0,0,0,96); grd.addColorStop(0,'#4b5d8f'); grd.addColorStop(1,'#26304a'); x.fillStyle=grd; x.fillRect(0,0,96,96);
  if(c.t==='spell'){ x.font='54px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(c.ic,48,52); }
  else { const ref=(c.u||[[k]])[0][0]; const sk=typeof ref==='string'?ref:k; let sz=3.2; const st=Art.style(sk); if(st.big) sz=2.5; if(['beast','drake','logram','machine','cart','balloon'].includes(st.body)) sz=2.6; if(c.t==='building') sz=3;
    Art.sample(x,sk,0,48,st.body==='balloon'||st.body==='drake'||st.body==='imp'?58:66,sz,1300); }
  const url=cv2.toDataURL(); picCache.set(k,url); return url; }
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let mode=null, G=null, mySide=0, botState={};
let transport=null, peer=null, pc=null, guestDeck=null;
let view=null, prevSnap=null, snapAt=0, snapGap=50;
let selected=-1, pointer=null;

/* ---------------- deck storage & builder ---------------- */
let myDeck=null;
try{ const s=JSON.parse(localStorage.getItem('rd-deck')||'null'); if(Sim.validDeck(s)) myDeck=s; }catch(e){}
if(!myDeck) myDeck={cards:['knight','hog-rider','musketeer','fireball','the-log','ice-spirit','cannon','skeletons'].map((k,i)=>({k,m:i===0?'evo':null})),tower:'tower-princess'};
function saveDeck(){ try{localStorage.setItem('rd-deck',JSON.stringify(myDeck));}catch(e){} renderDeckSummary(); }
const RAR={common:'#9aa6c4',rare:'#f59e0b',epic:'#c084fc',legendary:'#5eead4',champion:'#facc15'};
function unitOf(k){ const c=C[k]; if(!c.u) return null; const u=c.u[0][0]; return typeof u==='string'?U[u]:u; }
function statLine(k){ const c=C[k];
  if(c.t==='spell'){ const s=c.sp||{}; if(s.d) return `DMG ${s.d}${s.td!=null?' · Tower '+s.td:''}`; if(s.dps) return `DPS ${s.dps}`; if(s.spawn) return 'Spawns troops'; return c.n; }
  const u=unitOf(k); const n=c.u.reduce((a,[,m])=>a+m,0);
  return `HP ${u.hp}${u.sh?' +'+u.sh+'🛡':''}${u.d?' · DMG '+u.d:''}${n>1?' · x'+n:''}`; }
function renderDeckSummary(){
  $('deckSum').innerHTML=myDeck.cards.map(c=>`<span title="${esc(C[c.k].n)}"><img class="pic" alt="" src="${cardPic(c.k)}">${c.m?'<sup>'+(c.m==='evo'?'E':'H')+'</sup>':''}</span>`).join('')+
    `<span class="tt">${TOWERS[myDeck.tower].ic}</span>`;
  const avg=myDeck.cards.reduce((a,c)=>a+C[c.k].c,0)/8; $('deckAvg').textContent=`Avg elixir ${avg.toFixed(1)} · Tower: ${TOWERS[myDeck.tower].n}`;
}
let dbFilter='all';
function openBuilder(){ $('builder').classList.remove('hidden'); renderBuilder(); }
function renderBuilder(){
  const inDeck=new Set(myDeck.cards.map(c=>c.k));
  $('dbSlots').innerHTML=Array.from({length:8},(_,i)=>{ const c=myDeck.cards[i];
    if(!c) return `<div class="slot empty${i<2?' special':''}">${i<2?'Evo / Hero':''}</div>`;
    const card=C[c.k]; const opts=i<2?[card.evo?'evo':null,card.hero?'hero':null].filter(Boolean):[];
    return `<div class="slot${i<2?' special':''}${c.m?' '+c.m:''}" data-slot="${i}"><img class="pic" alt="" src="${cardPic(c.k)}"><div class="nm">${esc(card.n)}</div><div class="cst">${card.c}</div>
      ${opts.length?`<div class="modes">${opts.map(o=>`<button class="mode${c.m===o?' on':''}" data-mode="${o}" data-slot="${i}">${o==='evo'?'Evo':'Hero'}</button>`).join('')}</div>`:''}</div>`; }).join('');
  $('dbTower').innerHTML=Object.entries(TOWERS).map(([k,t])=>`<button class="tw${myDeck.tower===k?' on':''}" data-tower="${k}">${t.ic} ${esc(t.n)}<small>HP ${t.hp} · ${t.d} dmg</small></button>`).join('');
  const list=Object.keys(C).filter(k=>dbFilter==='all'||C[k].rar===dbFilter||(dbFilter==='spell'&&C[k].t==='spell')).sort((a,b)=>C[a].c-C[b].c||C[a].n.localeCompare(C[b].n));
  $('dbGrid').innerHTML=list.map(k=>{ const c=C[k]; return `<button class="dbc${inDeck.has(k)?' in':''}" data-card="${k}" style="--rar:${RAR[c.rar]}">
    <span class="cst">${k==='mirror'?'+1':c.alt?c.c+'/'+c.alt.c:c.c}</span><img class="pic" alt="" src="${cardPic(k)}"><span class="nm">${esc(c.n)}</span><span class="st">${esc(statLine(k))}</span>
    <span class="tags">${c.evo?'<i>Evo</i>':''}${c.hero?'<i>Hero</i>':''}${c.t==='champion'?'<i>Champ</i>':''}</span></button>`; }).join('');
  const ok=Sim.validDeck(myDeck); $('dbDone').disabled=!ok; $('dbMsg').textContent=ok?'':myDeck.cards.length<8?`Pick ${8-myDeck.cards.length} more card${8-myDeck.cards.length>1?'s':''}`:'Max 1 Champion, 2 Evo/Hero';
}
$('dbGrid').addEventListener('click',e=>{ const b=e.target.closest('[data-card]'); if(!b) return; const k=b.dataset.card; const i=myDeck.cards.findIndex(c=>c.k===k);
  if(i>=0) myDeck.cards.splice(i,1); else if(myDeck.cards.length<8){ if(Sim.CHAMP(k)&&myDeck.cards.some(c=>Sim.CHAMP(c.k))){ toast('Only one Champion per deck'); return; } myDeck.cards.push({k,m:null}); }
  else { toast('Deck is full: tap a card in your deck to remove it'); return; }
  myDeck.cards.forEach((c,j)=>{ if(j>=2) c.m=null; }); renderBuilder(); });
$('dbSlots').addEventListener('click',e=>{ const m=e.target.closest('[data-mode]'); if(m){ const c=myDeck.cards[+m.dataset.slot]; c.m=c.m===m.dataset.mode?null:m.dataset.mode; renderBuilder(); return; }
  const s=e.target.closest('[data-slot]'); if(s){ myDeck.cards.splice(+s.dataset.slot,1); myDeck.cards.forEach((c,j)=>{ if(j>=2) c.m=null; }); renderBuilder(); } });
$('dbTower').addEventListener('click',e=>{ const b=e.target.closest('[data-tower]'); if(b){ myDeck.tower=b.dataset.tower; renderBuilder(); } });
$('dbTabs').addEventListener('click',e=>{ const b=e.target.closest('[data-f]'); if(!b) return; dbFilter=b.dataset.f; document.querySelectorAll('#dbTabs button').forEach(x=>x.classList.toggle('on',x===b)); renderBuilder(); });
$('dbRandom').onclick=()=>{ myDeck=Sim.randomDeck(); const sp=myDeck.cards.filter(c=>c.m); const rest=myDeck.cards.filter(c=>!c.m); myDeck.cards=[...sp,...rest]; renderBuilder(); };
$('dbDone').onclick=()=>{ if(!Sim.validDeck(myDeck)) return; saveDeck(); $('builder').classList.add('hidden'); };
$('btnDeck').onclick=openBuilder;
renderDeckSummary();

/* ---------------- UI helpers ---------------- */
const status=t=>$('status').textContent=t;
let toastT=0;
function toast(t){const el=$('toast');el.textContent=t;el.classList.remove('hidden');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.add('hidden'),2200);}
function showMenu(){ $('menu').classList.remove('hidden'); $('game').classList.add('hidden'); $('overlay').classList.add('hidden'); }
function showGame(){ $('menu').classList.add('hidden'); $('game').classList.remove('hidden'); $('overlay').classList.add('hidden'); resize(); }
$('elixTicks').innerHTML='<i></i>'.repeat(10);

/* ---------------- networking ---------------- */
function bindTransport(t,isHost){
  if(transport) return;
  transport=t; clearTimeout(joinTimer);
  if(!t.relay&&relay){ relay.end(); relay=null; }
  if(t.relay) toast('Connected through the relay');
  if(isHost){ mode='host'; status('Friend connected, waiting for their deck…'); }
  else { mode='guest'; mySide=1; view=null; transport.send({t:'deck',d:myDeck}); showGame(); toast('Connected! Waiting for host…'); }
}
function onMsg(m){
  if(!m||typeof m!=='object') return;
  if(mode==='host'){
    if(m.t==='deck'){ guestDeck=Sim.validDeck(m.d)?m.d:Sim.randomDeck(); startGame(); }
    else if(m.t==='play'&&G) Sim.play(G,1,m.i|0,+m.x,+m.y);
    else if(m.t==='ab'&&G) Sim.useAbility(G,1,m.id|0);
    else if(m.t==='rematch'&&G&&G.over) startGame();
  } else if(mode==='guest'){
    if(m.t==='s'){ const now=performance.now(); if(view){ snapGap=Math.min(150,Math.max(20,now-snapAt)); prevSnap=view; } view=m.s; snapAt=now; }
    else if(m.t==='start'){ $('overlay').classList.add('hidden'); prevSnap=null; view=null; shownOver=false; }
  }
}
function onClose(){ if(mode==='host'||mode==='guest'){ transport=null; showOver('Disconnected','Your friend left the game.',false); } }
function teardown(){ try{relay&&relay.end();}catch(e){} relay=null; relayVia=false; try{peer&&peer.destroy();}catch(e){} try{pc&&pc.close();}catch(e){} peer=null;pc=null;transport=null;mode=null;G=null;view=null;prevSnap=null;guestDeck=null; }
function makeCode(){const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789';return Array.from({length:5},()=>a[Math.random()*a.length|0]).join('');}
function hostRelay(code){
  relay=relayStart(code,'host',(m,r)=>{
    if(m.t==='hello'&&m.sid){ if(transport&&r.peer&&r.peer!=='g-'+m.sid) return; if(transport&&!r.peer) return;
      if(!r.peer){ r.peer='g-'+m.sid; relayVia=true; bindTransport({send:o=>r.send(o),relay:1},true); } r.send({t:'welcome'}); return; }
    if(r.peer&&m.from===r.peer.slice(2)) onMsg(m);
  },ok=>{ if(!ok&&!transport) console.warn('Relay unavailable'); });
}
async function hostRoom(){
  if(!window.Peer){status('Could not load the connection library. Check your internet connection and refresh.');return;}
  teardown(); const code=makeCode(); status('Opening room…');
  const cfg=await getIce();
  peer=new Peer(PREFIX+code,{config:cfg,debug:1});
  peer.on('open',()=>{ $('roomCode').textContent=code; $('inviteLink').value=inviteLink(code); $('inviteBox').classList.remove('hidden'); status('Send the link to your friend. Waiting for them to join…'); });
  hostRelay(code);
  peer.on('disconnected',()=>{ if(!transport) try{peer.reconnect();}catch(e){} });
  peer.on('connection',conn=>{ if(transport){conn.close();return;} status('Friend found, opening direct connection…');
    conn.on('open',()=>bindTransport({send:o=>conn.open&&conn.send(o)},true)); conn.on('data',onMsg); conn.on('close',onClose); });
  peer.on('error',e=>{ if(e.type==='unavailable-id') hostRoom(); else status('Room error: '+(e.type||e.message)); });
}
let joinTimer=0;
function guestRelay(code){
  if(transport||relay) return;
  status('Direct link blocked, connecting through the relay…');
  let hello=0, giveUp=setTimeout(()=>{ if(!transport){ clearInterval(hello); status(BLOCKED_MSG); } },20000);
  relay=relayStart(code,'guest',(m,r)=>{
    if(m.t==='welcome'&&!transport){ clearInterval(hello); clearTimeout(giveUp); relayVia=true; bindTransport({send:o=>r.send({...o,from:r.sid}),relay:1},false); return; }
    if(transport) onMsg(m);
  },ok=>{ if(!ok){ clearTimeout(giveUp); status(BLOCKED_MSG); return; }
    const r=relay; r.peer='h'; const say=()=>r.cl.publish(r.base+'h',JSON.stringify({t:'hello',sid:r.sid}),{qos:0}); say(); hello=setInterval(()=>{ if(transport) clearInterval(hello); else say(); },1000); });
}
async function joinRoom(){
  const code=$('joinCode').value.trim().toUpperCase();
  if(code.length!==5){status('Enter the 5-letter code.');return;}
  if(!window.Peer){status('Could not load the connection library. Check your internet connection and refresh.');return;}
  teardown(); status('Reaching the room server…');
  const cfg=await getIce();
  // Pick our own ID (like the host does) instead of asking the server for one.
  peer=new Peer(PREFIX+'g-'+makeCode()+makeCode(),{config:cfg,debug:1});
  clearTimeout(joinTimer);
  joinTimer=setTimeout(()=>{ if(!transport) status('Still connecting… Check the code, make sure your friend is still on the "Waiting" screen, or ask them to create a new invite link.'); },15000);
  peer.on('open',()=>{ status('Found the server, connecting to the room…'); clearTimeout(joinTimer); joinTimer=setTimeout(()=>{ if(!transport) guestRelay(code); },6000);
    const conn=peer.connect(PREFIX+code,{reliable:true,serialization:'json'});
    conn.on('open',()=>{ clearTimeout(joinTimer); bindTransport({send:o=>conn.open&&conn.send(o)},false); });
    conn.on('data',onMsg); conn.on('close',onClose);
    conn.on('error',e=>status('Connection error: '+(e.type||e.message||e)));
  });
  peer.on('disconnected',()=>{ if(!transport) try{peer.reconnect();}catch(e){} });
  peer.on('error',e=>{ clearTimeout(joinTimer); if(e.type==='peer-unavailable') status('No room with that code. Check the code, or ask your friend to create a new room.'); else if(!transport) guestRelay(code); });
}

/* ---------------- game flow ---------------- */
function startGame(){
  const opp=mode==='bot'?Sim.randomDeck():guestDeck;
  G=Sim.newGame([myDeck,opp]); mySide=0; botState={}; selected=-1; shownOver=false;
  view=Sim.snapshot(G,0); showGame();
  if(mode==='host'&&transport) transport.send({t:'start'});
}
function showOver(title,msg,canRematch){ $('ovTitle').textContent=title; $('ovMsg').textContent=msg;
  $('btnRematch').classList.toggle('hidden',!canRematch); $('btnRematch').disabled=false; $('overlay').classList.remove('hidden'); }
let shownOver=false;
function checkOver(){ if(!view) return;
  if(view.over&&!shownOver){ shownOver=true; const w=view.winner,c=view.crowns;
    showOver(w===-1?'Draw':(w===mySide?'Victory!':'Defeat'),`Crowns: you ${c[mySide]} – ${c[1-mySide]} them`,mode==='bot'||!!transport); }
  else if(!view.over&&shownOver){ shownOver=false; $('overlay').classList.add('hidden'); } }

/* ---------------- rendering ---------------- */
const cv=$('cv'), ctx=cv.getContext('2d'); let tile=20;
const PX=1.3, PY=1.25;
function resize(){ const wrap=$('arenaWrap'),aw=wrap.clientWidth,ah=wrap.clientHeight; if(!aw||!ah) return; tile=Math.max(1,Math.min(aw/(W+2*PX),ah/(H+2*PY)));
  const dpr=window.devicePixelRatio||1; const CW=(W+2*PX)*tile, CH=(H+2*PY)*tile; cv.style.width=CW+'px'; cv.style.height=CH+'px'; cv.width=Math.round(CW*dpr); cv.height=Math.round(CH*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); }
// The hand and ability buttons can change height after the first frame.
if(window.ResizeObserver) new ResizeObserver(resize).observe($('arenaWrap'));
else addEventListener('resize',resize);
const sx=x=>(mySide===1?W-x:x)*tile, sy=y=>(mySide===1?H-y:y)*tile;
const wx=px=>mySide===1?W-px/tile:px/tile, wy=py=>mySide===1?H-py/tile:py/tile;
const col=s=>s===mySide?'#3b82f6':'#ef4444', dark=s=>s===mySide?'#1e3a8a':'#7f1d1d';
function ents(){ if(!view) return [];
  const a=Math.min(1,(performance.now()-snapAt)/snapGap), prev=new Map(); if(mode==='guest'&&prevSnap) for(const e of prevSnap.ents) prev.set(e[0],e);
  return view.ents.map(e=>{ let x=e[3],y=e[4]; const p=prev.get(e[0]); if(p&&mode==='guest'){ x=p[3]+(x-p[3])*a; y=p[4]+(y-p[4])*a; }
    const f=e[7]; return {id:e[0],ic:e[1],side:e[2],x,y,hp:e[5],maxhp:e[6],f,r:e[8],sh:e[9],type:e[10],tower:!!(f&8),deploy:f&1,fly:f&2,bld:f&4,hid:f&16,stun:f&32,slow:f&64,rage:f&128,evo:f&256,sleep:f&512,ab:f&1024,frz:f&2048,chg:f&4096,inv:f&8192,champ:f&16384,atk:f&32768,sk:e[11],beam:e[12]}; }); }
function render(){
  const E=ents(), Wp=W*tile, Hp=H*tile, now=performance.now();
  const map=new Map(E.map(e=>[e.id,e]));
  const key=view&&selected>=0?view.hand[selected]:null;
  const realKey=key==='mirror'?view.mirror:key;
  const pg={ents:E,last:[null,null]}; if(view) pg.last[mySide]=view.mirror?{k:view.mirror}:null;
  Art.frame(ctx,{view,E,tile,mySide,sx,sy,W,H,PX,PY,byId:id=>map.get(id),underlay:()=>{
    if(realKey&&C[realKey].t!=='spell'){ ctx.fillStyle='rgba(185,28,28,.2)';
      for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(!Sim.canPlace(pg,mySide,key,x+.5,y+.5)) ctx.fillRect(sx(x+.5)-tile/2,sy(y+.5)-tile/2,tile,tile); } }});
  const CWp=(W+2*PX)*tile, OXp=PX*tile, OYp=PY*tile;
  if(!view){ ctx.save(); ctx.translate(OXp,OYp); ctx.fillStyle='#000a'; ctx.fillRect(0,Hp/2-24,Wp,48); ctx.fillStyle='#fff'; ctx.font='bold 18px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('Waiting for host…',Wp/2,Hp/2); ctx.restore(); return; }
  ctx.save(); ctx.translate(OXp,OYp);
  if(key&&pointer){ const x=wx(pointer.x),y=wy(pointer.y), c=C[realKey]; if(c){ const ok=Sim.canPlace(pg,mySide,key,x,y);
    ctx.globalAlpha=.55; if(c.t==='spell'&&c.sp&&c.sp.r){ ctx.fillStyle=ok?'rgba(255,255,255,.18)':'rgba(255,0,0,.2)'; ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(pointer.x,pointer.y,c.sp.r*tile,0,7); ctx.fill(); ctx.stroke(); }
    else if(ok&&c.u){ const ref=c.u[0][0]; const sk=typeof ref==='string'?ref:realKey; Art.sample(ctx,sk,0,pointer.x,pointer.y,tile/7,now); }
    if(!ok||c.t==='spell'){ ctx.font=`${Math.round(tile*1.2)}px serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=ok?'#fff':'#f00'; ctx.fillText(ok?c.ic:'✖',pointer.x,pointer.y); }
    ctx.globalAlpha=1; } }
  ctx.restore();
  // HUD: timer plaque (top right) and crown badges (right edge)
  const rem=Math.max(0,(view.ot?view.limit+view.otLen:view.limit)-view.time), m=Math.floor(rem/60), s=Math.floor(rem%60).toString().padStart(2,'0');
  const mult=view.ot?(view.time-view.limit<60?2:3):rem<=60?2:1;
  const bw=Math.max(54,Math.min(78,tile*4)), bh=Math.max(30,Math.min(40,tile*2.4)), bx=CWp-bw-6, by=6;
  plaque(bx,by,bw,bh,'#1f3a1c','#0f220d'); ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillStyle='#e7f5d8'; ctx.font=`800 ${Math.max(9,bh*.26)|0}px system-ui`; ctx.fillText(view.ot?'OVERTIME':'TIME LEFT',bx+bw/2,by+bh*.3);
  ctx.fillStyle='#fff'; ctx.font=`900 ${Math.max(14,bh*.42)|0}px system-ui`; ctx.fillText(`${m}:${s}`,bx+bw/2,by+bh*.68);
  if(mult>1){ const tw=bw*.9; plaque(bx+(bw-tw)/2,by+bh+4,tw,bh*.5,'#7e22ce','#4c1d95'); ctx.fillStyle='#fff'; ctx.font=`800 ${Math.max(10,bh*.26)|0}px system-ui`; ctx.fillText(mult+'× ELIXIR',bx+bw/2,by+bh+4+bh*.25); }
  const c=view.crowns, cx=CWp-tile*.75, mid=OYp+16*tile;
  crownBadge(cx,mid-tile*2.3,c[1-mySide],'#dc2626'); crownBadge(cx,mid+tile*2.3,c[mySide],'#2563eb');
}
function plaque(x,y,w,h,fill,edge){ ctx.fillStyle='rgba(0,0,0,.3)'; ctx.beginPath(); ctx.roundRect(x+2,y+3,w,h,8); ctx.fill();
  ctx.fillStyle=edge; ctx.beginPath(); ctx.roundRect(x,y,w,h,8); ctx.fill(); ctx.fillStyle=fill; ctx.beginPath(); ctx.roundRect(x+2,y+2,w-4,h-4,6); ctx.fill(); }
function crownBadge(x,y,n,col){ const r=Math.max(14,tile*.7);
  ctx.fillStyle='rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(x+2,y+3,r,0,7); ctx.fill();
  ctx.fillStyle='#2b1a0e'; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,y,r-3,0,7); ctx.fill();
  ctx.fillStyle='#facc15'; ctx.strokeStyle='#2b1a0e'; ctx.lineWidth=1.5; const k=r*.5; ctx.beginPath(); ctx.moveTo(x-k,y-k*.1); ctx.lineTo(x-k,y-k*.9); ctx.lineTo(x-k*.45,y-k*.4); ctx.lineTo(x,y-k*1.05); ctx.lineTo(x+k*.45,y-k*.4); ctx.lineTo(x+k,y-k*.9); ctx.lineTo(x+k,y-k*.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#fff'; ctx.font=`900 ${r*.75|0}px system-ui`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineWidth=3; ctx.strokeText(n,x,y+r*.45); ctx.fillText(n,x,y+r*.45); }

/* ---------------- card bar & abilities ---------------- */
const cardEls=[...document.querySelectorAll('.cardBtn')]; let barKey='';
function cardCost(k){ if(k==='mirror') return view.mirror?Math.min(10,C[view.mirror].c+1):null; const c=C[k]; return c.alt&&view.el>=c.alt.c?c.alt.c:c.c; }
function updateBar(){
  if(!view) return; const el=view.el;
  $('elixFill').style.width=(el*10)+'%'; $('elixNum').textContent=Math.floor(el);
  const k=view.hand.join()+'|'+selected+'|'+Math.floor(el)+'|'+view.next+'|'+view.evo.join('')+view.champOut+view.mirror+'|'+view.ab.map(a=>a.join(':')).join(',');
  if(k===barKey) return; barKey=k;
  view.hand.forEach((key,i)=>{ const c=C[key], b=cardEls[i]; const cost=cardCost(key); const ic=key==='mirror'&&view.mirror?C[view.mirror].ic+'🪞':c.ic;
    const disabled=cost==null||(c.t==='champion'&&view.champOut);
    b.innerHTML=`<div class="cost">${cost==null?'–':cost}</div>${view.evo[i]?'<div class="badge evo">EVO</div>':view.hero[i]?'<div class="badge hero">HERO</div>':''}<img class="pic" alt="" src="${cardPic(key==='mirror'&&view.mirror?view.mirror:key)}">${key==='mirror'?'<span class="mir">🪞</span>':''}<div class="nm">${esc(c.n)}</div>`;
    b.classList.toggle('sel',i===selected); b.classList.toggle('poor',disabled||cost>el); b.classList.toggle('evo',!!view.evo[i]); });
  $('nextIc').innerHTML=view.next?`<img class="pic" alt="" src="${cardPic(view.next)}">`:'';
  $('abBar').innerHTML=view.ab.map(([id,n,c,ready,souls])=>`<button class="abBtn${ready&&el>=c?'':' off'}" data-ab="${id}">⚡ ${esc(n)} <b>${c}</b>${souls>=0?` · ${souls} souls`:''}</button>`).join('');
}
$('abBar').addEventListener('pointerdown',e=>{ const b=e.target.closest('[data-ab]'); if(!b) return; e.preventDefault(); const id=+b.dataset.ab;
  if(mode==='guest'){ transport&&transport.send({t:'ab',id}); } else if(G&&!Sim.useAbility(G,0,id)) toast('Not enough elixir'); });

/* ---------------- input ---------------- */
cardEls.forEach(b=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); const i=+b.dataset.i; selected=selected===i?-1:i; barKey=''; }));
function canvasPoint(e){ const r=cv.getBoundingClientRect(); const x=e.clientX-r.left-PX*tile,y=e.clientY-r.top-PY*tile; return (x>=0&&y>=0&&x<=W*tile&&y<=H*tile)?{x,y}:null; }
addEventListener('pointermove',e=>{ pointer=canvasPoint(e); });
addEventListener('pointerup',e=>{
  const p=canvasPoint(e); if(!p||selected<0||!view||view.over) return;
  const x=wx(p.x),y=wy(p.y),i=selected;
  if(mode==='guest'){ const k=view.hand[i], pg={ents:ents(),last:[null,null]}; pg.last[mySide]=view.mirror?{k:view.mirror}:null; const cst=cardCost(k);
    if(cst==null||cst>view.el) toast('Not enough elixir'); else if(C[k].t==='champion'&&view.champOut) toast('Your Champion is already out'); else if(!Sim.canPlace(pg,mySide,k,x,y)) toast("Can't place there");
    else { if(transport) transport.send({t:'play',i,x,y}); selected=-1; } }
  else if(G){ const k=G.hand[0][i]; if(Sim.play(G,0,i,x,y)) selected=-1; else toast(Sim.cost(G,0,k)>G.elixir[0]?'Not enough elixir':(Sim.CHAMP(k)&&G.champ[0])?'Your Champion is already out':"Can't place there"); }
  barKey=''; if(e.pointerType!=='mouse') pointer=null;
});
addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT') return; if(e.key>='1'&&e.key<='4'){selected=+e.key-1;barKey='';} if(e.key==='Escape'){selected=-1;barKey='';} });

/* ---------------- buttons ---------------- */
$('btnHost').onclick=hostRoom; $('btnJoin').onclick=joinRoom;
$('joinCode').addEventListener('keydown',e=>{ if(e.key==='Enter') joinRoom(); });
$('btnBot').onclick=()=>{ teardown(); mode='bot'; startGame(); };
$('relayKey').value=relayKey(); $('relaySave').onclick=()=>{ try{ localStorage.setItem('rd-relay',$('relayKey').value.trim()); }catch(e){} toast($('relayKey').value.trim()?'Relay key saved':'Relay key cleared'); };
function inviteLink(code){ return location.origin+location.pathname+'?join='+code; }
$('btnCopyInvite').onclick=async()=>{ const t=$('inviteLink'); t.select(); try{ await navigator.clipboard.writeText(t.value); toast('Invite link copied'); }catch(e){ document.execCommand('copy'); toast('Invite link copied'); } };
$('btnShareInvite').onclick=async()=>{ try{ await navigator.share({title:'Royale Duel',text:'Join my Royale Duel match!',url:$('inviteLink').value}); }catch(e){} };
if(!navigator.share) $('btnShareInvite').classList.add('hidden');
// Opening an invite link joins automatically
{ const jc=(new URLSearchParams(location.search).get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(jc.length===5){ $('joinCode').value=jc; history.replaceState(null,'',location.pathname); status('Joining your friend\'s room…'); setTimeout(joinRoom,400); } }
$('btnRematch').onclick=()=>{ if(mode==='bot'||mode==='host') startGame(); else if(mode==='guest'&&transport){ transport.send({t:'rematch'}); $('btnRematch').disabled=true; $('ovMsg').textContent='Starting rematch…'; } };
$('btnMenu').onclick=()=>{ teardown(); $('roomCode').textContent=''; $('inviteBox').classList.add('hidden'); status(''); shownOver=false; showMenu(); };

/* ---------------- main loop ---------------- */
// The host simulation runs on a Web Worker timer, not on requestAnimationFrame: browsers pause
// animation frames (and slow normal timers to ~1/s) for background or hidden windows, which would
// freeze the match for both players. Worker messages keep arriving, so the game keeps running.
let acc=0,lastSim=performance.now(),sendT=0;
function simTick(){
  const now=performance.now(); const dt=Math.min(1,(now-lastSim)/1000); lastSim=now;
  if(!((mode==='host'||mode==='bot')&&G)) { acc=0; return; }
  acc+=dt; let n=0;
  while(acc>=TICK&&n<40){ Sim.step(G,TICK); if(mode==='bot') Sim.botThink(G,1,TICK,botState); acc-=TICK; n++; }
  if(n>=40) acc=0;
  if(mode==='host'&&transport){ sendT+=dt; if(sendT>=(transport.relay?0.1:SEND_EVERY)){ sendT=0; transport.send({t:'s',s:Sim.snapshot(G,1)}); } }
}
let ticker=null;
try{ ticker=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000/60)'],{type:'text/javascript'}))); ticker.onmessage=simTick; }
catch(e){ setInterval(simTick,1000/60); }
function frame(){
  if((mode==='host'||mode==='bot')&&G) view=Sim.snapshot(G,0);
  if(mode&&!$('game').classList.contains('hidden')){ render(); updateBar(); checkOver(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
