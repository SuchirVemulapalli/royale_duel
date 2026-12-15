// Host-authoritative simulation. Pure logic, no DOM. Exposes globalThis.Sim.
(function(){
const {U:RU,C:RC,TOWERS:RT,KING}=CRDATA;
const W=18,H=32,RIVER=16,BRIDGES=[3.5,14.5];
const LV=Math.pow(1.1,5); // level 11 -> level 16
const SC=new Set(['hp','sh','d','dd','sd','std','tdmg','td','dps','tdps','bdps','v','cap','s','mm','l','bonus','dmax','ramp','voidD','voidT','charge','deployHeal']);
function scale(o){
  if(Array.isArray(o)) return o.map(scale);
  if(o&&typeof o==='object'){const r={};for(const k in o){const v=o[k];
    if(SC.has(k)&&typeof v==='number') r[k]=Math.round(v*LV);
    else if(SC.has(k)&&Array.isArray(v)) r[k]=v.map(z=>typeof z==='number'?Math.round(z*LV):z);
    else r[k]=scale(v);} return r;}
  return o;
}
const U=scale(RU), C=scale(RC), TOWERS=scale(RT);
const DEF={n:'',ic:'❔',hp:100,sh:0,d:0,hs:1,fh:.5,dt:1,sp:60,rg:.5,mr:0,si:5.5,r:.5,m:1,tg:'g',ps:0,x:{}};
function mk(base,over,cardIc){
  const b=typeof base==='string'?U[base]:base;
  const d=Object.assign({},DEF,b,over||{});
  d.x=Object.assign({},b.x||{},(over&&over.x)||{});
  if(!b.ic&&!(over&&over.ic)) d.ic=cardIc||d.ic;
  if(!d.n) d.n='';
  if(typeof base==='string') d.sk=base;
  return d;
}
const CHAMP=k=>C[k]&&C[k].t==='champion';

/* ---------- helpers ---------- */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const edge=(a,b)=>dist(a,b)-a.r-b.r;
const inRiver=(x,y)=>y>RIVER-1&&y<RIVER+1&&!BRIDGES.some(b=>Math.abs(x-b)<1);
const byId=(g,id)=>g.map.get(id);
const fwd=side=>side===0?-1:1; // y direction toward enemy
const rnd=(a,b)=>a+Math.random()*(b-a);
function fx(g,x,y,r,kind,dur=.35,side=-1){g.fx.push({id:g.nextId++,x,y,r,kind,age:0,dur,side});}

/* ---------- game setup ---------- */
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}
function validDeck(d){
  if(!d||!Array.isArray(d.cards)||d.cards.length!==8) return false;
  const ks=d.cards.map(c=>c.k); if(new Set(ks).size!==8||ks.some(k=>!C[k])) return false;
  if(ks.filter(CHAMP).length>1) return false;
  if(d.cards.filter(c=>c.m).length>2) return false;
  for(const c of d.cards){ if(c.m==='evo'&&!C[c.k].evo) return false; if(c.m==='hero'&&!C[c.k].hero) return false; }
  return !d.tower||TOWERS[d.tower];
}
function randomDeck(){
  const keys=shuffle(Object.keys(C)); const out=[]; let champ=false;
  for(const k of keys){ if(out.length>=8) break; if(CHAMP(k)){ if(champ) continue; champ=true; } if(k==='mirror'&&Math.random()<.7) continue; out.push(k); }
  let modes=0;
  const cards=out.map(k=>{ let m=null; if(modes<2){ if(C[k].evo&&Math.random()<.6){m='evo';modes++;} else if(C[k].hero&&Math.random()<.6){m='hero';modes++;} } return {k,m}; });
  return {cards,tower:shuffle(Object.keys(TOWERS))[0]};
}

function newGame(decks){
  const g={time:0,limit:180,otLen:120,ot:false,over:false,winner:null,crowns:[0,0],elixir:[5,5],ents:[],map:new Map(),
    projs:[],lines:[],zones:[],timers:[],fx:[],nextId:1,hand:[[],[]],queue:[[],[]],deck:[null,null],modes:[{},{}],evoCount:[{},{}],
    champ:[0,0],last:[null,null],plays:[0,0]};
  for(let s=0;s<2;s++){
    const d=validDeck(decks&&decks[s])?decks[s]:randomDeck(); g.deck[s]=d;
    for(const c of d.cards){ g.modes[s][c.k]=c.m||null; g.evoCount[s][c.k]=0; }
    // evolutions start "charged" like the real game? No - real game needs cycles. Start at 0.
    const order=shuffle(d.cards.map(c=>c.k)); g.hand[s]=order.slice(0,4); g.queue[s]=order.slice(4);
    const tt=TOWERS[d.tower]||TOWERS['tower-princess'];
    const P=(x,y)=>addEnt(g,{side:s,tower:1,type:'princess',bld:1,x,y,r:1.5,hp:tt.hp,maxhp:tt.hp,
      def:mk({n:tt.n,ic:tt.ic,hp:tt.hp,d:tt.d,hs:tt.hs,rg:tt.rg,si:tt.rg,ps:tt.ps,tg:'ag',x:tt.x||{}}),active:1});
    const K=(x,y)=>addEnt(g,{side:s,tower:1,type:'king',bld:1,x,y,r:2,hp:KING.hp,maxhp:KING.hp,
      def:mk({n:'King',ic:'👑',hp:KING.hp,d:KING.d,hs:KING.hs,rg:KING.rg,si:KING.rg,ps:KING.ps,tg:'ag'}),active:0});
    const yy=v=>s===0?v:H-v;
    P(3.5,yy(25.5)); P(14.5,yy(25.5)); K(9,yy(29));
  }
  return g;
}
function addEnt(g,o){
  const e=Object.assign({id:g.nextId++,cd:0,tid:0,rt:0,st:{},lockT:0,moved:0,lastAtk:-99,dmgMul:1,deploy:0,sh:0,fly:0,bld:0,born:g.time,hits:0},o);
  e.def=e.def||mk({}); if(e.r==null) e.r=e.def.r;
  g.ents.push(e); g.map.set(e.id,e); return e;
}
function spawnUnit(g,side,def,x,y,o={}){
  x=clamp(x,.5,W-.5); y=clamp(y,.5,H-.5);
  if(!def.fly&&inRiver(x,y)) y=side===0?Math.max(y,RIVER+1.05):Math.min(y,RIVER-1.05);
  const lm=o.lvl||1;
  const e=addEnt(g,{side,def,x,y,r:def.r,hp:Math.round(def.hp*lm),maxhp:Math.round(def.hp*lm),sh:Math.round((def.sh||0)*lm),
    fly:def.fly?1:0,bld:def.bld?1:0,deploy:o.deploy!=null?o.deploy:(def.dt!=null?def.dt:1),life:def.lt||0,
    card:o.card||null,evo:!!o.evo,hero:o.hero||null,dmgMul:lm,ic:def.ic});
  if(o.champ) e.champ=o.champ;
  if(def.x.spawner) e.spawnT=def.x.spawner.first!=null?def.x.spawner.first:def.x.spawner.every;
  if(def.x.pump) e.pumpT=def.x.pump;
  if(def.x.invuln) e.st.invuln=def.x.invuln+e.deploy;
  if(def.x.riders) e.riderCd=[.5,.9];
  if(def.x.turretRider) e.rdef=U[def.x.turretRider], e.rcd=.5;
  if(def.x.hatch) e.hatchT=def.x.hatch;
  if(def.x.enchant) e.enchT=1;
  if(def.x.delevel) e.delevT=def.x.delevel.every;
  if(def.x.daggers) e.daggers=def.x.daggers;
  if(def.x.souls) e.souls=0;
  if(def.x.gust) e.gustT=def.x.gust.dur;
  if(def.x.ghost) e.lastAtk=g.time; // starts visible briefly then fades
  return e;
}

/* ---------- placement ---------- */
function cardOf(g,side,key){ if(key==='mirror'){const l=g.last[side]; return l?{...C[l.k],c:Math.min(10,C[l.k].c+1),mirrorOf:l.k}:null;} return C[key]; }
function cost(g,side,key){
  const c=cardOf(g,side,key); if(!c) return 99;
  if(c.alt&&g.elixir[side]>=c.alt.c) return c.alt.c;
  return c.c;
}
function canPlace(g,side,key,x,y){
  let c=C[key]; if(!c) return false;
  if(key==='mirror'){ const l=g.last&&g.last[side]; if(!l) return false; c=C[l.k]; }
  if(x<.5||x>W-.5||y<.5||y>H-.5) return false;
  if(c.t==='spell') return true;
  if(y>RIVER-1&&y<RIVER+1) return false;
  for(const e of g.ents) if(e.tower&&Math.abs(e.x-x)<e.r+.2&&Math.abs(e.y-y)<e.r+.2) return false;
  if(c.anywhere) return true;
  if(side===0?y>=RIVER+1:y<=RIVER-1) return true;
  const left=x<W/2;
  const pocket=!g.ents.some(e=>e.tower&&e.side!==side&&e.type==='princess'&&(left?e.x<W/2:e.x>W/2));
  return pocket&&(side===0?y>=10:y<=H-10);
}

/* ---------- playing cards ---------- */
function play(g,side,i,x,y){
  if(g.over) return false;
  const key=g.hand[side][i]; if(!key) return false;
  let card=cardOf(g,side,key); if(!card) return false;
  const pay=cost(g,side,key);
  if(g.elixir[side]<pay||!canPlace(g,side,key,x,y)) return false;
  const realKey=card.mirrorOf||key;
  if(CHAMP(realKey)&&g.champ[side]&&byId(g,g.champ[side])) return false;
  g.elixir[side]-=pay;
  g.hand[side][i]=g.queue[side].shift(); g.queue[side].push(key);
  const lvl=card.mirrorOf?1.1:1;
  const mode=g.modes[side][realKey]||null;
  let evo=false;
  if(mode==='evo'&&C[realKey].evo){ const ec=C[realKey].evo.ec||2; if(g.evoCount[side][realKey]>=ec){evo=true;g.evoCount[side][realKey]=0;} else g.evoCount[side][realKey]++; }
  if(key!=='mirror') g.last[side]={k:key};
  g.plays[side]++;
  for(const e of g.ents) if(e.side===side&&e.def.x.cardRage&&e.hp>0){ e.cardN=(e.cardN||0)+1; if(e.cardN%e.def.x.cardRage.n===0){ e.st.rage={b:e.def.x.cardRage.b,t:e.def.x.cardRage.dur}; fx(g,e.x,e.y,1.5,'rage',.6,side);} }
  deployCard(g,side,realKey,C[realKey],x,y,{evo,hero:mode==='hero'?C[realKey].hero:null,lvl,alt:card.alt&&pay===card.alt.c});
  return true;
}

function deployCard(g,side,key,card,x,y,o){
  if(card.t==='spell') return castSpell(g,side,key,card,x,y,o);
  const units=(o.alt?card.alt.u:card.u).slice();
  if(o.evo&&card.evo&&card.evo.u2) units.push(...card.evo.u2);
  const total=units.reduce((s,[,n])=>s+n,0);
  const king=g.ents.find(e=>e.tower&&e.type==='king'&&e.side===side);
  let k=0, made=[];
  for(const [ref,n] of units){
    const over=(o.evo&&card.evo&&card.evo.u)||null;
    const ui=units.findIndex(u=>u[0]===ref);
    const def=mk(ref,ref===units[0][0]?over:null,card.ic);
    if(!def.n) def.n=card.n;
    if(typeof ref!=='string') def.sk=key+(o.alt?':air':ui>0?':'+ui:'');
    for(let j=0;j<n;j++,k++){
      let px=x,py=y;
      if(total>1){
        if(card.split){ px=x+(k-(total-1)/2)*Math.min(1.3,15/total); }
        else { const ring=k<6?0:k<14?1:2, idx=ring===0?k:ring===1?k-6:k-14, cnt=ring===0?Math.min(6,total):ring===1?Math.min(8,total-6):total-14;
          const rr=(ring+1)*(total<=3?.55:.8), a=idx/cnt*Math.PI*2+ring*.4; px=x+Math.cos(a)*rr; py=y+Math.sin(a)*rr; }
      }
      let dep=def.dt!=null?def.dt:1;
      if(def.x.dig&&king){ dep+=Math.hypot(px-king.x,py-king.y)/8; }
      const e=spawnUnit(g,side,def,px,py,{card:key,evo:o.evo,lvl:o.lvl,deploy:dep+k*0.04});
      if(def.x.dig) e.digging=1;
      if(o.hero&&j===0&&ref===units[0][0]) e.ab={...o.hero.ab,c:o.hero.c,n:o.hero.n,used:0};
      if(card.t==='champion'&&ref===units[0][0]&&j===0){ e.ab={...card.ab,used:0,charges:card.ab.charges||1}; e.champ=key; g.champ[side]=e.id; }
      made.push(e);
    }
  }
  if(key==='goblinstein'&&made.length>=2){ made[0].partner=made[1].id; made[1].partner=made[0].id; made[1].champLink=made[0].id; }
  return made;
}

/* ---------- spells ---------- */
function kingPos(g,side){ const k=g.ents.find(e=>e.tower&&e.type==='king'&&e.side===side); return k?{x:k.x,y:k.y}:{x:9,y:side===0?29:3}; }
function castSpell(g,side,key,card,x,y,o){
  const s=Object.assign({},card.sp,(o.evo&&card.evo&&card.evo.sp)||{});
  const lm=o.lvl||1;
  const kp=kingPos(g,side);
  const travel=s.ps?Math.hypot(x-kp.x,y-kp.y)/(s.ps/60):0;
  const sd=v=>v==null?v:Math.round(v*lm);
  const at=(t,f)=>g.timers.push({t,f});
  if(s.ps) g.projs.push({x:kp.x,y:kp.y,tx:x,ty:y,speed:s.ps/60,kind:key,side,spell:1,noHit:1});
  if(s.mirror) return;
  if(s.roll){ // log, barbarian barrel (+ evo snowball handled below)
    if(key==='giant-snowball'){
      at(travel,()=>{ g.lines.push({x,y,dx:0,dy:fwd(side),len:s.roll,trav:0,speed:s.rollSp?s.rollSp/60:8,w:s.r,d:sd(s.d),td:sd(s.td),side,hit:new Set(),slow:s.slow,kb:s.kb,kind:'snow'}); });
      return;
    }
    g.lines.push({x,y,dx:0,dy:fwd(side),len:s.roll,trav:0,speed:(s.rollSp||200)/60*2.2,w:s.w/2,d:sd(s.d),td:sd(s.td),side,hit:new Set(),kb:s.kb||0,ground:s.ground,kind:key==='the-log'?'log':'barrel',
      end:s.spawn?(L)=>{ const b=spawnUnit(g,side,mk(s.spawn[0]),L.x,L.y,{deploy:.4,card:key,lvl:lm}); if(o.hero) b.ab={...o.hero.ab,c:o.hero.c,n:o.hero.n,used:0}; }:null});
    return;
  }
  if(s.spawn&&key==='goblin-barrel'){ at(travel,()=>{ for(let k=0;k<s.spawn[1];k++){const a=k/3*6.28; spawnUnit(g,side,mk('gob'),x+Math.cos(a)*.7,y+Math.sin(a)*.7,{deploy:.4,card:key,lvl:lm});}
      if(s.spawn2) spawnUnit(g,side,mk(s.spawn2[0]),x,y,{deploy:.4,card:key,lvl:lm}); fx(g,x,y,1.5,'blast',.3); }); return; }
  if(key==='royal-delivery'){ fx(g,x,y,s.r,'target',s.delay,side); at(s.delay,()=>{ area(g,side,x,y,s.r,sd(s.d),{td:0,spell:1}); fx(g,x,y,s.r,'blast'); spawnUnit(g,side,mk('recruit'),x,y,{deploy:.3,card:key,lvl:lm}); }); return; }
  if(s.waves){ for(let w=0;w<s.waves;w++) at(travel+w*.3,()=>{ area(g,side,x,y,s.r,sd(s.d),{td:sd(s.td),spell:1}); fx(g,x,y,s.r,'arrows',.3); }); return; }
  if(s.strikes){ // lightning: highest hp targets
    const tg=g.ents.filter(e=>e.side!==side&&e.hp>0&&Math.hypot(e.x-x,e.y-y)<=s.r+e.r*.5).sort((a,b)=>b.hp-a.hp).slice(0,s.strikes);
    tg.forEach((t,k)=>at(.2+k*.35,()=>{ if(t.hp<=0) return; damage(g,t,sd(s.d),{side},{td:sd(s.td),spell:1}); stun(t,s.stun); fx(g,t.x,t.y,1,'bolt',.3); }));
    fx(g,x,y,s.r,'target',1.2,side); return;
  }
  if(s.clone){ for(const e of g.ents.slice()) if(e.side===side&&!e.bld&&!e.tower&&!e.champ&&e.hp>0&&Math.hypot(e.x-x,e.y-y)<=s.r){
      const c=spawnUnit(g,side,e.def,e.x+.4,e.y+.3*fwd(side),{deploy:0,card:e.card}); c.hp=c.maxhp=1; c.sh=0; c.ic=e.ic; c.clone=1; }
    fx(g,x,y,s.r,'clone',.5,side); return; }
  if(s.gy){ fx(g,x,y,s.r,'grave',s.dur,side); for(let k=0;k<s.gy;k++) at(2.2+k*(s.dur-2.2)/s.gy,()=>{ const a=rnd(0,6.28),rr=rnd(1,s.r); spawnUnit(g,side,mk('skel'),x+Math.cos(a)*rr,y+Math.sin(a)*rr,{deploy:.5,card:key,lvl:lm}); }); return; }
  if(s.rage){ area(g,side,x,y,s.r,sd(s.d),{td:sd(s.td),spell:1}); g.zones.push({x,y,r:s.r,side,t:0,dur:s.rage.dur,kind:'rage',s:{rage:{b:s.rage.b}},lm,delay:0}); return; }
  if(s.dur||s.pulses||s.vines){ // lingering zones
    const z={x,y,r:s.r,side,t:0,dur:(s.dur||1)+.05,kind:key,s,lm,delay:travel};
    if(s.vines){ z.targets=g.ents.filter(e=>e.side!==side&&e.hp>0&&!e.tower&&!e.bld&&Math.hypot(e.x-x,e.y-y)<=s.r).sort((a,b)=>b.hp-a.hp).slice(0,s.vines).map(e=>e.id); }
    if(s.pulses){ z.next=s.first; }
    if(s.d&&!s.pulses&&!s.pull){ area(g,side,x,y,s.r,sd(s.d),{td:sd(s.td),spell:1}); }
    g.zones.push(z); return;
  }
  // instant / projectile area spells: zap, fireball, rocket, snowball, freeze
  at(travel,()=>{
    const hits=area(g,side,x,y,s.r,sd(s.d),{td:sd(s.td),spell:1,kb:s.kb,from:{x,y},stunT:s.stun,frz:s.frz,slow:s.slow});
    fx(g,x,y,s.r,s.frz?'freeze':key==='zap'?'zap':'blast',s.frz?s.stun:.35,side);
    if(s.again) at(s.again.t,()=>{ area(g,side,x,y,s.again.r,sd(s.d),{td:sd(s.td),spell:1,stunT:s.stun}); fx(g,x,y,s.again.r,'zap'); });
  });
}

/* ---------- damage & status ---------- */
function stun(t,dur,frz){ if(!dur||t.hp<=0) return; if(t.st.invuln>0) return; t.st.stun=Math.max(t.st.stun||0,dur); if(frz) t.st.frz=Math.max(t.st.frz||0,dur);
  t.charging=0; t.moved=0; if(t.def.x.ramp&&!t.def.x.keepRamp) t.lockT=0; if(t.def.x.chargeUp) t.cd=Math.max(t.cd,t.def.hs); }
function slow(t,p,dur){ if(!p) return; const cur=t.st.slow; if(!cur||cur.p<=p/100||cur.t<dur) t.st.slow={p:Math.max(p/100,cur&&cur.t>0?cur.p:0),t:Math.max(dur,cur?cur.t:0)}; }
function knock(t,fx_,fy,d){ if(!d||t.bld||t.tower||t.def.m>=18||t.hp<=0) return; const dx=t.x-fx_,dy=t.y-fy,L=Math.hypot(dx,dy)||1; moveTo(t,t.x+dx/L*d,t.y+dy/L*d,true); }
function heal(t,v,capMul=1){ if(t.hp<=0||t.tower) return; t.hp=Math.min(t.maxhp*capMul,t.hp+v); }

function damage(g,t,amt,src,o={}){
  if(!t||t.hp<=0||amt<=0) return 0;
  if(t.st.invuln>0) return 0;
  if(t.tower){
    if(o.td!=null) amt=o.td;
    else if(src&&src.def){ if(src.def.tdmg) amt=src.def.tdmg*(src.dmgMul||1); else if(src.ctMul!=null) amt*=src.ctMul; else if(src.def.ct!=null) amt*=src.def.ct; }
    if(amt<=0) return 0;
  }
  const X=t.def.x;
  if(X.parry&&!o.spell&&!t.tower&&(t.parryCd||0)<=0&&t.deploy<=0&&!(t.st.stun>0)){
    t.parryCd=X.parry; fx(g,t.x,t.y,.8,'parry',.3,t.side);
    if(src&&src.hp>0&&src.def&&!src.tower&&dist(src,t)<3.5) damage(g,src,curDmg(g,t),t,{spell:1});
    return 0;
  }
  if(t.protT>0) amt*=1-t.ab.dr;
  if(t.whirlT>0) amt*=1-(t.ab.dr||0);
  if(X.moveArmor&&g.time-t.lastAtk>t.def.hs+.3) amt*=1-X.moveArmor;
  if(t.sh>0){ t.sh-=amt; if(t.sh<=0){ t.sh=0; if(X.shieldBlast&&!t.blasted){ t.blasted=1; area(g,t.side,t.x,t.y,X.shieldBlast.r,X.shieldBlast.d*t.dmgMul,{kb:X.shieldBlast.kb,from:t}); fx(g,t.x,t.y,X.shieldBlast.r,'blast',.4);} } return amt; }
  t.hp-=amt;
  if(src&&src.hp>0&&src.def&&!o.spell){
    if(src.def.x.lifesteal) heal(src,src.def.x.lifesteal,src.def.x.overheal||1);
    if(src.def.x.hogCurse&&!t.tower&&!t.bld) t.curse={side:src.side,u:'chog',until:g.time+src.def.x.hogCurse};
  }
  if(X.reflect&&src&&src.hp>0&&src.def&&!o.spell&&!src.tower&&edge(src,t)<=X.reflect.r){
    damage(g,src,X.reflect.d*t.dmgMul,t,{td:X.reflect.td*t.dmgMul,spell:1}); stun(src,X.reflect.stun); fx(g,src.x,src.y,.6,'zap',.2);
  }
  if(t.hp<=0&&src&&src.def) t.killer=src.id;
  if(X.dropAt&&!t.dropped&&t.hp>0&&t.hp<t.maxhp*X.dropAt){ t.dropped=1; deathBurst(g,t,true); }
  if(X.breakAt&&!t.broke&&t.hp>0&&t.hp<t.maxhp*X.breakAt) t.broke=1;
  if(X.kamikazeAt&&!t.kamiForm&&t.hp>0&&t.hp<t.maxhp*X.kamikazeAt.hp) t.kamiForm=1;
  if(X.enrage&&!t.enraged&&t.hp>0&&t.hp<t.maxhp*X.enrage.at){ t.enraged=1; for(const a of g.ents) if(a.side===t.side&&!a.tower&&dist(a,t)<=X.enrage.r) a.st.rage={b:X.enrage.b,t:X.enrage.dur}; fx(g,t.x,t.y,X.enrage.r,'rage',.6,t.side); }
  if(X.resurface&&t.hp>0){ t.resN=t.resN||0; const r=X.resurface[t.resN]; if(r&&t.hp<t.maxhp*r[0]){ t.resN++; const nx=clamp(t.x+rnd(-3,3),1,W-1),ny=clamp(t.y+rnd(-3,3),1,H-1); t.x=nx;t.y=inRiver(nx,ny)?t.y:ny; t.st.invuln=1;
      for(let k=0;k<r[1];k++) spawnUnit(g,t.side,mk('gob'),t.x+rnd(-.6,.6),t.y+rnd(-.6,.6),{deploy:.3,lvl:t.dmgMul}); } }
  return amt;
}
function area(g,side,x,y,r,amt,o={}){
  const hits=[];
  for(const e of g.ents){
    if(e.side===side||e.hp<=0) continue;
    if(o.ground&&e.fly&&!(e.st.ground>0)) continue;
    if(o.air===false&&e.fly) continue;
    if(o.bldOnly&&!e.bld) continue;
    if(e.digging&&e.deploy>0) continue;
    if(Math.hypot(e.x-x,e.y-y)>r+e.r*.6) continue;
    if(o.exclude&&o.exclude.has(e.id)) continue;
    hits.push(e);
    if(amt>0) damage(g,e,amt,o.src||{side},{td:o.td,spell:o.spell});
    if(o.stunT) stun(e,o.stunT,o.frz);
    if(o.slow) slow(e,o.slow[0],o.slow[1]);
    if(o.kb) knock(e,o.from?o.from.x:x,o.from?o.from.y:y,o.kb);
  }
  return hits;
}

/* ---------- targeting ---------- */
function hiddenTo(e,t){
  if(t.st.invis>0) return true;
  if(t.def.x.ghost&&t.deploy<=0&&gTime-t.lastAtk>t.def.x.ghost) return true;
  if(t.hidden) return true;
  if(t.def.x.bush&&!e.tower) return true;
  if(t.digging&&t.deploy>0) return true;
  if(t.def.x.inert&&!e.tower&&t.def.n==='Snowman') return false;
  return false;
}
let gTime=0;
function effTg(e){ return e.tower?'ag':(e.frenzy?'g':(e.kamiForm?'b':e.def.tg)); }
function canTarget(e,t){
  if(t.side===e.side||t.hp<=0) return false;
  if(hiddenTo(e,t)) return false;
  const tg=effTg(e);
  if(tg==='b') return !!t.bld;
  if(tg==='g') return !t.fly||t.st.ground>0;
  return true;
}
function findTarget(g,e){
  const d=e.def, sight=e.bld?(d.rg):(d.si||5.5);
  if(e.tauntBy){ const t=byId(g,e.tauntBy); if(t&&t.hp>0&&e.st.taunt>0&&canTarget(e,t)) return t; }
  let best=null,bd=Infinity;
  for(const t of g.ents){ if(!canTarget(e,t)) continue; const dd=edge(e,t); if(e.bld&&d.mr&&dd<d.mr) continue; if(dd<=sight&&dd<bd){bd=dd;best=t;} }
  if(best||e.bld) return best;
  for(const t of g.ents){ if(t.side===e.side||!t.tower||t.hp<=0) continue; const dd=dist(t,e); if(dd<bd){bd=dd;best=t;} }
  return best;
}

/* ---------- movement ---------- */
function waypoint(e,tx,ty){
  if(e.fly||e.def.x.rj||e.kamiForm&&false) return [tx,ty];
  const me=e.y>RIVER,tg=ty>RIVER; if(me===tg) return [tx,ty];
  let bx=BRIDGES[0],best=Infinity; for(const b of BRIDGES){const c=Math.abs(e.x-b)+Math.abs(tx-b); if(c<best){best=c;bx=b;}}
  const bank=me?RIVER+1.3:RIVER-1.3, far=me?RIVER-1.3:RIVER+1.3;
  if(Math.abs(e.y-RIVER)<1.05&&Math.abs(e.x-bx)<1) return [bx,far];
  if(Math.abs(e.x-bx)>.35) return [bx,bank];
  return [bx,far];
}
function moveTo(e,nx,ny,force){
  nx=clamp(nx,.4,W-.4); ny=clamp(ny,.4,H-.4);
  if(e.fly||e.def.x.rj||!inRiver(nx,ny)){e.x=nx;e.y=ny;return;}
  if(!inRiver(nx,e.y)) e.x=nx; else if(!inRiver(e.x,ny)) e.y=ny;
}
function speedOf(e){
  let s=(e.frenzy?e.ab.sp:e.def.sp)/60;
  if(e.kamiForm) s=e.def.x.kamikazeAt.sp/60;
  if(e.st.slow&&e.st.slow.t>0) s*=1-e.st.slow.p;
  if(e.st.rage&&e.st.rage.t>0) s*=1+e.st.rage.b;
  if(e.st.haste>0) s*=1.3;
  if(e.charging) s*=2;
  if(e.cloakT>0) s*=1-e.ab.slow;
  if(e.whirlT>0) s*=2;
  if(e.flyT>0) s*=1+e.ab.boost;
  if(e.def.x.invuln&&!(e.st.invuln>0)&&e.deploy<=0) s*=.67;
  return s;
}
function hitSpeed(e){
  let h=e.frenzy?e.ab.hs:e.def.hs;
  if(e.def.x.ramHit&&e.rammed) h=e.def.x.ramHit;
  if(e.st.slow&&e.st.slow.t>0) h/=1-e.st.slow.p;
  if(e.st.rage&&e.st.rage.t>0) h/=1+e.st.rage.b;
  if(e.cloakT>0) h/=1+e.ab.as;
  if(e.surgeT>0) h/=1+e.ab.as;
  if(e.def.x.invuln&&!(e.st.invuln>0)&&e.deploy<=0) h/=.67;
  return h;
}
function curDmg(g,e){
  const d=e.def; let v=e.frenzy?e.ab.d:d.d;
  if(d.x.ramp){ const st=Math.min(d.x.ramp.length-1,Math.floor(e.lockT/d.x.stage)); v=d.x.ramp[st]; }
  return v*(e.dmgMul||1);
}

/* ---------- attacks ---------- */
function attack(g,e,t){
  const d=e.def,X=d.x; e.lastAtk=g.time; e.hits++;
  let dmg=curDmg(g,e);
  if(e.kamiForm){ e.hp=0; return; }
  if(e.charging&&X.charge){ dmg=X.charge*e.dmgMul; e.charging=0; e.moved=0; fx(g,t.x,t.y,1,'blast',.25);
    if(X.chargePush){ area(g,e.side,t.x,t.y,X.chargePush.r,X.chargePush.d*e.dmgMul,{kb:X.chargePush.kb,from:e,ground:1}); } }
  if(X.ramHit) e.rammed=1;
  if(X.power&&edge(e,t)>=X.power.min) dmg=X.power.d*e.dmgMul;
  if(X.sniper&&(e.snipes||0)<X.sniper.n){ e.snipes=(e.snipes||0)+1; dmg=X.sniper.d*e.dmgMul; }
  if(X.combo&&e.hits%3===0){ dmg=X.combo.d*e.dmgMul; knock(t,e.x,e.y,X.combo.kb); }
  if(e.ench>0){ e.ench--; dmg+=e.enchD; fx(g,t.x,t.y,.6,'rune',.3,e.side); }
  if(X.close&&edge(e,t)<=X.close.rg){ dmg=X.close.d*e.dmgMul; knock(t,e.x,e.y,X.close.kb); }
  if(X.recoil&&typeof X.recoil==='object'){ area(g,e.side,e.x,e.y,X.recoil.r,X.recoil.d*e.dmgMul,{td:0,kb:X.recoil.kb,from:e}); fx(g,e.x,e.y,X.recoil.r,'ring',.3,e.side); }
  if(typeof X.recoil==='number'){ const dx=e.x-t.x,dy=e.y-t.y,L=Math.hypot(dx,dy)||1; moveTo(e,e.x+dx/L*X.recoil,e.y+dy/L*X.recoil); }
  const hit={src:e.id,side:e.side,dmg,spl:d.spl||0,tg:effTg(e),stunT:d.stun,frz:d.frz,slow:d.slow,ct:e.ctMul!=null?e.ctMul:d.ct,tdmg:d.tdmg?d.tdmg*e.dmgMul:0,X,evo:e.evo};
  if(e.tower&&X.daggers){ if(e.daggers<=0) return; e.daggers--; e.dagT=X.recharge; }
  // multi-target (e-wiz)
  let targets=[t];
  if(X.multi){ const others=g.ents.filter(o=>o!==t&&canTarget(e,o)&&edge(e,o)<=d.rg).sort((a,b)=>edge(e,a)-edge(e,b)); targets=[t,...others.slice(0,X.multi-1)]; if(targets.length===1) hit.dmg*=X.multi; }
  if(X.axe||X.pierce||X.roll){
    const dx=t.x-e.x,dy=t.y-e.y,L=Math.hypot(dx,dy)||1;
    const len=X.axe?X.axe.len:X.pierce?X.pierce:X.roll;
    g.lines.push({x:e.x,y:e.y,dx:dx/L,dy:dy/L,len,trav:0,speed:(d.ps||600)/60*(X.roll?2.5:1),w:X.axe?X.axe.w:X.roll?d.spl/2:.35,d:hit.dmg,td:hit.dmg*(hit.ct!=null?hit.ct:1),side:e.side,hit:new Set(),
      ground:X.roll?1:0,kb:X.roll?X.kb:0,back:X.axe?1:0,kind:X.axe?'axe':X.roll?'bowl':'arrow',srcId:e.id});
    if(e.tripleT>0&&X.pierce){ for(const a of [-.2,.2]){ const c=Math.cos(a),s=Math.sin(a); g.lines.push({x:e.x,y:e.y,dx:(dx*c-dy*s)/L,dy:(dx*s+dy*c)/L,len,trav:0,speed:(d.ps||600)/60,w:.35,d:hit.dmg,td:hit.dmg,side:e.side,hit:new Set(),kind:'arrow'}); } }
    return;
  }
  for(const tt of targets){
    if(d.ps||e.tower){ g.projs.push({x:e.x,y:e.y,tx:tt.x,ty:tt.y,tid:tt.id,speed:(e.tower?(d.ps||600):d.ps)/60,hit,kind:X.chain?'zap':d.spl?'ball':e.tower?'bolt':'arrow',side:e.side}); }
    else applyHit(g,hit,tt,tt.x,tt.y);
  }
  if(e.surgeT>0&&e.ab&&!e.surged){ e.surged=1; }
  if(e.tripleT>0&&!X.pierce&&d.ps){ /* triple shot for non-pierce: two extra homing arrows */ }
  if((X.kami||e.kamiForm)&&!e.kamiDone){ e.kamiDone=1; e.hp=0; e.kamiDeath=1; }
}

function applyHit(g,h,t,px,py){
  const src=byId(g,h.src)||{side:h.side,def:null,dmgMul:1,id:h.src};
  const X=h.X||{};
  const srcLike=(src.hp>0&&src.def)?src:{side:h.side,def:{x:{},ct:h.ct,tdmg:h.tdmg?h.tdmg/(src.dmgMul||1):0},ctMul:h.ct,dmgMul:src.dmgMul||1,id:h.src,hp:0,x:src.x,y:src.y,r:src.r||.5,tower:src.tower};
  // monk protect reflects projectiles
  if(t&&t.protT>0&&h.proj&&src&&src.hp>0){ damage(g,src,h.dmg,t,{spell:1}); fx(g,t.x,t.y,.7,'parry',.2); return; }
  let dmg=h.dmg;
  if(X.shotgun&&t){ const dd=src.x!=null?Math.hypot(t.x-src.x,t.y-src.y):2; const n=dd<=1.8?X.shotgun:Math.max(2,Math.round(X.shotgun*1.8/dd)); dmg=h.dmg*n;
    area(g,h.side,t.x,t.y,1.2,h.dmg*2,{exclude:new Set([t.id]),src:srcLike}); }
  const killedBefore=t?t.hp<=0:true;
  if(h.spl){
    const hits=area(g,h.side,px,py,h.spl,dmg,{ground:h.tg==='g',bldOnly:h.tg==='b',src:srcLike,stunT:h.stunT,frz:h.frz,slow:h.slow});
    if(X.bounce&&h.evo){ const dx=px-(src.x??px),dy=py-(src.y??py),L=Math.hypot(dx,dy)||1; for(let k=1;k<=X.bounce.n;k++){ const bx=px+dx/L*X.bounce.dist*k,by=py+dy/L*X.bounce.dist*k; g.timers.push({t:.25*k,f:()=>{area(g,h.side,bx,by,h.spl,dmg,{ground:1,src:srcLike}); fx(g,bx,by,h.spl,'blast',.3);}}); } }
    fx(g,px,py,h.spl,'blast',.25);
    if(X.shotSpawn) spawnUnit(g,h.side,mk(X.shotSpawn),px,py,{deploy:.4,lvl:src.dmgMul||1});
    if(X.freezeShot){ src.fs=(src.fs||0)+1; if(src.fs%X.freezeShot.every===0){ area(g,h.side,px,py,X.freezeShot.r,0,{slow:X.freezeShot.slow}); fx(g,px,py,X.freezeShot.r,'freeze',.5); } }
    if(X.healBurst){ for(const a of g.ents) if(a.side===h.side&&Math.hypot(a.x-px,a.y-py)<=X.healBurst.r) heal(a,X.healBurst.v*(src.dmgMul||1)); fx(g,px,py,X.healBurst.r,'heal',.5,h.side); }
    if(X.twice&&h.evo){ g.timers.push({t:2.5,f:()=>{ area(g,h.side,px,py,h.spl,dmg,{stunT:h.stunT,frz:1}); fx(g,px,py,h.spl,'freeze',.4);}}); }
  } else if(t&&t.hp>0){
    damage(g,t,dmg,srcLike,{});
    if(h.stunT) stun(t,h.stunT,h.frz);
    if(h.slow) slow(t,h.slow[0],h.slow[1]);
  }
  if(X.sparks&&t){ const dx=t.x-(src.x??t.x),dy=t.y-(src.y??t.y),L=Math.hypot(dx,dy)||1;
    for(let k=0;k<X.sparks;k++){ const a=(k-(X.sparks-1)/2)*.25, c=Math.cos(a),s=Math.sin(a); const sx=t.x+(dx*c-dy*s)/L*1.6, sy=t.y+(dx*s+dy*c)/L*1.6;
      area(g,h.side,(t.x+sx)/2,(t.y+sy)/2,.9,h.dmg,{src:srcLike}); fx(g,sx,sy,.5,'spark',.3);
      if(X.fireworks&&h.evo&&k===2) g.zones.push({x:sx,y:sy,r:X.fireworks.r,side:h.side,t:0,dur:X.fireworks.dur,kind:'fireworks',s:{dps:X.fireworks.dps,tdps:X.fireworks.tdps,slow:[X.fireworks.slow,0]},lm:1,delay:0}); } }
  if(X.chain&&t){ const hitSet=new Set([t.id]); let cur=t; const bonus=(X.chain.bonus||0)*(src.dmgMul||1);
    for(let k=1;k<X.chain.n;k++){ let nx=null,nd=Infinity; for(const o of g.ents){ if(o.side===h.side||o.hp<=0||hitSet.has(o.id)||hiddenTo({tower:0},o)) continue; const dd=dist(o,cur); if(dd<=X.chain.r&&dd<nd){nd=dd;nx=o;} }
      if(!nx) break; hitSet.add(nx.id); damage(g,nx,h.dmg+bonus,srcLike,{}); stun(nx,h.stunT); fx(g,nx.x,nx.y,.5,'zap',.2); g.fx.push({x:cur.x,y:cur.y,x2:nx.x,y2:nx.y,kind:'link',age:0,dur:.2,r:0,side:h.side}); cur=nx; } }
  if(X.poisonHit&&h.evo&&t&&!t.tower){ t.poison=t.poison||{st:0,t:0,side:h.side}; t.poison.st=Math.min(t.poison.st+1,10); t.poison.t=X.poisonHit.dur+.5; t.poison.dps=Math.min(X.poisonHit.dmax,X.poisonHit.dps*(1+t.poison.st*.4))*(src.dmgMul||1); t.poison.side=h.side; }
  if(src&&src.hp>0&&src.def){
    const SX=src.def.x;
    if(SX.copy&&src.evo&&t){ const mine=g.ents.filter(a=>a.side===src.side&&a.copyOf===src.card).length; if(mine<SX.copy){ const c=spawnUnit(g,src.side,src.def,src.x+rnd(-.5,.5),src.y+rnd(-.5,.5),{deploy:.2,card:src.card,evo:true}); c.copyOf=src.card; } }
    if(SX.hitHeal){ for(const a of g.ents) if(a.side===src.side&&a!==src&&dist(a,src)<=SX.hitHeal.r) heal(a,SX.hitHeal.v*src.dmgMul); fx(g,src.x,src.y,SX.hitHeal.r,'heal',.3,src.side); }
    if(SX.hitRage&&src.evo) src.st.rage={b:SX.hitRage.b,t:SX.hitRage.dur};
    if(SX.hitKb&&src.evo&&t) knock(t,src.x,src.y,SX.hitKb);
    if(SX.tornadoHit&&src.evo) g.zones.push({x:src.x,y:src.y,r:SX.tornadoHit.r,side:src.side,t:0,dur:SX.tornadoHit.dur,kind:'tornado',s:{d:SX.tornadoHit.d,td:SX.tornadoHit.td,pull:1,dur:SX.tornadoHit.dur},lm:src.dmgMul,delay:0});
    if(SX.killHeal&&src.evo&&t&&t.hp<=0&&!killedBefore){ const v=t.maxhp<990*LV?SX.killHeal.s:t.maxhp<1990*LV?SX.killHeal.mm:SX.killHeal.l; src.hp=Math.min(SX.killHeal.cap,src.hp+v); fx(g,src.x,src.y,1,'heal',.4,src.side); }
  }
}

/* ---------- per-entity update ---------- */
function think(g,e,dt){
  const d=e.def,X=d.x;
  for(const k in e.st){ const v=e.st[k]; if(typeof v==='number') e.st[k]=v-dt; else if(v&&v.t!=null) v.t-=dt; }
  if(e.parryCd>0) e.parryCd-=dt;
  if(e.poison&&e.poison.t>0){ e.poison.t-=dt; damage(g,e,e.poison.dps*dt,{side:e.poison.side},{spell:1}); }
  if(e.deploy>0){ e.deploy-=dt; if(e.deploy<=0) onDeployed(g,e); return; }
  if(e.life>0){ if(e.bld&&!e.tower) e.hp-=e.maxhp/e.life*dt; else { e.lifeT=(e.lifeT||0)+dt; if(e.lifeT>=e.life){ e.hp=0; return; } } }
  if(e.hatchT!=null){ e.hatchT-=dt; if(e.hatchT<=0){ const p=C.phoenix.u[0][0]; const def=mk(p,{dsp:null,dd:0},C.phoenix.ic); def.sk='phoenix'; const n=spawnUnit(g,e.side,def,e.x,e.y,{deploy:.3,card:'phoenix',lvl:e.dmgMul}); n.reborn=1; e.hp=0; e.silent=1; } return; }
  if(X.inert) return;
  // timed ability states
  for(const k of ['cloakT','protT','whirlT','surgeT','tripleT','flyT','frenzyT','bombT']) if(e[k]>0){ e[k]-=dt; if(e[k]<=0) endAbility(g,e,k); }
  if(e.st.invis>0&&e.cloakT>0){}
  if(e.dashQ&&e.dashQ.n>0){ e.dashQ.t-=dt; if(e.dashQ.t<=0){ chainDash(g,e); } return; }
  if(e.whirlT>0){ e.whirlTick=(e.whirlTick||0)-dt; if(e.whirlTick<=0){ e.whirlTick=.25; area(g,e.side,e.x,e.y,e.ab.r,e.ab.dps*.25,{ground:1,td:e.ab.tdps*.25,src:e}); fx(g,e.x,e.y,e.ab.r,'ring',.25,e.side);} }
  if(e.bombT>0){ e.bombTick=(e.bombTick||0)-dt; if(e.bombTick<=0){ e.bombTick=e.ab.hs; const tg=g.ents.filter(o=>o.side!==e.side&&o.hp>0&&!o.fly&&dist(o,e)<=e.ab.rg).sort((a,b)=>dist(b,e)-dist(a,e))[0];
      if(tg){ const tx=tg.x,ty=tg.y; g.projs.push({x:e.x,y:e.y,tx,ty,speed:8,kind:'ball',side:e.side,noHit:1}); g.timers.push({t:Math.hypot(tx-e.x,ty-e.y)/8,f:()=>{ area(g,e.side,tx,ty,e.ab.r,e.ab.d,{ground:1,td:e.ab.td,spell:1,kb:1}); fx(g,tx,ty,e.ab.r,'blast');}}); } } }
  if(e.st.stun>0){ return; }
  if(e.tower&&!e.active) return;
  // building behaviours
  if(X.pump){ e.pumpT-=dt; if(e.pumpT<=0){ e.pumpT=X.pump; g.elixir[e.side]=Math.min(10,g.elixir[e.side]+1); fx(g,e.x,e.y,.8,'elixir',.6,e.side);} }
  if(X.spawner&&!(e.spawnStop)){ e.spawnT-=dt; if(e.spawnT<=0){ e.spawnT=X.spawner.every;
      for(let k=0;k<X.spawner.n;k++){ const a=rnd(0,6.28); spawnUnit(g,e.side,mk(X.spawner.u),e.x+Math.cos(a)*(e.r+.3),e.y+Math.sin(a)*(e.r+.3)+fwd(e.side)*.3,{deploy:.5,lvl:e.dmgMul});
        if(X.spawnHeal&&e.evo){ e.hp=Math.min(e.maxhp+X.spawnHeal.cap,e.hp+X.spawnHeal.v); } } } }
  if(X.lowSpawn&&e.evo&&e.hp<e.maxhp*X.lowSpawn.at){ e.lsT=(e.lsT||0)-dt; if(e.lsT<=0){ e.lsT=X.lowSpawn.every; spawnUnit(g,e.side,mk(X.lowSpawn.u),e.x,e.y+fwd(e.side)*-.8,{deploy:.3,lvl:e.dmgMul}); } }
  if(X.enchant){ e.enchT-=dt; if(e.enchT<=0){ e.enchT=X.enchant.every; const al=g.ents.filter(a=>a.side===e.side&&a!==e&&!a.bld&&!a.tower&&a.hp>0&&a.def.d>0&&dist(a,e)<=X.enchant.r).sort((a,b)=>dist(a,e)-dist(b,e)).slice(0,X.enchant.n);
      for(const a of al){ a.ench=3; a.enchD=X.enchant.d*e.dmgMul; g.fx.push({x:e.x,y:e.y,x2:a.x,y2:a.y,kind:'link',age:0,dur:.3,r:0,side:e.side}); } } }
  if(X.delevel&&e.evo){ e.delevT-=dt; if(e.delevT<=0){ e.delevT=X.delevel.every; for(const o of g.ents) if(o.side!==e.side&&!o.tower&&!o.bld&&o.hp>0&&dist(o,e)<=X.delevel.r){ o.dmgMul/=1.1; o.hp/=1.1; o.maxhp/=1.1; } fx(g,e.x,e.y,X.delevel.r,'ring',.5,e.side);} }
  if(X.gust&&e.evo&&e.gustT>0){ e.gustT-=dt; for(const o of g.ents){ if(o.tower||o.bld||o.hp<=0||dist(o,e)>X.gust.r) continue; if(o.side===e.side) o.st.haste=.15; else slow(o,X.gust.b*100,.15); } }
  if(X.daggers&&e.daggers<X.daggers){ e.dagT=(e.dagT||0)-dt; if(e.dagT<=0){ e.daggers++; e.dagT=X.recharge; } }
  if(X.chef){ e.chefT=(e.chefT==null?X.chef:e.chefT)-dt; if(e.chefT<=0){ e.chefT=X.chef; const al=g.ents.filter(a=>a.side===e.side&&!a.tower&&!a.bld&&a.hp>0).sort((a,b)=>b.maxhp-a.maxhp)[0];
      if(al){ al.dmgMul*=1.1; al.maxhp*=1.1; al.hp*=1.1; g.fx.push({x:e.x,y:e.y,x2:al.x,y2:al.y,kind:'link',age:0,dur:.5,r:0,side:e.side}); fx(g,al.x,al.y,.8,'heal',.6,e.side);} } }
  if(X.capture&&e.evo&&e.captive){ const c=byId(g,e.captive); if(c&&c.hp>0){ c.st.stun=.2; c.x=e.x; c.y=e.y; damage(g,c,X.capture.dps*e.dmgMul*dt,e,{spell:1}); } }
  if(e.broke&&!e.morphed){ e.morphed=1; const def=mk('cannonB',{d:d.d,hs:d.hs,rg:d.rg,si:d.si,ic:'💣'}); e.def=def; e.bld=1; e.life=30; e.maxhp=Math.max(e.hp,1); e.ic='💣'; return; }
  if(e.kamiForm&&!e.kamiSet){ e.kamiSet=1; e.lifeT=0; e.life=X.kamikazeAt.lt; e.tid=0; e.ic='💥'; }
  // riders on top (goblin giant spear goblins, ram rider)
  if(X.riders){ for(let k=0;k<X.riders;k++){ e.riderCd[k]-=dt; if(e.riderCd[k]<=0){ const sp=U.spear; const tt=nearestEnemy(g,e,sp.rg+e.r,'ag'); if(tt){ e.riderCd[k]=sp.hs; g.projs.push({x:e.x,y:e.y,tx:tt.x,ty:tt.y,tid:tt.id,speed:sp.ps/60,kind:'arrow',side:e.side,hit:{src:e.id,side:e.side,dmg:sp.d*e.dmgMul,X:{}}}); } } } }
  if(e.rdef){ e.rcd-=dt; if(e.rcd<=0){ const tt=nearestEnemy(g,e,e.rdef.rg+e.r,'ag'); if(tt){ e.rcd=e.rdef.hs; g.projs.push({x:e.x,y:e.y,tx:tt.x,ty:tt.y,tid:tt.id,speed:e.rdef.ps/60,kind:'arrow',side:e.side,hit:{src:e.id,side:e.side,dmg:e.rdef.d*e.dmgMul,slow:e.rdef.slow,X:{}}}); } } }
  // secondary ranged abilities
  if(X.rocket){ e.rocketT=(e.rocketT==null?1:e.rocketT)-dt; if(e.rocketT<=0){ const tt=g.ents.find(o=>canTargetAny(e,o)&&dist(o,e)>=X.rocket.min&&dist(o,e)<=X.rocket.max); if(tt){ e.rocketT=X.rocket.cd; const tx=tt.x,ty=tt.y,s=e.side,dd=X.rocket.d*e.dmgMul; g.projs.push({x:e.x,y:e.y,tx,ty,speed:350/60,kind:'rocket',side:s,noHit:1}); g.timers.push({t:Math.hypot(tx-e.x,ty-e.y)/(350/60),f:()=>{area(g,s,tx,ty,X.rocket.r,dd,{td:dd*.5,spell:1}); fx(g,tx,ty,X.rocket.r,'blast');}}); } } }
  if(X.spear&&e.evo){ e.spearT=(e.spearT==null?1:e.spearT)-dt; if(e.spearT<=0){ const tt=g.ents.find(o=>canTarget(e,o)&&dist(o,e)>=X.spear.min&&dist(o,e)<=X.spear.max); if(tt){ e.spearT=X.spear.cd; g.projs.push({x:e.x,y:e.y,tx:tt.x,ty:tt.y,tid:tt.id,speed:10,kind:'arrow',side:e.side,hit:{src:e.id,side:e.side,dmg:X.spear.d*e.dmgMul,X:{}}}); for(const a of g.ents) if(a.side===e.side&&dist(a,e)<=2) a.st.rage={b:.3,t:2}; } } }
  if(X.net&&e.evo){ e.netT=(e.netT==null?1:e.netT)-dt; if(e.netT<=0){ const tt=g.ents.find(o=>canTarget(e,o)&&!o.bld&&dist(o,e)<=X.net.rg); if(tt){ e.netT=X.net.cd; tt.st.root=X.net.dur; tt.st.ground=X.net.dur; fx(g,tt.x,tt.y,.8,'net',X.net.dur,e.side);} } }
  if(X.hide){ const any=g.ents.some(o=>canTarget(e,o)&&edge(e,o)<=d.rg); if(!any){ if(!e.hidden){ e.hideT=(e.hideT||0)+dt; if(e.hideT>.8){ e.hidden=1; if(X.shock&&e.evo){ area(g,e.side,e.x,e.y,X.shock.r,X.shock.d*e.dmgMul,{td:X.shock.td*e.dmgMul,stunT:X.shock.stun}); fx(g,e.x,e.y,X.shock.r,'zap',.4);} } } } else { e.hideT=0; if(e.hidden){ e.hidden=0; e.cd=Math.max(e.cd,.8);} } if(e.hidden) return; }
  // ---- targeting & movement ----
  e.cd-=dt; e.rt-=dt;
  let t=e.tid?byId(g,e.tid):null;
  if(t&&!canTarget(e,t)) t=null;
  const range=e.kamiForm?.5:d.rg+(X.sniper&&e.evo&&(e.snipes||0)<X.sniper.n?X.sniper.rg-d.rg:0);
  if(!t||(e.rt<=0&&edge(e,t)>range)){ e.rt=.25; const nt=findTarget(g,e); if(nt!==t){ if(!(X.keepRamp&&e.evo)) e.lockT=0; if(nt&&e.cd<d.fh) e.cd=d.fh; } t=nt; e.tid=t?t.id:0; }
  if(!t){ e.moved=0; return; }
  const dd=edge(e,t);
  if(Math.abs(t.x-e.x)>.15) e.face=t.x<e.x?-1:1;
  // special approaches
  if(X.dash&&(e.dashCd||0)<=0&&dd>=X.dash.min&&dd<=X.dash.max&&!t.bld){ e.dashCd=1.2; e.st.invuln=.35; const dx=t.x-e.x,dy=t.y-e.y,L=Math.hypot(dx,dy)||1; moveTo(e,t.x-dx/L*(t.r+e.r),t.y-dy/L*(t.r+e.r)); damage(g,t,X.dash.d*e.dmgMul,e,{}); fx(g,t.x,t.y,.8,'blast',.25); e.cd=d.hs; return; }
  if(e.dashCd>0) e.dashCd-=dt;
  if(X.jump&&(e.jumpCd||0)<=0&&dd>=X.jump.min&&dd<=X.jump.max&&!t.fly){ e.jumpCd=2; const dx=t.x-e.x,dy=t.y-e.y,L=Math.hypot(dx,dy)||1; moveTo(e,t.x-dx/L*(t.r+e.r),t.y-dy/L*(t.r+e.r)); area(g,e.side,e.x,e.y,X.jump.r,X.jump.d*e.dmgMul,{ground:1,kb:1,from:e,src:e}); fx(g,e.x,e.y,X.jump.r,'blast',.4); e.cd=d.hs; return; }
  if(e.jumpCd>0) e.jumpCd-=dt;
  if(X.hook&&(e.hookCd||0)<=0&&dd>=X.hook.min&&dd<=X.hook.max){ e.hookCd=X.hook.cd; if(t.bld){ const dx=t.x-e.x,dy=t.y-e.y,L=Math.hypot(dx,dy)||1; moveTo(e,t.x-dx/L*(t.r+e.r+.3),t.y-dy/L*(t.r+e.r+.3)); } else if(t.def.m<18||true){ const dx=e.x-t.x,dy=e.y-t.y,L=Math.hypot(dx,dy)||1; moveTo(t,e.x-dx/L*(t.r+e.r+.2),e.y-dy/L*(t.r+e.r+.2),true); slow(t,35,2.5); }
    g.fx.push({x:e.x,y:e.y,x2:t.x,y2:t.y,kind:'link',age:0,dur:.3,r:0,side:e.side}); return; }
  if(e.hookCd>0) e.hookCd-=dt;
  if(dd<=range&&!(d.mr&&dd<d.mr)){
    e.moved=0; if(e.charging&&!X.charge) e.charging=0;
    if(d.x.ramp) e.lockT+=dt;
    if(e.cd<=0){ e.cd=hitSpeed(e); attack(g,e,t); }
    return;
  }
  if(d.x.ramp&&!(X.keepRamp&&e.evo)) e.lockT=0;
  if(e.bld||!d.sp&&!e.frenzy){ e.tid=0; return; }
  if(e.st.root>0) return;
  if(e.cd<d.fh) e.cd=d.fh;
  const [wx,wy]=waypoint(e,t.x,t.y);
  const dx=wx-e.x,dy=wy-e.y,L=Math.hypot(dx,dy)||1,mv=Math.min(L,speedOf(e)*dt);
  const wasNear=e.y>RIVER;
  moveTo(e,e.x+dx/L*mv,e.y+dy/L*mv);
  if(X.rj&&X.land&&e.evo&&!e.landed&&wasNear!==(e.y>RIVER)){ e.landed=1; area(g,e.side,e.x,e.y,X.land.r,X.land.d*e.dmgMul,{ground:1}); fx(g,e.x,e.y,X.land.r,'blast',.3);}
  if(X.charge){ e.moved+=mv; if(e.moved>=2.5&&!e.charging){ e.charging=1; } }
}
function canTargetAny(e,o){ return o.side!==e.side&&o.hp>0&&!hiddenTo(e,o); }
function nearestEnemy(g,e,rg,tg){ let b=null,bd=Infinity; for(const o of g.ents){ if(!canTargetAny(e,o)) continue; if(tg==='g'&&o.fly) continue; const d=edge(e,o); if(d<=rg&&d<bd){bd=d;b=o;} } return b; }

function onDeployed(g,e){
  const d=e.def,X=d.x;
  e.digging=0;
  if(d.sd){ area(g,e.side,e.x,e.y,d.sr||2,d.sd*e.dmgMul,{td:d.std!=null?d.std*e.dmgMul:undefined,stunT:d.sstun,kb:d.skb,from:e,slow:d.slow&&e.card==='ice-wizard'?d.slow:null}); fx(g,e.x,e.y,d.sr||2,'blast',.35); }
  if(X.deployHeal){ for(const a of g.ents) if(a.side===e.side&&a!==e&&dist(a,e)<=3) heal(a,X.deployHeal*e.dmgMul); }
  if(X.barrage&&e.evo){ const en=g.ents.filter(o=>o.side!==e.side&&!o.fly&&o.hp>0&&dist(o,e)<=6);
    for(let k=0;k<X.barrage.n;k++){ const tt=en.length?en[k%en.length]:null; const bx=tt?tt.x+rnd(-1,1):e.x+rnd(-3,3),by=tt?tt.y+rnd(-1,1):e.y+fwd(e.side)*rnd(1,5);
      g.timers.push({t:.2+k*.12,f:()=>{ area(g,e.side,bx,by,X.barrage.r,X.barrage.d*e.dmgMul,{ground:1,td:X.barrage.td*e.dmgMul,kb:X.barrage.kb}); fx(g,bx,by,X.barrage.r,'blast',.3);}}); } }
  if(X.capture&&e.evo){ const c=g.ents.filter(o=>o.side!==e.side&&!o.fly&&!o.bld&&!o.tower&&o.hp>0&&o.def.m<18&&dist(o,e)<=X.capture.r).sort((a,b)=>dist(a,e)-dist(b,e))[0]; if(c) e.captive=c.id; }
  if(X.gcharge){ const tt=nearestEnemy(g,e,6,'g'); if(tt){ moveTo(e,tt.x,tt.y+fwd(e.side)*-.8); area(g,e.side,e.x,e.y,X.gcharge.r,X.gcharge.d*e.dmgMul,{ground:1,kb:X.gcharge.kb,from:e}); fx(g,e.x,e.y,X.gcharge.r,'blast',.4);} }
  if(e.evo&&X.soldiers){ for(let k=0;k<X.soldiers;k++) spawnUnit(g,e.side,mk('soldier'),e.x+(k?1:-1),e.y,{deploy:.8,lvl:e.dmgMul}); }
}

function deathBurst(g,e,keepAlive){
  const d=e.def,X=d.x,m=e.dmgMul||1;
  const doDD=()=>{ if(d.dd){ area(g,e.side,e.x,e.y,d.dr||2,d.dd*m,{kb:d.dkb,from:e,slow:d.dslow}); fx(g,e.x,e.y,d.dr||2,'blast',.4);} };
  if(d.ddDelay&&!keepAlive){ const x=e.x,y=e.y; g.timers.push({t:d.ddDelay,f:()=>{ area(g,e.side,x,y,d.dr||2,d.dd*m,{kb:d.dkb,from:{x,y}}); fx(g,x,y,d.dr||2,'blast',.5);}}); fx(g,x,y,d.dr||2,'target',d.ddDelay,e.side); }
  else doDD();
  if(d.dsp) for(const [u,n] of d.dsp){ for(let k=0;k<n;k++){ const a=k/n*6.28+.3,rr=n>1?.7:0; const def=mk(u); const s=spawnUnit(g,e.side,def,e.x+Math.cos(a)*rr,e.y+Math.sin(a)*rr,{deploy:u==='egg'?0:.5,lvl:m});
      if(X.spawnRage&&e.evo) s.st.rage={b:.3,t:X.spawnRage}; } }
}

function onDeath(g,e){
  if(e.silent) return;
  const d=e.def,X=d.x;
  if(e.tower){ const o=1-e.side; g.crowns[o]=e.type==='king'?3:Math.min(3,g.crowns[o]+1); fx(g,e.x,e.y,3,'boom',.9);
    if(e.type==='princess'){ const k=g.ents.find(t=>t.tower&&t.type==='king'&&t.side===e.side); if(k) k.active=1; } return; }
  if(e.champ&&g.champ[e.side]===e.id) g.champ[e.side]=0;
  if(e.kamiForm){ area(g,e.side,e.x,e.y,X.kamikazeAt.r,X.kamikazeAt.d*e.dmgMul,{}); fx(g,e.x,e.y,X.kamikazeAt.r,'blast',.5); }
  if(!(e.kamiDeath&&X.bush===undefined&&!d.dsp&&!d.dd)) deathBurst(g,e,false);
  if(X.runner&&e.evo&&e.kamiDeath) spawnUnit(g,e.side,mk('runner'),e.x,e.y+fwd(e.side)*-.5,{deploy:.2,lvl:e.dmgMul});
  if(X.deathRage){ area(g,e.side,e.x,e.y,X.deathRage.r,X.deathRage.d*e.dmgMul,{td:X.deathRage.td*e.dmgMul,spell:1}); g.zones.push({x:e.x,y:e.y,r:X.deathRage.r,side:e.side,t:0,dur:X.deathRage.dur,kind:'rage',s:{rage:{b:X.deathRage.b}},lm:1,delay:0}); }
  if(X.ghostAfter&&e.evo&&!e.isGhost){ const gh=spawnUnit(g,e.side,mk(d,{x:{...X,ghostAfter:0,deathRage:null}}),e.x,e.y,{deploy:.3,lvl:e.dmgMul}); gh.isGhost=1; gh.st.invuln=X.ghostAfter; gh.life=X.ghostAfter; gh.ctMul=.5; gh.ic='👻'; }
  if(X.oppEl) g.elixir[1-e.side]=Math.min(10,g.elixir[1-e.side]+X.oppEl);
  if(e.curse&&e.curse.until>=g.time&&!e.bld){ spawnUnit(g,e.curse.side,mk(e.curse.u),e.x,e.y,{deploy:.3}); }
  const killer=e.killer&&byId(g,e.killer);
  if(!e.bld) for(const s of g.ents) if(s.def.x.souls&&s.hp>0&&dist(s,e)<=s.def.x.souls.r) s.souls=Math.min(s.def.x.souls.max,(s.souls||0)+1);
}

/* ---------- abilities (champions & heroes) ---------- */
function abilityReady(g,e){ return e.ab&&e.hp>0&&e.deploy<=0&&!(e.st.stun>0)&&(e.ab.k==='teleport'?(e.ab.charges>0&&(e.abCd||0)<=0):!e.ab.used)&&(e.ab.k!=='souls'||(e.souls||0)>=e.def.x.souls.min); }
function useAbility(g,side,id){
  const e=byId(g,id); if(!e||e.side!==side||!abilityReady(g,e)) return false;
  const a=e.ab; if(g.elixir[side]<a.c) return false;
  g.elixir[side]-=a.c; if(a.k==='teleport'){ a.charges--; e.abCd=a.cd; } else a.used=1;
  const m=e.dmgMul, near=(rg,gr)=>nearestEnemy(g,e,rg,gr?'g':'ag');
  fx(g,e.x,e.y,1.2,'ability',.6,side);
  switch(a.k){
    case 'cloak': e.cloakT=a.dur; e.st.invis=a.dur; break;
    case 'slam': { const t=near(a.rg)||e; const x=t.x,y=t.y; fx(g,x,y,a.r,'target',a.cast,side); g.timers.push({t:a.cast,f:()=>{area(g,side,x,y,a.r,a.d*m,{spell:1}); fx(g,x,y,a.r,'blast',.5);}}); break; }
    case 'guardian': spawnUnit(g,side,mk('guardian'),e.x,e.y+fwd(side)*.8,{deploy:.6,lvl:m}); break;
    case 'chaindash': e.dashQ={n:a.n2,t:.05,hit:new Set()}; e.st.invuln=3; break;
    case 'escape': { const x=e.x,y=e.y; g.timers.push({t:1,f:()=>{area(g,side,x,y,a.r,a.d*m,{spell:1}); fx(g,x,y,a.r,'blast',.5);}}); fx(g,x,y,a.r,'target',1,side); e.x=clamp(W-e.x,.5,W-.5); e.tid=0; break; }
    case 'souls': { const n=e.souls||0; e.souls=0; for(let k=0;k<n;k++){ const an=k/n*6.28; spawnUnit(g,side,mk('skel'),e.x+Math.cos(an)*1.5,e.y+Math.sin(an)*1.5,{deploy:.4,lvl:m}); } break; }
    case 'link': { const p=byId(g,e.partner); if(!p) break; const z={kind:'link',side,t:0,dur:a.dur,a:e.id,b:p.id,w:a.w,dps:a.dps*m,tdps:a.tdps*m,delay:0,x:e.x,y:e.y,r:0}; g.zones.push(z); break; }
    case 'protect': e.protT=a.dur; break;
    case 'teleport': { const t=e.tid&&byId(g,e.tid)||near(10); if(t){ const dx=t.x-e.x,dy=t.y-e.y,L=Math.hypot(dx,dy)||1,s=Math.min(a.dist,Math.max(0,L-e.r-t.r-.3)); moveTo(e,e.x+dx/L*s,e.y+dy/L*s); } e.st.invis=a.inv; break; }
    case 'frenzy': e.frenzy=1; e.frenzyT=a.dur; e.ctMul=a.ct; break;
    case 'spawn': spawnUnit(g,side,mk('banner'),e.x,e.y,{deploy:0}); for(let k=0;k<a.n;k++) spawnUnit(g,side,mk(a.u),e.x+(k?.7:-.7),e.y,{deploy:.5,lvl:m}); break;
    case 'taunt': e.sh+=a.sh; for(const o of g.ents) if(o.side!==side&&!o.tower&&!o.bld&&o.hp>0&&dist(o,e)<=a.r&&canTarget(o,e)){ o.tauntBy=e.id; o.st.taunt=a.dur; o.tid=e.id; } fx(g,e.x,e.y,a.r,'ring',.5,side); break;
    case 'blizzard': for(let w=0;w<a.waves;w++) g.timers.push({t:w*.5,f:()=>{area(g,side,e.x,e.y,a.r,a.d*m,{td:a.td*m,slow:a.slow,spell:1}); fx(g,e.x,e.y,a.r,'freeze',.4);}}); break;
    case 'warp': { const t=near(a.dist); if(t){ const ox=e.x,oy=e.y; e.x=t.x;e.y=t.y-fwd(side)*.5; area(g,side,e.x,e.y,a.r,a.d*m,{}); fx(g,e.x,e.y,a.r,'blast',.4); g.timers.push({t:a.ret,f:()=>{ if(e.hp>0){ e.x=ox;e.y=oy; fx(g,ox,oy,1,'ability',.3,side);} }}); } break; }
    case 'morph': { const def=mk('tomb'); e.def=def; e.bld=0; e.life=0; e.hp=e.maxhp=Math.round(def.hp*m); e.ic=def.ic; e.spawnT=def.x.spawner.every; break; }
    case 'pancake': g.timers.push({t:a.t,f:()=>{ if(e.hp>0){ e.hp+= (e.maxhp-e.hp)*a.heal; e.dmgMul*=1.1; e.maxhp*=1.1; e.hp*=1.1; fx(g,e.x,e.y,1,'heal',.6,side);} }}); break;
    case 'turret': { const tu=spawnUnit(g,side,mk('turret'),e.x+fwd(side)*0,e.y+fwd(side)*1.2,{deploy:.3,lvl:m}); area(g,side,tu.x,tu.y,a.sr,a.sd*m,{kb:1,from:tu,td:0}); fx(g,tu.x,tu.y,a.sr,'blast',.4); break; }
    case 'whirl': { e.whirlT=a.dur; const t=near(a.dash,true); if(t){ const dx=t.x-e.x,dy=t.y-e.y,L=Math.hypot(dx,dy)||1,s=Math.min(a.dash,L); moveTo(e,e.x+dx/L*s,e.y+dy/L*s);} break; }
    case 'throw': { const t=g.ents.filter(o=>o.side!==side&&!o.fly&&!o.bld&&!o.tower&&o.hp>0&&dist(o,e)<=a.grab+e.r).sort((p,q)=>dist(p,e)-dist(q,e))[0];
      if(t){ moveTo(t,t.x,t.y-fwd(side)*a.dist,true); damage(g,t,a.d*m,e,{spell:1}); stun(t,a.stun); fx(g,t.x,t.y,1,'blast',.4);} break; }
    case 'wizfly': { e.flyT=a.dur; e.fly=1; g.zones.push({kind:'tornado',side,t:0,dur:a.dur,follow:e.id,r:a.r,s:{d:a.tdps*a.dur,td:0,pull:1,dur:a.dur},lm:m,delay:0,x:e.x,y:e.y}); break; }
    case 'secondwind': e.hp+=(e.maxhp-e.hp)*a.heal; area(g,side,e.x,e.y,a.r,a.d*m,{td:a.td*m}); fx(g,e.x,e.y,a.r,'blast',.4); break;
    case 'mount': { const mo=spawnUnit(g,side,mk('dpmount'),e.x,e.y+fwd(side)*1,{deploy:.5,lvl:m}); area(g,side,mo.x,mo.y,a.sr,a.sd*m,{td:0,kb:a.kb,from:mo}); fx(g,mo.x,mo.y,a.sr,'blast',.4); break; }
    case 'trooper': { const t=nearestEnemy(g,e,a.rg,'g'); const x=t?t.x:e.x,y=t?t.y:e.y; fx(g,x,y,a.r,'target',.6,side); g.timers.push({t:.6,f:()=>{ area(g,side,x,y,a.r,a.d*m,{ground:1,td:a.td*m}); fx(g,x,y,a.r,'blast',.4); spawnUnit(g,side,mk('trooper'),x,y,{deploy:.1,lvl:m}); }}); break; }
    case 'bombard': e.st.stun=Math.max(0,0); g.timers.push({t:a.cast,f:()=>{ if(e.hp>0){ e.bombT=a.dur; e.bombTick=0; } }}); break;
    case 'snowman': { const t=near(e.def.rg+1)||e; const x=t.x,y=t.y; spawnUnit(g,side,mk('snowman'),x,y,{deploy:0}); area(g,side,x,y,a.r,a.d*m,{td:a.td*m,stunT:a.frz,frz:1}); fx(g,x,y,a.r,'freeze',a.frz); break; }
    case 'surge': e.surgeT=a.dur; area(g,side,e.x,e.y,3,a.d*m,{stunT:.5,td:a.d*m*.5}); fx(g,e.x,e.y,3,'zap',.4); break;
    case 'triple': e.tripleT=a.dur; break;
  }
  return true;
}
function endAbility(g,e,k){ if(k==='frenzyT'){ e.frenzy=0; e.ctMul=null; } if(k==='flyT'){ e.fly=e.def.fly?1:0; area(g,e.side,e.x,e.y,e.ab.r,e.ab.d*e.dmgMul,{}); fx(g,e.x,e.y,e.ab.r,'blast',.4);} }
function chainDash(g,e){
  const q=e.dashQ; let best=null,bd=Infinity;
  for(const o of g.ents){ if(!canTarget(e,o)||q.hit.has(o.id)) continue; const d=dist(o,e); if(d<=e.ab.rg&&d<bd){bd=d;best=o;} }
  if(!best){ e.dashQ=null; e.st.invuln=0; return; }
  q.hit.add(best.id); q.n--; q.t=.18; moveTo(e,best.x,best.y-fwd(e.side)*.4); damage(g,best,e.ab.d*e.dmgMul,e,{}); fx(g,best.x,best.y,.9,'blast',.2);
  if(q.n<=0){ e.dashQ=null; e.st.invuln=0; }
}

/* ---------- zones & lines ---------- */
function updateZones(g,dt){
  for(const z of g.zones){
    if(z.delay>0){ z.delay-=dt; continue; }
    z.t+=dt; const s=z.s||{}, lm=z.lm||1;
    if(z.follow){ const f=byId(g,z.follow); if(f){z.x=f.x;z.y=f.y;} }
    if(z.kind==='link'){ const a=byId(g,z.a),b=byId(g,z.b); if(!a||!b){ z.t=z.dur; continue; } z.x=a.x;z.y=a.y;z.x2=b.x;z.y2=b.y;
      for(const o of g.ents){ if(o.side===z.side||o.hp<=0) continue; const dd=segDist(o.x,o.y,a.x,a.y,b.x,b.y); if(dd<=z.w/2+o.r*.5) damage(g,o,(o.tower?z.tdps:z.dps)*dt,{side:z.side},{td:z.tdps*dt,spell:1}); } continue; }
    for(const o of g.ents){
      if(o.hp<=0) continue;
      const inside=Math.hypot(o.x-z.x,o.y-z.y)<=z.r+o.r*.5;
      if(!inside) continue;
      if(s.rage){ if(o.side===z.side&&!o.tower) o.st.rage={b:s.rage.b,t:.15}; continue; }
      if(o.side===z.side) continue;
      if(s.ground&&o.fly) continue;
      if(s.dps){ const v=o.tower?s.tdps:(o.bld&&s.bdps?s.bdps:s.dps); damage(g,o,v*lm*dt,{side:z.side},{td:(s.tdps||0)*lm*dt,spell:1}); }
      if(s.slow&&!o.tower) slow(o,s.slow[0],.15);
      if(s.curse&&!o.tower&&!o.bld) o.curse={side:z.side,u:s.curse,until:g.time+.6};
      if(s.pull&&!o.tower&&!o.bld){ const dx=z.x-o.x,dy=z.y-o.y,L=Math.hypot(dx,dy); if(L>.15){ const p=Math.min(L,(z.kind==='tornado'?5:4)/Math.sqrt(Math.max(1,o.def.m/4))*dt); moveTo(o,o.x+dx/L*p,o.y+dy/L*p,true);} if(s.d) damage(g,o,s.d*lm/s.dur*dt,{side:z.side},{td:(s.td||0)*lm/s.dur*dt,spell:1}); }
    }
    if(s.pulses&&z.t>=z.next){ z.next+=(s.dur-s.first)/(s.pulses-1||1); const tg=g.ents.filter(o=>o.side!==z.side&&o.hp>0&&Math.hypot(o.x-z.x,o.y-z.y)<=z.r+o.r*.5); const n=tg.length,tier=n<=1?0:n<=4?1:2;
      for(const o of tg) damage(g,o,s.voidD[tier]*lm,{side:z.side},{td:s.voidT[tier]*lm,spell:1}); fx(g,z.x,z.y,z.r,'void',.4,z.side); }
    if(z.targets){ for(const id of z.targets){ const o=byId(g,id); if(!o||o.hp<=0) continue; o.st.root=.15; o.st.ground=.15; damage(g,o,(o.tower?s.tdps:s.dps)*lm*dt,{side:z.side},{spell:1}); } }
  }
  g.zones=g.zones.filter(z=>z.delay>0||z.t<z.dur);
}
function segDist(px,py,ax,ay,bx,by){ const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1; const t=clamp(((px-ax)*dx+(py-ay)*dy)/L,0,1); return Math.hypot(px-ax-t*dx,py-ay-t*dy); }
function updateLines(g,dt){
  for(const l of g.lines){
    const mv=l.speed*dt; l.x+=l.dx*mv; l.y+=l.dy*mv; l.trav+=mv;
    for(const o of g.ents){ if(o.side===l.side||o.hp<=0||l.hit.has(o.id)) continue; if(l.ground&&o.fly) continue; if(o.digging&&o.deploy>0) continue;
      if(Math.hypot(o.x-l.x,o.y-l.y)<=l.w+o.r){ l.hit.add(o.id); damage(g,o,l.d,{side:l.side},{td:l.td,spell:l.kind!=='axe'&&l.kind!=='arrow'&&l.kind!=='bowl'});
        if(l.kb) knock(o,o.x-l.dx,o.y-l.dy,l.kb); if(l.slow) slow(o,l.slow[0],l.slow[1]); } }
    if(l.trav>=l.len){ if(l.back&&!l.returning){ l.returning=1; l.dx=-l.dx; l.dy=-l.dy; l.trav=0; l.hit=new Set(); } else { l.done=1; if(l.end) l.end(l); } }
    if(l.x<-1||l.x>W+1||l.y<-1||l.y>H+1){ l.done=1; if(l.end) l.end({x:clamp(l.x,1,W-1),y:clamp(l.y,1,H-1)}); }
  }
  g.lines=g.lines.filter(l=>!l.done);
}

function separate(g){
  const es=g.ents;
  for(let i=0;i<es.length;i++){const a=es[i]; if(a.digging&&a.deploy>0) continue;
    for(let j=i+1;j<es.length;j++){const b=es[j];
      if(a.fly!==b.fly||(a.bld&&b.bld)||(b.digging&&b.deploy>0)) continue;
      if(a.def.x.inert||b.def.x.inert) continue;
      let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d<1e-3){dx=.01;dy=.01*((a.id-b.id)%3||1);d=Math.hypot(dx,dy);}
      const o=a.r+b.r-d; if(o<=0) continue;
      const ux=dx/d,uy=dy/d;
      let wa; if(a.bld) wa=0; else if(b.bld) wa=1; else {const ma=a.def.m||1,mb=b.def.m||1; wa=mb/(ma+mb);}
      const k=Math.min(o,.25);
      if(wa) moveTo(a,a.x-ux*k*wa,a.y-uy*k*wa,true);
      if(1-wa) moveTo(b,b.x+ux*k*(1-wa),b.y+uy*k*(1-wa),true);
    }
  }
}

