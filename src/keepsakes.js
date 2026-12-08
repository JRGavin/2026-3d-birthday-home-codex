import * as T from 'three';
import { albumSill } from './floorplan.js';
import { V,batch,box,cord,group,mesh,oval,tube } from './model.js';

/** 可动礼物使用独立支点，保证翻页、开盒和冰箱门能分别运动。 */
export function keepsakes(scene,picture){
  const present=group(scene,.00,.498,-.30);
  const paper='#e8d9bc',red='#a43940';
  box(present,0,.026,0,.67,.052,.50,paper,1);
  for(const z of [-.232,.232])box(present,0,.165,z,.67,.29,.038,paper,1);
  for(const x of [-.315,.315])box(present,x,.165,0,.04,.29,.45,paper);
  for(const z of [-.255,.255])box(present,0,.158,z,.087,.30,.008,red);
  batch(present);
  const lid=group(present,0,.322,0),note=group(present,0,.085,0);
  box(lid,0,0,0,.716,.08,.548,paper,1);box(lid,0,.046,0,.09,.012,.548,red);box(lid,0,.048,0,.714,.014,.075,red);
  // 丝带用扁平带面卷出蝴蝶结，比圆管更接近缎带。
  for(const sign of [-1,1]){
    const curve=new T.CatmullRomCurve3([V(0,.08,0),V(sign*.12,.225,-.013),V(sign*.234,.199,-.020),V(sign*.23,.121,-.025),V(sign*.09,.083,0),V(0,.078,0)]);
    const pts=curve.getPoints(24),verts=[],idx=[],uv=[];pts.forEach((v,i)=>{verts.push(v.x,v.y,v.z-.025,v.x,v.y,v.z+.025);uv.push(i/24,0,i/24,1);if(i<24)idx.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3);});
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(lid,geo,new T.MeshStandardMaterial({color:red,side:T.DoubleSide,roughness:.44}),0,0,0);
  }
  box(lid,0,.105,0,.084,.075,.074,red,2);box(note,0,0,0,.49,.021,.31,'#fff2cb',1);oval(note,.02,.018,0,.052,.014,.05,'#a44446');
  cord(note,[V(-.224,.013,-.13),V(-.12,.014,-.059),V(.012,.014,.006),V(.124,.014,-.056),V(.224,.013,-.13)],.004,'#c0aa84');
  const album=group(scene,albumSill.x+.27,albumSill.top,albumSill.z);
  box(album,0,.036,0,.51,.066,.40,'#ebdfc8',1);box(album,0,.005,0,.53,.015,.42,'#657d66',1);
  batch(album);
  const cover=group(album,-.255,.074,0);
  box(cover,.255,0,0,.53,.024,.424,'#65816f',1);box(cover,.255,.015,0,.225,.007,.142,'#d5c49a',1);box(cover,.255,.022,0,.16,.008,.013,'#8d8464');
  const rightPage=picture.clone(),leftPage=picture.clone();rightPage.repeat.x=.5;rightPage.offset.x=.5;leftPage.repeat.x=.5;
  const sheet=mesh(album,new T.PlaneGeometry(.473,.369),new T.MeshBasicMaterial({map:rightPage}),0,.075,0);sheet.rotation.x=-Math.PI/2;
  const inner=mesh(cover,new T.PlaneGeometry(.465,.369),new T.MeshBasicMaterial({map:leftPage}),.255,-.014,0);inner.rotation.x=Math.PI/2;inner.rotation.z=Math.PI;
  // 冰箱朝向厨房中间的过道，门轴、甜点和特写共用同一个局部坐标系。
  const appliance=group(scene,-2.31,0,.16);appliance.rotation.y=-Math.PI/2;appliance.scale.set(.76,.99,.76);
  const fridge=group(appliance),hinge=group(appliance,-.50,0,.46);
  for(const x of [-.49,.49])box(fridge,x,1.01,0,.09,1.98,.94,'#dddcc9',1);
  box(fridge,0,1.01,-.43,1.05,1.96,.10,'#cbd0be');for(const y of [.16,.58,.99,1.65,1.97])box(fridge,0,y,0,1.02,.07,.91,'#e6e5d6',1);
  for(let j=0;j<3;j++){tube(fridge,-.29+j*.24,.77,-.09,.068,.065,.28,['#d7aa7e','#cbae97','#b6bea0'][j]);tube(fridge,-.29+j*.24,.921,-.09,.069,.069,.03,'#c2c5ac');}
  box(hinge,.50,1.04,0,1.035,1.96,.13,'#e2e6d7',2);box(hinge,.50,.55,.072,.965,.021,.014,'#a9b09d');box(hinge,.881,1.14,.104,.052,.46,.066,'#acb09d',1);
  const magnet=box(hinge,.36,1.49,.077,.21,.25,.015,'#f5e3bb',1);magnet.rotation.z=.13;oval(hinge,.34,1.58,.088,.027,.027,.011,'#b97763');
  const cake=group(fridge,.01,1.032,.095);tube(cake,0,.017,0,.261,.255,.034,'#cad3bf');tube(cake,0,.109,0,.202,.205,.16,'#ddb08f');tube(cake,0,.186,0,.204,.204,.034,'#f4deca');
  for(let j=0;j<6;j++){const a=j*Math.PI/3;oval(cake,Math.cos(a)*.145,.215,Math.sin(a)*.145,.047,.051,.047,j%2?'#bc5352':'#fbecd7');}
  tube(cake,0,.281,0,.016,.016,.17,'#cb917c');
  for(const g of [lid,note,cover,fridge,hinge])batch(g);
  const glow=oval(appliance,.01,1.43,.095,.020,.047,.020,new T.MeshBasicMaterial({color:'#ffe18b'}));
  return {lid,note,cover,hinge,sheet,glow,present,album,fridge,appliance};
}
