// The station is drawn on the same two-pixel grid as the lake. The masonry and
// the glass are baked once per room. Only small details move between frames.
const Station=(()=>{
 const {W,H}=Mirror;
 const {round,floor,min,max,cos,sin,sqrt,PI}=Math;
 const palettes=[
   {stone:['#263f57','#38576a','#4d7384','#74949b','#abc0b6','#eddebb','#fff8dc'],
    pond:['#9ed4cb','#549aab','#355d7f','#233d60'],plant:['#244455','#216063','#318178','#63ad7d','#b4d883'],bloom:'#ffba67',sky:'#ffe8ad'},
   {stone:['#433a5d','#614d6c','#816780','#ad8084','#d99c81','#ffc487','#fff0c2'],
    pond:['#f3b598','#b27d94','#68608c','#443958'],plant:['#403858','#3a5365','#447a78','#7ca67d','#f1c774'],bloom:'#ff8155',sky:'#ffd89f'},
   {stone:['#2d3058','#414474','#565d91','#787cb2','#b199b6','#f7bca4','#ffe6be'],
    pond:['#c998cc','#827fc0','#465b92','#262e5a'],plant:['#242e59','#29496c','#32718a','#50abae','#9ce0c2'],bloom:'#ffab96',sky:'#ffc1bf'},
   {stone:['#171e43','#2a3157','#3d4876','#6375a2','#989cd3','#ecb983','#ffe6b8'],
    pond:['#9ba5e5','#5c73b5','#345184','#191f47'],plant:['#1c244b','#274465','#2c6b7a','#5ea9b3','#a7e5dc'],bloom:'#ffb16b',sky:'#ffd98c'},
   {stone:['#162343','#23385a','#365776','#59889d','#83bbca','#c2e1de','#ffebc1'],
    pond:['#8ce5d8','#568fc1','#365e90','#172747'],plant:['#172b4d','#225571','#248187','#59b6ac','#a5e6c8'],bloom:'#ffaf90',sky:'#ffda92'},
   {stone:['#241f4b','#383261','#574e81','#7e70a2','#baa0dd','#f2badf','#ffe6c4'],
    pond:['#d1b6f4','#937bcb','#5a5495','#241e4f'],plant:['#272251','#434878','#426498','#6aafc4','#afe6de'],bloom:'#ffb577',sky:'#ffe098'},
   {stone:['#372e52','#554165','#775b7f','#a06f90','#d39291','#ffbe81','#ffedae'],
    pond:['#f6b398','#ae799c','#695383','#382d54'],plant:['#30294e','#434765','#406c73','#819e80','#f7c778'],bloom:'#ff945b',sky:'#ffd990'},
   {stone:['#213955','#33556a','#477484','#6d9299','#abc7ab','#ffda9d','#fff6ce'],
    pond:['#f0dba0','#6fb8ae','#387890','#243957'],plant:['#234652','#245e55','#378769','#89b96e','#cfe570'],bloom:'#ff9351',sky:'#ffd88c'}
 ];
 function bake(room,index){
   const zone=[0,0,1,1,1,2,2,2,3,3,4,4,5,4,6,7][index];
   const {stone:s,pond:p,plant:l,bloom,sky}=palettes[zone];
   const canvas=document.createElement('canvas');
   canvas.width=W;canvas.height=H;
   const g=canvas.getContext('2d');
   const panes=[],shoals=[],lights=[],steps=[];
   let seed=14687+index*931;
   function rand(a,b){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     return a+floor(seed/4294967296*(b-a+1))
   }
   const even=n=>2*round(n/2);
   function fill(x,y,w,h,c){
     g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))
   }
   function ramp(y,h,...colors){
     const a=g.createLinearGradient(0,y,0,y+h);
     colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));
     return a
   }
   function clip(x,y,w,h){
     g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
   }
   function line(x,y,a,b,c,n=2){
     const count=max(1,round(max(Math.abs(a-x),Math.abs(b-y))/n));
     for(let i=0;i<=count;i++)fill(x+n*round((a-x)/n*i/count),y+n*round((b-y)/n*i/count),n,n,c)
   }
   function dot(x,y,r,c){
     for(let v=-r;v<=r;v+=2){
       const d=even(sqrt(r*r-v*v));fill(x-d,y+v,d*2+2,2,c)
     }
   }
   // Small two-tone leaves. Low silhouettes near walkable edges keep the boots visible.
   function leaf(x,y,side,col){
     fill(x+(side<0?-4:0),y,6,4,l[col]);
     fill(x+side*2+(side<0?-4:0),y+2,6,4,l[col]);
     fill(x+(side<0?-2:0),y,4,2,l[min(4,col+1)]);
   }
   function garden(cx,y,r,h,flowers){
     for(let d=0;d<2;d++){
       for(let x=cx-r;x<cx+r;x+=rand(4,8)){
         const tall=even((1-Math.abs(x-cx)/r*.7)*h*rand(4,10)*.1*(d?.6:1));
         const a=rand(0,1)?1:-1,tip=x+a*even(tall*.3);
         line(x,y-2,tip,y-tall,l[d+1]);
         for(let v=2;v<tall;v+=4)
           leaf(x+a*even(v*.26),y-v-3,rand(0,1)?1:-1,rand(1,2)+d);
         if(flowers&&rand(0,3)===1){
           fill(tip-2,y-tall-4,6,4,bloom);
           fill(tip,y-tall-6,2,4,s[6]);
         }
       }
     }
   }
   function vines(cx,y,r,length){
     for(let x=cx-r;x<cx+r;x+=rand(5,11)){
       let u=x;
       const depth=even(length*(1-Math.abs(cx-x)/r*.74)*rand(4,12)/10);
       for(let k=0;k<depth;k+=4){
         const a=rand(0,1)?1:-1;
         fill(u,y+k,2,6,l[1]);u+=a*2;
         if(k<depth-4&&rand(0,5))leaf(u,y+k,a,rand(1,2)+(k<8?1:0));
       }
     }
   }
   // Buried arcades. Each window is a recessed view into the reservoir.
   function arch(cx,cy,r,base,c){
     fill(cx-r,cy,r*2,base-cy,c);
     for(let v=0;v<r;v+=2){
       const d=even(sqrt(r*r-(v+1)**2));fill(cx-d,cy-v-2,d*2,2,c)
     }
   }
   function windowBay(cx,r,top,base){
     const cy=top+r;
     arch(cx,cy,r+14,base,s[1]);
     arch(cx,cy,r+12,base,s[3]);
     arch(cx,cy+2,r+10,base,s[2]);
     for(let j=-4;j<=4;j++){
       const a=j*PI/10;
       line(cx+even(sin(a)*(r+3)),cy-even(cos(a)*(r+3)),cx+even(sin(a)*(r+10)),cy-even(cos(a)*(r+10)),s[1]);
     }
     arch(cx,cy,r+4,base,s[1]);arch(cx,cy,r+2,base,s[0]);
     arch(cx,cy,r-4,base,ramp(top,base-top,p[0],p[1],p[2]));
     // Refraction streaks and a second, recessed row of columns in the distance.
     const inner=r-4;
     const tilt=1.55+.42*sin(cx*.047),offset=even(18*sin(cx*.035));
     const shafts=[[offset,rand(10,20)],[offset+26,4],[offset+rand(36,74),rand(6,13)]];
     const shade=round(31+26*cos(cx*.008+index*.4));
     for(let x=-inner;x<inner;x+=2){
       const y=cy-even(sqrt(inner*inner-(x+1)**2));
       const bottom=base-y;
       fill(cx+x,y,2,8,p[2]+'59');
       const v=max(y+8,cy+even(x*-.15));
       if((x+r+8)%42<6)fill(cx+x,v,2,base-v,p[2]+'52');
       if((x+r+8)%42<10)fill(cx+x,v,2,4,p[2]+'5f');
       const k=x+r;
       const crest=y+even(bottom*(.71+.062*cos((k+cx)*.16)+.08*sin((k+cx)*.055)));
       fill(cx+x,crest,2,base-crest,p[2]+'89');
       if(rand(0,5)===1)fill(cx+x,crest-rand(2,13),2,14,p[2]+'80');
       for(let [t,len] of shafts){
         const b=max(y,cy+even((t-x-r*.48)*tilt));
         const e=min(base,cy+even((t-x-r*.48+len)*tilt));
         if(e>b)fill(cx+x,b,2,e-b,'#e5fff523')
       }
       g.globalAlpha=shade/255;fill(cx+x,y,2,bottom,p[3]);g.globalAlpha=1;
       if(rand(0,6)===1)fill(cx+x,rand(y+10,base-3),2,2,'#ffffdc88')
     }
     for(const a of [-1,1]){
       const x=cx+a*(r+7);
       fill(x-5,cy,10,base-cy,s[2]);
       fill(x-5,cy,3,base-cy,s[3]);
       fill(x-11,cy-1,22,9,s[1]);
       fill(x-11,cy-2,22,3,s[4]);
       fill(x-9,cy+2,18,3,s[3]);
       fill(x-6,cy+9,12,5,s[0]+'88');
     }
     fill(cx-8,top-14,16,12,s[1]);fill(cx-6,top-14,12,14,s[3]);
     fill(cx-6,top-14,12,3,s[4]);fill(cx-4,top,8,3,s[2]);
     if(r>=44&&sin(cx*.047+index)>.02)
       shoals.push({cx,r:r*.64,y:cy-round(r*.34),phase:rand(0,80)});
   }
   function kelp(cx,y,height){
     const dir=rand(0,1)?1:-1;
     for(let k=0;k<6;k++){
       const h=even(height*rand(4,10)/10),bend=rand(-18,18);
       const c=k<3?p[3]:l[0];
       for(let i=0;i<h;i+=2){
         const f=i/h,u=cx+dir*even(8*sin(f*4+k)+f*bend);
         fill(u,y-i-2,4,4,c);
         if(i%6===0&&i<h-6){
           const a=i%12?1:-1;
           fill(u+a*3,y-i-5,5,4,c);fill(u+a*5,y-i-7,4,4,c);
           if(k>=3)fill(u+a*5,y-i-7,4,2,l[2]+'80')
         }
       }
     }
   }
   function quay(x,y,w,h){
     const base=y+h;
     fill(x,y,w,h,ramp(y,h,s[1],s[2],s[0]));
     for(let v=18;v<h;v+=16){
       for(let u=-(v%32);u<w;u+=40){
         fill(x+u,y+v,38,14,rand(0,1)?s[0]+'36':s[4]+'20');
         if(!rand(0,4))fill(x+u+2,y+v,rand(5,25),2,s[4]+'42')
       }
     }
     // Low quays need smaller bays to keep the spring line above the lake bed.
     const count=max(1,round(w/(h<134?158:205))),span=w/count;
     const r=min(86,even(span/2)-28);
     for(let n=0;n<count;n++)windowBay(x+even(span*(n+.5)),r,y+48,base);
     for(let k=0;k<=count;k++){
       const u=x+even(k*span);
       fill(u-10,y+24,20,h-24,s[1]);
       fill(u-8,y+26,14,h-26,s[2]);
       fill(u-8,y+26,2,h-26,s[3]);
       fill(u-14,y+26,28,14,s[1]);fill(u-14,y+27,28,6,s[3]);
       fill(u-11,y+33,22,4,s[2]);fill(u-8,y+40,16,6,s[0]+'80');
       if(k>0&&k<count){
         const v=y+69;
         fill(u-6,v-16,12,40,s[1]);fill(u-4,v-14,8,36,s[0]);
         fill(u-2,v-10,4,24,sky);
         for(let t of [-4,8])fill(u-5,v+t,10,2,s[1]);
         lights.push([u,v]);
       }
       if(!k||k===count||rand(0,1))vines(u+rand(-12,12),y+25,rand(12,26),rand(36,88))
     }
     // The depth wash and foreground reeds continue below the frame.
     fill(x,y+20,w,h-20,ramp(y+20,h-20,p[3]+'00',p[2]+'22',p[3]+'c9'));
     for(let k=0;k<w;k+=2){
       const d=even(6+6*cos(k*.034)+4*sin(k*.064)+rand(1,7));
       fill(x+k,base-d,2,d,p[3]+'ce');
       if(rand(1,4)===1){
         let u=x+k;
         const length=rand(4,24);
         for(let n=d;n<d+length;n+=4){
           fill(u,base-n,2,6,p[3]);u+=rand(-1,1)*2
         }
       }
     }
     for(let u=0;u<w+1;u+=span){
       kelp(x+round(u)+rand(-18,18),base,rand(35,68));
       if(u+span<=w+1)kelp(x+round(u+span*.33),base,rand(14,27))
     }
     for(const u of [x,x+w-6]){
       fill(u,y+24,6,h-24,s[0]);fill(u+2,y+24,2,h-24,s[3])
     }
   }
   function hanging(x,w,h){
     fill(x,0,w,h,s[0]);
     fill(x+2,0,w-4,h-6,ramp(0,h,s[2],s[3]));
     // Fluted shafts run right down to the underside. The last row is the collision line.
     const n=w>120?3:1;
     for(let j=0;j<n;j++){
       const u=x+round((j+.5)*w/n);
       fill(u-23,0,46,h-18,s[1]);fill(u-21,0,42,h-18,s[3]);
       fill(u-18,0,34,h-32,s[2]);fill(u-14,0,26,h-37,s[1]);
       fill(u-12,0,22,h-41,s[0]);
       for(let k of [-6,0,6])fill(u+k-1,0,2,h-54,s[2]);
       fill(u-3,0,6,h-68,s[3]);
       fill(u-1,0,2,h-68,s[4]);
       for(let a of [-1,1]){
         line(u+a*12,h-63,u,h-48,s[4]);
         line(u+a*12,h-73,u,h-58,s[3]);
       }
       fill(u-2,h-65,6,6,sky)
     }
     fill(x,0,w,h-29,ramp(0,h-29,s[0]+'5c',s[0]+'00'));
     fill(x,h-28,w,14,s[0]);fill(x+2,h-27,w-4,10,s[2]);
     fill(x+2,h-27,w-4,3,s[4]);fill(x+4,h-21,w-8,3,s[3]);
     fill(x+4,h-14,w-8,8,s[1]);
     for(let k of [x+3,x+w-15]){
       fill(k,h-14,12,12,s[3]);fill(k+2,h-9,8,5,s[5])
     }
     fill(x+2,h-3,w-4,2,s[5]);
     vines(x+rand(0,24),-2,17,rand(55,112));
     if(n>1)vines(x+w-5,-2,29,74)
   }
   function deck(x,y,w,d){
     fill(x,y,w,d,s[0]);
     fill(x+2,y+2,w-4,d-6,s[1]);
     fill(x+2,y+11,w-4,3,s[3]);
     if(d>=23){
       fill(x+4,y+15,w-8,d-19,s[2]);
       fill(x+3,y+d-6,w-6,2,s[4]);
       for(let i=18;i<w-15;i+=34){
         fill(x+i,y+15,3,d-20,s[1]);fill(x+i+3,y+15,2,d-20,s[3]);
         if(i+23<w)fill(x+i+7,y+15,16,2,s[1])
       }
     }
     // Irregular sunlit paving stones with tiny chipped edges.
     for(let u=1;u<w-2;){
       let size=rand(26,62);
       if(u+size>w-17)size=w-u-1;
       fill(x+u,y+2,size-1,7,s[4]);
       fill(x+u,y+2,size-2,5,s[5]);
       fill(x+u,y+1,size-2,2,s[6]);
       fill(x+u+1,y+3,2,4,s[6]);
       fill(x+u+size-4,y+5,3,4,s[3]);
       if(!rand(0,2))fill(x+u+rand(4,12),y+6,rand(4,10),2,s[4]);
       u+=size
     }
     for(let a of [0,1]){
       const u=a?x+w-15:x+1;
       fill(u,y+2,14,d-4,s[1]);
       fill(u+2,y+2,10,d-6,s[3]);
       fill(u+2,y+3,3,d-7,s[4]);fill(u,y+1,14,5,s[5]);fill(u,y+1,14,2,s[6]);
       fill(u+3,y+8,8,7,s[1]);fill(u+5,y+9,4,4,sky)
     }
   }
   function lantern(x,y){
     fill(x-5,y-10,10,10,s[0]);fill(x-3,y-53,6,49,s[1]);
     fill(x-1,y-50,2,44,s[4]);
     fill(x-8,y-69,16,22,s[0]);fill(x-6,y-65,12,16,s[4]);
     fill(x-4,y-65,8,14,'#ffb459');fill(x-4,y-62,8,10,'#fff8cb');
     fill(x-10,y-69,20,4,s[0]);fill(x-7,y-72,14,4,s[2]);
     fill(x-4,y-74,8,2,s[3]);fill(x-1,y-78,2,5,s[0]);
     fill(x-9,y-50,18,3,s[0]);fill(x-7,y-47,14,2,s[4]);
     lights.push([x,y-58]);
     for(let k=0;k<x;k+=2)fill(k,y-32+even(8*sin(PI*k/x)),2,2,s[1]);
   }
   function stone([x,y,w,h]){
     const shore=y+h===H;
     clip(x,y,w,h);
     if(!y){hanging(x,w,h);g.restore();return}
     if(shore)quay(x,y,w,h);
     deck(x,y,w,shore?27:h);
     g.restore();
     const exit=room.end[1]===y&&room.end[0]>=x&&room.end[0]<x+w;
     if(shore){
       clip(x,y-20,w,h+20);
       for(let u=rand(18,54);u<w;u+=rand(134,282)){
         const span=min(u-5,w-u-6,rand(16,40));
         if(span<9)continue;
         vines(x+u,y+5,span,rand(23,65));
         if((index!==5&&index!==7)&&(!exit||Math.abs(x+u-room.end[0])>68))garden(x+u,y,span*.72,rand(6,12),false)
       }
       g.restore()
     }else{
       clip(x,y-82,w,h+112);
       if(!x&&!exit){
         lantern(x+(index===0?19:34),y);
         garden(x+22,y,40,34,true);
         garden(x+56,y,16,13,true)
       }
       if(w>200)garden(x+w-51,y,18,9,true);
       if(w>500)for(let u=186;u<w-60;u+=rand(148,227)){
         garden(x+u,y,rand(17,33),rand(8,23),true);
         vines(x+u+9,y+5,rand(12,22),rand(17,33))
       }
       const c=x+(exit?w-19:28);
       vines(c,y+6,24,38);
       if(w>144)vines(x+w-50,y+4,rand(10,22),rand(11,24));
       g.restore()
     }
   }
   // The doorway shares the limestone coping, copper trim and rising sun of the station.
   function gateway(x,y){
     const cy=y-50;
     garden(x-36,y,12,22,true);garden(x+42,y,20,32,true);
     arch(x,cy,36,y,s[0]);arch(x,cy,34,y,s[4]);
     arch(x,cy+2,32,y,s[2]);arch(x,cy,29,y,s[1]);
     arch(x,cy,26,y,s[5]);arch(x,cy+1,24,y,s[0]);
     arch(x,cy+2,21,y,ramp(y-70,70,'#253455','#325574','#407680'));
     fill(x-1,y-38,2,36,'#25345884');
     for(let a of [-1,1]){
       const u=x+a*31;
       fill(u-4,y-46,8,40,s[3]);fill(u-4,y-46,2,40,s[4]);
       fill(u-6,y-51,12,7,s[1]);fill(u-6,y-52,12,3,s[5]);
       fill(u-6,y-9,12,8,s[1]);fill(u-5,y-10,10,3,s[4]);
       fill(x+a*24-1,y-43,2,27,'#ffb056')
     }
     for(let j=-3;j<=3;j++){
       const a=j*.43;
       line(x+even(sin(a)*29),cy-even(cos(a)*29),x+even(sin(a)*34),cy-even(cos(a)*34),s[1])
     }
     dot(x-1,y-81,7,s[1]);dot(x-1,y-81,5,'#f59748');dot(x-1,y-81,3,'#fff5b1');
     fill(x-30,y-4,60,4,s[1]);fill(x-26,y-4,52,3,s[5]);
     garden(x-40,y,11,12,false);garden(x+34,y,14,11,false)
   }
   // The top bevel marks the exact landing height. For two-way glass a faint
   // return at the opposite face also marks the ceiling when jumping below it.
   const rim=['#254c64','#464361','#343464','#222a55','#183858','#333365','#464361','#254c64'][zone];
   const aqua=['#43b2c9','#48bfd0','#69c7ed','#85d4ff','#7be9ee','#84d7ff','#63c6db','#45b6cc'][zone];
   const ice='#effff9';
   function post(x,y,w,h){
     fill(x,y,w,h,ramp(y,h,'#3797ab47','#94edea25','#387da360'));
     for(let v=0;v<h;v+=2){
       const k=v/h;
       const u=even((.79-k*.58)*w);
       fill(x+u,y+v,even(w*(.12-.07*k)),2,'#e9ffff35');
       fill(x+u+even(.15*w),y+v,2,2,'#edffff44');
       if(k<.32)fill(x+3,y+v,even((1-k/.32)*w*.8),2,'#c4fffa23');
       if(k>.65){
         const n=even((k-.65)*1.88*w);
         fill(x+w-3-n,y+v,n,2,'#376da525')
       }
     }
     for(let side of [-1,1]){
       const u=side<0?x:x+w-1;
       fill(u,y,1,h,rim+'bd');fill(u-side,y,1,h,ice+'e0');
       fill(u-side*2,y,1,h,aqua+'cd');
       for(const dy of [1,-1]){
         const a=dy>0?y:y+h-1;
         line(u-side*4,a+dy*17,u-side*19,a+dy*2,ice+'ad',1);
         fill(u-side*7,a+dy*5,2,2,ice+'cc');
         for(let z=0;z<7;z++)fill(u-(side===1?6-z:0),a+dy*z,7-z,1,rim+'a6')
       }
     }
     fill(x,y+h-3,w,1,aqua+'c9');fill(x,y+h-2,w,1,ice+'c5');fill(x,y+h-1,w,1,rim+'bd');
     panes.push([x,y,w,h])
   }
   function bridge([x,y,w,h,kind]){
     const thin=kind==='ledge';
     clip(x,y,w,h);
     if(h>w){
       post(x,y,w,h);
       g.restore();return
     }
     const lip=thin?4:7;
     fill(x,y,w,1,rim);
     fill(x,y+1,w,1,ice);
     fill(x,y+2,w,lip-2,ramp(y+2,lip-2,aqua+'b5',aqua+'61'));
     if(thin){
       // A broken edge and two rising ticks mark the one-way paths.
       const n=round(w/32);
       for(let i=0;i<n;i++){
         const a=x+round(i*w/n),b=x+round((i+1)*w/n);
         fill(a+2,y+lip,b-a-5,1,rim+'ee');
         fill(a+3,y+2,7,1,ice+'a6')
       }
       for(let a of [x+8,x+w-10])steps.push([a,y+lip+4])
     }else{
       fill(x,y+lip-1,w,1,rim+'ac');
       fill(x,y+lip,w,h-lip-1,ramp(y+lip,h-lip,aqua+'29',aqua+'0a'));
       fill(x,y+h-1,w,1,rim+'36');
       for(let u=8;u<w;u+=rand(105,190)){
         const len=rand(12,32);
         for(let v=0;v<h-3;v++){
           fill(x+u-2*v,y+2+v,len,1,ice+(v<lip-2?'58':'21'));
           fill(x+u+len+4-2*v,y+2+v,3,1,ice+(v<lip-2?'95':'32'))
         }
       }
       const n=round(w/168);
       for(let k=1;k<n;k++){
         const a=x+round(w*k/n);
         fill(a-1,y+2,1,lip-2,rim+'70');fill(a,y+2,1,lip-2,ice+'ba');
       }
       panes.push([x,y,w,h])
     }
     for(let side of [-1,1]){
       const u=side<0?x:x+w-4;
       fill(u,y,4,lip+(thin?1:0),rim+'de');fill(u+1,y+1,2,lip-2,thin?ice:sky);
       if(!thin){
         const a=side<0?x:x+w-1;
         fill(a,y+lip,1,h-lip,rim+'75');
         fill(a-side,y+lip,1,h-lip,ice+'88');
         fill(side<0?x:x+w-7,y+h-1,7,1,rim+'87')
       }
     }
     g.restore()
   }
   for(let b of room.walls)if(!b[4])stone(b);
   for(let b of room.walls)if(b[4])bridge(b);
   gateway(...room.end);
   return {index,canvas,shoals,panes,steps,lights,sky,shadow:p[3]}
 }
 let cached;
 function draw(g,s,t){
   if(!cached||cached.index!==s.i)cached=bake(s.m,s.i);
   const {canvas,shoals,panes,steps,lights,sky,shadow}=cached;
   g.save();g.imageSmoothingEnabled=false;g.drawImage(canvas,0,0);
   function fill(x,y,w,h,c){
     g.fillStyle=c;g.fillRect(round(x),round(y),w,h)
   }
   for(let [x,y] of lights){
     g.globalAlpha=.12+sin(t*1.6+x)*.035;
     fill(x-9,y-10,18,20,sky);fill(x-6,y-14,12,28,sky)
   }
   g.globalAlpha=1;
   for(let {cx,r,y,phase} of shoals){
     // Let fish turn before reaching the stone jambs, keeping each shoal inside its bay.
     const angle=t*.36+phase;
     for(let n=0;n<3;n++){
       const a=angle-n*.48,dir=cos(a)<0?-1:1;
       const x=cx+r*sin(a),v=y+sin(a*4)*3+[0,8,-5][n];
       const c=shadow+(n?'a8':'c8'),tail=x-dir*(n?6:8);
       fill(x-(n?4:5),v,n?8:10,2,c);fill(x-2,v-2,n?4:6,2,c);
       fill(tail,v-1,2,3,c);fill(tail-dir*2,v-2,2,4,c);
       if(!n)fill(x+dir*3,v,1,1,sky)
     }
   }
   for(let [x,y,w,h] of panes){
     if(h>w){
       for(let j=0;j<9;j++){
         const a=j*1.97+t*.75;
         const v=(j*47+t*9)%(h-16);
         const u=x+18+((j*33)%(w-36))+sin(a)*4;
         fill(u,y+h-v-9,2,2,'#d8fff9b8');
         if(j%3===1)fill(u-2,y+h-v-5,2,2,'#fffacf87')
       }
     }else{
       for(let j=0;j<w;j+=166){
         const a=t*1.25+j*.17+x, u=x+j+56+sin(a*.35)*24;
         if(u>x+w-22)continue;
         g.globalAlpha=.34+.31*sin(a);
         fill(u-9,y+2,18,1,'#fffbe7');
         fill(u,y+1,2,3,'#ffffff');
       }
       g.globalAlpha=1
     }
   }
   for(const [x,y] of steps){
     const v=y+round(sin(t*3)*1.5);
     for(let k=-2;k<=2;k++){
       const a=v+Math.abs(k)*2;
       fill(x+k*2,a,2,3,'#204964ae');fill(x+k*2,a,2,1,'#e3fffb')
     }
   }
   g.restore()
 }
 return {draw}
})();