/* ---------- main step ---------- */
function end(g,w){g.over=true;g.winner=w;}
function step(g,dt){
  if(g.over) return;
  g.time+=dt; gTime=g.time;
  const remaining=g.ot?g.limit+g.otLen-g.time:g.limit-g.time;
  const mult=g.ot?(g.time-g.limit<60?2:3):remaining<=60?2:1;
  for(let s=0;s<2;s++) g.elixir[s]=Math.min(10,g.elixir[s]+dt*mult/2.8);
  for(const t of g.timers) t.t-=dt;
  const due=g.timers.filter(t=>t.t<=0); g.timers=g.timers.filter(t=>t.t>0);
  for(const t of due) t.f();
  for(const e of g.ents) if(e.tower&&e.type==='king'&&!e.active&&e.hp<e.maxhp) e.active=1;
  for(const e of g.ents.slice()) if(e.hp>0) think(g,e,dt);
  for(const e of g.ents) if(e.abCd>0) e.abCd-=dt;
  updateZones(g,dt); updateLines(g,dt);
  for(const p of g.projs){
    const t=p.tid?byId(g,p.tid):null; if(t&&t.hp>0){p.tx=t.x;p.ty=t.y;}
    const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),mv=p.speed*dt;
    if(d<=mv){ p.done=1; if(!p.noHit&&p.hit){ p.hit.proj=1; applyHit(g,p.hit,t&&t.hp>0?t:null,p.tx,p.ty);} }
    else {p.x+=dx/d*mv;p.y+=dy/d*mv;}
  }
  g.projs=g.projs.filter(p=>!p.done);
  separate(g);
  const dead=g.ents.filter(e=>e.hp<=0);
  if(dead.length){ for(const e of dead){ g.map.delete(e.id); } g.ents=g.ents.filter(e=>e.hp>0); for(const e of dead) onDeath(g,e); }
  for(const f of g.fx) f.age+=dt; g.fx=g.fx.filter(f=>f.age<f.dur);
  if(g.crowns[0]===3||g.crowns[1]===3){end(g,g.crowns[0]===3?0:1);return;}
  if(!g.ot){ if(g.time>=g.limit){ if(g.crowns[0]!==g.crowns[1]) end(g,g.crowns[0]>g.crowns[1]?0:1); else g.ot=true; } }
  else { if(g.crowns[0]!==g.crowns[1]) end(g,g.crowns[0]>g.crowns[1]?0:1);
    else if(g.time>=g.limit+g.otLen){ const low=s=>Math.min(...g.ents.filter(e=>e.tower&&e.side===s).map(e=>e.hp/e.maxhp)); const a=low(0),b=low(1); end(g,Math.abs(a-b)<1e-6?-1:(a>b?0:1)); } }
}

