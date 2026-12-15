// Standalone side story. Playable without a main-game save.
const Rooms=[
 {duet:true,title:'摆渡人',start:[319,408],end:[1052,274],walls:[[0,408,344,92],[976,274,144,226]],
  glass:[[324,201,0,141,186]],rail:[68,261,408],lampStart:261,pushRate:1.24,echoLamp:true,
  task:'灯在岸上，影子在河上。谁来送你过去？',
  tips:['往左推灯，看看金边往哪儿走。可以把灯推回来，也可以按 T 重来。','回声能和你推动同一盏灯。想好自己上船要花多久，把这段等待也录进去。','在出发点按 F，等一秒，向左推灯到底，再按 F。立刻向右跳上金边，松开方向键，靠岸后向右跳。']},
 {duet:true,title:'桥走以后',start:[165,388],end:[1046,255],walls:[[0,388,291,112],[726,255,394,245]],
  glass:[[485,165,0,223,482]],seams:[[748,0,255,165,70]],optical:0,lampX:943,faceAim:true,
  task:'一面墙只能开一个洞。光和你，都要从这里经过。',
  tips:['让右边的灯照到透镜上。再把洞挪到墙脚，看看桥会怎样。','光桥会消失，回声却记得走过的路。它的头顶也比桥面高一点。','在左岸按 F，在光线处开洞，等一秒，再走到对面墙下。按 F 回溯，在墙脚开洞，原地跳到回声头上。到墙边后向右跳。']},
];
if(typeof module!=='undefined')module.exports=Rooms;
