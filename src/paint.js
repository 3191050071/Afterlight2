const Paint=(()=>{
 const {W,H,clamp,hole}=Lab;
 const canvas=document.getElementById('world'),g=canvas.getContext('2d',{alpha:false});
 g.scale(2,2);
 /*COMPONENTS*/
 const blue='#056899',sky='#52d5ff',purple='#6946a3',aqua='#44e8c4',gold='#ffa62e';
 let bg=new Image(),cargoArt=new Image();
 bg.src='data:image/png;base64,@@SCENERY@@';cargoArt.src='data:image/png;base64,@@CARGO@@';
 const ready=Promise.all([bg.decode(),cargoArt.decode()]);
 const hills=[[1,480],[484,479],[967,480]];
 // Each plate has a slight overscan reserved for camera displacement.
 function backdrop(s,t,meta){
   const [y,h]=hills[s.m.duet?2:s.i<3?0:s.i<6?1:2];
   const off=(s.p.x/W-.5)*17;
   rect(0,0,W,H,paper);
   if(bg.naturalWidth)g.drawImage(bg,0,y,1086,h,-13-off,-5-(s.i%3)*2,1148,514);
   let gradient=g.createLinearGradient(0,0,0,340);
   gradient.addColorStop(0,'#fff9ec30');gradient.addColorStop(1,'#fff9ec00');
   rect(0,0,W,340,gradient);
   for(let n=0;n<44;n++){
     let x=(n*233.7+t*(4+n%6)+12*sin(n+t*.6))%1150-12,y=80+(n*83)%378+9*cos(1.1*n+t*.6);
     g.globalAlpha=.4+.35*sin(n*7+t);
     rect(x,y,1.6+n%2,1.6+n%2,n%5===0?'#ffa733':'#fffef5')
   }
   g.globalAlpha=1;
   if(s.m.gate&&s.m.pad){
     const [x,y]=s.m.pad,[gx,gy]=s.m.gate;
     const bottom=H-22;
     let pts=[x,y+7,x,bottom,gx,bottom,gx,gy-2];
     path(pts,'#34414a59',4);
     g.lineDashOffset=-t*24;
     path(pts,s.gate?'#008c79b3':'#5c686d99',1.5,[5,8]);g.lineDashOffset=0;
   }
   for(const b of s.m.walls){
     const [x,y,w,h]=b;
     rect(x+10,y+8,w,h,'#162b3a29');
     floorTile(b);
     for(let k=x+35;h>52&&k<x+w-35;k+=148){
       for(let j=0;j<5;j++)rect(k+j*5,y+41,2,10,'#151f28');
       if(k+64<x+w)rect(k+29,y+44,33,2,'#334650');
     }
     if(x>0&&h>48){rect(x+7,y+39,2,h-48,'#394a51');rect(x+7,y+34,2,4,'#617178')}
     for(let j=0;j<3;j++)if(x>0)path([x+16+j*8,y+23,x+19+j*8,y+20,x+22+j*8,y+23],'#91a3a9',1.5)
     if(x+w<W){
       for(let j=0;j<4;j++)rect(x+w-7-j*8,y,5,4,'#efae60');
     }
   }
   if(s.m.duet&&s.m.rail){
     const [a,b,y]=s.m.rail;
     for(let i=0;i<=12;i++){
       const u=a+(b-a)*i/12;
       rect(u-1,y+15,2,i%3===0?10:5,u>=s.lens?'#ffd578':'#6e828b')
     }
     word('推灯',a+2,y+40,15,'#ffdc86','left');
     const c=s.echoPush?bright[0]:'#ffdc86';
     path([b,y+40,a+52,y+40],c,1.8);
     path([a+62,y+34,a+52,y+40,a+62,y+46],c,2);
     circ(s.lens,y+17,3.7,c)
   }
   if(s.m.gate&&s.m.pad){
     const [x,y]=s.m.pad,[gx,gy]=s.m.gate;
     g.save();g.beginPath();for(const b of s.m.walls)g.rect(...b);g.clip();
     path([x,y,x,H-22,gx,H-22,gx,gy],s.gate?aqua:'#708083',1.8,[7,4]);g.restore();
   }
   if(s.m.gate){
     let need=s.m.freight||s.m.dock?2:1;
     gate([...s.m.gate,need],0,{held:s.gate?need:0},t,meta.door)
   }
   if(s.m.pad&&s.i!==8)plate(s.m.pad,s.m.freight?1:0,s.gate,t);
   exit(s.m,true,t);
   const [x,y0]=s.m.start;
   rect(x-24,y0-2,48,3,'#aebdbc');
   for(let d of [-1,1])path([x+d*11,y0-8,x+d*20,y0-8,x+d*20,y0-3],'#768786',2);
 }
 function bracket(cx,cy,w,h,c,sz=8){
   for(const a of [-1,1])for(const d of [-1,1]){
     const x=cx+a*w/2,y=cy+d*h/2;
     path([x-a*sz,y,x,y,x,y-sz*d],c,2.4)
   }
 }
 function badge(x,y,key,name,color=dark){
   const k=name?name.length*14+40:26;
   box(x-k/2,y-13,k,26,color,5);
   box(x-k/2+3,y-10,20,20,ice,3);word(key,x-k/2+13,y+.5,15,color,'center',900,true);
   if(name)word(name,x-k/2+29,y,13,ice,'left');
 }

 function aperture(s,i,t,meta){
   const seam=s.seams[i],[x,top,end,y,h]=seam,active=s.open===i;
   const high=y-h/2,low=y+h/2;
   for(const [xx,yy,w,hh] of Lab.panels({seams:[seam]},active?0:-1)){
     rect(xx+6,yy+3,w,hh,'#15263722');
     rect(xx,yy,w,hh,'#183245');
     if(hh<8)continue;
     rect(xx+3,yy+3,w-6,hh-6,'#19769d');
     stripes(xx+7,yy+4,30,hh-8,'#268eaf',18,7);
     for(let a of [-1,1])rect(x+17*a-1,yy+3,2,hh-6,'#78ddfb');
     for(let v=yy+12;v<yy+hh-5;v+=21)rect(x-2,v,4,2,'#99e2ef');
     rect(x-23,yy,46,4,dark);rect(x-23,yy+hh-4,46,4,dark);
   }
   if(active){
     rect(x-23,high,46,h,'#75e3ff42');
     for(let d of [-1,1]){
       let a=x+d*22;
       path([a,high,a,low],blue,1.6,[4,6]);rect(a-3,high,6,h,'#38d6ff5c')
     }
     for(let j=0;j<14;j++)rect(x-20+(j*23+t*25)%40,high+6+(j*21)%(h-10),4,1.5,'#f2ffff')
     for(let edge of [high,low]){
       rect(x-24,edge-2,48,4,dark);rect(x-24,edge-1,48,2,sky)
     }
   }else if(s.i===0){
     badge(x,y-74,'E','向前投',blue);
     for(let d of [-1,1])path([x+d*6,y-8,x+d*13,y,x+d*6,y+8],ice,2.3);
   }
 }
 /*BEAMS*/
 function drawBox(x,y){if(cargoArt.naturalWidth)g.drawImage(cargoArt,round(x)-24,round(y)-24,48,48)}
 function freight(s,t,meta){
   let b=s.b,m=s.m,k=m.box;if(!b)return;
   if(k==='lift'){
     let [xx,yy]=m.dock;
     path([xx,yy+24,xx,394],'#60458773',2,[6,4]);
     bracket(xx,yy,64,64,s.gate?'#009d81':purple,14);
     rect(xx-32,396,64,6,purple);rect(xx-25,398,50,2,'#c9afff');
     if(!s.gate)badge(xx,yy-57,'G','悬停',purple);
     badge(xx-58,yy,'B','',s.gate?teal:purple);
   }
   if(m.belt){
     const [x,end,y,v]=m.belt,w=end-x,run=s.world/60*v;
     box(x-3,y-1,w+6,20,'#0d1b26',5);
     for(let u=x+9;u<end-4;u+=20){
       circ(u,y+10,6,'#637282');circ(u,y+10,3,'#263240');
       rect(u+3.8*cos(run/6),y+9+3.8*sin(run/6),2,2,'#dae8e9')
     }
     rect(x,y-1,w,5,'#55447a');
     stripes(x,y-1,w,5,'#c9acfc',13,5,run);
     for(let a=0;a<3;a++)chevron(x+w/2-12+12*a,y+27,'#bea7fc',2);
     if(m.freight&&s.spot){
       const u=s.spot,co=u.ok?'#00846f':purple;
       for(let i=1;i<=17;i++){
         const f=i*u.t/17;
         circ(b.x+b.vx*f,b.y+b.vy*f+b.a*f*f/2,2.1,co)
       }
       bracket(u.x,m.pad[1]-15,45,30,co,7)
     }
   }
   if(m.spring){
     const [xx,yy]=m.spring;
     box(xx-35,yy,70,13,dark,3);
     stripes(xx-32,yy+2,64,6,'#a47cde',12,5);
     rect(xx-32,yy,64,2,'#d3baff');
     if(!b.wait)for(let j of [0,1]){
       const ty=yy-8-j*8;
       path([xx-6,ty+4,xx,ty,xx+6,ty+4],'#7847ab',2.4)
     }
   }
   if(k==='arc'&&!b.free){
     for(let j=0;j<35;j++){
       const dt=j/22;
       circ(269+133*dt,281-352*dt+234*dt*dt,1.8,'#6e469692')
     }
     bracket(369,152,63,63,purple);
   }
   const {x,y}=b;
   if(b.free){
     g.save();g.translate(x,y);g.rotate(t*1.2);
     for(let i=0;i<3;i++){
       g.rotate(PI*2/3);g.beginPath();g.arc(0,0,35,0,1.4);g.strokeStyle='#8354be';g.lineWidth=2.2;g.stroke();
     }g.restore();
   }
   if(b.free&&abs(b.vx)>1){
     for(let j=-1;j<=1;j++)path([x-28,y+12*j,x-53+10*sin(t*11+j),y+12*j],'#8257aa8f',2);
   }
   drawBox(x,y);
   if(s.peak||s.touching)bracket(x,y,57,57,s.peak?'#f5a017':purple,10);
   if(s.peak){
     circ(x,y,9,'#ffd968');poly(ice,x,y-7,x+5,y,x,y+7,x-5,y)
   }
   if(s.peak&&k==='arc')badge(x,y-51,'G','顶点',purple);
   if(m.belt&&b.onBelt&&!b.free&&s.p.ride!=='box')badge(x,y-49,'G','失重',purple);
   if(m.belt&&b.x===m.crate[0]&&s.p.x<b.x-77){
     tag(x,y-50,'推向履带 →',dark)
   }
 }
 function aimAndShots(s,meta){
   const p=s.p;
   if(meta.aim&&!s.win){
     const [mx,my]=meta.aim,hit=s.preview(meta.aim);
     const wall=Number.isInteger(hit.id);
     const color=meta.kind==='gravity'||hit.id==='cargo'?purple:blue;
     g.save();
     g.globalAlpha=.74;
     path([p.x,p.y-20,hit.x,hit.y],'#fff9e6',2.6,[3,7]);
     path([p.x,p.y-20,hit.x,hit.y],color,1.35,[3,7]);
     if(wall&&meta.kind!=='gravity'){
       const [x,top,end,,h]=s.seams[hit.id];
       const center=clamp(hit.y,top+h/2,end-h/2);
       rect(x-22,center-h/2,44,h,'#93f5ff6b');
       bracket(x,center,53,h,'#fffcea',9)
     }
     circ(hit.x,hit.y,5,ice);circ(hit.x,hit.y,3.4,color);
     g.restore()
   }
   for(const a of s.balls){
     const c=a.type==='phase'?blue:purple,glow=a.type==='phase'?'#48deff':'#c191ff';
     for(let j=6;j>=1;j--){
       g.globalAlpha=.92-j*.13;
       circ(a.x-a.dx*j*6,a.y-a.dy*j*6,8-j,c)
     }
     g.globalAlpha=1;
     circ(a.x,a.y,9,c);circ(a.x,a.y,6.5,glow);circ(a.x,a.y,3.6,ice)
   }
 }
 function actors(s,t,meta){
   let p=s.p;
   if(s.m.mote&&!s.got)gem(...s.m.mote,t);
   if(s.ghost||s.recording){
     let points=[],line=s.recording?s.cache:s.tape;
     const origin=s.anchor.p;
     for(let j=0;j<line.length;j+=3)points.push(line[j].x,line[j].y-22);
     if(points.length>=4)path(points,s.recording?'#d4512994':'#008471aa',1.75,[4,6]);
     if(s.recording){
       g.save();g.globalAlpha=.42;person(origin,0,0,0,false);g.restore();
       bracket(origin.x,origin.y-19,46,49,teal,9);
       circ(p.x,p.y-52,6,ice);circ(p.x,p.y-52,3.8,'#f45232');
     }else{
       let a=s.ghost,last=s.tape.at(-1);
       if(s.tick<s.tape.length-1){
         person(last,0,1,0,false,true);bracket(last.x,last.y-18,40,42,'#00806d73');
       }
       const remaining=(s.tape.length-1+s.hold-s.tick)/60;
       g.save();if(remaining<1.8)g.globalAlpha=.68+.3*cos(remaining*15);
       if(abs(p.x-a.x)>14||abs(p.y-a.y)>25)person(a,0,s.tick,t,s.tick<s.tape.length-1);
       else rect(a.x-18,a.y-41,36,3,teal);
       if(s.echoPush)rect(a.x+Math.sign(s.echoPush)*15-3,a.y-17,7,7,aqua);
       g.restore();
       if(s.tick>=s.tape.length-1){
         rect(a.x-17,a.y+2,34,3,dark);
         rect(a.x-17,a.y+2,34*remaining*60/s.hold,3,remaining>2?aqua:orange)
       }
     }
   }
   if(p.ground&&!p.ride)rect(p.x-17,p.y-3,34,3,'#14223240');
   person(p,-1,s.world,t,s.active);
   if(!s.active&&!s.m.duet)tag(p.x,p.y-61+2*sin(3*t),'你',ink);
   else if(s.m.pad&&!s.m.freight&&!s.ghost&&s.signal())tag(p.x,p.y-111,s.recording?'F 结束录制':'F 开始录制',dark);
   else if(s.i===2&&p.ride==='echo')tag(p.x,p.y-59,'再跳一次',ink);
   else if(s.pushing&&!s.b?.onBelt)rect(p.x+p.face*15-3,p.y-17,7,7,orange);
   aimAndShots(s,meta);
   for(const q of meta.fx){
     g.globalAlpha=min(1,q.life*4);rect(q.x,q.y,q.size,q.size,q.color)
   }
   g.globalAlpha=1;
 }
 function paint(s,t,meta){
   backdrop(s,t,meta);optics(s,t);
   (s.m.seams||[]).forEach((_,i)=>aperture(s,i,t,meta));
   freight(s,t,meta);
   actors(s,t,meta);
   if(meta.wipe>0){
     rect(0,0,W,H,'rgba(255,248,222,'+meta.wipe*.35+')');
     rect(W-W*meta.wipe,0,4,H,'#fefefe8c')
   }
   if(meta.fade>0){g.globalAlpha=meta.fade;rect(0,0,W,H,'#142128');g.globalAlpha=1}
 }
 return {paint,ready};
})();
