// Legs and reflections use foot coordinates, in pixels, at 60 ticks per second.
const Mirror=(()=>{
 const rooms=typeof module==='undefined'?Rooms:require('./rooms');
 const W=1120,H=600,R=12,BODY=38,PAD=28,EPS=.001;
 const {abs,max,min,sign}=Math;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const overlaps=(x,y,[l,t,w,h])=>x+R>l+EPS&&x-R<l+w-EPS&&y>t+EPS&&y-BODY<t+h-EPS;
 const solid=(a)=>!a[4];
 const pose=p=>({...p});
 // Each star can kindle another carrier. A reflection passes on its light
 // through the same support contact that carries a rider.
 function starsAt(m,p){
   let mask=0;
   if(m.stars)m.stars.forEach(([x,y],i)=>{
     if(abs(p.x-x)<=24&&abs(p.y-BODY/2-y)<=27)mask|=1<<i
   });
   return mask
 }
 function imageOf(m,a,id=-1){
   const {x,y}=a,top=H-y;
   const hidden=m.walls.some(b=>solid(b)&&x>=b[0]&&x<=b[0]+b[2]&&max(top,y)>b[1]+EPS&&min(top,y)<b[1]+b[3]-EPS);
   return {id,x,y:top,lit:!hidden&&top>=0&&top<=H};
 }
 class Stage{
   constructor(i,send=()=>{}){
     this.i=i;this.m=rooms[i];this.send=send;
     this.cap=18*60;this.elapsed=0;this.falls=0;
     this.required=(1<<(this.m.stars?.length||0))-1;this.fresh()
   }
   fresh(){
     const [x,y]=this.m.start;
     this.p={x,y,vx:0,vy:0,face:this.m.face??1,ground:true,ride:-1,light:0};
     this.atDoor=false;
     this.coyote=6;this.buffer=0;this.recording=false;this.tapes=[];this.cache=[];
     this.armed=false;this.tick=0;this.anchor=null;this.win=false;this.active=false;
     this.refresh()
   }
   refresh(){
     this.ghosts=this.tapes.map(a=>a[min(a.length-1,this.tick)]);
     this.pads=this.ghosts.map((a,i)=>imageOf(this.m,a,i));
     this.preview=imageOf(this.m,this.p)
   }
   rewind(){
     this.p=pose(this.anchor.p);this.coyote=this.anchor.coyote;this.buffer=0;
     this.atDoor=false;
     this.recording=false;this.tick=0;this.cache=[];this.armed=true;
     this.refresh()
   }
   record(auto=false){
     if(this.win)return;
     if(this.recording){
       // Keep every consumer (physics, time preview and HUD) on playback time.
       // A backwards take has to encounter its stars in the new order too.
       const tape=this.m.reverse?this.cache.reverse():this.cache;
       if(this.required){
         let light=this.anchor.p.light;
         for(let k=0;k<tape.length;k++){
           const a=tape[k],ferry=this.tapes[a.ride];
           light|=starsAt(this.m,a);
           if(ferry){
             const f=ferry[min(ferry.length-1,k)];
             if(abs(a.x-f.x)<=PAD/2+R-1&&abs(a.y+f.y-H)<EPS&&imageOf(this.m,f).lit)light|=f.light
           }
           a.light=light
         }
       }
       this.tapes.push(tape);this.rewind();
       this.send('seal',auto);
       return
     }
     if(this.tapes.length>=this.m.slots)return this.send('deny','轨道已满，按 Z 撤销最后一段');
     if(this.anchor)this.rewind();
     else this.anchor={p:pose(this.p),coyote:this.coyote};
     this.armed=false;this.active=true;
     this.recording=true;this.cache=[pose(this.p)];
     this.send('start')
   }
   reset(why='replay'){
     if(this.win)return;
     if(why==='fall')this.falls++;
     if(why==='all'||!this.anchor){this.fresh();this.elapsed=0}
     else{
       if(why==='undo'&&!this.recording)this.tapes.pop();
       this.rewind();
       if(!this.tapes.length){this.anchor=null;this.armed=false}
     }
     this.send('reset',why)
   }
   step(dir=0,jump=false){
     if(this.win||this.armed&&!dir&&!jump)return;
     if(dir||jump){this.armed=false;this.active=true}
     if(!this.active)return;
     this.elapsed++;
     const {p,m}=this,prev=this.pads,was=p.ground,from=p.y;
     if(this.anchor)this.tick++;
     if(this.tapes.length)this.refresh();
     if(jump)this.buffer=8;
     if(p.ground)this.coyote=6;
     const lift=this.coyote>0&&this.buffer>0;
     if(lift){p.vy=-11;p.ride=-1;this.buffer=this.coyote=0;this.send('jump',p)}
     if(this.buffer)this.buffer--;
     if(this.coyote)this.coyote--;
     if(dir)p.face=dir;
     p.vx=4*dir;
     let dx=p.vx;
     let ride=this.pads[p.ride];
     // Walking on a bridge with a reflection at the same height should not double speed.
     const supported=ride&&m.walls.some(([x,y,w])=>abs(y-p.y)<EPS&&p.x+R>x&&p.x-R<x+w);
     if(supported&&dir)ride=null;
     if(ride?.lit){
       dx+=ride.x-prev[p.ride].x;
       if(!dir&&(dx||!supported))dx+=clamp(prev[p.ride].x-p.x,-1.8,1.8)
     }else ride=null;
     for(const [x,y,w,h,mat] of m.walls){
       if(mat==='ledge'||from<=y+EPS||from-BODY>=y+h-EPS)continue;
       if(dx>0&&p.x+R<=x+EPS)dx=min(dx,x-R-p.x);
       if(dx<0&&p.x-R>=x+w-EPS)dx=max(dx,x+w+R-p.x)
     }
     p.x=clamp(p.x+dx,R,W-R);
     p.vy=min(p.vy+.55,13.5);
     const carried=ride&&abs(ride.x-p.x)<=PAD/2+R-1;
     let dy=carried?ride.y-from:p.vy,floor=false,head=false;
     for(const [x,y,w,h,mat] of m.walls){
       if(p.x+R<=x+EPS||p.x-R>=x+w-EPS)continue;
       if(dy>=0&&from<=y+EPS&&from+dy>=y-EPS){dy=y-from;floor=true}
       if(mat!=='ledge'&&dy<0&&from-BODY>=y+h-EPS&&from+dy-BODY<=y+h+EPS){dy=y+h+BODY-from;head=true}
     }
     p.ride=-1;
     if(!head&&!lift){
       // Passing another projection does not steal a rider from the current one.
       for(const pad of this.pads){
         if(!pad.lit||abs(p.x-pad.x)>PAD/2+R-1)continue;
         if(carried&&ride!==pad)continue;
         if(pad!==ride&&(p.vy<0||from>prev[pad.id].y+(was?2:7)))continue;
         if(from+dy<pad.y-.02)continue;
         if(pad.y<BODY||m.walls.some(w=>w[4]!=='ledge'&&overlaps(p.x,pad.y,w)))continue;
         dy=pad.y-from;p.ride=pad.id;floor=false
       }
     }
     p.y+=dy;p.ground=floor||p.ride>=0;
     if(p.y<BODY){p.y=BODY;p.ride=-1;p.ground=false;head=true}
     if(p.ground||head)p.vy=0;
     if(p.ground&&!was)this.send(p.ride<0?'land':'board',p);
     if(p.y>H+28){this.reset('fall');return}
     this.preview=imageOf(m,p);
     if(this.required){
       const before=p.light;
       p.light|=starsAt(m,p);
       if(p.ride>=0)p.light|=this.ghosts[p.ride].light;
       if(p.light!==before)this.send('star',p);
     }
     if(this.recording){
       this.cache.push(pose(p));
       if(this.cache.length>this.cap){this.record(true);return}
     }
     const here=abs(p.x-m.end[0])<22&&abs(p.y-m.end[1])<38;
     if(here&&p.light===this.required){
       this.win=true;this.send('win')
     }else if(here&&!this.atDoor)this.send('locked');
     this.atDoor=here
   }
 }
 return {Stage,imageOf,overlaps,rooms,W,H,R,BODY,PAD,clamp,starsAt};
})();
if(typeof module!=='undefined')module.exports=Mirror;
