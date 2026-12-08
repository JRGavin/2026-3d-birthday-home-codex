import * as T from 'three';
import { V, box, group, mesh, oval, random, rod, surface, texture, tube } from './model.js';

/** 以 120 × 20 厘米木纹砖错缝通铺；贴图边缘的同一块砖沿用相同纹路。 */
export function woodTile(){
  const map=texture(1536,768,(c,w,h)=>{
    const tw=w/3,th=h/6,colors=['#ceba9e','#d3bfa4','#c9b598','#d7c4a9','#cdb99c'];
    c.fillStyle='#a99c88';c.fillRect(0,0,w,h);
    for(let row=0;row<6;row++)for(let col=-1;col<3;col++){
      const rng=random(520+row*61+(col+3)%3*29),x=(col+(row%3)/3)*tw,y=row*th;
      c.save();c.beginPath();c.rect(x+1.1,y+.9,tw-2.2,th-1.8);c.clip();
      c.fillStyle=colors[Math.floor(rng()*colors.length)];c.fillRect(x,y,tw,th);
      for(let k=0;k<84;k++){
        const start=x-42+rng()*200,yy=y+rng()*th,len=75+rng()*400,bend=3+rng()*7;
        c.beginPath();c.moveTo(start,yy);c.bezierCurveTo(start+len*.30,yy-bend,start+len*.67,yy+bend,start+len,yy+.8);
        c.lineWidth=.45+rng()*1.35;c.strokeStyle=k%3?'#8e705825':'#fff2d83b';c.stroke();
      }
      const knot=x+tw*(.2+rng()*.6),ky=y+th*(.3+rng()*.4);
      for(let n=0;n<4;n++){c.beginPath();c.ellipse(knot,ky,7+n*10,1.3+n*1.8,.045,0,2*Math.PI);c.strokeStyle='#846c5527';c.lineWidth=1;c.stroke();}
      c.restore();
    }
  });map.wrapS=map.wrapT=T.RepeatWrapping;return surface(map);
}
/** 画出适合装裱的植物印刷画或带太阳、山岭的色块海报。 */
function printTexture(style) {
  return texture(384,500,(c,w,h)=>{
    c.fillStyle=style===1?'#e7dfc6':'#eee2c9';c.fillRect(0,0,w,h);
    if(style===1){
      c.strokeStyle='#546c52';c.lineWidth=4;for(let k=0;k<3;k++){const base=120+65*k,top=75+k*22;c.beginPath();c.moveTo(180,414);c.quadraticCurveTo(base,235,base+(k-1)*42,top);c.stroke();
        for(let i=0;i<7;i++){const y=top+30+i*32,x=base+(180-base)*(y-top)/(414-top);c.fillStyle=(i+k)%2?'#6d8061':'#8f9c7a';c.beginPath();c.ellipse(x+(i%2?16:-16),y,25,8,i%2?-.77:.72,0,Math.PI*2);c.fill();}}
    }else{
      c.fillStyle='#dc9771';c.beginPath();c.arc(237,139,57,0,Math.PI*2);c.fill();
      for(const [y,a,color] of [[265,65,'#c0b49b'],[309,57,'#91a087'],[361,43,'#687f6d']]){c.fillStyle=color;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=4)c.lineTo(x,y+Math.sin(x/100+y)*a);c.lineTo(w,h);c.fill();}
    }
  });
}
/** 厚木边、奶白卡纸和内框把挂画从墙面上分开。 */
export function framed(p,x,y,z,w,h,image) {
  const frame=group(p,x,y,z);box(frame,0,0,0,w,h,.075,'#907354',1);box(frame,0,0,.044,w-.064,h-.064,.03,'#f3e8d1');
  mesh(frame,new T.PlaneGeometry(w*.81,h*.81),surface(typeof image==='number'?printTexture(image):image),0,0,.063);
  return frame;
}
/** 百褶灯罩使用明暗相间的褶面，灯脚压在地面。 */
export function lamp(p,x,y,z,h) {
  const g=group(p,x,y,z), s=h/1.8;g.scale.setScalar(s);
  tube(g,0,.04,0,.27,.3,.08,'#8c7959');tube(g,0,.82,0,.027,.03,1.56,'#997f55');tube(g,0,1.48,0,.07,.06,.12,'#a48b63');
  const shade=new T.MeshStandardMaterial({color:'#f5dbaa',emissive:'#d4a669',emissiveIntensity:.24,roughness:1,side:T.DoubleSide});
  const vertices=[],indices=[],uv=[];for(let i=0;i<=64;i++){
    const a=i/64*2*Math.PI,swell=i%2?.955:1;
    for(const [r,yy] of [[.408,1.38],[.224,1.88]]){vertices.push(Math.sin(a)*r*swell,yy,Math.cos(a)*r*swell);uv.push(i/64,yy-1.38);}
    if(i<64){const j=i*2;indices.push(j,j+2,j+1,j+2,j+3,j+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  mesh(g,geo,shade,0,0,0);tube(g,0,1.38,0,.4,.4,.018,'#d4b48a');return g;
}
/** 给咖啡杯加上手柄和饮料表面。 */
export function mug(p,x,y,z,s=1,color='#eee1c5') {
  const g=group(p,x,y,z);g.scale.setScalar(s);tube(g,0,.093,0,.091,.071,.186,color);tube(g,0,.186,0,.08,.08,.004,'#79513b');
  const h=mesh(g,new T.TorusGeometry(.06,.013,7,15),color,.094,.115,0);h.scale.x=.74;return g;
}
/** 手工书脊和内页边缘在近距离也有轮廓。 */
export function books(p,x,y,z,count=4) {
  const cs=['#718778','#b2826b','#c1a77e','#667e86','#dbb988'];for(let i=0;i<count;i++){
    const g=group(p,x+i*.115,y,z),h=.33+.085*(i%3);g.rotation.z=i===count-1?-.12:0;
    box(g,0,h/2,0,.103,h,.225,cs[i%5],1);box(g,0,h/2+.06,.115,.077,.017,.007,'#e5d4ae');box(g,0,.067,.115,.073,.011,.007,'#d6c5a1');
  }
}
/** 房间外侧的树冠、坡地和石径形成从窗内能望见的庭院。 */
export function garden(p) {
  const lawn=texture(512,512,(c,w,h)=>{const r=random(23);c.fillStyle='#95a27e';c.fillRect(0,0,w,h);for(let i=0;i<2200;i++){c.fillStyle=i%4?'#6d895e24':'#bac39d5a';c.fillRect(r()*w,r()*h,2+r()*4,1+r()*2);}});
  lawn.wrapS=lawn.wrapT=T.RepeatWrapping;lawn.repeat.set(18,18);const turf=mesh(p,new T.PlaneGeometry(100,100),surface(lawn),0,-.085,0);turf.rotation.x=-Math.PI/2;
  for(let i=0;i<11;i++){const a=i*.60;const stone=tube(p,8.7+Math.cos(a)*.37,-.055,3.1-i*.87,.38,.43,.048,'#b7b49d',8);stone.scale.z=.73;stone.rotation.y=i*.7;}
  for(let i=0;i<13;i++){const x=-5+i*.83,z=-11.1-.48*Math.cos(i*.85);oval(p,x,.17,z,.62,.30+Math.sin(i)*.09,.52,i%2?'#839674':'#9dab80');}
  const r=random(62);
  for(let k=0;k<36;k++){
    const a=k*2.4, dist=11+r()*18, x=Math.sin(a)*dist,z=Math.cos(a)*dist,h=2+r()*3.6;
    const trunk=group(p,x,-.08,z);tube(trunk,0,h*.33,0,.085,.17,h*.68,'#87745c',9);
    for(let j=0;j<4;j++){const b=j*2.4,rad=h*(.17+r()*.07);oval(trunk,Math.sin(b)*h*.15,h*(.68+j*.062),Math.cos(b)*h*.15,rad,rad*1.2,rad,['#91a278','#879c76','#a6af82','#9dab7d'][j]);}
      for(let j=0;j<3;j++){const b=j*2.6;rod(trunk,V(0,h*.42,0),V(Math.cos(b)*h*.16,h*.69,Math.sin(b)*h*.16),.067,'#87745c');}
      for(let j=0;j<5;j++){const b=j*2.39;oval(trunk,Math.cos(b)*.46,.16,Math.sin(b)*.40,.45,.24,.38,j%2?'#889b72':'#8fa079');}
  }
  for(let i=0;i<14;i++){const a=i*Math.PI/7;oval(p,Math.cos(a)*38,-.8,Math.sin(a)*38,12,3.2+(i%4),9,i%2?'#abb49b':'#bec0a6');}
}
/** 分层绘制远方的暖色天空，不把天空烘焙到每扇窗上。 */
export function sky(scene) {
  const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vPos;
  void main(){vec3 d=normalize(vPos);float h=smoothstep(-.1,.72,d.y);vec3 color=mix(vec3(.94,.76,.55),vec3(.43,.65,.75),h);float sun=dot(d,normalize(vec3(1.,.17,-.7)));color+=vec3(.23,.20,.13)*smoothstep(.993,.999,sun);gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
  }`});
  // 先画不透明室内家具与庭院，天空只给深度缓冲中露出的像素着色。
  const skyGroup=group(scene);skyGroup.renderOrder=2;skyGroup.add(new T.Mesh(new T.SphereGeometry(65,32,16),skyMat));
}