/* ---------- snapshot for rendering / network ---------- */
const r2=v=>Math.round(v*100)/100;
function spriteKey(g,e){ if(e.tower) return e.type==='king'?'king':'tw:'+((g.deck[e.side]&&g.deck[e.side].tower)||'tower-princess'); if(e.isGhost) return 'ghost'; if(e.morphed) return 'cannonB'; if(e.kamiForm) return 'kami'; return e.def.sk||e.card||''; }
function snapshot(g,side){
  const ab=[];
  for(const e of g.ents) if(e.side===side&&e.ab&&!e.tower&&(e.ab.k==='teleport'?e.ab.charges>0:!e.ab.used)) ab.push([e.id,e.ab.n,e.ab.c,abilityReady(g,e)?1:0,e.ab.k==='souls'?(e.souls||0):-1]);
  return {time:r2(g.time),limit:g.limit,otLen:g.otLen,ot:g.ot,over:g.over,winner:g.winner,crowns:g.crowns.slice(),
    el:r2(g.elixir[side]),hand:g.hand[side].slice(),next:g.queue[side][0],
    evo:g.hand[side].map(k=>g.modes[side][k]==='evo'&&C[k].evo&&g.evoCount[side][k]>=(C[k].evo.ec||2)?1:0),
    hero:g.hand[side].map(k=>g.modes[side][k]==='hero'?1:0),
    champOut:g.champ[side]&&byId(g,g.champ[side])?1:0, mirror:g.last[side]?g.last[side].k:null, ab,
    ents:g.ents.map(e=>{ const hid=hiddenTo({tower:1},e)||e.hidden||e.def.x.bush;
      const f=(e.deploy>0?1:0)|(e.fly?2:0)|(e.bld?4:0)|(e.tower?8:0)|(hid?16:0)|(e.st.stun>0?32:0)|(e.st.slow&&e.st.slow.t>0?64:0)|(e.st.rage&&e.st.rage.t>0?128:0)|(e.evo?256:0)|(e.tower&&!e.active?512:0)|(e.ab?1024:0)|(e.st.frz>0?2048:0)|(e.charging?4096:0)|(e.st.invuln>0?8192:0)|(e.champ?16384:0)|(g.time-e.lastAtk<.32?32768:0)|(e.face<0?65536:0);
      return [e.id,e.ic||e.def.ic,e.side,r2(e.x),r2(e.y),Math.ceil(e.hp),Math.round(e.maxhp),f,e.r,Math.ceil(e.sh||0),e.tower?e.type:0,spriteKey(g,e),(e.def.x.ramp&&e.tid&&g.time-e.lastAtk<.6)?e.tid:0]; }),
    projs:g.projs.map(p=>[r2(p.x),r2(p.y),p.kind,p.side,p.id||(p.id=g.nextId++)]),
    lines:g.lines.map(l=>[r2(l.x),r2(l.y),l.w,l.kind,l.side,l.id||(l.id=g.nextId++),r2(l.dx),r2(l.dy)]),
    zones:g.zones.filter(z=>!(z.delay>0)).map(z=>z.kind==='link'?[r2(z.x),r2(z.y),0,'link',z.side,r2(z.x2||z.x),r2(z.y2||z.y)]:[r2(z.x),r2(z.y),z.r,z.kind,z.side]),
    fx:g.fx.map(f=>[r2(f.x),r2(f.y),f.r,r2(f.age/f.dur),f.kind,f.side,f.x2!=null?r2(f.x2):null,f.y2!=null?r2(f.y2):null,f.id||(f.id=g.nextId++)])};
}

