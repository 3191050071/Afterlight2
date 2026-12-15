 // This pass uses exactly the same illuminated surfaces that support the robot.
 function optics(s,t){
   if(!s.m.glass)return;
   const time=s.world/60;
   const amber='#bd6615',steel='#364b54',glint='#fffde0';
   if(s.m.rail){
     const [x0,x1,floorY]=s.m.rail,x=s.lens,top=s.lights[0].ly-24;
     path([x,floorY-31,x,top,x+32,top],dark,7);
     path([x+1,floorY-30,x+1,top+1,x+30,top+1],'#6c8182',3);
     box(x0-16,floorY-3,x1-x0+32,9,dark,2);
     rect(x0-12,floorY,x1-x0+24,2,'#e2b44c');
     box(x-17,floorY-32,34,30,dark,4);
     box(x-14,floorY-29,28,21,'#ffbe4e',2);
     const dir=s.m.lampStart===x1?-1:1;
     g.save();g.translate(x,floorY-18);g.scale(dir,1);
     for(let d of [-4,4])chevron(d,0,dark,2.2);
     if((dir<0?x-x0:x1-x)>32)for(let d=0;d<3;d++)chevron(29+d*10,0,'#b0581e',2);
     g.restore();
     for(let d of [-10,10]){
       circ(x+d,floorY-3,6,dark);circ(x+d,floorY-3,3,'#85918c');
       circ(x+d+2*cos(x/6),floorY-3+2*sin(x/6),1,ice)
     }
     if(s.echoPush)rect(x-14,floorY-29,28,3,aqua);
   }
   function projector(x,y,angle,on){
     g.save();g.translate(x,y);g.rotate(angle);
     box(-19,-11,23,22,dark,3);
     rect(-16,-9,17,3,'#64777c');
     for(let i=-15;i<=-5;i+=4)rect(i,-3,2,9,'#435760');
     rect(-3,-8,8,16,'#6b7878');
     box(2,-14,8,28,dark,2);
     rect(6,-11,3,22,on?'#ffb541':'#758484');
     if(on){
       rect(9,-8,2,16,glint);
       const glow=g.createRadialGradient(11,0,1,11,0,23);
       glow.addColorStop(0,'#ffed87a1');glow.addColorStop(1,'#ffce4a00');
       circ(11,0,23,glow)
     }
     g.restore()
   }
   function beam(x,y,to,oy,wide=false){
     const d=Math.hypot(to-x,oy-y);
     if(d<2)return;
     g.save();g.translate(x,y);g.rotate(Math.atan2(oy-y,to-x));
     const r=wide?17:8;
     const color=g.createLinearGradient(0,-r,0,r);
     color.addColorStop(0,'#ffc03010');color.addColorStop(.5,'#ffca4bc9');color.addColorStop(1,'#ffc03010');
     rect(0,-r,d,r*2,color);
     path([0,0,d,0],amber,4);
     path([0,0,d,0],'#ffcd53',2.8);
     path([0,0,d,0],glint,1.35);
     for(let i=(time*86)%78;i<d-9;i+=78)path([i,-4,i+7,0,i,4],glint,2);
     g.restore()
   }
   function controlRay(r){
     const {lx,ly,sx,clear,relay,end}=r;
     const dir=lx>sx?-1:1,near=sx-dir*23,far=sx+dir*23;
     const target=clear?end:near;
     rect(lx-2,ly-32,4,30,steel);
     box(lx-10,ly-33,20,5,dark,2);
     if(!clear){
       path([far,ly,end,ly],'#9766298c',1.6,[5,6]);
       const p=near-dir*10;
       path([p-5,ly-16,p,ly-10,p+5,ly-16],amber,2.2);
       path([p-5,ly+16,p,ly+10,p+5,ly+16],amber,2.2);
       circ(near,ly,5+sin(time*6),glint);
     }
     if(relay){
       // A narrow horizontal ray returns from the left reflector as a broad sheet.
       // The return sweep is extinguished as soon as the opening moves away.
       if(clear){
         const band=g.createLinearGradient(0,ly-22,0,ly+22);
         band.addColorStop(0,'#ffca4810');band.addColorStop(.5,'#ffe77e91');band.addColorStop(1,'#ffca4810');
         rect(end,ly-22,lx-end,44,band);
         for(let d of [-1,1]){
           path([end+8,ly+15*d,lx-11,ly+15*d],'#cd7d2475',1);
           for(let j=(time*100)%99;j<lx-end-25;j+=99)
             rect(end+11+j,ly+15*d-1,13,2,glint);
         }
       }
       box(end-12,ly-22,14,44,dark,3);
       rect(end-8,ly-13,3,26,steel);
       rect(end-3,ly-19,5,38,clear?'#ffc14c':'#8a928b');
       if(clear)rect(end+1,ly-15,2,30,glint)
     }
     beam(lx,ly,target,ly,true);
     projector(lx,ly,dir===1?0:PI,true);
   }
   function lamp(a){
     const {lx,ly,cx,cy,sweep}=a;
     if(sweep){
       const y=ly-28;
       box(431,y-4,262,9,dark,4);
       rect(434,y-1,256,2,'#6c858c');
       for(let x=437;x<=687;x+=25)rect(x,y-1,2,2,'#d3e3da');
       for(let x of [431,689])rect(x,y-6,4,13,steel);
       box(lx-12,y-8,24,16,dark,3);rect(lx-7,y-3,14,5,'#ffbc4c');
     }else{
       box(lx-17,ly-27,34,6,steel,2);
       rect(lx-12,ly-27,24,2,'#72878c');
     }
     rect(lx-3,ly-23,6,21,steel);
     const angle=Math.atan2(cy-ly,cx-lx);
     beam(lx,ly,cx,cy);
     projector(lx,ly,angle,true);
   }
   function cast(a){
     const {cx,cy,x,y,w}=a;
     const p=g.createLinearGradient(0,cy+11,0,y);
     p.addColorStop(0,'#fef6cf40');p.addColorStop(1,'#ffc53c94');
     poly(p,cx-21,cy+16,cx+21,cy+16,x+w/2,y,x-w/2,y);
     for(let d of [-1,1]){
       path([cx+d*21,cy+16,x+d*w/2,y],'#be791c93',1.5,[5,5]);
       path([cx+d*12,cy+16,x+d*w*.31,y],'#fff4c152',4);
     }
     for(let j=0;j<7;j++){
       const k=(time*.48+j*.17)%1,dx=sin(j*5.7)*.8;
       const u=cx+(x-cx)*k+dx*(20+(w/2-20)*k);
       const v=cy+17+(y-cy-17)*k;
       rect(u,v,2,4,'#fffad2ad')
     }
     box(x-w/2,y,w,26,'#43334b',3);
     stripes(x-w/2+4,y+5,w-8,16,'#655066',10,4,time*6);
     rect(x-w/2,y-2,w,5,'#ef9d2d');rect(x-w/2+3,y-1,w-6,2,'#fff6b3');
     for(let d of [-1,1])rect(x+d*(w/2-5)-1,y+7,2,11,'#ffca58');
   }
   for(const a of s.lights){
     if(a.ray)controlRay(a.ray);else lamp(a);
     if(a.lit)cast(a);
     else if(!s.m.box)path([a.x-a.w/2,a.y,a.x+a.w/2,a.y],'#835b3582',1.8,[3,6]);
     if(!s.m.box){
       const x=a.cx,y=a.cy;
       bracket(x,y,60,60,'#405963b5');
       rect(x-29,y-29,58,58,'#9fcede58');
       // Fixed glass lenses have circular collars, unlike the purple cargo.
       box(x-23,y-24,46,48,steel,5);
       box(x-19,y-20,38,40,'#a8c4c6',3);
       circ(x,y,17,dark);circ(x,y,14,'#386274');circ(x,y,11,'#79c3c8');
       circ(x,y,7,'#ffe7a4');circ(x-4,y-5,3,ice);
       for(let d of [-1,1])for(let u of [-1,1])circ(x+d*17,y+u*18,1.5,steel);
       for(let j=0;j<2;j++)path([x-28+j*8,y+5,x-6+j*8,y-25],'#ffffffb0',3);
       if(a.lit)rect(x-17,y+24,34,2,'#fff8b7');
     }
   }
   if(s.m.pad&&!s.m.box){
     const [x,y,w]=s.m.pad;
     if(s.lit)plate(s.m.pad,0,s.gate,t);
     else{
       box(x-14,y-88,28,28,s.gate?teal:ice,6);
       word('A',x,y-74,16,s.gate?ice:teal);
       path([x-w/2,y-12,x-w/2,y,x+w/2,y,x+w/2,y-12],teal,2.4,[4,4]);
     }
   }
 }
