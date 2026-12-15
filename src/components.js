 // Reused from the offline Yesterday v0.1.0 renderer. Coordinates are measured from the floor.
 const paper='#f4f3eb',ink='#19272f',dark='#142128',ice='#fffdf1',orange='#ff692b',teal='#009781';
 const echo=['#05a993','#7762dd','#287ac5'],pastel=['#56dfc5','#b6a0ff','#87c3ff'];
 const circuits=['#007e71','#7156c2'],bright=['#26e0bc','#ba99ff'];
 const {sin,cos,PI,min,max,abs,round,floor}=Math;
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function box(x,y,w,h,c,r=4){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
 }
 function path(pts,c,w=2,dash=[]){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  if(dash.length)g.setLineDash(dash);g.stroke();if(dash.length)g.setLineDash([]);
 }
 function poly(c,...pts){
  g.fillStyle=c;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.closePath();g.fill();
 }
 function circ(x,y,r,c){g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill()}
 function word(s,x,y,size,c,align='center',bold=700,mono=false){
  g.fillStyle=c;g.font=bold+' '+size+'px '+(mono?'Consolas, monospace':'"Microsoft YaHei UI","Microsoft YaHei",sans-serif');
  g.textBaseline='middle';g.textAlign=align;g.fillText(s,x,y);
 }
 function outline(x,y,w,h,c,t=2,pattern=[]){
  g.lineWidth=t;g.strokeStyle=c;if(pattern.length)g.setLineDash(pattern);g.strokeRect(x,y,w,h);
  if(pattern.length)g.setLineDash([]);
 }
 function clip(x,y,w,h){g.save();g.beginPath();g.rect(x,y,w,h);g.clip()}
 function stripes(x,y,w,h,c,unit=13,t=5,s=0){
  clip(x,y,w,h);
  for(let i=x-h-unit+s%unit;i<x+w+unit;i+=unit)path([i,y+h,i+h,y],c,t);
  g.restore();
 }
 function plus(x,y,c,k=4){rect(x-k,y-.7,k*2,1.4,c);rect(x-.7,y-k,1.4,k*2,c)}
 function chevron(x,y,c,w=3){path([x-4,y-7,x+3,y,x-4,y+7],c,w)}
 function arrow(x,y,c){
  poly(c,x-17,y-3,x+5,y-3,x+5,y-9,x+17,y,x+5,y+9,x+5,y+3,x-17,y+3);
 }
 function floorTile(b){
  const [x,y,w,h]=b;
  rect(x,y,w,h,'#222e36');
  rect(x,y,w,4,'#121e25');
  rect(x,y+5,w,4,'#41525e');
  rect(x,y+11,w,1,'#162129');
  for(let i=x+34;i<x+w-4;i+=70)rect(i,y+5,2,4,'#19252c');
  for(let i=x+14;i<x+w-8;i+=140){
    rect(i,y+21,4,4,'#3d4d57');rect(i+1,y+22,2,2,'#111e26');
  }
  if(x>0){rect(x,y+4,2,h-4,'#14232a');rect(x+2,y+7,2,h-7,'#465661')}
  if(x+w<W){rect(x+w-4,y+4,4,h-4,'#15232c')}
  if(y+h<H-2){rect(x,y+h-4,w,4,'#152129')}
  if(h>38){
    if(x>0)stripes(x+8,y+15,min(w*.25,37),7,'#4c5f69',9,3);
    if(x+w<W)stripes(x+w-42,y+15,33,7,'#4c5f69',9,3);
  }
 }
 function plate(a,i,on,t){
  let [x,y,w]=a,c=circuits[i];
  const k=on?2:7;
  rect(x-w/2-5,y-2,w+10,9,dark);
  rect(x-w/2,y-k,w,k+5,on?bright[i]:c);
  rect(x-w/2,y-k,w,2,on?ice:bright[i]);
  for(let d of [-1,1]){
    let u=x+d*(w/2+5);rect(u-3,y-7,6,10,dark);
    rect(u-2,y-9,4,4,on?bright[i]:'#7a8787');
  }
  const cy=y-74;
  box(x-14,cy-14,28,28,on?c:ice,7);g.strokeStyle=c;g.lineWidth=2;g.stroke();
  word(String.fromCharCode(65+i),x,cy+.5,17,on?ice:c,'center',800,true);
  if(!on){let dy=sin(t*3)*2;path([x-5,cy+21+dy,x,cy+26+dy,x+5,cy+21+dy],c,2.4)}
 }
 function gate([x,y,need],j,game,t,open){
  let anchor=y>360?y-198:y-130;
  anchor=Math.max(anchor,34);
  let c=need===3?'#374854':need===1?circuits[0]:circuits[1],len=(y-anchor-12)*(1-open);
  // An unbroken thin rail continues up to the ceiling even when the shutter retracts.
  const y0=x<557?100:0;
  if(anchor>y0){rect(x-3,y0,6,anchor-y0,'#bac4c0');rect(x-1,y0,2,anchor-y0,'#95a7a6')}
  rect(x-1,anchor,2,y-anchor,'#25353920');
  rect(x-18,y-3,36,7,dark);rect(x-10,y-3,20,4,open>.9?bright[0]:c);
  if(len>1){
    rect(x-12,anchor+11,24,len,c);
    stripes(x-9,anchor+12,18,len-2,'#ffffff49',17,7);
    rect(x-12,anchor+12,3,len,'#18283166');
    box(x-15,anchor+8+len,30,8,dark,2);
  }
  box(x-24,anchor-17,48,34,dark,5);
  let n=need===3?2:1;
  for(let i=0;i<2;i++)if(need&(1<<i)){
    let u=x+(n===1?0:(i?11:-11)),on=game.held&(1<<i);
    word(String.fromCharCode(65+i),u,anchor-1,16,on?bright[i]:'#f6f4e8','center',800,true);
    rect(u-6,anchor+10,12,3,on?bright[i]:'#69757a');
  }
 }
 function gem(x,y,t,mini=false){
  const q=mini?.61:1;
  g.save();g.translate(x,y+sin(3*t)*(mini?1:4));g.scale(q,q);
  poly('#765219',0,-21,15,0,0,21,-15,0);poly('#ffbb32',0,-17,12,0,0,17,-12,0);
  poly('#ffdf81',0,-17,0,0,-12,0);poly('#eb8018',0,17,0,0,12,0);
  poly('#fffce7',0,-7,5,0,0,7,-5,0);
  if(!mini){plus(22,-12+5*sin(t*2),'#e3a211',4);plus(-18,12+5*cos(t*2),'#c48919',3)}
  g.restore();
 }
 function exit(m,ready,t){
  let [x,y]=m.end;
  const ac=ready?orange:'#f9be47';
  rect(x-34,y-86,68,86,'#bcc6c0');rect(x-30,y-91,60,91,dark);
  rect(x-24,y-84,48,84,'#394851');rect(x-21,y-82,42,82,'#1c2e33');
  rect(x-20,y-83,40,3,ac);rect(x-32,y-4,64,4,ac);
  if(ready){
    for(let j=-1;j<=1;j++){
      let u=x+6*sin(t*3)*.5+j*10;
      g.globalAlpha=.65+.32*cos(t*4-j*1.7);chevron(u,y-40,'#ff934a',4);g.globalAlpha=1;
    }
  }else gem(x,y-40,t,true);
  word('出口',x,y-110,15,dark);
  for(let v of [-1,1])rect(x+v*27-1,y-72,2,17,'#7d8e93');
 }
 function person(p,id,step,t,moving,ghost=false,solidHead=true){
  const isPast=id>=0,c=isPast?echo[id]:orange;
  const walk=p.ground&&moving&&abs(p.vx)>10;
  g.save();g.translate(round(p.x),round(p.y));
  g.scale(p.face,1);
  if(ghost)g.globalAlpha=.23;
  const k=walk?floor(step/5)%4:0;
  const bob=walk?k%2:!p.ground?-1:sin(t*3)>.4?1:0;
  const a=walk?[0,3,1,-3][k]:p.ground?0:-2;
  // Boots, short overalls and a flip-up visor. The flat top is the collider.
  box(-12+a,-8,10,8,ink,1);box(3-a,-8-(p.ground?0:3),10,8,ink,1);
  g.translate(0,bob);
  box(-11,-19,22,14,dark,3);rect(-9,-17,18,10,c);
  box(-15,-19,7,11,dark,2);box(-14,-18,5,7,isPast?pastel[id]:'#9f3a1d',1);
  box(-16,-17-a,8,10,dark,2);rect(-15,-16-a,6,6,c);
  box(8,-17+a,7,9,dark,2);rect(9,-16+a,5,6,c);
  box(-16,-38,32,24,dark,5);
  box(-14,-36,28,20,c,3);rect(-11,-35,17,2,isPast?'#b8faee':'#ffb979');
  box(-8,-31,25,13,dark,3);rect(-15,-29,3,7,isPast?pastel[id]:'#b5391d');
  const blink=sin(t*2.15+id)>.994&&p.ground;
  for(let d of [1,10])rect(d,-27+(blink?3:0),3,blink?1:6,ice);
  rect(-7,-14,14,2,isPast?pastel[id]:'#fad378');
  if(isPast&&solidHead){rect(-17,-40,34,3,echo[id]);rect(-14,-39,28,1,ice)}
  g.restore();
 }
 function tag(x,y,label,bg,fg=ice){
  let width=label.length>2?label.length*13+15:34;
  x=max(width/2+3,min(W-width/2-3,x));y=max(y,14);
  box(x-width/2,y-10,width,21,bg,4);
  poly(bg,x-4,y+10,x+4,y+10,x,y+15);
  word(label,x,y+.5,12,fg);
 }
