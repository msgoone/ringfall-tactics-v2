// IRONLINE art: chunky unit silhouettes and the train. One job: drawing.
export function rr(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
export function txt(c,s,x,y,size,color,align='center',weight=900){
  c.fillStyle=color;c.font=`${weight} ${size}px "Arial Black",Arial,sans-serif`;
  c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
}
export function shadow(c,x,y,w){c.fillStyle='rgba(10,10,30,.35)';c.beginPath();c.ellipse(x,y,w,w*.28,0,0,7);c.fill();}

// One giant unit filling its tile: body, class hat/weapon, face, HP pips.
export function drawUnit(c,u,cx,cy,s,t){
  const bob=Math.sin(t/420+u.seed*7)*2;
  shadow(c,cx,cy+s*.40,s*.34);
  const w=s*.62,h=s*.66,x=cx-w/2,y=cy-h/2+bob;
  // body
  c.fillStyle=u.color;rr(c,x,y,w,h,14);c.fill();
  c.lineWidth=4;c.strokeStyle='rgba(8,10,28,.85)';c.stroke();
  c.fillStyle=u.dark;rr(c,x,y+h*.62,w,h*.38,12);c.fill(); // belt / skirt
  c.fillStyle='rgba(255,255,255,.28)';rr(c,x+5,y+5,w*.34,h*.5,10);c.fill();
  // face
  c.fillStyle='#ffe3c2';c.beginPath();c.arc(cx,cy-s*.13+bob,s*.19,0,7);c.fill();
  c.lineWidth=3;c.strokeStyle='rgba(8,10,28,.7)';c.stroke();
  c.fillStyle='#14142b';
  c.beginPath();c.arc(cx-s*.07,cy-s*.15+bob,3.2,0,7);c.arc(cx+s*.07,cy-s*.15+bob,3.2,0,7);c.fill();
  c.strokeStyle='#14142b';c.lineWidth=3;c.beginPath();
  if(u.side==='hero'){c.arc(cx,cy-s*.09+bob,s*.07,.15*Math.PI,.85*Math.PI);}
  else{c.moveTo(cx-s*.06,cy-s*.06+bob);c.lineTo(cx+s*.06,cy-s*.06+bob);}
  c.stroke();
  // class gear, silhouette-first
  c.strokeStyle='#14142b';c.fillStyle='#ffd23f';c.lineWidth=5;c.lineCap='round';
  const k=u.key;
  if(k==='ram'){ // horned helm + shield
    c.fillStyle='#cfd8e3';c.beginPath();c.arc(cx,cy-s*.24+bob,s*.21,Math.PI,0);c.fill();c.stroke();
    c.strokeStyle='#ffd23f';c.beginPath();c.moveTo(cx-s*.2,cy-s*.26+bob);c.quadraticCurveTo(cx-s*.38,cy-s*.4+bob,cx-s*.3,cy-s*.14+bob);
    c.moveTo(cx+s*.2,cy-s*.26+bob);c.quadraticCurveTo(cx+s*.38,cy-s*.4+bob,cx+s*.3,cy-s*.14+bob);c.stroke();
    c.fillStyle='#ffd23f';rr(c,cx+s*.18,cy-s*.05+bob,s*.2,s*.34,6);c.fill();c.strokeStyle='#14142b';c.lineWidth=3;c.stroke();
  }else if(k==='rifle'||k==='gunner'){ // long rifle diagonal
    c.strokeStyle='#5b3a1e';c.lineWidth=7;c.beginPath();c.moveTo(cx-s*.3,cy+s*.22+bob);c.lineTo(cx+s*.36,cy-s*.3+bob);c.stroke();
    c.strokeStyle='#222';c.lineWidth=4;c.beginPath();c.moveTo(cx+s*.24,cy-s*.2+bob);c.lineTo(cx+s*.42,cy-s*.36+bob);c.stroke();
    c.fillStyle=u.dark;c.beginPath();c.arc(cx,cy-s*.27+bob,s*.2,Math.PI,0);c.fill();
    c.fillRect(cx-s*.26,cy-s*.29+bob,s*.52,6);
  }else if(k==='hook'){ // hook on chain
    c.strokeStyle='#e8edf5';c.lineWidth=4;c.setLineDash([5,4]);
    c.beginPath();c.moveTo(cx+s*.2,cy+bob);c.quadraticCurveTo(cx+s*.48,cy-s*.2+bob,cx+s*.4,cy-s*.38+bob);c.stroke();c.setLineDash([]);
    c.strokeStyle='#ffd23f';c.lineWidth=6;c.beginPath();c.arc(cx+s*.38,cy-s*.36+bob,s*.11,.4,5.4);c.stroke();
    c.fillStyle=u.dark;c.beginPath();c.moveTo(cx-s*.22,cy-s*.22+bob);c.lineTo(cx,cy-s*.48+bob);c.lineTo(cx+s*.22,cy-s*.22+bob);c.closePath();c.fill();
  }else if(k==='bomb'||k==='sapper'){ // round bomb with fuse
    c.fillStyle='#23233d';c.beginPath();c.arc(cx+s*.3,cy+s*.08+bob,s*.17,0,7);c.fill();
    c.strokeStyle='#ffb703';c.lineWidth=3;c.beginPath();c.moveTo(cx+s*.3,cy-s*.08+bob);
    c.quadraticCurveTo(cx+s*.42,cy-s*.24+bob,cx+s*.34,cy-s*.3+bob);c.stroke();
    c.fillStyle='#fff3b0';c.beginPath();c.arc(cx+s*.34,cy-s*.31+bob,4+Math.sin(t/60)*1.5,0,7);c.fill();
    c.fillStyle=u.dark;c.fillRect(cx-s*.2,cy-s*.34+bob,s*.4,9);
  }else{ // brute: spiked pauldrons + club
    c.fillStyle='#cfd8e3';
    for(const d of[-1,1]){c.beginPath();c.moveTo(cx+d*s*.24,cy-s*.2+bob);c.lineTo(cx+d*s*.42,cy-s*.42+bob);c.lineTo(cx+d*s*.4,cy-s*.08+bob);c.closePath();c.fill();}
    c.strokeStyle='#5b3a1e';c.lineWidth=9;c.beginPath();c.moveTo(cx+s*.26,cy+s*.2+bob);c.lineTo(cx+s*.44,cy-s*.22+bob);c.stroke();
  }
  // HP bar + number, always readable
  const bw=s*.72,bx=cx-bw/2,by=cy+s*.34;
  c.fillStyle='rgba(8,10,28,.85)';rr(c,bx-2,by-2,bw+4,13,6);c.fill();
  c.fillStyle=u.side==='hero'?'#2ee66b':'#ff4757';
  rr(c,bx,by,bw*Math.max(0,u.hp/u.maxhp),9,5);c.fill();
  txt(c,String(u.hp),cx,by+5,11,'#fff');
}

// The train: locomotive + cars, drawn over the track row. x = nose position.
export function drawTrain(c,x,y,h,t){
  const carW=h*2.5;
  for(let i=0;i<4;i++){
    const cx=x-i*carW;
    if(cx+carW<0)continue;
    c.fillStyle=i===0?'#e63946':'#f4842c';
    rr(c,cx-carW+6,y+4,carW-10,h-16,12);c.fill();
    c.lineWidth=4;c.strokeStyle='rgba(8,10,28,.85)';c.stroke();
    c.fillStyle='#ffe9a8';
    for(let wI=0;wI<3;wI++){rr(c,cx-carW+22+wI*(carW/3.2),y+h*.22,carW*.17,h*.3,5);c.fill();}
    c.fillStyle='#14142b';
    for(const wx of[cx-carW+34,cx-40]){c.beginPath();c.arc(wx,y+h-8,h*.14,0,7);c.fill();
      c.fillStyle='#cfd8e3';c.beginPath();c.arc(wx,y+h-8,h*.05,0,7);c.fill();c.fillStyle='#14142b';}
    if(i===0){ // nose, lamp, cowcatcher, smoke
      c.fillStyle='#ffd23f';c.beginPath();c.arc(cx-4,y+h*.45,h*.15,0,7);c.fill();
      c.fillStyle='rgba(255,240,170,.5)';c.beginPath();
      c.moveTo(cx+2,y+h*.45);c.lineTo(cx+h*1.5,y+h*.1);c.lineTo(cx+h*1.5,y+h*.85);c.closePath();c.fill();
      c.fillStyle='#8d99ae';c.beginPath();c.moveTo(cx,y+h-12);c.lineTo(cx+h*.34,y+h-2);c.lineTo(cx,y+h*.55);c.closePath();c.fill();
      c.fillStyle='#23233d';rr(c,cx-carW*.42,y-h*.22,26,h*.3,5);c.fill();
      for(let sI=0;sI<5;sI++){
        const p=((t/900)+sI/5)%1;
        c.fillStyle=`rgba(240,244,255,${.75-p*.6})`;
        c.beginPath();c.arc(cx-carW*.42+13-p*70,y-h*.3-p*46,10+p*22,0,7);c.fill();
      }
      txt(c,'IRONLINE',cx-carW*.62,y+h*.78,15,'#fff');
    }else txt(c,'★',cx-carW/2,y+h*.72,18,'#fff');
  }
}
export function drawCrate(c,x,y,s){
  c.fillStyle='#b07a3f';rr(c,x+6,y+6,s-12,s-12,6);c.fill();
  c.lineWidth=4;c.strokeStyle='#6e4a22';c.stroke();
  c.beginPath();c.moveTo(x+8,y+8);c.lineTo(x+s-8,y+s-8);c.moveTo(x+s-8,y+8);c.lineTo(x+8,y+s-8);c.stroke();
}
export function drawBarrel(c,x,y,s,t){
  shadow(c,x+s/2,y+s*.86,s*.3);
  c.fillStyle='#d90429';rr(c,x+s*.24,y+s*.16,s*.52,s*.68,10);c.fill();
  c.lineWidth=4;c.strokeStyle='rgba(8,10,28,.85)';c.stroke();
  c.fillStyle='#ffd23f';c.fillRect(x+s*.24,y+s*.4,s*.52,8);c.fillRect(x+s*.24,y+s*.62,s*.52,8);
  txt(c,'!',x+s/2,y+s*.52,26,'#fff');
}
export function drawSwitch(c,x,y,s,t){
  c.fillStyle='#3a3f5c';rr(c,x+s*.2,y+s*.62,s*.6,s*.24,6);c.fill();
  c.strokeStyle='#ffd23f';c.lineWidth=7;c.lineCap='round';
  const sway=Math.sin(t/500)*.12;
  c.beginPath();c.moveTo(x+s/2,y+s*.66);c.lineTo(x+s/2+Math.sin(sway)*s*.3,y+s*.2);c.stroke();
  c.fillStyle='#2ee66b';c.beginPath();c.arc(x+s/2+Math.sin(sway)*s*.3,y+s*.18,10,0,7);c.fill();
  c.lineWidth=3;c.strokeStyle='rgba(8,10,28,.8)';c.stroke();
}
