// Per-frame optical geometry shared by drawing, collision and the lamp indicator.
// Evaluate purely from the room clock so a rewind restores the same wave phase.
const Optics=(()=>{
 const sweepPeriod=420;
 function project(source,idx,world,sweep){
   const [cx,cy,offset,depth,width]=source;
   const delta=sweep?207*Math.cos((world-54)*Math.PI*2/sweepPeriod):-offset;
   const ly=sweep?89:cy-89;
   // Follow the ray from the lens through the centre of the object to the screen.
   const lx=cx+delta*(cy-ly)/depth;
   return {id:'light'+idx,cx,cy,lx,ly,sweep,
     x:cx-delta,y:cy+depth,w:sweep?174:width,lit:true};
 }
 function calculate(s){
   const m=s.m;
   if(!m.glass)return [];
   if(m.optical==null)return m.glass.map((source,i)=>{
     let a=project(source,i,s.world||0,!!m.dual);
     if(m.rail&&i===0){
       a.lx=(s.lens??m.rail[0])+32;a.ly=145;
       a.x=a.cx+(a.cx-a.lx)*(a.y-a.cy)/(a.cy-a.ly)
     }
     return a;
   });
   const [sx,top,bottom,center,h]=(s.seams||m.seams)[m.optical];
   const relay=m.box==='arc',ly=relay?154:165;
   // The beam's four-pixel core must clear both edges of the actual aperture.
   const clear=ly<top||ly>bottom||(s.open===m.optical&&Math.abs(center-ly)+2<=h/2);
   const [cx,cy,dx,dy,w]=relay?[s.b.x,s.b.y,10,163,157]:m.glass[0];
   // A return mirror energises the entire screen, but the moving crate has
   // to intersect its light sheet. Only the illuminated part can be ridden.
   const lit=clear&&Math.abs(cy-ly)<=24;
   const lx=m.lampX??(relay?924:250);
   return [{id:'light0',cx,cy,x:cx+dx,y:cy+dy,w,lit,
     ray:{sx,ly,clear,relay,lx,end:relay?220:cx+(lx>sx?21:-21)}}];
 }
 return {calculate,sweepPeriod};
})();
if(typeof module!=='undefined')module.exports=Optics;
