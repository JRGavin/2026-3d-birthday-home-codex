import * as T from 'three';
import { V,batch,box,group,mesh,random,surface,texture } from './model.js';
import { garden,woodTile,sky } from './decor.js';
import { rooms,walls,wallParts } from './floorplan.js';
import { cameraBarriers } from './camera.js';
import { furnish } from './furnishings.js';
import { keepsakes } from './keepsakes.js';

const height=2.78,plaster='#efede5',skirt='#d8d3c7',frame='#363b39';
/** 柔和的石纹、细颗粒和错落色差共用一张无缝四砖贴图。 */
function tiles(colors,marble){
  const map=texture(768,768,(c,w)=>{
    const rng=random(389);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const x=i*384,y=j*384;c.save();c.beginPath();c.rect(x,y,384,384);c.clip();c.fillStyle=colors[(i+2*j)%colors.length];c.fillRect(x,y,384,384);
      for(let k=0;k<900;k++){c.fillStyle=k%3?'#ffffff10':'#5e635e0c';c.fillRect(x+rng()*384,y+rng()*384,rng()*5+1,1);}
      if(marble)for(let k=0;k<8;k++){const yy=y+rng()*500;c.strokeStyle=k%3?'#f7f7f019':'#7e847c0c';c.lineWidth=1+rng()*2;c.beginPath();c.moveTo(x-5,yy);c.bezierCurveTo(x+130,yy-80,x+225,yy-22,x+398,yy-130);c.stroke();}
      c.strokeStyle='#8e8d8240';c.lineWidth=2;c.strokeRect(x,y,384,384);c.restore();
    }
  });map.wrapS=map.wrapT=T.RepeatWrapping;return surface(map);
}
/** 横向和纵向墙体都沿局部 X 建模，窗洞和实际可通行门洞分别建造。 */
function wallModel(scene,w){
  const g=group(scene,w.axis==='x'?0:w.at,0,w.axis==='x'?w.at:0);if(w.axis==='z')g.rotation.y=-Math.PI/2;
  let door;
  for(const [a,b,type] of wallParts(w)){
    const width=b-a,x=(a+b)/2;
    if(type==='wall'){box(g,x,height/2,0,width,height,.13,plaster);box(g,x,.058,0,width,.116,.153,skirt);continue;}
    if(type==='rail'){
      box(g,x,.14,0,width,.28,.13,plaster);box(g,x,1.02,0,width,.042,.061,frame);
      const n=Math.ceil(width/.79);for(let j=0;j<=n;j++)box(g,a+width*j/n,.65,0,.028,.77,.038,frame);
      box(g,x,.31,0,width,.032,.04,frame);continue;
    }
    const window=type==='window'||type==='high',sill=window?(type==='high'?1.53:.91):0,top=window?2.44:2.23;
    if(window){box(g,x,sill/2,0,width,sill,.13,plaster);box(g,x,sill+.008,0,width+.045,.045,.23,'#d8d2c5');}
    box(g,x,(height+top)/2,0,width,height-top,.13,plaster);
    const trim=window||type==='slider'?frame:'#baa78d';
    for(const xx of [a+.021,b-.021])box(g,xx,(top+sill)/2,0,.043,top-sill,.153,trim);
    box(g,x,top-.016,0,width,.042,.153,trim);
    if(window){box(g,x,sill+.05,0,width,.048,.11,frame);box(g,x,(top+sill)/2,0,.045,top-sill,.066,frame);box(g,x,top-.37,0,width,.030,.060,frame);}
    if(type==='entry'){box(g,x,1.09,0,width-.085,2.17,.077,'#b39775',1);box(g,x,1.10,.054,width-.21,1.92,.015,'#c4aa86',1);box(g,x+.29,1.03,-.065,.145,.028,.08,frame);}
    if(type==='slider'){
      const half=width/2;
      for(const moving of [false,true]){
        const pane=group(moving?scene:g,moving?a:x,0,moving?w.at+.048:-.022);if(moving)door=pane;
        for(const xx of [.022,half/2,half-.022])box(pane,xx,1.10,0,.037,2.20,.043,frame);
        for(const yy of [.045,.92,1.83,2.19])box(pane,half/2,yy,0,half,.038,.046,frame);
        if(moving)box(pane,.086,1.03,.042,.027,.201,.057,'#776e5f',1);
      }
      box(g,x,.016,0,width,.027,.145,'#aaa79b');
    }
  }
  batch(g);if(door)batch(door);return door;
}
/** 从酷家乐平面图建立连续房间，并把礼物与近景相机放回家具旁边。 */
export function makeHouse(scene,picture){
  sky(scene);const outside=group(scene);garden(outside);outside.position.y=-.13;outside.renderOrder=1;batch(outside,9);
  const floor=group(scene),ceilings={},groups={},obstacles=[],spots={};
  const mats={wood:woodTile(),white:tiles(['#e7e7e0','#e2e4de','#e8e8e3','#e6e5de'],true),terrace:tiles(['#d9ceba','#ddd2c1','#ded4c2','#d9cfbc'],false)};
  for(const [name,l,t,r,b,type] of rooms){
    const x=(l+r)/2,z=(t+b)/2,w=r-l,d=b-t;groups[name]??=group(scene);ceilings[name]??=group(scene);
    box(floor,x,-.11,z,w,.20,d,'#b4aa98');const geo=new T.PlaneGeometry(w,d),uv=geo.attributes.uv;
    for(let i=0;i<4;i++){const u=l+w*uv.getX(i),v=b-d*uv.getY(i);uv.setXY(i,u/(type==='wood'?3.6:1.22),-v/(type==='wood'?1.2:1.22));}
    mesh(floor,geo,mats[type],x,.005,z).rotation.x=-Math.PI/2;
    if(name!=='阳台'){const ceiling=box(ceilings[name],x,height+.049,z,w,.093,d,'#f1eee6');ceiling.castShadow=false;}
  }
  const door=walls.map(w=>wallModel(scene,w)).find(Boolean);
  const wallDecor={tv:group(scene),art:group(scene)},block=(x,z,w,d)=>obstacles.push({x,z,w,d});
  furnish(groups,picture,block,wallDecor);
  const items=keepsakes(scene,picture),fridgePoint=(x,y,z)=>items.appliance.localToWorld(V(x,y,z));
  const base=fridgePoint(0,0,.034);block(base.x,base.z,.80,.84);
  const furniture=[...Object.values(groups),...Object.values(wallDecor)];
  const barriers=cameraBarriers(furniture,items.appliance,items.hinge);
  for(const g of furniture)batch(g);batch(floor,3.8);
  const add=(id,name,room,anchor,stand,look,eye)=>{spots[id]={id,name,room,anchor,stand,look,eye};};
  add('gift','红丝带礼盒','客厅',V(0,1.05,-.30),V(-.38,0,.61),V(0,.81,-.30),V(-.53,1.49,.84));
  const book=items.album.position;
  add('album','窗边画册','北次卧',V(book.x,book.y+.30,book.z),V(book.x+.21,0,book.z+.74),V(book.x-.02,book.y+.08,book.z),V(book.x+.17,book.y+1.00,book.z+.98));
  add('cake','冰箱里的甜点','厨房',fridgePoint(.01,1.65,.55),fridgePoint(.16,0,1.25),fridgePoint(.01,1.16,.14),fridgePoint(.18,1.55,1.88));
  add('door','阳台门','阳台入口',V(-1.07,1.52,-2.04),V(-1.04,0,-1.61),V(-.86,1.13,-2.04),V(-.74,1.57,-.46));
  add('plant','阳台花架','阳台',V(1.40,1.53,-2.99),V(.86,0,-2.90),V(1.41,1.01,-2.97),V(.32,1.47,-2.56));
  return {...items,door,spots,obstacles,barriers,ceilings};
}
