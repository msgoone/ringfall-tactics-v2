// IRONLINE — turn-based tactics where a train crosses the yard every 2 turns.
// Push raiders onto the rails. The train does the killing. Original code and art.
import { HEROES, RAIDERS, RAIDER_NAMES, YARDS, UPGRADES } from './data.js';
import { rr, txt, drawUnit, drawTrain, drawCrate, drawBarrel, drawSwitch } from './art.js';

const cv = document.getElementById('game'), c = cv.getContext('2d');
const W = 1280, H = 720, BX = 20, BY = 96, T = 72, N = 8, PX = 612;
const qs = new URLSearchParams(location.search);
let seed = +(qs.get('seed') || 7);
function rng(){ seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), key=(x,y)=>x+','+y;
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const inB=(x,y)=>x>=0&&y>=0&&x<N&&y<N;

let S;
function newGame(mapIdx=0, mode='campaign', keep=null){
  const yard = YARDS[mapIdx];
  const terrain = { ...yard.terrain };
  const heroPos = [[1,1],[1,2],[1,5],[1,6]];
  const raiderPos = [[6,0],[7,1],[5,2],[7,3],[6,4],[7,5],[6,6],[7,7],[5,0],[7,2],[5,7],[7,4]];
  for (const [x,y] of [...heroPos, ...raiderPos.slice(0,yard.raiders.length)]) delete terrain[key(x,y)];
  const units = [];
  HEROES.forEach((h,i)=>{
    const old = keep?.heroes?.[i];
    units.push({ ...h, side:'hero', x:heroPos[i][0], y:heroPos[i][1], seed:i+1,
      maxhp:(old?old.maxhp:h.hp), hp:old?Math.max(1,old.hp):h.hp,
      dmg:h.dmg+(keep?.bonusDmg||0), move:h.move+(keep?.bonusMove||0),
      push:h.push===0?0:h.push+Math.sign(h.push)*(keep?.bonusPush||0),
      moved:false, acted:false });
  });
  yard.raiders.forEach((k,i)=>{
    const r = RAIDERS[k];
    units.push({ ...r, key:k, name:RAIDER_NAMES[i], side:'raider',
      x:raiderPos[i][0], y:raiderPos[i][1], maxhp:r.hp, seed:20+i, moved:false, acted:false, push:0 });
  });
  S = { map:mapIdx, mode, yard, terrain, units, turn:1, trainIn:2, gold:keep?.gold||60,
    sel:units[0], target:null, phase:'player', ledger:[], log:['Push raiders onto the red rails.'],
    floaters:[], parts:[], trainX:-999, trainAnim:0, kills:keep?.kills||0, trainKills:keep?.trainKills||0,
    bonusPush:keep?.bonusPush||0, bonusDmg:keep?.bonusDmg||0, bonusMove:keep?.bonusMove||0,
    grip:!!keep?.grip, draft:null, over:null, switchUsed:false, shake:0, muted:false,
    best:+(localStorage.getItem('ironline-best')||0) };
  return S;
}
const alive = side => S.units.filter(u=>u.hp>0 && (!side||u.side===side));
const unitAt = (x,y) => alive().find(u=>u.x===x&&u.y===y);
const onTrack = u => u.y===S.yard.track;
function blocked(x,y,self){
  if(!inB(x,y)) return true;
  const t=S.terrain[key(x,y)];
  if(t==='C'||t==='B') return true;
  const u=unitAt(x,y); return !!u && u!==self;
}
function moveTiles(u){
  const seen=new Map([[key(u.x,u.y),0]]), q=[[u.x,u.y,0]], out=[];
  while(q.length){
    const [x,y,d]=q.shift();
    if(d>0) out.push([x,y]);
    if(d===u.move) continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx, ny=y+dy;
      if(seen.has(key(nx,ny))||blocked(nx,ny,u)) continue;
      seen.set(key(nx,ny),d+1); q.push([nx,ny,d+1]);
    }
  }
  return out;
}
function coverOf(u){
  return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>S.terrain[key(u.x+dx,u.y+dy)]==='C');
}
function preview(att,tgt){
  let hit=90;
  if(coverOf(tgt)) hit-=20;
  if(att.range>2) hit-=Math.max(0,dist(att,tgt)-2)*5;
  const dir=pushDir(att,tgt);
  const dest=pushDest(tgt,dir,Math.abs(att.push||0));
  return { hit:clamp(hit,35,95), dmg:att.dmg, kill:att.dmg>=tgt.hp,
    dest, ontoTrack:!!dest&&dest[1]===S.yard.track, dir };
}
function pushDir(att,tgt){
  const dx=tgt.x-att.x, dy=tgt.y-att.y;
  if(att.push<0) return Math.abs(dx)>=Math.abs(dy)?[-Math.sign(dx),0]:[0,-Math.sign(dy)];
  return Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];
}
function pushDest(u,dir,steps){
  let [x,y]=[u.x,u.y];
  for(let i=0;i<steps;i++){
    const nx=x+dir[0], ny=y+dir[1];
    if(!inB(nx,ny)||blocked(nx,ny,u)) break;
    x=nx; y=ny;
  }
  return [x,y];
}
let AC=null;
function beep(f,d=.09,type='square',v=.05){
  if(S?.muted) return;
  try{
    AC=AC||new (window.AudioContext||window.webkitAudioContext)();
    const o=AC.createOscillator(), g=AC.createGain();
    o.type=type; o.frequency.value=f;
    g.gain.setValueAtTime(v,AC.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+d);
  }catch(e){}
}
function floater(x,y,s,color='#fff',big=false){
  S.floaters.push({x:BX+x*T+T/2,y:BY+y*T+14,s,color,big,t:performance.now()});
}
function burst(x,y,color,n=14){
  for(let i=0;i<n;i++) S.parts.push({x:BX+x*T+T/2,y:BY+y*T+T/2,
    vx:(rng()-.5)*5,vy:-rng()*4-1,color,t:performance.now(),life:500+rng()*400});
}
function log(s){ S.log.unshift(s); S.log=S.log.slice(0,5); }
function hurt(u,dmg,why){
  if(u.hp<=0) return;
  u.hp-=dmg; floater(u.x,u.y,'-'+dmg+' '+u.name,'#ffdf6b',dmg>=6);
  burst(u.x,u.y,u.color,8);
  if(u.hp<=0) kill(u,why);
}
function kill(u,why){
  u.hp=0; burst(u.x,u.y,'#ffffff',22); beep(180,.25,'sawtooth',.07);
  if(u.side==='raider'){
    S.kills++; const g=why==='train'?40:20; S.gold+=g;
    if(why==='train'){ S.trainKills++; S.ledger.unshift(`${u.name} — TRAIN +${g}g`); }
    else S.ledger.unshift(`${u.name} — down +${g}g`);
    floater(u.x,u.y,'+'+g+' GOLD','#ffd23f',true);
  } else { S.ledger.unshift(`${u.name} — fallen`); log(u.name+' is down!'); }
  S.ledger=S.ledger.slice(0,6);
  if(u.key==='sapper') explode(u.x,u.y,3,u);
  checkEnd();
}
function explode(x,y,dmg,except=null){
  delete S.terrain[key(x,y)];
  burst(x,y,'#ff8c42',30); S.shake=8; beep(90,.35,'sawtooth',.09);
  floater(x,y,'BOOM!','#ff8c42',true);
  for(const u of alive()){
    if(u===except) continue;
    if(Math.abs(u.x-x)<=1&&Math.abs(u.y-y)<=1){
      const dir=[Math.sign(u.x-x),Math.sign(u.y-y)];
      hurt(u,dmg,'blast');
      if(u.hp>0&&!(u.side==='hero'&&S.grip)){
        const d=pushDest(u,dir[0]||dir[1]?dir:[1,0],1); u.x=d[0]; u.y=d[1];
      }
    }
  }
}
function doAttack(att,tgt,instant=false){
  const p=preview(att,tgt);
  att.acted=true;
  const roll=rng()*100;
  beep(att.key==='rifle'||att.key==='gunner'?720:300,.12);
  if(roll>p.hit){
    floater(tgt.x,tgt.y,coverOf(tgt)?'MISS — COVER -20%':'MISS','#cfd8e3',true);
    log(`${att.name} missed ${tgt.name} (${p.hit}% hit).`);
    return;
  }
  hurt(tgt,p.dmg,'hit');
  if(att.key==='bomb'){
    for(const u of alive('raider')) if(u!==tgt&&dist(u,tgt)===1) hurt(u,2,'splash');
  }
  if(tgt.hp>0&&att.push&&!(tgt.side==='hero'&&S.grip)){
    const d=pushDest(tgt,p.dir,Math.abs(att.push));
    tgt.x=d[0]; tgt.y=d[1];
    if(S.terrain[key(tgt.x,tgt.y)]==='B') explode(tgt.x,tgt.y,4);
    if(onTrack(tgt)) floater(tgt.x,tgt.y,'ON THE RAILS!','#ff4757',true);
  }
  log(`${att.name} hit ${tgt.name} for ${p.dmg}.`);
  checkEnd();
}
function checkEnd(){
  if(S.over||S.draft) return;
  if(!alive('raider').length){
    if(S.map>=2||S.mode!=='campaign'){
      const score=S.gold+S.trainKills*50+alive('hero').length*40-S.turn*5;
      S.over={win:true,score,rank:score>520?'S':score>400?'A':score>280?'B':'C'};
      if(score>S.best){S.best=score;localStorage.setItem('ironline-best',score);}
    } else {
      const opts=[...UPGRADES].sort(()=>rng()-.5).slice(0,3);
      S.draft=opts; log('Yard cleared! Choose an upgrade.');
    }
    beep(660,.3,'triangle',.08);
  } else if(!alive('hero').length){
    S.over={win:false,score:S.gold,rank:'C'}; beep(140,.5,'sawtooth',.08);
  }
}
function trainCross(instant=false){
  const victims=alive().filter(onTrack);
  S.trainAnim=instant?0:performance.now(); S.trainX=instant?-999:BX-80;
  S.shake=10; beep(70,.6,'sawtooth',.1); setTimeout(()=>beep(880,.35,'triangle',.08),120);
  for(const u of victims){
    floater(u.x,u.y,'TRAIN!','#ff4757',true);
    u.hp=1; hurt(u,99,'train');
  }
  if(victims.length) log(`Train took ${victims.length} unit(s) on the rails.`);
  else log('Train crossed. Nobody on the rails.');
  S.trainIn=2;
}
function enemyPhase(instant=false){
  S.phase='enemy';
  // The train crosses right after the player phase, before raiders can flee:
  // shove someone onto the rails on the due turn and the train collects.
  S.trainIn--;
  if(S.trainIn<=0) trainCross(instant);
  if(S.over||S.draft){ S.phase='player'; return; }
  for(const e of alive('raider')){
    if(S.over||S.draft) break;
    const heroes=alive('hero'); if(!heroes.length) break;
    heroes.sort((a,b)=>dist(e,a)-dist(e,b));
    let target=heroes[0];
    // flee the rails when the train is due
    if(S.trainIn===1&&onTrack(e)){
      const opts=moveTiles(e).filter(([x,y])=>y!==S.yard.track);
      if(opts.length){ const [x,y]=opts.sort((a,b)=>dist({x:a[0],y:a[1]},target)-dist({x:b[0],y:b[1]},target))[0]; e.x=x;e.y=y; }
    }
    if(dist(e,target)>e.range){
      const opts=moveTiles(e);
      const safe=opts.filter(([x,y])=>!(S.trainIn===1&&y===S.yard.track));
      const pool=safe.length?safe:opts;
      if(pool.length){
        pool.sort((a,b)=>dist({x:a[0],y:a[1]},target)-dist({x:b[0],y:b[1]},target));
        e.x=pool[0][0]; e.y=pool[0][1];
      }
    }
    target=alive('hero').sort((a,b)=>dist(e,a)-dist(e,b))[0];
    if(target&&dist(e,target)<=e.range) doAttack(e,target,instant);
  }
  if(S.over||S.draft){ S.phase='player'; return; }
  S.turn++; S.switchUsed=false;
  for(const u of alive('hero')){ u.moved=false; u.acted=false; }
  S.sel=alive('hero')[0]||S.sel; S.target=null; S.phase='player';
  checkEnd();
}
function endTurn(){ if(S.phase==='player'&&!S.over&&!S.draft){ beep(440,.1); enemyPhase(); } }
function applyUpgrade(up){
  const keep={ heroes:alive('hero').concat(S.units.filter(u=>u.side==='hero'&&u.hp<=0))
      .sort((a,b)=>HEROES.findIndex(h=>h.key===a.key)-HEROES.findIndex(h=>h.key===b.key))
      .map(u=>({hp:Math.max(1,u.hp),maxhp:u.maxhp})),
    gold:S.gold,kills:S.kills,trainKills:S.trainKills,
    bonusPush:S.bonusPush,bonusDmg:S.bonusDmg,bonusMove:S.bonusMove,grip:S.grip };
  if(up.key==='push') keep.bonusPush++;
  if(up.key==='dmg') keep.bonusDmg++;
  if(up.key==='move') keep.bonusMove++;
  if(up.key==='gold') keep.gold+=80;
  if(up.key==='grip') keep.grip=true;
  if(up.key==='hp') keep.heroes.forEach(h=>{h.maxhp+=4;h.hp+=4;});
  newGame(S.map+1,'campaign',keep);
  log('Next yard. Train every 2 turns.');
}

