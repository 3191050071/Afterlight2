// Painted at 2 logical pixels per texel. The reservoir samples the moving scene,
// including the trains and birds, so a passing object has only one clock.
const Sky=(()=>{
  const {sin,cos,PI,min,max,round,floor,abs,sqrt}=Math;
  const palettes=[
    {air:['#a8cbd8','#ffdac1','#ffeecd'],sun:['#fff2af','#fffddb'],glow:'#fff4bd',
     cloud:'#b2bfd0',rim:'#fff4df',mist:'#ffdec1',
     stone:['#e2c7bf','#c1bbbd','#9baab1','#8599a1','#657e8c'],metal:'#57707c',lamp:'#fff6ba',
     water:['#6b9cae','#52758f','#344665']},
    {air:['#c59cb1','#ffbe91','#ffdf99'],sun:['#ffdb81','#fffbd0'],glow:'#ffd988',
     cloud:'#c28591',rim:'#ffdda1',mist:'#ffbd95',
     stone:['#e99283','#cd8585','#ad7686','#8c6c82','#6f5c79'],metal:'#584e6d',lamp:'#ffed9b',
     water:['#ae7a8f','#665881','#3b405f']},
    {air:['#535487','#a187b8','#f5b4aa'],sun:['#f8dfe3','#fff7d9'],glow:'#ead2ec',
     cloud:'#726295',rim:'#f2bdc7',mist:'#ecabb7',
     stone:['#bd8fae','#937ba8','#7c729c','#675f91','#544e7d'],metal:'#413f6b',lamp:'#ffdf9b',
     water:['#7578a2','#525780','#34365d']}
  ];
  // The far shore moves from a quiet harbour through three polar valleys and
  // back to the station at daybreak. Orb coordinates are in sky texels.
  const farShore=[
    {orb:[197,55,27],village:344,
     air:['#16264f','#47578e','#cb93a5'],sun:['#d6eaff','#fff4dc'],glow:'#8297dc',
     cloud:'#424779',rim:'#e2c1d4',mist:'#b88ca5',
     stone:['#7d7099','#635987','#494c7d','#394069','#252f54'],metal:'#363559',lamp:'#ffdf96',
     water:['#475987','#354c7a','#1b284e']},
    {orb:[331,51,33],village:259,
     air:['#1a204f','#574e8a','#d28ea7'],sun:['#f9d7ca','#ffefce'],glow:'#ca85a6',
     cloud:'#514679',rim:'#d8b4d6',mist:'#bb7f9f',
     stone:['#94658e','#7a5b88','#554673','#3c3565','#27274d'],metal:'#3e3360',lamp:'#ffcc92',
     water:['#685388','#43457a','#241f49']},
    {orb:[295,48,19],village:138,
     air:['#112045','#2d5075','#83a4b3'],sun:['#c3e7ee','#fff7dc'],glow:'#8abaca',
     cloud:'#39587e',rim:'#9fc4c8',mist:'#7a99af',
     stone:['#4c7291','#405c7c','#325275','#2b4161','#202d50'],metal:'#344263',lamp:'#ffd598',
     water:['#43668a','#294569','#132644']},
    {orb:[411,49,18],village:364,curtain:['#62ffda','#88a3ff'],
     air:['#17294c','#346588','#92cbc9'],sun:['#cdeaff','#fffcdb'],glow:'#7cc6d7',
     cloud:'#44688e',rim:'#99cddf',mist:'#86b1c0',
     stone:['#6394b0','#517897','#375473','#2c4263','#243255'],metal:'#294363',lamp:'#ffd798',
     water:['#417f99','#245771','#152b53']},
    {orb:[154,61,25],village:346,curtain:['#eba2ff','#6fe7ff'],
     air:['#241f53','#575890','#b5aad8'],sun:['#f4d7fe','#fff6de'],glow:'#c0a2ec',
     cloud:'#655898',rim:'#dfbbe3',mist:'#ab8aba',
     stone:['#8176a5','#70689c','#514879','#3b3d6c','#2f2a57'],metal:'#483064',lamp:'#ffdc93',
     water:['#7168a5','#3d4177','#272353']},
    {orb:[416,58,26],village:283,curtain:['#9ff5af','#69dfef'],
     air:['#15254b','#226577','#a2c6a2'],sun:['#e0f8da','#fff6c7'],glow:'#a6ce9b',
     cloud:'#4b7788',rim:'#b7dbd2',mist:'#86b3be',
     stone:['#669ba2','#557f93','#3e6381','#334e6c','#203451'],metal:'#36536a',lamp:'#ffd479',
     water:['#448c9e','#275a7e','#1d3254']},
    {orb:[215,98,38],village:416,
     air:['#564f91','#d88ca2','#ffd0a4'],sun:['#ffc489','#fff5c2'],glow:'#ffbf7b',
     cloud:'#936c95',rim:'#ffd0a9',mist:'#ffc79b',
     stone:['#d18d91','#b5798a','#915f80','#665475','#494169'],metal:'#55456a',lamp:'#ffe38b',
     water:['#997c9f','#725e8b','#3f396a']},
    {orb:[292,73,58],village:410,
     air:['#6daabb','#ffdfbb','#ffe9b6'],sun:['#fff1a6','#ffffed'],glow:'#ffe59d',
     cloud:'#92afbf',rim:'#fff9d8',mist:'#ffdeaa',
     stone:['#d1b3a0','#b2a4a0','#88979b','#657f89','#456274'],metal:'#466376',lamp:'#fff8bd',
     water:['#71acaf','#4e849a','#2f526b']}
  ];
  function layer(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    const g=c.getContext('2d');
    g.imageSmoothingEnabled=false;
    return g;
  }
  const px=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))};
  function line(g,x,y,u,v,c){
    const n=max(abs(round(u-x)),abs(round(v-y)),1);
    for(let i=0;i<=n;i++)px(g,x+(u-x)*i/n,y+(v-y)*i/n,1,1,c);
  }
  function oval(g,x,y,rx,ry,c){
    for(let i=-ry;i<=ry;i++){
      const d=round(rx*sqrt(1-(i/ry)**2));
      px(g,x-d,y+i,d*2+1,1,c);
    }
  }
  function ramp(g,y1,y2,colors,center=.6){
    const c=g.createLinearGradient(0,y1,0,y2);
    c.addColorStop(0,colors[0]);
    if(colors.length===3)c.addColorStop(center,colors[1]);
    c.addColorStop(1,colors[colors.length-1]);
    return c;
  }
  // Two translucent folds move independently. Each vertical filament has a
  // narrow, stronger lower edge and fades to a second colour at high altitude.
  function aurora(j,colors,rand){
    return colors.map((tone,k)=>{
      const dst=layer(584,96),dir=j===12?1:-1;
      const fade=ramp(dst,-80,0,[colors[1-k]+'00',colors[1-k]+'49',tone+'94'],.45);
      const phase=(j-11)*2.3;
      for(let x=0;x<584;x++){
        const q=dir*x*.013+phase-k*.48;
        const dy=sin(q)+.44*sin(q*2.1+1)+.17*sin(q*4-.2);
        const y=round(47+16*dy+k*13);
        const pulse=.72+.16*sin(q*4)+.1*sin(q*6.3);
        const body=(.68+.31*cos(q*2.5))*(k?.67:1);
        dst.save();dst.translate(x,y);dst.scale(1,pulse*rand(9,12)/10);
        dst.globalAlpha=body*rand(7,10)/10;
        px(dst,0,-80,1,80,fade);
        dst.restore();
        dst.globalAlpha=body;
        px(dst,x,y-4,1,5,tone+'39');
        px(dst,x,y,1,2,tone+'53');
        px(dst,x,y+1,1,6,ramp(dst,y+1,y+7,[tone+'60',tone+'00']));
      }
      return dst.canvas
    })
  }
  function bake(index){
    const j=index,zone=j<2?0:j<5?1:2,coast=farShore[j-8],p=coast||palettes[zone],m=p.stone;
    const W=584,H=150,g=layer(W,H);
    let n=1343+j*33;
    const rand=(a,b)=>{n=(1664525*n+1013904223)>>>0;return a+floor((b-a+1)*n/4294967296)};
    const [sx,sy,r]=p.orb||[
      [347,71,38],[409,85,46],[239,84,50],[336,84,65],
      [381,97,56],[230,77,36],[358,65,47],[409,84,53]
    ][j];
    px(g,0,0,W,H,ramp(g,-8,H,p.air,.67));
    if(j>=8&&j<=10){
      // A fine lane of stars bends towards the horizon behind each headland.
      for(let k=0;k<1650;k++){
        const y=rand(0,93),u=rand(-50,50)+rand(-44,44)+rand(-28,28);
        const x=[375-1.6*y,143+1.75*y,192-1.6*y][j-8]+14*sin(y*.05)+u;
        const w=rand(2,9);
        px(g,x,y,w,rand(1,3),p.sun[0]+'05');
        if(k%3===0)px(g,x,y,1,1,p.rim+(k%7?'36':'7c'));
      }
    }
    const folds=p.curtain?aurora(j,p.curtain,rand):null;
    const glow=g.createRadialGradient(sx,sy,r*.5,sx,sy,r*2.3);
    glow.addColorStop(0,p.glow+'b9');glow.addColorStop(.5,p.glow+'66');glow.addColorStop(1,p.glow+'00');
    px(g,0,0,W,H,glow);
    const phase=j===8||j===10;
    if(phase){
      const moon=layer(W,H);
      oval(moon,sx,sy,r,r,ramp(moon,sy-r,sy+r,p.sun));
      moon.globalCompositeOperation='destination-out';
      oval(moon,sx+(j===8?-13:7),sy-7,r-1,r-1,'black');
      g.drawImage(moon.canvas,0,0);
    }else oval(g,sx,sy,r,r,ramp(g,sy-r,sy+r,p.sun));
    if(zone===2&&j<14&&!phase){
      for(let k=0;k<13;k++){
        const u=rand(-round(r*.8),round(r*.8)),v=rand(-round(r*.7),round(r*.7));
        if(u*u+v*v<(r-8)**2)oval(g,sx+u,sy+v,rand(2,6),rand(1,3),p.air[1]+'1c');
      }
    }
    const stars=[];
    const starCount=coast?(j===15?5:j===14?53:p.curtain?155:235):zone===2?103:5;
    for(let k=0;k<starCount;k++){
      const x=rand(0,W),y=rand(0,coast?74:88);
      if((sx-x)**2+(sy-y)**2<(r+1)**2)continue;
      if(k%6)px(g,x,y,1,1,p.rim+(coast?['5e','75','aa','bb','58'][k%5]:'88'));
      else stars.push([x,y,rand(1,84)]);
    }
    // Broken horizontal cloud banks. Draw as a single alpha layer to keep flat lit edges.
    const c=layer(W,H);
    function cloud(x,y,w,h){
      const count=max(4,round(w/9));
      for(let k=0;k<count;k++){
        let u=round(x+k*w/count),hh=max(1,round(h*(1-abs(k/count-.51))*rand(2,9)/8));
        let y0=y-rand(0,2);
        oval(c,u,y0-hh/2,rand(6,18),max(1,round(hh/2)),p.cloud);
        px(c,u-14,y0,rand(15,34),1,p.rim);
        if(k%4===0)px(c,u-30,y0+2,rand(10,45),1,p.cloud);
        if(k%2)px(c,u-21,y0-hh-1,rand(8,30),1,p.cloud);
      }
    }
    for(let k=0;k<(coast&&j<14?5:10);k++)cloud(rand(-60,550),rand(coast?49:11,93),rand(42,139),rand(3,9));
    cloud(sx-r*1.33,sy+r*.5,r*1.67,6);
    cloud(sx+r*.29,sy-r*.35,r*1.8,7);
    g.globalAlpha=coast?(j<14 ? .17 : .34):zone===2 ? .5 : .37;g.drawImage(c.canvas,0,0);g.globalAlpha=1;
    function ridge(base,rise,col,phase,trees){
      let d=rand(-4,4);
      for(let x=0;x<W;x++){
        const a=x+phase;
        d=max(-4,min(4,d*.85+rand(-1,1)));
        const y=round(base+rise*(.6*sin(a*.031)+.28*cos(a*.08)+.18*sin(a*.14)+.1*sin(a*.19))+d);
        px(g,x,y,1,H-y,col);
        if(trees&&rand(0,6)===0){
          const h=rand(1,4);
          px(g,x,y-h,1,h,col);px(g,x-1,y-h+2,3,h,col);
        }
      }
    }
    ridge(111,14,m[0],rand(0,188),false);
    if(folds){
      const peaks=[[68,182,371,503],[37,283,415,526],[80,164,452,539]][j-11];
      for(const x of peaks){
        const w=rand(52,95),y=rand(63,94),light=x<sx?-1:1;
        let drift=0;
        for(let u=-w;u<=w;u++){
          drift=max(-3,min(3,drift*.87+rand(-1,1)));
          const q=abs(u/w);
          const top=y+round(q*(126-y)+drift+2.4*sin(u*.18));
          const lit=u*light<0;
          px(g,x+u,top,1,H,lit?m[0]:m[1]);
          if(q<.53){
            const h=round((.53-q)*(18+8*sin(u*.45))+drift);
            if(h>0)px(g,x+u,top,1,h,p.sun[0]+(lit?'89':'45'));
          }
        }
      }
    }
    g.globalAlpha=.67;ridge(119,9,m[1],rand(0,188),false);g.globalAlpha=1;
    function wire(x,y,endX,endY,sag,col){
      const w=endX-x;
      for(let i=0;i<=abs(w);i++){
        const f=i/abs(w);
        px(g,x+w*f,y+(endY-y)*f+4*f*(1-f)*sag,1,1,col);
      }
    }
    function tower(x,y,h,col,face){
      px(g,x-3,y-h,7,h,col);
      px(g,x-2,y-h,2,h,face);
      px(g,x-2,y-h-6,4,6,col);
      px(g,x-1,y-h-16,1,10,col);
      px(g,x-1,y-h-16,1,2,p.lamp);
      px(g,x-6,y-h+4,13,3,col);
      px(g,x-5,y-h+5,10,1,p.rim+'7f');
      px(g,x-6,y-h+12,14,2,col);
      px(g,x+3,y-h-11,1,11,col);
      for(let k=0;k<4;k++)px(g,x+1,y-h+17+3*k,1,1,p.lamp);
    }
    function city(x,y,w,col,face){
      px(g,x,y+2,w,50,col);
      let u=x;
      while(u<x+w){
        const h=rand(3,15),d=rand(3,13);
        px(g,u,y-h,d,h+6,col);
        px(g,u+1,y-h,round(d/3),h+4,face);
        if(rand(0,2))px(g,u+1,y-h-rand(1,7),1,7,col);
        if(d>6)for(let v=0;v<d-3;v+=3)if(rand(0,2))px(g,u+2+v,y-h+2,2,1,p.lamp);
        u+=d+rand(0,3);
      }
    }
    const far=coast?p.village:[180,269,427,129,232,364,127,256][j];
    city(far-48,130,98,m[2],m[1]);tower(far,126,rand(21,35),m[2],m[1]);
    wire(far,102,far-59,126,7,m[2]);wire(far,106,far+64,127,9,m[2]);
    px(g,0,77,W,70,ramp(g,77,147,[p.mist+'00',p.mist+'d7']));
    ridge(132,10,m[2],rand(0,188),true);
    const structure=layer(W,H);
    // Antennas are hand laid out on a local truss, then mirrored as needed.
    function dish(x,y,scale,f){
      const l=structure,d=m[4],st=m[3],u=i=>x+scale*i*f,v=i=>y+scale*i;
      const span=(a,b,c,e,h=d)=>line(l,u(a),v(b),u(c),v(e),h);
      for(let i=0;i<2;i++){
        span(-14+i,0,-4+i,-23);span(12-i,0,-4-i,-23);span(-10,-5-i,9,-5-i);
      }
      span(-10,-4,2,-14,st);span(8,-4,-8,-14,st);
      px(l,x-5*scale,v(-22),11*scale,22*scale,st);
      px(l,x-3*scale,v(-19),7*scale,19*scale,d);
      const anchor=[u(14),v(-47)];
      const arcY=i=>i*.42-11.5*(i/31)**2;
      for(let b=-30;b<=30;b+=6){
        span(b,-22+arcY(b),-2,-15,st);
        if(b>-30)span(b,-24+arcY(b),b-6,-20+arcY(b-6),d);
      }
      for(let i=-31;i<=31;i+=.5){
        const k=arcY(i),rim=-36.5+i*.42;
        span(i,-22+k,i,-25+k,d);
        span(i,-25+k,i,rim,st);
        span(i,rim,i,rim-1,m[2]);
      }
      for(let i=-25;i<=25;i+=8){
        span(i,-24+arcY(i),i-5,-36.5+(i-5)*.42,m[2]);
        span(i,-24+arcY(i),i-3,-23+arcY(i-3),p.rim);
      }
      span(-31,-50,14,-47);span(30,-24,14,-47);span(3,-36,14,-47);
      px(l,anchor[0]-2,anchor[1]-2,5,5,d);
      px(l,anchor[0]+1,anchor[1]-1,2,2,p.lamp);
      span(-31,-51,31,-24,p.rim);
    }
    function arc(x,y,r){
      const l=structure;
      for(let k=0;k<1020;k++){
        const t=k/1019*PI*1.42+PI*.79,dx=cos(t),dy=sin(t);
        const spoke=(a,b,c)=>line(l,x+a*dx,y+a*dy,x+b*dx,y+b*dy,c);
        spoke(r-5,r,m[3]);spoke(r-2,r,m[4]);spoke(r+1,r+1,m[2]);
        if(k%72<20)spoke(r-6,r+1,m[4]);
        if(k%72===8)spoke(r-3,r-2,p.lamp);
        if(k%120>5)spoke(r-8,r-8,m[3]);
      }
      for(let i of [-1,1]){
        const z=x+i*round(r*.93);
        px(l,z-5,y-18,11,38,m[4]);px(l,z-4,y-15,4,35,m[3]);
        px(l,z-7,y-12,15,2,m[4]);px(l,z,y-30,1,15,m[4]);
        px(l,z,y-30,1,1,p.lamp);
      }
    }
    const beacons=[];
    function lighthouse(x,y,h){
      const f=x<sx?1:-1,d=m[4],lit=m[2],top=y-h;
      for(let v=0;v<h;v++){
        const w=5+floor(v*4/h),c=floor(v*4/h)%2;
        px(g,x-w,top+v,w*2+1,1,c?d:m[3]);
        px(g,x+(f>0?w-3:-w+1),top+v,3,1,c?m[3]:lit);
        if(v%14<4)px(g,x-2,top+v,2,1,v%28<4?p.lamp:d)
      }
      px(g,x-10,top-2,21,3,d);px(g,x-8,top,17,2,d);
      px(g,x-6,top-13,13,11,d);px(g,x-4,top-11,9,7,p.lamp);
      for(let u of [-3,2])px(g,x+u,top-11,1,7,m[2]);
      for(let v=0;v<5;v++)px(g,x-8+v*2,top-v-13,17-v*4,1,d);
      px(g,x,top-26,1,10,d);px(g,x,top-25,1,1,p.lamp);
      for(let u of [-10,-7,7,10])px(g,x+u,top-6,1,6,d);
      px(g,x-10,top-6,21,1,d);
      for(let a of [-1,1])line(g,x+4*a,top+5,x+9*a,top,d);
      beacons.push([x,top-8])
    }
    function dome(x,y,r){
      const t=y-r*.68;
      px(g,x-r,y-2,r*2,H-y+2,m[4]);
      for(let u=x-r;u<x+r;u+=7)px(g,u,y-3,3,H-y+3,m[3]);
      oval(g,x,t,r,r,m[4]);
      oval(g,x-2,t,r-2,r-2,m[3]);
      for(const arc of [-.85,-.4,.2,.75]){
        for(let v=0;v<=r;v++)px(g,x+arc*sqrt(r*r-v*v),t-v,2,1,m[4])
      }
      px(g,x-r-4,t,r*2+8,y-t,m[4]);px(g,x-r-4,t,r*2+8,1,m[2]);
      px(g,x-r+1,t+3,r*2-2,2,m[1]);px(g,x-r,t+6,2*r,1,m[2]);
      for(let i=x-r+2;i<x+r-2;i+=5)px(g,i,t+3,2,2,rand(0,1)?p.lamp:m[4]);
      px(g,x-2,t-r-3,5,3,m[4]);px(g,x,t-r-9,1,7,m[4]);
      px(g,x,t-r-10,1,1,p.lamp);
      line(g,x-r/2,t-r*.46,x-r*1.15,t-r*1.2,m[4]);
      line(g,x-r/2,t-r*.46-1,x-r*1.15,t-r*1.2-1,m[4])
    }
    function pines(x,y,n,col){
      for(let u=x;u<x+n;u++){
        const v=y+round(2*sin(u*.31)+2*cos(u*.13));
        px(g,u,v,1,H-v,col)
      }
      for(let u=x;u<x+n;u+=rand(3,7)){
        const h=rand(7,23)+floor(6*sin(u*.069));
        px(g,u,y-h,1,h+6,col);
        for(let k=2;k<h;k++){
          const w=floor(k*.19+(k%4)*.4);
          px(g,u-w,y-h+k,w*2+1,1,col)
        }
      }
    }
    function headland(x,w,y){
      for(let u=-w;u<=w;u++){
        const v=y+round((149-y)*abs(u/w)**1.4)+rand(-2,2);
        px(g,x+u,v,1,150,m[4]);
        if(rand(0,6)===0)px(g,x+u,v+1,1,rand(1,13),m[3])
      }
    }
    function clipper(x,y){
      const hull=m[4],trim=m[2];
      for(let v=0;v<9;v++){
        px(g,x-46+v,y+v,95-2*v,1,v===1?trim:hull)
      }
      px(g,x-41,y-6,27,6,hull);px(g,x-43,y-7,31,1,trim);
      for(let i=-38;i<33;i+=5)if(rand(0,3))px(g,x+i,y+3,2,1,p.lamp);
      for(let i=-37;i<-17;i+=4)px(g,x+i,y-4,2,1,p.lamp);
      line(g,x+31,y+3,x+60,y-6,hull);
      const masts=[[-25,47],[4,66],[30,41]];
      for(const [u,h] of masts){
        const a=x+u,t=y-h;
        px(g,a,t,2,h,hull);px(g,a+2,t+6,1,h-6,trim);
        line(g,a,t+6,a-20,y-2,hull);line(g,a,t+9,a+23,y-1,hull);
        px(g,a-7,t+1,7,3,trim);px(g,a-11,t+3,6,2,trim);
        px(g,a,t-1,1,1,p.lamp);
        const tiers=h>50?3:2;
        for(let i=0;i<tiers;i++){
          const w=7+i*2,b=t+9+i*16;
          px(g,a-w-2,b,2*w+6,1,hull);
          for(let k=-w;k<=w;k++){
            const v=round(9+.5*i+2*sin((k+w)*PI/w/2));
            px(g,a+k,b+1,1,v,m[2]);
            px(g,a+k,b+1,1,2+(k===-w?6:0),m[1]);
            px(g,a+k,b+v,1,1,m[3]);
          }
        }
      }
      line(g,x-25,y-43,x+4,y-61,hull);
      line(g,x+4,y-61,x+30,y-37,hull);
      line(g,x+30,y-37,x+60,y-6,hull)
    }
    function bridge(a,b,track){
      const dark=m[4],tip=track-44;
      for(const x of [a,b]){
        px(g,x-3,tip,7,150-tip,dark);px(g,x+1,tip,2,150-tip,m[3]);
        px(g,x-5,tip,11,3,dark);px(g,x-1,tip-4,3,4,dark);
        px(g,x,tip-6,1,2,p.lamp);
        for(const side of [-1,1]){
          line(g,x,track+14,x+side*15,track,dark);
          line(g,x-1,track+14,x+side*15,track-1,dark)
        }
      }
      for(const [l,r] of [[a-(b-a),a],[a,b],[b,b+(b-a)]]){
        wire(l,tip+2,r,tip+2,32,dark);
        for(let x=l+10;x<r;x+=10){
          const d=(x-l)/(r-l),top=round(tip+2+128*d*(1-d));
          px(g,x,top,1,track-top,dark+'a2');
          if((x-l)%30===0)px(g,x,top-1,1,1,p.lamp)
        }
      }
      px(g,0,track,W,3,dark);px(g,0,track,W,1,m[2])
    }
    if(coast){
      // Landmarks are painted in depth order. The silhouettes change on both shores.
      if(j===8){
        pines(0,138,116,m[3]);city(42,140,119,m[3],m[2]);
        headland(418,80,126);lighthouse(420,126,51);city(431,132,26,m[4],m[3])
      }else if(j===9){
        dome(94,137,32);dome(154,140,16);
        city(18,143,91,m[4],m[3]);city(423,138,119,m[3],m[2]);
        headland(540,69,130);pines(508,135,74,m[4])
      }else if(j===10){
        city(12,136,68,m[4],m[3]);city(409,139,119,m[3],m[2]);
        clipper(124,138);
        tower(482,135,42,m[4],m[3]);tower(548,134,63,m[4],m[3]);
        wire(482,89,548,67,21,m[4]);wire(482,93,397,136,17,m[4])
      }else if(j===11){
        pines(0,136,110,m[3]);headland(76,124,131);dome(72,132,25);
        city(372,136,90,m[3],m[2]);pines(469,136,121,m[4])
      }else if(j===12){
        city(14,136,114,m[3],m[2]);pines(475,142,97,m[3]);bridge(201,433,125)
      }else if(j===13){
        arc(156,125,63);g.drawImage(structure.canvas,0,0);
        pines(0,139,178,m[4]);city(236,143,68,m[3],m[2]);
        headland(480,96,131);lighthouse(486,132,29)
      }else if(j===14){
        dish(535,130,.95,-1);g.drawImage(structure.canvas,0,0);
        city(397,140,156,m[3],m[2]);pines(0,132,88,m[4]);bridge(103,359,129)
      }else{
        arc(441,134,72);dish(514,133,.94,-1);g.drawImage(structure.canvas,0,0);
        city(413,137,171,m[3],m[2]);headland(78,102,125);lighthouse(86,126,50);city(103,136,52,m[4],m[3])
      }
    }else if([0,3,6].includes(j)){
      dish(77,131,1.32,1);dish(146,137,.73,1);dish(22,128,.6,1);
    }else if(j===2||j===5){
      dish(503,133,1.45,-1);dish(426,136,.84,-1);
    }else arc(112,132,78);
    if(j===0)arc(531,128,57);
    if(j===6)arc(478,163,119);
    if(j===4)dish(544,127,.9,-1);
    if(!coast){
      g.drawImage(structure.canvas,0,0);
      city(0,133,96,m[4],m[3]);city(500,135,98,m[4],m[3])
    }
    if(j===1||j===3||j===7){
      tower(479,132,43,m[4],m[3]);tower(536,130,61,m[4],m[3]);
      wire(479,89,536,73,12,m[4]);
      wire(479,94,398,131,11,m[4]);
      wire(536,77,591,106,15,m[4]);
    }
    if(j===2||j===5){
      tower(115,133,56,m[4],m[3]);tower(48,130,38,m[4],m[3]);
      wire(115,78,48,94,13,m[4]);wire(115,81,191,140,18,m[4]);
    }
    px(g,0,0,W,150,ramp(g,0,150,[p.mist+'00',p.mist+(coast?'47':'65'),p.mist+(coast?'89':'ca')],.82));
    const track=[132,127,133,128,133,129,124,132,null,null,null,null,125,null,129,136][j];
    if(!coast||j===15){
      for(let x=0;x<W;x+=46){
        px(g,x,track,3,H-track,m[3]);
        line(g,x-7,track,x,track+8,m[3]);line(g,x+10,track,x+2,track+8,m[3]);
        px(g,x-2,track,7,3,m[3]);
        px(g,x,track-7,1,7,m[2]);
        px(g,x,track-7,1,1,p.lamp)
      }
      px(g,0,track,W,2,m[3]);px(g,0,track-1,W,1,m[2]);
    }
    ridge(148,coast?3:8,m[3],rand(0,180),!coast);
    const haze=track??136;
    px(g,0,haze,W,150-haze,ramp(g,haze,150,[p.mist+'22',p.mist+'66']));
    const water=layer(560,150);
    px(water,0,0,560,150,ramp(water,-4,148,[p.water[0]+'73',p.water[1]+'8f',p.water[2]+'f0'],.56));
    const gleam=water.createLinearGradient(0,0,0,52);
    gleam.addColorStop(0,p.rim+'57');gleam.addColorStop(1,p.rim+'00');
    px(water,0,0,560,52,gleam);
    const motes=[],waves=[];
    for(let k=0;k<62;k++)motes.push([rand(0,564),rand(1,142),rand(0,30),rand(2,6)/3]);
    for(let k=0;k<64;k++)waves.push([rand(0,563),rand(0,13)+round(k*k*.025),rand(4,34),rand(0,47)]);
    return {j,p,sx,track,stars,motes,waves,folds,beacons,canvas:g.canvas,water:water.canvas,sky:layer(560,150),out:layer(560,300)};
  }

  function ferry(g,p,x,y){
    const h=p.stone[4],d=p.stone[2];
    for(let v=0;v<5;v++)px(g,x+v,y-4+v,44-2*v,1,h);
    px(g,x+2,y-5,40,1,p.stone[1]);
    px(g,x+7,y-11,29,6,d);px(g,x+6,y-12,31,2,h);
    px(g,x+23,y-16,10,4,h);px(g,x+21,y-17,14,1,p.stone[1]);
    px(g,x+12,y-17,4,5,h);px(g,x+12,y-17,4,1,p.rim);
    px(g,x+25,y-14,6,1,p.lamp);px(g,x+26,y-24,1,7,h);
    px(g,x+26,y-25,1,1,p.lamp);
    for(let i=0;i<6;i++)px(g,x+10+4*i,y-9,2,2,p.lamp);
    px(g,x+40,y-6,2,1,p.lamp);px(g,x-12,y,16,1,p.rim+'85')
  }
  let atlas;
  function draw(g,index=0,time=0,x=560){
    if(!atlas||atlas.j!==index)atlas=bake(index);
    const {j,p,sx,track,stars,motes,waves,folds,beacons,canvas,water,sky:s,out:h}=atlas;
    const off=12+round((x-560)*.012),t=time;
    s.drawImage(canvas,-off,0);
    if(folds){
      for(let i=0;i<folds.length;i++){
        s.globalAlpha=.84+.12*sin(t*.52+i);
        s.drawImage(folds[i],-off+round(4*sin(t*.26+i*3)),round(2*sin(t*.48+i))-2)
      }
      s.globalAlpha=1
    }
    for(let [u,v,a] of stars){
      const shine=sin(a+t*.9);
      if(shine>.85){
        px(s,u-off-1,v,3,1,p.sun[1]+'7f');px(s,u-off,v-1,1,3,p.sun[1]+'7f');
      }
      if(shine>-.45)px(s,u-off,v,1,1,p.sun[1]);
    }
    const train=round((j*137+257+t*12)%810)-153;
    s.globalAlpha=.77;
    if(track!==null)for(let k=0;k<5;k++){
      const a=train+k*22-off;
      px(s,a,track-5,21,4,p.stone[4]);
      px(s,a+1,track-6,19,1,p.stone[1]);
      px(s,a+5,track-7,8,1,p.stone[3]);
      for(let q=0;q<5;q++)px(s,a+2+q*4,track-4,2,1,p.lamp);
      if(k===4){
        px(s,a+21,track-4,2,3,p.stone[4]);px(s,a+23,track-3,2,2,p.stone[4]);px(s,a+23,track-3,1,1,p.lamp)
      }
    }
    s.globalAlpha=1;
    for(const [x,y] of beacons){
      const a=max(0,cos(t*1.1))**8,x0=x-off;
      s.globalAlpha=.38+.6*a;
      px(s,x0-8,y-1,17,3,p.lamp+'4a');px(s,x0-18,y,37,1,p.lamp+'79');
      px(s,x0-3,y-2,7,5,p.sun[1]);s.globalAlpha=1
    }
    if(track===null){
      const u=round((106+(j-8)*141+t*4)%700)-64;
      s.globalAlpha=.74;ferry(s,p,u-off,146+round(sin(t*.9)));s.globalAlpha=1
    }
    if(j<8||j>=14)for(let i=0;i<4;i++){
      const u=round((125+j*61+13*t)%700)-50-10*i-off;
      const v=round(49+3*sin(i+t*.46)+i*i);
      const pose=round(sin(t*4.4+i));
      px(s,u-1,v,3,1,p.metal+'99');
      px(s,u-2,v+pose,1,1,p.metal+'99');px(s,u+2,v+pose,1,1,p.metal+'99');
    }
    h.drawImage(s.canvas,0,0);
    h.save();h.translate(0,300);h.scale(1,-1);
    h.drawImage(s.canvas,0,0);
    // Thin moving bands refract the mirrored scene by a few pixels.
    for(let a=0;a<150;a+=5){
      const u=round((1.3+a*.014)*sin(a*.85+t*1.6)+sin(a*.22-t*.8));
      if(u)h.drawImage(s.canvas,0,149-a,560,1+a%3,u,149-a,560,1+a%3);
    }
    h.restore();
    h.drawImage(water,0,150);
    for(const [x] of beacons){
      for(let k=0;k<14;k++){
        const a=sin(t*1.5+k),u=x-off+round(4*cos(k*5.1+t));
        if(a>-.28)px(h,u-3,152+2*k,6+3*a,1,p.lamp+'78')
      }
    }
    for(let [u,v,w,a] of waves){
      const b=sin(t*1.8+a);
      if(v<145)px(h,u+3*b,150+v,w+b*3,1,b>.1?p.rim+'30':p.water[2]+'22');
    }
    for(let i=0;i<28;i++){
      const a=i*11.8;
      const y=151+round(i*i*.115),b=sin(a*1.12+t*1.7);
      const u=sx-off+round(cos(a)*(.8*i+9)+6*b),w=round(9+8*b);
      if(b>-.7)px(h,u-w/2,y,w,1,b>.55?p.sun[1]+'9a':p.sun[1]+'5a');
    }
    for(let [u,v,a,speed] of motes){
      const y=(v+150-(t*speed)%150)%150;
      if(y>5&&y<145&&sin(t*.9+a)>-.33)px(h,u+2.5*sin(t*.37+a)-off*.5,150+y,1,1,p.sun[1]+'a8');
    }
    g.save();g.imageSmoothingEnabled=false;g.drawImage(h.canvas,0,0,1120,600);g.restore();
  }
  return {draw};
})();
