const Lab=(()=>{
const rooms=typeof module!=='undefined'?require('./rooms.js'):Rooms;
const lenses=typeof module!=='undefined'?require('./optics.js'):Optics;
const W=1120,H=500,R=13,HEIGHT=38,CAP=480,dt=1/60;
const {abs,min,max,sign,round,sqrt}=Math;
const clamp=(n,lo,hi)=>min(hi,max(lo,n));
const pose=p=>({x:p.x,y:p.y,face:p.face,vx:p.vx,vy:p.vy,ground:p.ground});
const overlap=(x,y,r,h,block)=>x+r>block[0]&&x-r<block[0]+block[2]&&y>block[1]&&y-h<block[1]+block[3];
const hole=([x,top,bottom,y,h])=>[x-22,y-h/2,44,h];
const EPS=.0001;
function panels(m,open){
 const list=[];
 (m.seams||[]).forEach(([x,t,b,y,h],i)=>{
   if(open===i){
     if(y-h/2>t+EPS)list.push([x-22,t,44,y-h/2-t,i]);
     if(y+h/2<b-EPS)list.push([x-22,y+h/2,44,b-y-h/2,i]);
   }else list.push([x-22,t,44,b-t,i]);
 });
 return list;
}
function cargo(m){
 if(!m.box)return null;
 const [x,y]=m.crate||[m.spring[0],m.spring[1]-24];
 return {x,y,vx:0,vy:0,a:m.box==='lift'?414:m.box==='arc'?468:480,free:false,
   ground:true,onBelt:false,wait:m.box==='arc'?80:10,cooldown:0};
}
const copy=o=>JSON.parse(JSON.stringify(o));
// Slab test over the swept path of the ball, including objects between ticks.
function trace(x,y,dx,dy,rects,range,r=3){
 let out=null;
 for(const [l,t,w,h,id] of rects){
   let start=0,stop=range;
   for(const [px,u,a,b] of [[x,dx,l-r,l+w+r],[y,dy,t-r,t+h+r]]){
     if(abs(u)<1e-8){if(px<a||px>b)stop=-1;continue}
     const lo=(a-px)/u,hi=(b-px)/u;
     start=max(start,min(lo,hi));stop=min(stop,max(lo,hi))
   }
   if(start<=stop&&start<=range){
     out={x:x+dx*start,y:y+dy*start,id,dist:start};
     range=start;
   }
 }
 return out;
}
class Stage{
 constructor(i,send=()=>{},rank=0){
   this.i=i;this.m=rooms[i];this.send=send;this.rank=rank;
   this.got=false;this.restarts=0;this.elapsed=0;this.fresh()
 }
 get cap(){return CAP+120*this.rank}
 get hold(){return 360+120*this.rank}
 get lit(){return this.lights.some(a=>a.lit)}
 get peak(){return !!(this.m.spring&&!this.b.free&&!this.b.wait&&abs(this.b.vy)<=(this.m.dock?88:100)&&abs(this.b.y-(this.m.dock?.[1]||152))<17)}
 get spot(){
   let b=this.b;
   if(!this.m.freight||!b||!b.free||b.y+24>this.m.pad[1])return null;
   let t=(sqrt(max(0,b.vy*b.vy+2*b.a*(this.m.pad[1]-24-b.y)))-b.vy)/b.a;
   return {x:b.x+b.vx*t,t,ok:abs(b.x+b.vx*t-this.m.pad[0])<=this.m.pad[2]/2}
 }
 fresh(){
   this.p={x:this.m.start[0],y:this.m.start[1],face:1,vx:0,vy:0,ground:true,ride:''};
   this.world=0;this.active=false;this.win=false;this.open=-1;
   this.seams=copy(this.m.seams||[]);this.b=cargo(this.m);this.balls=[];
   this.coyote=6;this.buffer=0;this.ignore=0;this.stamp=0;
   this.anchor=null;this.recording=false;this.tape=null;this.ghost=null;this.tick=0;this.cache=[];
   this.lens=this.m.lampStart??this.m.rail?.[0]??0;
   this.echoPush=0;this.pushing=false;
   this.refresh()
 }
 refresh(){
   this.gate=this.signal();this.lights=lenses.calculate(this)
 }
 snapshot(){
   const {p,b,open,seams,balls,world,coyote,ignore,stamp}=this;
   return copy({p,b,open,seams,balls,world,coyote,ignore,stamp,lens:this.lens})
 }
 restore(){
   Object.assign(this,copy(this.anchor));this.active=true;this.tick=0;this.buffer=0;
   this.echoPush=0;this.pushing=false;
   this.ghost=this.tape?.[0]||null;this.recording=false;this.cache=[];this.refresh()
 }
 reset(why='reset'){
   if(this.win)return;
   if(why==='fall')this.restarts++;
   if(why==='clear'||!this.anchor)this.fresh();
   else{
     if(why==='undo')this.tape=null;
     this.restore();
     if(!this.tape)this.anchor=null;
   }
   this.send('reset',why)
 }
 record(auto=false){
   if(this.ghost)return this.send('deny','回声还在。可按 Z 撤销，或按 Q 重播');
   if(!this.recording){
     this.tape=null;this.tick=0;this.anchor=this.snapshot();this.recording=true;
     this.cache=[pose(this.p)];this.send('start',this.p);
   }else{
     this.tape=this.cache.slice();
     if(this.tape.length===1)this.tape.push(pose(this.p));
     this.restore();this.send('echo',auto)
   }
 }
 signal(){
   const m=this.m,b=this.b;
   if(m.dock)return b.free&&abs(b.y-m.dock[1])<14&&abs(b.vy)<5;
   if(!m.pad)return true;
   const [x,y,w]=m.pad;
   if(m.freight)return abs(b.x-x)<w/2&&abs(b.y+24-y)<2&&b.ground;
   return [this.p,this.ghost].some(a=>a&&a.ground&&abs(a.y-y)<2&&abs(a.x-x)<=w/2+9);
 }
 get touching(){
   const p=this.p,b=this.b;
   return !!(b&&!this.m.glass&&(p.ride==='box'||(abs(p.x-b.x)<=R+27&&p.y>=b.y-27&&p.y-HEIGHT<=b.y+27)))
 }
 blockers(){
   const a=[...this.m.walls,...panels(this,this.open)];
   if(this.m.gate&&!this.signal()){
     const [x,y]=this.m.gate;
     a.push([x-12,0,24,y]);
   }
   return a
 }
 targets(){
   const list=this.blockers();
   if(this.m.rail)list.push([this.lens-17,this.m.rail[2]-32,34,32,'base']);
   if(this.b)list.push([this.b.x-24,this.b.y-24,48,48,'cargo']);
   return list
 }
 used(i){
   if(i<0)return false;
   const h=hole(this.seams[i]),p=this.p,b=this.b;
   return overlap(p.x,p.y,R,HEIGHT,h)||!!(b&&overlap(b.x,b.y+24,24,48,h));
 }
 ray(aim){
   const x=this.p.x,y=this.p.y-20;
   let u=aim?aim[0]-x:this.p.face,v=aim?aim[1]-y:0;
   // A pointer over the painted side of a wall specifies the desired height
   // on its near face. The ball still travels from the player and can be blocked.
   if(aim&&this.m.faceAim){
     for(const [cx,top,bottom] of this.seams){
       if(abs(aim[0]-cx)>22||aim[1]<top||aim[1]>bottom||abs(cx-x)<=25)continue;
       u=cx-x-sign(cx-x)*25;
       v=clamp(aim[1],top+4,bottom-4)-y;
       break
     }
   }
   let len=Math.hypot(u,v);
   return {x,y,dx:len?u/len:this.p.face,dy:len?v/len:0};
 }
 preview(aim){
   const {x,y,dx,dy}=this.ray(aim);
   return trace(x,y,dx,dy,this.targets(),1320)||{x:x+dx*1320,y:y+dy*1320,id:'air'}
 }
 act(key,aim){
   if(this.win)return;
   this.active=true;
   if(key==='record')return this.record();
   if(key!=='phase'&&key!=='gravity')return;
   if(key==='gravity'&&!aim&&this.touching)return this.toggle();
   const r=this.ray(aim);
   if(abs(r.dx)>.01)this.p.face=sign(r.dx);
   this.balls.push({...r,speed:key==='phase'?806:1060,type:key});
   this.send('fire',key)
 }
 toggle(){
   let b=this.b;
   // A catching field at the marked apex damps just the vertical component.
   if(this.peak&&(this.m.dock||this.beamAligned())){
      b.vy=0;b.y=this.m.dock?.[1]||152;
   }
   b.free=!b.free;
   if(b.free){b.onBelt=false;b.ground=false}
   this.send(b.free?'grav':'drop',b)
 }
 beamAligned(){
   if(this.open<0||this.open!==this.m.optical)return false;
   const [,,,y,h]=this.seams[this.open];return abs(154-y)<=h/2-2
 }
 impact(ball,hit){
   this.send('spark',{...hit,type:ball.type});
   if(ball.type==='gravity'&&hit.id==='cargo')return this.toggle();
   if(ball.type==='phase'&&Number.isInteger(hit.id)){
     if(this.used(this.open))return this.send('deny','旧通道还被占着，先让开一点');
     const w=this.seams[hit.id];
     const y=clamp(hit.y,w[1]+w[4]/2,w[2]-w[4]/2);
     w[3]=y;this.open=hit.id;this.send('phase',w);return;
   }
   if(hit.id==='cargo'&&ball.type==='phase')this.send('deny','箱子挡住了相位球');
   else if(hit.id!==undefined&&ball.type==='gravity')this.send('deny','重力弹被墙挡住了');
   else if(ball.type==='phase')this.send('deny','这里不是蓝色薄墙')
 }
 moveBalls(){
   const keep=[];
   for(const b of this.balls){
     const hit=trace(b.x,b.y,b.dx,b.dy,this.targets(),b.speed*dt);
     if(hit){this.impact(b,hit);continue}
     b.x+=b.dx*b.speed*dt;b.y+=b.dy*b.speed*dt;
     if(b.x>0&&b.x<W&&b.y>0&&b.y<H)keep.push(b);
     else this.send('miss',b.type)
   }
   this.balls=keep;
 }
 platformList(){
   let a=[];
   if(this.ghost)a.push({id:'echo',x:this.ghost.x,y:this.ghost.y-HEIGHT,w:38});
   if(this.b&&!this.m.glass)a.push({id:'box',x:this.b.x,y:this.b.y-24,w:48});
   if(this.m.rail)a.push({id:'lamp',x:this.lens,y:this.m.rail[2]-32,w:34});
   return a.concat(this.lights.filter(k=>k.lit))
 }
 moveBox(){
   const b=this.b,m=this.m;
   if(!b)return;
   if(m.spring&&b.wait>0){
     if(!b.free&&!--b.wait){
       b.vx=m.spring[2];b.vy=m.spring[3];b.ground=false;this.send('launch',b)
     }else return;
   }
   let walls=this.blockers();
   const belt=m.belt;
   const onBase=!!(belt&&b.x>=belt[0]&&b.x<=belt[1]&&abs(b.y+24-belt[2])<.2);
   b.onBelt=onBase&&!b.free;
   if(b.onBelt)b.vx=belt[3];
   else if(!b.free&&b.ground&&!m.spring)b.vx=0;
   if(!b.free)b.vy+=b.a*dt;
   let dx=b.vx*dt;
   for(const [x,y,w,h] of walls){
     if(b.y+24<=y+EPS||b.y-24>=y+h-EPS)continue;
     if(dx>0&&b.x+24<=x+EPS)dx=min(dx,x-b.x-24);
     if(dx<0&&b.x-24>=x+w-EPS)dx=max(dx,x+w-b.x+24)
   }
   if(abs(dx-b.vx*dt)>EPS)b.vx=0;
   b.x+=dx;
   let dy=b.vy*dt,land=false;
   if(m.box==='lift'&&dy<0&&b.y+dy<85){dy=85-b.y;b.vy=0}
   for(const [x,y,w,h] of walls){
     if(b.x+24<=x+EPS||b.x-24>=x+w-EPS)continue;
     if(dy>=0&&b.y+24<=y+EPS&&b.y+24+dy>=y-EPS){dy=y-b.y-24;land=true}
     if(dy<0&&b.y-24>=y+h-EPS&&b.y-24+dy<y+h){dy=y+h+24-b.y;b.vy=0}
   }
   b.y+=dy;b.ground=land&&!b.free;
   if(land){
     b.vy=0;
     if(m.box==='lift'&&!b.free)b.wait=16;
     if(belt&&!b.onBelt&&b.y+24>belt[2]+2)b.vx=0;
   }
   if(m.box==='arc'&&b.x>927){b.x=927;b.vx=0}
   if(b.y>H+54||b.y<-26||b.x>W+28||b.x<-28||
      (m.box==='arc'&&b.ground&&b.x>m.start[0]+120&&++b.cooldown>65)){
     this.b=cargo(m);this.stamp++;this.send('return')
   }
 }
 // Replay the displacement of the actor, never a saved lamp position.
 // A moved lamp stays where it is until someone actually reaches it.
 pushLamp(actor,dx){
   const [lo,hi,y]=this.m.rail;
   if(!dx||actor.y<=y-32+EPS||actor.y-HEIGHT>=y+EPS)return dx;
   const gap=(this.lens-actor.x)*sign(dx)-R-17;
   if(gap<-.01||gap>=abs(dx))return dx;
   const old=this.lens;
   this.lens=clamp(old+sign(dx)*min(abs(dx)-gap,this.m.pushRate??1.95),lo,hi);
   return sign(dx)*gap+this.lens-old;
 }
 push(dx,walls){
   const b=this.b,p=this.p,m=this.m;
   if(m.rail&&dx&&p.y>m.rail[2]-32+EPS){
     const old=this.lens;
     const move=this.pushLamp(p,dx);
     this.pushing=old!==this.lens;
     if(this.pushing)this.lights=lenses.calculate(this);
     return move;
   }
   if(!m.crate||p.y<=b.y-24+EPS||p.y-HEIGHT>=b.y+24-EPS||!dx)return dx;
   const d=sign(dx),d0=(b.x-p.x)*d-R-24;
   if(d0<-.1||abs(dx)<=d0)return dx;
   // Belts do their own work. A push outside the belt is a contact displacement.
   let shift=min(abs(dx)-d0,104*dt);
   if(!b.ground||b.onBelt||b.free)shift=0;
   if(b.free&&d*b.vx<=0&&abs(b.vy)<1)b.vx=d*74;
   for(let [x,y,w,h] of walls){
     if(b.y+24<=y+EPS||b.y-24>=y+h-EPS)continue;
     const dist=d>0?x-b.x-24:b.x-24-x-w;
     if(dist>=-EPS)shift=min(shift,max(0,dist));
   }
   shift=min(shift,d>0?W-24-b.x:b.x-24);
   b.x+=shift*d;
   if(shift>.001){b.vx=shift*d/dt;this.pushing=true}
   return (d0+shift)*d;
 }
 step(dir=0,jump=false,down=false){
   if(this.win)return;
   if(dir||jump||down)this.active=true;
   this.world++;
   if(this.active)this.elapsed++;
   const p=this.p,m=this.m,prev=this.platformList(),stamp=this.stamp;
   this.echoPush=0;
   if(this.tape){
     const was=this.ghost;
     this.tick++;
     const last=this.tape.length-1;
     this.ghost=this.tick<=last+this.hold?this.tape[min(last,this.tick)]:null;
     if(m.echoLamp&&was&&this.ghost){
       const old=this.lens;
       this.pushLamp(was,this.ghost.x-was.x);
       this.echoPush=this.lens-old;
       if(this.echoPush&&p.y>m.rail[2]-32+EPS&&p.y-HEIGHT<m.rail[2]&&abs(p.x-this.lens)<R+17){
         p.x=this.lens+sign(this.echoPush)*(R+17);
       }
     }
     if(this.tick===last+this.hold+1)this.send('expired')
   }
   this.moveBalls();this.moveBox();
   this.lights=lenses.calculate(this);
   const surfaces=this.platformList();
   if(stamp!==this.stamp&&p.ride!=='echo')p.ride='';
   const walls=this.blockers().filter(w=>!(m.gate&&w[0]===m.gate[0]-12&&overlap(p.x,p.y,R,HEIGHT,w)));
   let startY=p.y,wasGround=p.ground;
   if(jump)this.buffer=8;
   if(this.ignore)this.ignore--;
   if(down&&p.ride){p.ride='';p.ground=false;this.coyote=0;this.ignore=13}
   if(p.ground)this.coyote=7;
   let jumping=this.buffer>0&&this.coyote>0;
   if(jumping){this.coyote=this.buffer=0;p.vy=-660;p.ride='';p.ground=false;this.send('jump',p)}
   if(this.coyote>0)this.coyote--;
   if(this.buffer>0)this.buffer--;
   if(dir)p.face=dir;
   p.vx=dir*268;
   let dx=p.vx*dt,ride=surfaces.find(a=>a.id===p.ride),before=prev.find(a=>a.id===p.ride);
   if(ride&&before){
     const drift=ride.x-before.x;
     dx+=drift;
     if(abs(drift)>.2&&!dir)dx+=clamp(before.x-p.x,-1.9,1.9);
   }else if(m.belt&&p.ground&&!p.ride&&p.x>=m.belt[0]&&p.x<=m.belt[1]&&abs(p.y-m.belt[2])<.01){
     dx+=m.belt[3]*dt
   }
   for(const [x,y,w,h] of walls){
     if(p.y<=y+.001||p.y-HEIGHT>=y+h-.001)continue;
     if(dx>0&&p.x+R<=x+.001)dx=min(dx,x-R-p.x);
     if(dx<0&&p.x-R>=x+w-.001)dx=max(dx,x+w+R-p.x);
   }
   this.pushing=false;dx=this.push(dx,walls);
   p.x=clamp(p.x+dx,R,W-R);
   p.vy=min(900,p.vy+1830*dt);
   let dy=p.vy*dt,solid=false,head=false;
   if(ride&&abs(ride.x-p.x)<ride.w/2+R-1)dy=ride.y-p.y;
   p.ground=false;p.ride='';
   for(const [x,y,w,h] of walls){
     if(p.x+R<=x+.001||p.x-R>=x+w-.001)continue;
     if(dy>=0&&startY<=y+.001&&startY+dy>=y-.001){dy=y-startY;solid=true}
     else if(dy<0&&startY-HEIGHT>=y+h-.001&&startY-HEIGHT+dy<y+h){dy=y+h+HEIGHT-startY;head=true}
   }
   if(!head&&!this.ignore&&!jumping)for(const s of surfaces){
     const old=prev.find(a=>a.id===s.id)||s;
     if(abs(p.x-s.x)>s.w/2+R-1)continue;
     if(ride!==s&&(p.vy<0||startY>old.y+(wasGround?2:10)))continue;
     if(startY+dy<s.y-.1||solid&&s.y>=startY+dy-.01)continue;
     if(walls.some(w=>overlap(p.x,s.y-.001,R,HEIGHT-.002,w)))continue;
     dy=s.y-startY;p.ride=s.id;solid=false;
   }
   p.y+=dy;
   if(solid||p.ride){p.vy=0;p.ground=true}
   if(head)p.vy=0;
   if(p.y<HEIGHT){p.y=HEIGHT;p.vy=max(0,p.vy);p.ride=''}
   if(p.ground&&!wasGround)this.send('land',p);
   if(p.y>H+28){this.reset('fall');return}
   const held=this.signal();
   if(held&&!this.gate&&m.gate)this.send('pad',m.pad||m.dock);
   this.gate=held;
   if(m.mote&&!this.got&&abs(p.x-m.mote[0])<25&&abs(p.y-20-m.mote[1])<35){
     this.got=true;this.rank=Math.min(3,this.rank+1);this.send('shard',m.mote)
   }
   if(this.recording){
     this.cache.push(pose(p));
     if(this.cache.length-1>=this.cap){this.record(true);return}
   }
   if(abs(p.x-m.end[0])<26&&abs(p.y-m.end[1])<49){
     this.win=true;this.send('win')
   }
 }
}
return {Stage,W,H,R,HEIGHT,CAP,panels,hole,rooms,clamp,trace}
})();
if(typeof module!=='undefined')module.exports=Lab;
