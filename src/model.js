import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const colors = new Map();
const cube = new T.BoxGeometry(), cushion = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 3, .13), 1e-7), soft = mergeVertices(new RoundedBoxGeometry(1, 1, 1, 2, .045), 1e-7);
const sphere = new T.SphereGeometry(1, 18, 13), cylinders = new Map();
const batchMaterials = new WeakMap(), paintedMaterial = new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
/** 同色表面共用材质，方便把静态家具合并绘制。 */
export function mat(color) {
  if (typeof color !== 'string') return color;
  if (!colors.has(color)) {const m=new T.MeshStandardMaterial({color,roughness:.86});colors.set(color,m);batchMaterials.set(m,paintedMaterial);}
  return colors.get(color);
}
/** 把子部件放在家具的局部坐标中。 */
export function group(parent, x=0, y=0, z=0) {
  const g = new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
}
/** 按照实际尺寸放置模型。 */
export function mesh(p, geo, material, x, y, z, w=1, h=1, d=1) {
  const m = new T.Mesh(geo, mat(material)); m.position.set(x,y,z); m.scale.set(w,h,d); m.castShadow = true; m.receiveShadow = true; p.add(m); return m;
}
export const box = (p,x,y,z,w,h,d,c,round=0) => mesh(p,round===2?cushion:round?soft:cube,c,x,y,z,w,h,d);
export const oval = (p,x,y,z,w,h,d,c) => mesh(p,sphere,c,x,y,z,w,h,d);
/** 参数使用上下半径，便于制作灯罩和花盆。 */
export function tube(p,x,y,z,top,bottom,height,c,n=28) {
  const key=[top,bottom,n].join('/');
  if(!cylinders.has(key)) cylinders.set(key,new T.CylinderGeometry(top,bottom,1,n));
  return mesh(p,cylinders.get(key),c,x,y,z,1,height,1);
}
/** 沿两个端点连接木杆、枝条或细金属架。 */
export function rod(p,a,b,r,c) {
  const delta=b.clone().sub(a), mid=a.clone().lerp(b,.5);
  const m=tube(p,mid.x,mid.y,mid.z,r,r,delta.length(),c,9); m.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize()); return m;
}
/** 把丝带或细绳沿样条弯成平滑弧线。 */
export function cord(p,points,r,color) {
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),24,r,8,false),color,0,0,0);
}
/** 在浏览器绘图后直接贴到模型上，离线文件也能使用纹理。 */
export function texture(width,height,paint) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;paint(canvas.getContext('2d'),width,height);
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
/** 确定性的微小差异，让铺板、树叶和织物在每次进屋时一致。 */
export function random(seed) { return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296); }
/** 家具接地和室内间接光采用柔边阴影补足。 */
const shadowTex = texture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);g.addColorStop(0,'rgba(58,40,25,.62)');g.addColorStop(.51,'rgba(60,42,27,.36)');g.addColorStop(1,'rgba(60,42,27,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
const contactMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.67,polygonOffset:true,polygonOffsetFactor:-1});
export function contact(p,x,z,w,d,y=.017) {
  const m=mesh(p,new T.PlaneGeometry(1,1),contactMat,x,y,z,w,d,1);m.rotation.x=-Math.PI/2;m.castShadow=false;m.receiveShadow=false;return m;
}
/** 纯色写入顶点，贴图和特殊材质独立合并。大场景按区域分组以便镜头剔除。 */
export function batch(root, cellSize=0) {
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(),transform=new T.Matrix4(),parts=new Map(),old=[],groups=[];
  root.traverse(o=>{
    if(o!==root&&o.isGroup)groups.push(o);
    if(o.isMesh&&!o.material.transparent&&!Array.isArray(o.material)){
      transform.multiplyMatrices(inverse,o.matrixWorld);
      const geom=o.geometry.clone().applyMatrix4(transform),count=geom.attributes.position.count;
      if(!geom.index)geom.setIndex(Array.from({length:count},(_,i)=>i));
      let material=o.material;
      const combinedMaterial=batchMaterials.get(material);
      if(combinedMaterial){
        const rgb=new Float32Array(count*3);
        for(let i=0;i<rgb.length;i+=3)material.color.toArray(rgb,i);
        geom.setAttribute('color',new T.BufferAttribute(rgb,3));geom.deleteAttribute('uv');material=combinedMaterial;
      }
      const cell=cellSize?Math.floor(transform.elements[12]/cellSize)+','+Math.floor(transform.elements[14]/cellSize):'';
      const key=material.id+'/'+cell;
      if(!parts.has(key))parts.set(key,{material,geometries:[]});
      parts.get(key).geometries.push(geom);old.push(o);
    }
  });
  old.forEach(o=>o.removeFromParent());
  for(const g of groups.reverse())if(!g.children.length)g.removeFromParent();
  for(const {material,geometries} of parts.values()) {
    const g=mergeGeometries(geometries,false),m=new T.Mesh(g,material);g.computeBoundingSphere();m.matrixAutoUpdate=false;m.castShadow=true;m.receiveShadow=true;root.add(m);geometries.forEach(q=>q.dispose());
  }
}
/** 生成具有折线叶脊的叶片。 */
const leafGeometry = new T.BufferGeometry();
leafGeometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.46,.37,0,0,.48,.2,.46,.37,0,-.31,.72,.02,.31,.72,.02,0,1,.04],3));
leafGeometry.setIndex([0,1,2,0,2,3,1,4,2,2,5,3,4,6,2,2,6,5]);leafGeometry.computeVertexNormals();
const leafColors=['#49694d','#63845a','#759267','#577855','#899b66'].map(c=>new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.86}));
const foliageMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
for(const leafColor of leafColors)batchMaterials.set(leafColor,foliageMaterial);
/** 有层次的盆栽，开花型额外保留分枝与小花瓣。 */
export function plant(p,x,y,z,size=1,bloom=false,pot='#c18f70') {
  const g=group(p,x,y,z);g.scale.setScalar(size);
  tube(g,0,.18,0,.24,.17,.36,pot);tube(g,0,.345,0,.255,.247,.07,pot);tube(g,0,.38,0,.213,.213,.02,'#675243');
  const rand=random(bloom?19:31);
  for(let k=0;k<(bloom?7:9);k++){
    const a=k*2.399, len=.38+rand()*.5,spread=.13+rand()*.16, tip=V(Math.cos(a)*spread,.38+len,Math.sin(a)*spread);
    rod(g,V(0,.36,0),tip,.011,'#647956');
    for(let j=0;j<3;j++){
      const pos=V(0,.38,0).lerp(tip,.37+j*.24),leaf=mesh(g,leafGeometry,leafColors[(k+j)%5],pos.x,pos.y,pos.z,.17,.28,.17);
      leaf.rotation.order='YXZ';leaf.rotation.y=a+j*2;leaf.rotation.x=.77+j*.15;
    }
    if(bloom){for(let k2=0;k2<5;k2++){const b=k2*1.257;oval(g,tip.x+.046*Math.cos(b),tip.y,tip.z+.046*Math.sin(b),.049,.029,.041,'#e1a186');}oval(g,tip.x,tip.y+.019,tip.z,.025,.021,.025,'#e2b959');}
  }
  return g;
}
/** 仿木纹、织物和陶瓷等哑光纹理。 */
export function surface(map, color=0xffffff) {return new T.MeshStandardMaterial({map,color,roughness:.93});}
