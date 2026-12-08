import { Vector3 } from 'three';
import { rooms, fixedWalls, gate, roomAt, slider } from './floorplan.js';

const step=.14,left=Math.min(...rooms.map(r=>r[1])),back=Math.min(...rooms.map(r=>r[2]));
const columns=Math.ceil((Math.max(...rooms.map(r=>r[3]))-left)/step)+1,rows=Math.ceil((Math.max(...rooms.map(r=>r[4]))-back)/step)+1;
/** 点击、键盘与摇杆共用实际户型和家具边界。 */
export function navigation(obstacles,isDoorOpen,panelX=()=>isDoorOpen()?(slider.a+slider.b)/2:slider.a) {
  const fixed=[...fixedWalls,...obstacles],radius=.25,slidingPanel={...gate};
  const hits=(o,x,z)=>Math.abs(o.x-x)<o.w/2+radius&&Math.abs(o.z-z)<o.d/2+radius;
  const passable=(x,z)=>!!roomAt(x,z)&&!fixed.some(o=>hits(o,x,z));
  // 户型固定，仅活动扇影响通行。两张网格在进屋时一次生成，点击时直接搜索。
  const grids=[new Uint8Array(columns*rows),new Uint8Array(columns*rows)];
  for(let i=0;i<grids[0].length;i++){const x=left+i%columns*step,z=back+Math.floor(i/columns)*step;if(passable(x,z)){grids[1][i]=1;grids[0][i]=Number(!hits(gate,x,z));}}
  /** 连续坐标的碰撞检查，沿墙滑动时仍保留人物半径。 */
  function clear(x,z){return passable(x,z)&&(isDoorOpen()||!hits(gate,x,z));}
  /** 用线段与扩展后的碰撞矩形求交，斜走时也不会擦穿门框的角。 */
  function crosses(a,b,o){
    const dx=b.x-a.x,dz=b.z-a.z,w=o.w/2+radius,d=o.d/2+radius;
    if((dx===0&&Math.abs(a.x-o.x)>=w)||(dz===0&&Math.abs(a.z-o.z)>=d))return false;
    const x0=dx?(o.x-w-a.x)/dx:-Infinity,x1=dx?(o.x+w-a.x)/dx:Infinity;
    const z0=dz?(o.z-d-a.z)/dz:-Infinity,z1=dz?(o.z+d-a.z)/dz:Infinity;
    return Math.max(0,Math.min(x0,x1),Math.min(z0,z1))<Math.min(1,Math.max(x0,x1),Math.max(z0,z1));
  }
  /** 所有外墙均为封闭边界，合法起终点间只需检测是否穿过实体。 */
  function line(a,b){return !fixed.some(o=>crosses(a,b,o))&&(isDoorOpen()||!crosses(a,b,gate));}
  const pos=i=>new Vector3(left+i%columns*step,0,back+Math.floor(i/columns)*step);
  /** 将起终点落在最近且可从真实位置直达的网格上。 */
  function nearest(p) {
    const col=Math.round((p.x-left)/step),row=Math.round((p.z-back)/step);let best=-1,dist=Infinity;
    for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){const x=col+k,z=row+j;if(x<0||x>=columns||z<0||z>=rows)continue;const id=z*columns+x,q=pos(id),d=q.distanceToSquared(p);if(clear(q.x,q.z)&&d<dist&&line(p,q)){dist=d;best=id;}}
    return best;
  }
  /** 用八方向搜索避开沙发、餐桌和关着的阳台门。 */
  function path(from,to) {
    if(!clear(to.x,to.z))return [];
    if(line(from,to))return [to.clone()];
    const first=nearest(from),last=nearest(to);
    if(first<0||last<0)return [];
    const grid=grids[Number(isDoorOpen())],queue=[first],prev=new Int32Array(columns*rows).fill(-1);prev[first]=first;
    for(let head=0;head<queue.length&&prev[last]<0;head++){
      const id=queue[head];
      for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]){
        const x=id%columns+dx,z=Math.floor(id/columns)+dz,n=z*columns+x;
        if(x<0||x>=columns||z<0||z>=rows||prev[n]>=0)continue;
        if(!grid[n]||(dx&&dz&&(!grid[id+dx]||!grid[id+dz*columns])))continue;prev[n]=id;queue.push(n);
      }
    }
    if(prev[last]<0)return [];
    const chain=[to.clone()];for(let id=last;id!==first;id=prev[id])chain.push(pos(id));chain.push(pos(first));chain.reverse();
    const out=[];let origin=from;for(let i=0;i<chain.length;){let j=i;while(j+1<chain.length&&line(origin,chain[j+1]))j++;out.push(chain[j]);origin=chain[j];i=j+1;}return out;
  }
  /** 路线可提前规划，人物要等活动门扇真正滑过预计落脚点再迈步。 */
  function doorClear(x,z){slidingPanel.x=panelX()+slidingPanel.w/2;return !hits(slidingPanel,x,z);}
  return {clear,path,doorClear};
}