/* ---------- bot ---------- */
function botThink(g,side,dt,st){
  st.t=(st.t||0)-dt; if(st.t>0||g.over) return;
  st.t=.4+Math.random()*.6;
  const flip=v=>side===1?v:H-v;
  const el=g.elixir[side];
  // abilities
  for(const e of g.ents) if(e.side===side&&e.ab&&abilityReady(g,e)&&el>=e.ab.c&&(e.tid&&byId(g,e.tid))&&Math.random()<.35){ if(useAbility(g,side,e.id)) return; }
  const threats=g.ents.filter(e=>e.side!==side&&!e.tower&&flip(e.y)<RIVER+2).sort((a,b)=>flip(a.y)-flip(b.y));
  if(st.save==null) st.save=6+Math.random()*4;
  if(!threats.length&&el<st.save) return;
  const opts=g.hand[side].map((k,i)=>[k,i]).filter(([k])=>cost(g,side,k)<=el&&(!CHAMP(k)||!g.champ[side])&&(k!=='mirror'||g.last[side]));
  if(!opts.length) return;
  const [key,i]=opts[Math.random()*opts.length|0];
  let c=C[key]; if(key==='mirror') c=C[g.last[side].k];
  let x,ty;
  if(c.t==='spell'){
    const en=g.ents.filter(e=>e.side!==side&&!e.tower&&e.hp>0);
    let best=null,bs=0;
    for(const a of en){let s=0;for(const b of en) if(Math.hypot(a.x-b.x,a.y-b.y)<3) s+=b.hp; if(s>bs){bs=s;best=a;}}
    if(c.sp&&(c.sp.spawn||c.sp.gy||c.sp.roll)&&!best){ best=g.ents.find(e=>e.tower&&e.side!==side&&e.type==='princess')||g.ents.find(e=>e.tower&&e.side!==side); }
    if(c.sp&&c.sp.rage||c.sp&&c.sp.clone){ const mine=g.ents.filter(e=>e.side===side&&!e.tower&&!e.bld); if(mine.length<2) return; best=mine[0]; }
    if(!best||(bs<400&&!(c.sp.spawn||c.sp.gy||c.sp.roll||c.sp.rage||c.sp.clone))){ if(el<9.5) return; best=g.ents.find(e=>e.tower&&e.side!==side); if(!best) return; }
    x=best.x; ty=flip(best.y);
    if(c.sp.roll) ty=flip(best.y)-2;
  } else if(c.anywhere){ const t=g.ents.find(e=>e.tower&&e.side!==side&&e.type==='princess')||g.ents.find(e=>e.tower&&e.side!==side); x=t.x+(Math.random()-.5)*2; ty=flip(t.y)+2.2; }
  else if(threats.length){ const t=threats[0]; x=clamp(t.x+(Math.random()-.5),1,W-1); ty=clamp(flip(t.y)-2.5,1,RIVER-1.2); }
  else if(c.t==='building'){ x=9; ty=8.5; }
  else { const lane=Math.random()<.5?3.5:14.5; x=lane+(Math.random()-.5); const u=c.u[0][0], tg=(typeof u==='string'?U[u]:u).tg; ty=tg==='b'?RIVER-1.5:4+Math.random()*3; }
  if(!canPlace(g,side,key,x,flip(ty))){ x=clamp(x,1,W-1); ty=clamp(ty,1,RIVER-1.2); }
  if(play(g,side,i,x,flip(ty))) st.save=null;
}

globalThis.Sim={W,H,RIVER,BRIDGES,C,U,TOWERS,newGame,step,play,canPlace,cost,snapshot,botThink,useAbility,validDeck,randomDeck,CHAMP};
})();