// ---------- rendering ----------
function pill(x,y,w,label,value,color){
  c.fillStyle='rgba(10,12,34,.88)'; rr(c,x,y,w,34,9); c.fill();
  c.lineWidth=2; c.strokeStyle=color; c.stroke();
  txt(c,label,x+10,y+17,12,'#aeb8d8','left');
  txt(c,String(value),x+w-10,y+17,19,'#fff','right');
}
function panel(x,y,w,h,title){
  c.fillStyle='#fff6e3'; rr(c,x,y,w,h,14); c.fill();
  c.lineWidth=3; c.strokeStyle='#14142b'; c.stroke();
  if(title){ c.fillStyle='#14142b'; rr(c,x,y,w,34,14); c.fill(); c.fillRect(x,y+20,w,14);
    txt(c,title,x+16,y+17,17,'#ffd23f','left'); }
}
function drawBoard(t){
  // yard frame
  c.fillStyle='#14142b'; rr(c,BX-8,BY-8,T*N+16,T*N+16,16); c.fill();
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    const px=BX+x*T, py=BY+y*T, track=y===S.yard.track;
    c.fillStyle=track?'#4a4038':((x+y)%2?'#e8d5ae':'#f4e6c4');
    c.fillRect(px,py,T,T);
    if(track){
      c.fillStyle='#6e5a44';
      for(let i=0;i<3;i++) c.fillRect(px+8+i*24,py+6,12,T-12);
      c.fillStyle='#cfd8e3'; c.fillRect(px,py+16,T,7); c.fillRect(px,py+T-23,T,7);
      c.fillStyle=S.trainIn===1?'rgba(255,40,60,.34)':'rgba(255,140,0,.20)';
      c.fillRect(px,py,T,T);
    }
    c.strokeStyle='rgba(20,20,43,.16)'; c.lineWidth=1; c.strokeRect(px,py,T,T);
  }
  // track warning labels
  txt(c,'⚠ RAILS ⚠',BX+T*N-58,BY+S.yard.track*T+18,15,'#ff4757');
  // terrain
  for(const [k,v] of Object.entries(S.terrain)){
    const [x,y]=k.split(',').map(Number), px=BX+x*T, py=BY+y*T;
    if(v==='C') drawCrate(c,px,py,T);
    if(v==='B') drawBarrel(c,px,py,T,t);
    if(v==='S'){ drawSwitch(c,px,py,T,t); txt(c,'SWITCH',px+T/2,py+T-9,11,'#0a6e64'); }
  }
  // move wash
  const sel=S.sel;
  if(sel&&sel.side==='hero'&&!sel.moved&&S.phase==='player'&&!S.draft&&!S.over){
    for(const [x,y] of moveTiles(sel)){
      c.fillStyle=y===S.yard.track?'rgba(255,71,87,.45)':'rgba(46,155,230,.42)';
      rr(c,BX+x*T+5,BY+y*T+5,T-10,T-10,10); c.fill();
      c.fillStyle='rgba(255,255,255,.85)'; c.beginPath();
      c.arc(BX+x*T+T/2,BY+y*T+T/2,5,0,7); c.fill();
    }
  }
  // attackable raiders get red brackets
  if(sel&&sel.side==='hero'&&!sel.acted&&S.phase==='player'){
    c.strokeStyle='rgba(230,62,123,.9)'; c.lineWidth=4;
    for(const e of alive('raider')) if(dist(sel,e)<=sel.range)
      c.strokeRect(BX+e.x*T+3,BY+e.y*T+3,T-6,T-6);
  }
  // intent arrows: raider -> nearest hero
  c.lineWidth=3;
  for(const e of alive('raider')){
    const hs=alive('hero'); if(!hs.length) break;
    const tgt=hs.sort((a,b)=>dist(e,a)-dist(e,b))[0];
    if(dist(e,tgt)<=e.range+1){
      const x1=BX+e.x*T+T/2,y1=BY+e.y*T+12,x2=BX+tgt.x*T+T/2,y2=BY+tgt.y*T+12;
      c.strokeStyle='rgba(230,62,123,.55)'; c.setLineDash([4,5]);
      c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); c.setLineDash([]);
      c.fillStyle='#e63e7b'; c.beginPath(); c.arc(x2,y2,5,0,7); c.fill();
    }
    if(onTrack(e)){
      txt(c,'⚠',BX+e.x*T+T-13,BY+e.y*T+15,24,'#ff2038');
    }
  }
  // units
  for(const u of alive()){
    const cx=BX+u.x*T+T/2, cy=BY+u.y*T+T/2;
    if(u===sel){
      c.strokeStyle='#ffd23f'; c.lineWidth=5;
      rr(c,BX+u.x*T+3,BY+u.y*T+3,T-6,T-6,12); c.stroke();
    }
    if(u.side==='hero'&&(u.moved&&u.acted)) c.globalAlpha=.55;
    drawUnit(c,u,cx,cy,T,t);
    c.globalAlpha=1;
  }
  // push preview arrow
  if(sel&&S.target&&S.target.hp>0){
    const p=preview(sel,S.target);
    const x1=BX+sel.x*T+T/2,y1=BY+sel.y*T+T/2;
    const x2=BX+p.dest[0]*T+T/2,y2=BY+p.dest[1]*T+T/2;
    c.strokeStyle='#ffb703'; c.lineWidth=8; c.lineCap='round';
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke();
    c.fillStyle='#ffb703'; c.beginPath(); c.arc(x2,y2,13,0,7); c.fill();
    c.fillStyle='#14142b'; rr(c,Math.min(x2,492)-62,y2-52,124,26,8); c.fill(); txt(c,p.ontoTrack?'ONTO RAILS!':'PUSH',Math.min(x2,492),y2-39,16,'#ffd23f');
    c.strokeStyle='#ff2038'; c.lineWidth=4;
    c.strokeRect(BX+S.target.x*T+2,BY+S.target.y*T+2,T-4,T-4);
  }
  // train
  let tx=S.trainX;
  if(S.trainAnim){
    const p=(t-S.trainAnim)/1100;
    tx=BX-80+p*(T*N+900);
    if(p>1){ S.trainAnim=0; S.trainX=-999; tx=-999; }
  }
  if(tx>-900) drawTrain(c,tx,BY+S.yard.track*T+2,T-4,t);
  // particles + floaters
  S.parts=S.parts.filter(p=>t-p.t<p.life);
  for(const p of S.parts){
    const a=(t-p.t)/1000;
    c.fillStyle=p.color; c.globalAlpha=1-(t-p.t)/p.life;
    c.beginPath(); c.arc(p.x+p.vx*a*30,p.y+p.vy*a*30+90*a*a,4,0,7); c.fill();
  }
  c.globalAlpha=1;
  S.floaters=S.floaters.filter(f=>t-f.t<1500);
  for(const f of S.floaters){
    const a=(t-f.t)/1500;
    c.globalAlpha=1-a;
    txt(c,f.s,f.x,f.y-a*44,f.big?21:15,f.color);
  }
  c.globalAlpha=1;
}
function drawRight(t){
  const x=PX,w=W-PX-20;
  // turn order
  panel(x,BY,w,78,'TURN ORDER');
  const order=[...alive('hero'),...alive('raider')].slice(0,12);
  order.forEach((u,i)=>{
    const cx=x+34+i*52, cy=BY+56;
    c.fillStyle=u.color; c.beginPath(); c.arc(cx,cy-8,17,0,7); c.fill();
    c.lineWidth=u===S.sel?4:2; c.strokeStyle=u===S.sel?'#ffd23f':'#14142b'; c.stroke();
    txt(c,u.name[0],cx,cy-8,16,'#fff');
    txt(c,String(u.hp),cx,cy+16,11,'#14142b');
  });
  // selected / preview
  panel(x,BY+86,w,196,S.target?'DAMAGE PREVIEW':'SELECTED HERO');
  const u=S.sel;
  if(u){
    drawUnit(c,u,x+62,BY+164,92,t);
    txt(c,`${u.name} · ${u.cls}`,x+122,BY+136,24,'#14142b','left');
    txt(c,`HP ${u.hp}/${u.maxhp}   MOVE ${u.move}   RANGE ${u.range}`,x+122,BY+162,18,'#37406b','left');
    txt(c,`DMG ${u.dmg}   ${u.push>0?'PUSH '+u.push:u.push<0?'PULL '+(-u.push):'NO PUSH'}`,x+122,BY+186,18,'#37406b','left');
    txt(c,u.blurb||'',x+122,BY+208,15,'#6b7299','left',700);
    if(S.target&&S.target.hp>0){
      const p=preview(u,S.target), tg=S.target;
      c.fillStyle=p.ontoTrack?'#ffe0e4':'#e3f2ff'; rr(c,x+16,BY+226,w-32,44,10); c.fill();
      c.lineWidth=3; c.strokeStyle=p.ontoTrack?'#ff2038':'#2e9be6'; c.stroke();
      txt(c,`→ ${tg.name} ${tg.cls}: ${p.dmg} DMG · ${p.hit}% HIT${p.kill?' · KILL!':''}${p.ontoTrack?' · ONTO RAILS ⚠':''}`,
        x+w/2,BY+248,19,'#14142b');
    } else {
      txt(c,u.acted?'Done. Pick another hero (Tab).':'Click blue tile to move · click raider to preview',
        x+122,BY+238,16,'#6b7299','left',700);
    }
  }
  // train clock + ledger
  panel(x,BY+290,w,150,'TRAIN CLOCK · LEDGER');
  const onT=alive().filter(onTrack);
  c.fillStyle=S.trainIn===1?'#ff2038':'#ffb703';
  rr(c,x+16,BY+334,300,52,12); c.fill();
  txt(c,S.trainIn===1?'TRAIN NEXT TURN!':'TRAIN IN '+S.trainIn+' TURNS',x+166,BY+360,21,'#14142b');
  txt(c,`⚠ ${onT.length} ON RAILS`,x+470,BY+348,24,onT.length?'#ff2038':'#6b7299');
  txt(c,onT.map(u=>u.name).join(' · ')||'rails clear',x+470,BY+376,15,'#37406b');
  const led=S.ledger.length?S.ledger:['No train kills yet. Feed the rails.'];
  led.slice(0,2).forEach((s,i)=>txt(c,'• '+s,x+20,BY+402+i*20,15,'#37406b','left',700));
  txt(c,`TRAIN KILLS ${S.trainKills} · KILLS ${S.kills} · BEST ${S.best}`,x+w-16,BY+402,15,'#6b7299','right',700);
  // legend + log
  panel(x,BY+448,w,128,'YARD LEGEND · LOG');
  txt(c,'Crate = cover -20% hit · Barrel = explodes · Switch = delay train',x+18,BY+492,16,'#37406b','left',700);
  txt(c,'Teal = heroes · Magenta = raiders · Dashed pink = raider intent',x+18,BY+518,16,'#37406b','left',700);
  S.log.slice(0,3).forEach((s,i)=>txt(c,s,x+18,BY+542+i*18,14,'#6b7299','left',600));
}
function draw(t){
  c.fillStyle='#191b3d'; c.fillRect(0,0,W,H);
  c.fillStyle='#23265a';
  for(let i=0;i<40;i++){ c.globalAlpha=.25; c.beginPath();
    c.arc((i*173)%W,(i*97)%H,2.5,0,7); c.fill(); }
  c.globalAlpha=1;
  if(S.shake>0){ c.save(); c.translate((rng()-.5)*S.shake,(rng()-.5)*S.shake); S.shake*=.82; if(S.shake<.4)S.shake=0; }
  txt(c,'IRONLINE',20,28,34,'#ffd23f','left');
  txt(c,'1 TRAIN EVERY 2 TURNS — PUSH THEM ONTO THE RAILS!',212,28,23,'#fff','left');
  const heroes=alive('hero').length, raiders=alive('raider').length;
  const pills=[['YARD',`${S.map+1}/3`,'#2e9be6'],['TURN',S.turn,'#7c5cff'],
    ['TRAIN IN',S.trainIn,S.trainIn===1?'#ff2038':'#ffb703'],['HEROES',heroes+'/4','#2ee66b'],
    ['RAIDERS',raiders,'#e63e7b'],['GOLD',S.gold,'#ffd23f'],
    ['ON RAILS',alive().filter(onTrack).length,'#ff6b35']];
  let px=20;
  const widths=[196,104,132,124,124,118,132];
  pills.forEach((p,i)=>{ pill(px,50,widths[i],p[0],p[1],p[2]); px+=widths[i]+10; });
  txt(c,S.mode.toUpperCase(),W-20,28,16,'#aeb8d8','right');
  drawBoard(t);
  drawRight(t);
  // bottom bar
  const by=682;
  c.fillStyle='#ff2038'; rr(c,20,by,190,32,10); c.fill();
  txt(c,'END TURN ⏎',115,by+16,19,'#fff');
  ['CAMPAIGN','DAILY','SKIRMISH'].forEach((m,i)=>{
    const mx=224+i*132;
    c.fillStyle=S.mode===m.toLowerCase()?'#ffd23f':'rgba(255,255,255,.14)';
    rr(c,mx,by,122,32,10); c.fill();
    txt(c,m,mx+61,by+16,15,S.mode===m.toLowerCase()?'#14142b':'#fff');
  });
  txt(c,S.muted?'MUTE':'SOUND',W-40,by+16,16,'#fff');
  txt(c,'Click hero, move, click raider twice to strike · Tab = next',
    PX,by+16,15,'#aeb8d8','left',600);
  if(S.shake===0&&c) { try{c.restore();}catch(e){} }
  if(S.draft) drawDraft(t);
  if(S.over) drawOver(t);
  requestAnimationFrame(draw);
}
function drawDraft(t){
  c.fillStyle='rgba(10,12,34,.82)'; c.fillRect(0,0,W,H);
  txt(c,'YARD CLEARED! CHOOSE 1 UPGRADE',W/2,150,42,'#ffd23f');
  txt(c,`Campaign ${S.map+1}/3 done · Gold ${S.gold} · Train kills ${S.trainKills}`,W/2,196,20,'#fff');
  S.draft.forEach((up,i)=>{
    const x=190+i*320,y=250;
    c.fillStyle='#fff6e3'; rr(c,x,y,280,300,18); c.fill();
    c.lineWidth=4; c.strokeStyle='#ffd23f'; c.stroke();
    txt(c,['⚔','🛡','★'][i],x+140,y+70,54,'#14142b');
    txt(c,up.name,x+140,y+140,27,'#14142b');
    const words=up.text.split(' '); let line='',ly=y+186;
    for(const wd of words){ if((line+wd).length>24){txt(c,line,x+140,ly,17,'#37406b');ly+=24;line='';} line+=wd+' '; }
    txt(c,line,x+140,ly,17,'#37406b');
    txt(c,'CLICK',x+140,y+266,16,'#b45309');
  });
}
function drawOver(t){
  c.fillStyle='rgba(10,12,34,.85)'; c.fillRect(0,0,W,H);
  txt(c,S.over.win?'🏆 TERMINUS HELD!':'💀 SQUAD WIPED',W/2,210,52,S.over.win?'#ffd23f':'#ff4757');
  txt(c,`RANK ${S.over.rank} · SCORE ${S.over.score} · GOLD ${S.gold}`,W/2,286,28,'#fff');
  txt(c,`Train kills ${S.trainKills} · Total kills ${S.kills} · Turns ${S.turn} · Best ${S.best}`,W/2,332,20,'#aeb8d8');
  S.ledger.slice(0,4).forEach((s,i)=>txt(c,'• '+s,W/2,392+i*28,18,'#fff'));
  c.fillStyle='#ffd23f'; rr(c,W/2-130,540,260,54,14); c.fill();
  txt(c,'PLAY AGAIN (R)',W/2,567,22,'#14142b');
}
// ---------- input ----------
function canvasPos(e){
  const r=cv.getBoundingClientRect();
  return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];
}
cv.addEventListener('pointerdown',e=>{
  const [mx,my]=canvasPos(e);
  if(S.draft){
    S.draft.forEach((up,i)=>{ const x=190+i*320;
      if(mx>x&&mx<x+280&&my>250&&my<550) applyUpgrade(up); });
    return;
  }
  if(S.over){ if(my>540&&my<594) newGame(0,S.mode); return; }
  if(my>682&&my<714){
    if(mx<210) return endTurn();
    const modes=['campaign','daily','skirmish'];
    modes.forEach((m,i)=>{ if(mx>224+i*132&&mx<346+i*132){
      seed=m==='daily'?20261214:Math.floor(Math.random()*99999)+1;
      newGame(m==='campaign'?0:Math.floor(rng()*3),m); }});
    if(mx>W-80) S.muted=!S.muted;
    return;
  }
  const gx=Math.floor((mx-BX)/T), gy=Math.floor((my-BY)/T);
  if(!inB(gx,gy)||S.phase!=='player') return;
  const u=unitAt(gx,gy), sel=S.sel;
  if(u&&u.side==='hero'){ S.sel=u; S.target=null; beep(520,.06); return; }
  if(!sel||sel.side!=='hero') return;
  if(u&&u.side==='raider'&&dist(sel,u)<=sel.range&&!sel.acted){
    if(S.target===u){ doAttack(sel,u); S.target=null; }
    else { S.target=u; beep(660,.06); }
    return;
  }
  if(S.terrain[key(gx,gy)]==='B'&&dist(sel,{x:gx,y:gy})<=sel.range&&!sel.acted){
    sel.acted=true; explode(gx,gy,4); return;
  }
  if(!sel.moved&&moveTiles(sel).some(([x,y])=>x===gx&&y===gy)){
    sel.x=gx; sel.y=gy; sel.moved=true; beep(380,.07);
    burst(gx,gy,sel.color,6);
    if(S.terrain[key(gx,gy)]==='S'&&!S.switchUsed){
      S.switchUsed=true; S.trainIn++; floater(gx,gy,'TRAIN DELAYED +1','#2ee66b',true);
      log(sel.name+' threw the switch. Train delayed.');
    }
    S.target=null;
  }
});
addEventListener('keydown',e=>{
  if(e.key===' '||e.key==='Enter'){ e.preventDefault(); endTurn(); }
  if(e.key==='Tab'){ e.preventDefault();
    const hs=alive('hero').filter(u=>!(u.moved&&u.acted));
    if(hs.length) S.sel=hs[(hs.indexOf(S.sel)+1)%hs.length]||hs[0];
    S.target=null;
  }
  if(e.key==='m'||e.key==='M') S.muted=!S.muted;
  if((e.key==='r'||e.key==='R')&&S.over) newGame(0,S.mode);
});
// ---------- staging + sim ----------
function stage(shot){
  newGame(shot==='hero'||shot==='preview'?1:0,'campaign');
  S.turn=5; S.gold=170; S.trainIn=1; S.trainKills=2; S.kills=4;
  S.ledger=['SKAR — TRAIN +40g','TIBO — TRAIN +40g','JUNO — down +20g'];
  const [bruno,wren,odile,pip]=S.units.filter(u=>u.side==='hero');
  const raiders=S.units.filter(u=>u.side==='raider');
  if(shot==='hero'){
    // Bruno beside a raider, push preview onto the rails; train nose entering.
    Object.assign(bruno,{x:4,y:4}); Object.assign(raiders[0],{x:5,y:4});
    Object.assign(raiders[1],{x:6,y:6}); Object.assign(raiders[2],{x:7,y:5});
    Object.assign(raiders[3],{x:6,y:2}); Object.assign(wren,{x:2,y:5});
    Object.assign(odile,{x:3,y:6}); Object.assign(pip,{x:2,y:1});
    raiders[4].hp=0; raiders[5].hp=0;
    S.sel=bruno; S.target=raiders[0]; S.trainX=BX+235;
    S.log=['Bruno can shove VEX onto the rails.','Train crosses next turn!'];
  }else if(shot==='preview'){
    Object.assign(wren,{x:2,y:2}); Object.assign(raiders[1],{x:5,y:2});
    Object.assign(raiders[0],{x:6,y:4}); Object.assign(bruno,{x:3,y:5});
    S.sel=wren; S.target=raiders[1]; S.trainIn=2;
    S.log=['Wren lines up the shot.','Crate cover cuts hit chance.'];
  }else if(shot==='train'){
    S.trainX=BX+T*N-120; S.trainIn=2;
    Object.assign(raiders[0],{x:5,y:3,hp:0}); Object.assign(raiders[1],{x:6,y:3,hp:0});
    S.ledger=['VEX — TRAIN +40g','MORO — TRAIN +40g','SKAR — TRAIN +40g'];
    S.floaters=[{x:BX+3*T+36,y:BY+3*T-24,s:'+40 GOLD — TRAIN!',color:'#ffd23f',big:true,t:performance.now()-200}];
    S.log=['The train took two raiders.','Feed the rails again.'];
  }else if(shot==='draft'){
    S.map=1; S.draft=[UPGRADES[0],UPGRADES[1],UPGRADES[3]];
  }
}
function sim(n){
  let wins=0,losses=0,stuck=0,trainKills=0;
  for(let i=0;i<n;i++){
    seed=1000+i*37;
    newGame(i%3,'campaign');
    let guard=0;
    while(!S.over&&!S.draft&&guard++<60){
      for(const h of alive('hero')){
        const rs=alive('raider'); if(!rs.length) break;
        rs.sort((a,b)=>dist(h,a)-dist(h,b));
        let tgt=rs[0];
        if(dist(h,tgt)>h.range){
          const opts=moveTiles(h).filter(([x,y])=>y!==S.yard.track||S.trainIn>1);
          if(opts.length){
            opts.sort((a,b)=>dist({x:a[0],y:a[1]},tgt)-dist({x:b[0],y:b[1]},tgt));
            h.x=opts[0][0]; h.y=opts[0][1];
          }
        }
        const inRange=alive('raider').filter(r=>dist(h,r)<=h.range);
        if(inRange.length){
          inRange.sort((a,b)=>{
            const pa=preview(h,a),pb=preview(h,b);
            return (pb.ontoTrack-pa.ontoTrack)||(a.hp-b.hp);
          });
          doAttack(h,inRange[0],true);
        }
        if(S.over||S.draft) break;
      }
      if(S.over||S.draft) break;
      enemyPhase(true);
    }
    if(S.draft||S.over?.win) wins++; else if(S.over) losses++; else stuck++;
    trainKills+=S.trainKills;
  }
  return {n,wins,losses,stuck,trainKills};
}
const shot=qs.get('shot');
if(qs.get('sim')){
  const r=sim(+qs.get('sim'));
  document.title='SIM '+JSON.stringify(r);
  document.body.innerHTML='<pre id="sim">'+JSON.stringify(r)+'</pre>';
}else{
  if(shot) stage(shot); else newGame(0,'campaign');
  requestAnimationFrame(draw);
}
