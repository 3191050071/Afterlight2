const Paint=(()=>{
 const {W,H,imageOf}=Mirror;
 const g=document.getElementById('world').getContext('2d',{alpha:false});
 g.scale(2,2);
 function art(g){
   /*COMPONENTS*/
   return {person,rect,box,path,circ,word,chevron,tag,ink,ice,orange,teal}
 }
 const {person,rect,box,path,circ,word,chevron,tag,ink,ice,orange,teal}=art(g);
 const {sin,cos,min,abs,round,floor}=Math;
 const hues=['#12bda1','#ac8bff','#ff8772'];
 const chips=['#086f62','#573797','#b44b34'];
 function background(s,t){
   Sky.draw(g,s.i,t,s.p.x);
   // Keep the water ruler off bridges that straddle the waterline.
   g.save();g.beginPath();g.rect(0,0,W,H);
   for(const [x,y,w,h,kind] of s.m.walls){
     if(kind==='glass'&&w>h&&y<=H/2&&y+h>=H/2)g.rect(x,0,w,H)
   }
   g.clip('evenodd');
   rect(0,299,W,1.6,'#f4ffebac');
   for(let x=0;x<W;x+=16){
     const long=x%80===0;
     rect(x,301,long?2:1,long?9:4,'#fffcec75');
     if(long)rect(x,294,2,5,'#2f435880')
   }
   for(let x of [0,W-33]){
     rect(x,290,33,20,'#142532c7');
     path([x+7,300,x+25,300],ice,1.5);
     path([x+12,297,x+16,293,x+20,297],ice,1.4);
     path([x+12,303,x+16,307,x+20,303],ice,1.4);
   }
   g.restore();
 }
 // A four-point flame for each source, its carriers and the matching door socket.
 const sparks=['#ffca51','#ff8eae'];
 function spark(x,y,i,r,lit=true){
   x=round(x);y=round(y);
   const c=sparks[i];
   for(let v=-r;v<=r;v++){
     const w=round((r-1)*(1-abs(v)/r)**2);
     rect(x-w-1,y+v,2*w+3,1,'#53324c');
     if(abs(v)<r)rect(x-w,y+v,2*w+1,1,lit?c:'#ecc8a0');
     if(w>=2)rect(x-w+2,y+v,2*w-3,1,lit?'#fffbe0':'#34435e');
   }
 }
 function beacon(s,t,list,preview){
   const active=list.reduce((m,a)=>m|a.light,preview?0:s.p.light);
   s.m.stars.forEach(([x,y],i)=>{
     const taken=active&(1<<i),v=y+round(2*sin(t*2+i));
     if(taken){g.globalAlpha=.38;spark(x,y,i,6,false);g.globalAlpha=1;return}
     const halo=g.createRadialGradient(x,v,1,x,v,27);
     halo.addColorStop(0,sparks[i]+'be');halo.addColorStop(1,sparks[i]+'00');
     rect(x-27,v-27,54,54,halo);
     for(let j=0;j<4;j++){
       const a=j*1.57+.2*t;
       const d=16+round(sin(3*t+j)*2);
       rect(x+round(d*cos(a)),v+round(d*sin(a)),2,2,ice);
     }
     spark(x,v,i,12);
   })
 }
 function carry(a,t,flip=false){
   if(!a.light)return;
   const y=flip?H-a.y+20:a.y-20;
   for(let i=0;i<2;i++)if(a.light&(1<<i)){
     const side=a.light===3?(i===0?-1:1):a.x<34?1:a.x>W-34?-1:-a.face;
     spark(a.x+side*23,y+2*sin(t*3+i),i,6)
   }
 }
 function door(s,t){
   const [x,y]=s.m.end;
   const open=s.p.light===s.required;
   const a=s.win?'#55ffd1':open?'#ffb654':'#a1b3be';
   if(s.required)s.m.stars.forEach((_,i)=>{
     spark(x+(s.required===1?0:i?9:-9),y-49,i,7,s.p.light&(1<<i))
   });
   for(let j=-1;j<=1;j++){
     g.globalAlpha=open?.62+.38*cos(t*3-j*1.5):.56;
     chevron(x+j*10+(open?sin(t*3)*2:0),y-25,a,3.5)
   }
   g.globalAlpha=1;
   rect(x-23,y-4,46,3,a);
 }
 function trace(s,tape,n,c,preview=false){
   const pts=[];
   for(let j=0;j<tape.length;j+=3){
     let a=tape[j];
     if(pts.length>1&&a.x===pts.at(-2)&&a.y-18===pts.at(-1))continue;
     pts.push(a.x,a.y-18)
   }
   if(pts.length>=4){
     path(pts,'#18364744',3.4,[3,6]);path(pts,c,1.6,[3,6])
   }
   if(!preview&&s.tick<tape.length-1){
     let p=tape.at(-1);
     circ(p.x,p.y-18,7,ink);circ(p.x,p.y-18,4,hues[n])
   }
 }
 // Composite the whole sprite before fading it so overlapping parts stay translucent.
 const water=document.createElement('canvas');
 water.width=88;water.height=80;
 const w=water.getContext('2d'),mirrorArt=art(w);
 w.scale(2,-2);w.translate(22,-40);
 // The shared walk cycle expects pixels per second, the simulation stores pixels per tick.
 const spritePose=(p,x=p.x,y=p.y)=>({...p,x,y,vx:p.vx*60});
 const tint=['#8cefff','#72edff','#acc4ff','#ffb3d6'];
 // Vertical distances from the soles. Keep feet fixed and eyes legible.
 const bands=[[0,8,0,1],[8,13,0,.88],[13,15,2,.67],[15,22,0,.85],
              [22,29,0,.87],[29,31,2,.55],[31,35,1,.8],[35,38,2,.61],[38,40,3,.48]];
 function reflection(p,id,frame,t,alpha){
   const x=round(p.x),y=H-round(p.y),c=tint[id+1],phase=t*3.6+id*1.8;
   w.clearRect(-22,0,44,40);
   mirrorArt.person(spritePose(p,0,40),id,frame,t,true,false,false);
   w.save();
   w.globalCompositeOperation='source-atop';
   mirrorArt.rect(-22,0,44,40,'#286bb050');
   mirrorArt.rect(-22,0,44,32,c+'4a');
   mirrorArt.rect(-22,25,44,1,'#edffffb8');
   mirrorArt.rect(-22,9,44,1,'#edffffc0');
   w.restore();
   g.save();
   for(const [a,b,sway,factor] of bands){
     const dx=round(sin(phase+a*.32)*sway);
     g.globalAlpha=alpha*factor;
     g.drawImage(water,0,a*2,88,(b-a)*2,x-22+dx,y+a,44,b-a);
   }
   for(let j=0;j<3;j++){
     const side=j===1?1:-1,offset=round(sin(phase+j*2)*3);
     const u=x+side*(14+offset),v=y+[14,30,36][j];
     g.globalAlpha=alpha*.88;
     rect(u-5,v,10,1,'#e2ffff');
     rect(u+side*8-1,v,2,1,c);
   }
   g.restore()
 }
 function robot(p,id,frame,t,alpha){
   g.save();
   g.globalAlpha=alpha;
   person(spritePose(p),id,frame,t,true,false,false);
   g.restore()
 }
 function draw(s,t,fx,view){
   background(s,t);
   const at=view??s.tick;
   const list=view==null?s.ghosts:s.tapes.map(t=>t[min(at,t.length-1)]);
   const images=view==null?s.pads:list.map((p,i)=>imageOf(s.m,p,i));
   const frame=i=>min(at,s.tapes[i].length-1);
   if(view!==null)for(let i=0;i<s.tapes.length;i++)trace(s,s.tapes[i],i,hues[i]+'ac');
   if(s.recording)trace(s,s.cache,-1,'#ff824b9a',true);
   Station.draw(g,s,t);
   door(s,t);
   if(s.required)beacon(s,t,list,view!==null);
   // A pale reflection previews a take. Only a saved echo can support you.
   if((s.recording||!s.tapes.length)&&s.active&&s.preview.lit)
     reflection(s.p,-1,floor(t*60),t,s.recording?.44:.29);
   for(let i=0;i<list.length;i++){
     if(images[i].lit){
       reflection(list[i],i,frame(i),t,s.p.ride===i?1:.92);
       carry(list[i],t,true);
     }
   }
   const origin=s.anchor?.p;
   if(origin){
     for(let a of [-1,1])path([origin.x+20*a,origin.y-11,origin.x+20*a,origin.y,origin.x+11*a,origin.y],teal,2.2)
   }
   for(let i=0;i<list.length;i++){
     const a=list[i];
     if(view===null&&abs(s.p.x-a.x)<10&&abs(s.p.y-a.y)<21)continue;
     robot(a,i,frame(i),t,.96);
     carry(a,t);
     if(list.length>1){
       box(a.x-9,a.y-62,18,17,chips[i],4);
       word(''+(i+1),a.x,a.y-53,13,ice,'center',900,true)
     }
   }
   let p=s.p;
   if(p.ground&&p.ride<0)rect(p.x-14,p.y-2,28,3,'#10152570');
   robot(p,-1,floor(t*60),t,view===null?1:.32);
   if(view===null)carry(p,t);
   if(s.recording){
     circ(p.x,p.y-49,6,ice);circ(p.x,p.y-49,3.6+sin(t*6)*.5,'#ff5524')
   }else if(s.armed&&view===null){
     let q=sin(t*3)*2;path([p.x-6,p.y-56+q,p.x,p.y-51+q,p.x+6,p.y-56+q],ink,5);
     path([p.x-6,p.y-56+q,p.x,p.y-51+q,p.x+6,p.y-56+q],orange,3)
   }
   if(!s.active&&s.i===0)tag(p.x,p.y-65+2*sin(t*3),'回车 / F 开始录制',ink);
   for(const v of fx){
     g.globalAlpha=min(1,v.life*4);rect(v.x,v.y,3,3,v.c)
   }
   g.globalAlpha=1;
 }
 return {draw}
})();
