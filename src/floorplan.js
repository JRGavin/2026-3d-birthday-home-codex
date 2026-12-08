// 米制坐标来自户型图的标注，X 向右，Z 向下。客餐厅和主卧分别拼成连续的折形地面。
export const rooms=[
  ['阳台',-4.18,-3.58,1.92,-2.04,'terrace'],['厨房',-4.18,-2.04,-1.85,.74,'wood'],['玄关',-4.18,.74,-1.85,2.08,'wood'],
  ['客厅',-1.85,-2.04,1.92,2.38,'wood'],['过道',1.92,1.16,4.83,2.38,'wood'],['餐厅',-1.85,2.38,1.13,4.66,'wood'],
  ['北次卧',1.92,-2.04,4.83,1.16,'wood'],['主卫',4.83,-1.32,6.61,1.16,'white'],['公卫',1.13,2.38,2.95,4.66,'white'],
  ['南次卧',2.95,2.38,5.92,5.74,'wood'],['主卧',4.83,1.16,9.52,2.38,'wood'],['主卧',5.92,2.38,9.52,5.06,'wood']
];
// 同一份墙段供建模和行走碰撞使用，门洞按图留出净宽。
const H=(at,a,b,...holes)=>({axis:'x',at,a,b,holes}), Z=(at,a,b,...holes)=>({axis:'z',at,a,b,holes});
// 北次卧的窗台同时定位画册、台面和行走边界。
export const albumSill={x:3.20,z:-1.75,width:1.58,depth:.43,top:.95};
export const slider={a:-1.55,b:1.04,z:-2.04};
export const walls=[
 H(-3.58,-4.18,1.92,[-4.10,1.84,'rail']),Z(-4.18,-3.58,-2.04,[-3.50,-2.12,'rail']),Z(1.92,-3.58,-2.04,[-3.50,-2.12,'rail']),
 H(-2.04,-4.18,-1.85,[-3.98,-2.10,'window']),H(-2.04,-1.85,1.92,[slider.a,slider.b,'slider']),
 H(-2.04,1.92,4.83,[2.18,4.50,'window']),Z(-4.18,-2.04,.74),Z(-1.85,-2.04,.74),
 H(.74,-4.18,-1.85,[-3.94,-2.45,'pass']),Z(-4.18,.74,2.08,[.87,1.86,'entry']),H(2.08,-4.18,-1.85),Z(-1.85,2.08,4.66),
 H(4.66,-1.85,1.13,[-1.32,.69,'window']),Z(1.13,2.38,4.66),H(2.38,1.13,2.95,[1.94,2.84,'pass']),H(4.66,1.13,2.95,[1.52,2.58,'high']),
 Z(1.92,-2.04,1.16),Z(4.83,-2.04,1.16),H(1.16,1.92,4.83,[3.86,4.72,'pass']),
 H(-1.32,4.83,6.61,[5.16,6.30,'high']),Z(6.61,-1.32,1.16),H(1.16,4.83,6.61,[5.62,6.50,'pass']),
 Z(4.83,1.16,2.38,[1.31,2.24,'pass']),H(1.16,6.61,9.52),Z(9.52,1.16,5.06,[2.42,4.63,'window']),H(5.06,5.92,9.52,[6.28,9.14,'window']),
 H(2.38,2.95,5.92,[3.09,4.03,'pass']),Z(2.95,2.38,5.74),Z(5.92,2.38,5.74),H(5.74,2.95,5.92,[3.28,5.65,'window'])
];
/** 查找人物脚下所在房间。 */
export function roomAt(x,z){return rooms.find(([,l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b)?.[0];}
/** 逐段分出实墙、窗和门洞，保留每段所在轴与中心线。 */
export function wallParts(w){
  const parts=[];let start=w.a;
  for(const [a,b,type] of w.holes){if(a>start)parts.push([start,a,'wall']);parts.push([a,b,type]);start=b;}
  if(start<w.b)parts.push([start,w.b,'wall']);return parts;
}
/** 用与墙体厚度一致的矩形描述碰撞边界。 */
export function wallBox(w,a,b){return w.axis==='x'?{x:(a+b)/2,z:w.at,w:b-a,d:.13}:{x:w.at,z:(a+b)/2,w:.13,d:b-a};}
export const fixedWalls=walls.flatMap(w=>wallParts(w).filter(([, ,t])=>t!=='pass').map(([a,b,t])=>wallBox(w,t==='slider'?(a+b)/2:a,b)));
export const gate=wallBox({axis:'x',at:slider.z},slider.a,(slider.a+slider.b)/2);
