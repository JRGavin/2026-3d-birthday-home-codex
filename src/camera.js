import { Box3, Ray, Vector3 } from 'three';
import { fixedWalls, slider, walls, wallParts, wallBox } from './floorplan.js';

const margin=.105,ceiling=2.78;
/** 将平面图矩形扩展成含镜头近裁剪面的三维碰撞体。 */
function volume(rect,low,high){
  return new Box3(new Vector3(rect.x-rect.w/2,low,rect.z-rect.d/2),new Vector3(rect.x+rect.w/2,high,rect.z+rect.d/2)).expandByScalar(margin);
}
/** 在合批前记录家具各实体的世界包围盒，保留吊柜、镂空和桌面下方的高度差。 */
function furnitureBounds(root){
  const parts=[],extent=new Vector3(),bounds=new Box3();root.updateWorldMatrix(true,true);
  root.traverse(o=>{
    if(o.isMesh){
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);box.getSize(extent);
      if(Math.max(extent.x,extent.y,extent.z)>.18&&box.max.y>.48){box.expandByScalar(margin);bounds.union(box);parts.push(box);}
    }
  });
  return {parts,bounds};
}
/** 只收短人物与相机之间的视距。墙、门窗、柜体均保留其正常的深度遮挡。 */
export function cameraBarriers(furniture,appliance,hinge){
  const solids=fixedWalls.map(w=>volume(w,0,ceiling)),opaque=[];
  // 玻璃会挡住镜头本身，但透过玻璃能看见花架。标记只受实墙、窗台和门楣遮挡。
  for(const w of walls)for(const [a,b,type] of wallParts(w)){
    const rect=wallBox(w,a,b);
    if(type==='pass'||type==='slider'){const header=volume(rect,2.20,ceiling);solids.push(header);opaque.push(header);}
    else if(type==='window'||type==='high')opaque.push(volume(rect,0,type==='high'?1.53:.91),volume(rect,2.44,ceiling));
    else opaque.push(volume(rect,0,type==='rail'?.28:ceiling));
  }
  const groups=furniture.map(furnitureBounds).filter(g=>g.parts.length),ray=new Ray(),point=new Vector3(),panel=volume({x:0,z:slider.z+.048,w:(slider.b-slider.a)/2,d:.07},0,2.22);
  const fridge=new Box3(new Vector3(-.55,0,-.49),new Vector3(.55,2.04,.48)).applyMatrix4(appliance.matrixWorld).expandByScalar(margin);
  const localDoor=new Box3(new Vector3(-.035,.045,-.07),new Vector3(1.04,2.06,.14)),movingDoor=new Box3();
  /** 按动画后的真实位置更新两扇活动门。 */
  function update(slideX){
    panel.min.x=slideX-margin;panel.max.x=slideX+(slider.b-slider.a)/2+margin;
    hinge.updateWorldMatrix(true,false);movingDoor.copy(localDoor).applyMatrix4(hinge.matrixWorld).expandByScalar(margin);
  }
  /** 求相机探杆到最近实体的距离，房屋结构也可单独用于标记遮挡检查。 */
  function clearance(origin,end,visibility=false){
    ray.origin.copy(origin);ray.direction.subVectors(end,origin);const length=ray.direction.length();ray.direction.divideScalar(length||1);
    let limit=length;
    const hit=box=>{if(box.containsPoint(origin))limit=0;else if(ray.intersectBox(box,point))limit=Math.min(limit,origin.distanceTo(point));};
    for(const box of visibility?opaque:solids)hit(box);
    if(!visibility){hit(panel);hit(fridge);hit(movingDoor);for(const g of groups)if(ray.intersectsBox(g.bounds))for(const box of g.parts)hit(box);}
    return limit;
  }
  /** 即时收回受阻镜头，并把近裁剪面留在天花和墙体内侧。 */
  function constrain(origin,eye){
    eye.y=Math.min(ceiling-margin,Math.max(margin,eye.y));
    const distance=origin.distanceTo(eye),safe=clearance(origin,eye);
    if(safe<distance)eye.lerp(origin,1-Math.max(0,safe-.008)/distance);
    return eye;
  }
  return {constrain,clearance,update};
}
