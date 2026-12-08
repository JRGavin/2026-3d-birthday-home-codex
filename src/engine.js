import * as T from 'three';
import { makeHouse } from './house.js';
import { makePerson } from './person.js';
import { navigation } from './navigation.js';
import { roomAt,slider } from './floorplan.js';
import { V, cord, group, oval, tube } from './model.js';

/** 创建跟随视角、行走碰撞、靠近物件与近景动画。 */
export function createRoom(canvas, picture, hooks) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene();scene.background=new T.Color('#ddceac');scene.fog=new T.Fog('#dcc9a6',17,46);
  const hemi=new T.HemisphereLight('#eaf1fe','#c4bdb3',1.78);scene.add(hemi);
  const sun=new T.DirectionalLight('#fff0d9',1.87);sun.position.set(7.5,9.2,-2.2);sun.target.position.set(-.9,0,.7);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:8,bottom:-8,near:.2,far:28});sun.shadow.normalBias=.022;sun.shadow.bias=-.00018;
  const warm=new T.DirectionalLight('#fff1e6',.70);warm.position.set(-3,3,4);scene.add(warm);
  const house=makeHouse(scene,picture),person=makePerson(scene),player=person.actor;
  player.position.set(.54,0,.80);player.rotation.y=-.42;
  player.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  const camera=new T.PerspectiveCamera(50,1,.045,90), look=V(),desiredEye=V(),desiredLook=V(),temp=V(),right=V(),forward=V();
  const ray=new T.Raycaster(),ground=new T.Plane(V(0,1,0),0),pointer=new T.Vector2(),keys=new Set();
  const angles={yaw:.02,pitch:.23},opened={door:false,album:false,gift:false,cake:false},anim={door:0,album:0,gift:0,cake:0};
  const nav=navigation(house.obstacles,()=>opened.door,()=>house.door.position.x),pivot=V(),candidate=V(),above=V(),nextStep=V();
  const joy=new T.Vector2(),markers=hooks.mount(house.spots),spotEntries=Object.entries(house.spots),furniture=Object.keys(anim);
  let route=[],destination=null,focus=null,paused=false,near=null,room='',elapsed=0,last=0,stepTime=0,blown=false,water=0,reach=0,contactTime=0,pageTurn=0;
  let width=1,height=1,firstFrame=true,drag=null,shadowDirty=true,lastShadow=-1,frameId=0;
  const ring=new T.Mesh(new T.RingGeometry(.095,.122,28),new T.MeshBasicMaterial({color:'#fff0bc',transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
  const can=group(scene,1.74,1.44,-2.95);tube(can,0,0,0,.10,.12,.19,'#8ba6a0');cord(can,[V(.08,.05,0),V(.20,.10,0),V(.21,-.045,0),V(.11,-.045,0)],.018,'#78978e');
  cord(can,[V(-.08,-.03,0),V(-.17,-.025,0),V(-.29,.12,0)],.025,'#8ba6a0');can.visible=false;
  const drops=[];for(let i=0;i<13;i++){const drop=oval(scene,0,0,0,.01,.025,.01,new T.MeshBasicMaterial({color:'#a4cdd3'}));drop.visible=false;drops.push(drop);}
  const leaf=house.sheet,leafRest=leaf.position.x;
  /** 高窄屏向后让出一点空间，横屏仍保持人物尺度。 */
  function resize() {
    width=canvas.clientWidth;height=canvas.clientHeight;camera.aspect=width/height;camera.fov=width/height<.85?59:49;camera.near=Math.min(.04,.08/Math.max(1,camera.aspect));camera.updateProjectionMatrix();
    // 始终使用首版的完整像素预算，行走或开合物件时保持同一清晰度。
    const ratio=Math.min(devicePixelRatio,1.55,Math.sqrt(1650000/(width*height)));
    renderer.setDrawingBufferSize(width,height,ratio);
    schedule(true);
  }
  new ResizeObserver(resize).observe(canvas);resize();
  /** 门敞开后，从阳台也能走近把手并关门。 */
  function stand(id) {
    return id==='door'&&player.position.z<slider.z?V(-1.03,0,-2.51):house.spots[id].stand;
  }
  /** 只有真的到达物件旁才开始近景，点击别处可取消尚未完成的行走。 */
  function walk(to,id=null) {
    const next=nav.path(player.position,to);
    if(!next.length){console.info('人物无法从当前位置走到目标',id);hooks.message(id==='plant'&&!opened.door?'先推开通向阳台的玻璃门。':'这里被家具挡住了，点一下旁边的地板吧。');return;}
    route=next;destination=id;ring.position.set(to.x,.043,to.z);ring.visible=true;
  }
  /** 打开近景之前转身对准物件，退出时回到人物位置。 */
  function examine(id) {
    focus=id;route=[];ring.visible=false;destination=null;keys.clear();joy.set(0,0);reach=.66;contactTime=.34;
    const s=house.spots[id];player.rotation.y=Math.atan2(s.look.x-player.position.x,s.look.z-player.position.z);hooks.inspect(id);
  }
  /** 点击场景中的标记时自动走近。 */
  function approach(id) {if(!focus&&!paused)walk(stand(id),id);}
  /** 点击地面或可见物件，也支持拖动镜头辨认房间。 */
  canvas.addEventListener('pointerdown',e=>{if(!focus&&!paused){canvas.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
    if(drag.moved){angles.yaw-=(e.clientX-drag.px)*.007;angles.pitch=T.MathUtils.clamp(angles.pitch+(e.clientY-drag.py)*.004,.11,.75);}
    drag.px=e.clientX;drag.py=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const click=!drag.moved;drag=null;if(!click||focus||paused)return;
    pointer.set(2*e.clientX/width-1,1-2*e.clientY/height);ray.setFromCamera(pointer,camera);
    // 标记之外点到礼盒或家具正面也会启动同一个接近动作。
    let selected=null,depth=Infinity;
    for(const [id,s] of spotEntries){
      if(markers[id].hidden)continue;
      const d=ray.ray.distanceToPoint(s.look),along=temp.copy(s.look).sub(ray.ray.origin).dot(ray.ray.direction);
      if(d<(id==='door'?.52:id==='cake'?.51:.32)&&along>0&&along<depth){selected=id;depth=along;}
    }
    if(selected)approach(selected);else if(ray.ray.intersectPlane(ground,temp)&&house.barriers.clearance(camera.position,temp,true)>=camera.position.distanceTo(temp)-.01)walk(temp.clone());
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  const moveCodes=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
  window.addEventListener('keydown',e=>{if(!focus&&!paused&&moveCodes.includes(e.code)){e.preventDefault();keys.add(e.code);route=[];destination=null;ring.visible=false;}});
  window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();joy.set(0,0);drag=null;});
  /** 将物理摇杆位移转换为镜头平面上的移动量。 */
  function joystick(x,z) {joy.set(x,z);if(joy.lengthSq()>.001){route=[];destination=null;ring.visible=false;}}
  /** 室内逐轴滑动防止穿过桌腿、沙发或关闭的阳台门。 */
  function move(dt) {
    let moving=false,dx=joy.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    let dz=joy.y+Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    if(Math.abs(dx)+Math.abs(dz)>.02){
      right.set(Math.cos(angles.yaw),0,-Math.sin(angles.yaw));forward.set(Math.sin(angles.yaw),0,Math.cos(angles.yaw));
      temp.copy(right).multiplyScalar(dx).addScaledVector(forward,dz).clampLength(0,1).multiplyScalar(2.25*dt);
      const p=player.position,oldX=p.x,oldZ=p.z;if(nav.clear(p.x+temp.x,p.z)&&nav.doorClear(p.x+temp.x,p.z))p.x+=temp.x;if(nav.clear(p.x,p.z+temp.z)&&nav.doorClear(p.x,p.z+temp.z))p.z+=temp.z;
      dx=p.x-oldX;dz=p.z-oldZ;moving=Math.abs(dx)+Math.abs(dz)>.0001;
    }else if(route.length){
      const v=route[0],p=player.position,d=v.distanceTo(p);temp.copy(v).sub(p);dx=temp.x;dz=temp.z;moving=d>.001;
      const arrived=d<=dt*2.55;
      if(arrived)nextStep.copy(v);else nextStep.copy(p).addScaledVector(temp,dt*2.55/d);
      if(nav.doorClear(nextStep.x,nextStep.z)){p.copy(nextStep);if(arrived)route.shift();}else moving=false;
      if(!route.length){ring.visible=false;if(destination)examine(destination);}
    }
    if(moving&&!focus){const angle=Math.atan2(dx,dz);player.rotation.y+=Math.atan2(Math.sin(angle-player.rotation.y),Math.cos(angle-player.rotation.y))*(1-Math.exp(-14*dt));}
    return moving;
  }
  /** 在人物所在的一侧平滑跟随。遇墙先收短镜头，贴墙时略微抬高以看清人物。 */
  function updateCamera(dt) {
    const p=player.position;pivot.set(p.x,1.36,p.z);house.barriers.update(house.door.position.x);
    if(focus){const s=house.spots[focus];desiredLook.copy(s.look);desiredEye.copy(s.eye);
      if(focus==='door'&&p.z<slider.z)desiredEye.set(-.97,1.65,-3.08);
      if(focus==='album'&&opened.album){desiredLook.x-=.15;desiredEye.y+=.25;}
      if(focus==='gift'&&opened.gift){desiredLook.y+=.14;desiredEye.y+=.17;}
      if(width/height<.8)desiredEye.sub(desiredLook).multiplyScalar(1.17).add(desiredLook);
    }else{
      const narrow=width/height<.8,distance=narrow?3.50:3.45, sy=Math.sin(angles.yaw),cz=Math.cos(angles.yaw);
      desiredLook.set(p.x-sy*.38,1.00,p.z-cz*.38);desiredEye.copy(desiredLook).add(temp.set(sy*Math.cos(angles.pitch)*distance,Math.sin(angles.pitch)*distance+.32,cz*Math.cos(angles.pitch)*distance));
      house.barriers.constrain(pivot,desiredEye);
      const close=1-T.MathUtils.smoothstep(Math.hypot(desiredEye.x-p.x,desiredEye.z-p.z),.40,2.05);
      desiredEye.y=T.MathUtils.lerp(desiredEye.y,2.53,close);

    }
    const f=firstFrame?1:1-Math.exp(-dt*(focus?6.0:8.8));
    house.barriers.constrain(pivot,desiredEye);
    candidate.copy(camera.position).lerp(desiredEye,f);
    // 转弯和退出物品近景时，插值路径也必须重新检测墙角。
    house.barriers.constrain(pivot,candidate);
    const clearance=candidate.distanceTo(pivot);
    if(!focus&&clearance<.92){
      // 急转和狭窄门洞内优先取人物上方的安全视点，避免镜头钻到头发或眼镜里。
      above.set(p.x,2.54,p.z);house.barriers.constrain(pivot,above);
      candidate.lerp(above,1-T.MathUtils.smoothstep(clearance,.53,.92));house.barriers.constrain(pivot,candidate);
    }
    camera.position.copy(candidate);look.lerp(desiredLook,f);camera.lookAt(look);camera.updateMatrixWorld();
    player.visible=!focus||contactTime>0;person.shadow.visible=player.visible;
  }
  /** 在场景中投影标记，附近物件可用键盘 E 或触屏按钮操作。 */
  function hud() {
    let nearest=null,best=1.23;const label=roomAt(player.position.x,player.position.z);
    for(const [id,s] of spotEntries){
      const area=id==='door'?(label==='客厅'||label==='阳台'):label===s.room||(id==='plant'&&opened.door&&label==='客厅')||(['客厅','玄关','餐厅','过道'].includes(label)&&s.room==='客厅');
      const distance=player.position.distanceTo(stand(id));if(area&&distance<best){nearest=id;best=distance;}
      temp.copy(s.anchor).project(camera);const x=(temp.x+1)*width/2,y=(1-temp.y)*height/2;
      const marker=markers[id],hide=!!focus||!area||temp.z>1||temp.z< -1||y<65||x<20||x>width-20||y>height-42||distance>6.5||house.barriers.clearance(camera.position,s.anchor,true)<camera.position.distanceTo(s.anchor)-(id==='door'?.30:.04);
      if(marker.hidden!==hide)marker.hidden=hide;
      if(!hide){const position='translate('+Math.round(x-22)+'px, '+Math.round(y-22)+'px)';if(marker.style.transform!==position)marker.style.transform=position;}
    }
    if(near!==nearest){near=nearest;hooks.near(near);}
    if(room!==label){room=label;hooks.room(room);}
  }
  /** 家具和礼物状态以同一进度驱动，离开再靠近后保持原状。 */
  function objects(dt) {
    for(const key of furniture){
      const target=Number(opened[key]),previous=anim[key],delta=target-previous;
      anim[key]=Math.abs(delta)>.002?previous+delta*(1-Math.exp(-dt*4.5)):target;
      if(previous!==anim[key])shadowDirty=true;
    }
    const t=anim.gift;house.lid.position.set(-.28*t,.322+.50*t,.025-.12*t);house.lid.rotation.set(-.20*t,0,.30*t);
    house.note.position.y=.085+.34*t;house.note.rotation.x=-.42*t;house.cover.rotation.z=anim.album*2.98;house.hinge.rotation.y=-anim.cake*1.77;house.door.position.x=slider.a+anim.door*(slider.b-slider.a)/2;
    house.glow.visible=!blown;house.glow.scale.y=.045+Math.sin(elapsed*7)*.006;
    if(pageTurn>0){pageTurn=Math.max(0,pageTurn-dt*1.7);const flip=Math.sin(pageTurn*Math.PI);leaf.scale.x=1-.85*flip;leaf.position.x=leafRest-flip*.18;}
    if(water>0){water=Math.max(0,water-dt);can.visible=true;can.rotation.z=.48*Math.min(1,water*4);drops.forEach((o,i)=>{const f=(elapsed*1.6+i/13)%1;o.visible=true;o.position.set(1.44-f*.10,1.53-f*.39,-2.95-f*.05);});}
    else if(can.visible){can.visible=false;drops.forEach(o=>{o.visible=false;});}
  }
  /** 同一时刻只排一帧；阅读时仅在窗口大小变化后补画一次背景。 */
  function schedule(redraw=false) {
    if(!frameId&&!document.hidden&&(!paused||redraw))frameId=requestAnimationFrame(render);
  }
  /** 恢复前重置帧计时，避免把读信或切到后台的时间算成人物移动。 */
  function syncLoop() {
    cancelAnimationFrame(frameId);frameId=0;last=0;schedule();
  }
  document.addEventListener('visibilitychange',syncLoop);
  /** 按经过的时间更新运动，低帧率时分段检测碰撞。 */
  function render(now) {
    frameId=0;
    const frame=last?(now-last)/1000:0,dt=Math.min(frame,.18);last=now;elapsed+=dt;
    let moving=false;
    for(let remaining=dt;remaining>.00001&&!focus&&!paused;remaining-=.04)if(move(Math.min(remaining,.04)))moving=true;
    if(moving)stepTime+=dt;contactTime=Math.max(0,contactTime-dt);reach=Math.max(0,reach-dt*2);
    person.pose(moving?stepTime:elapsed,moving?1:0,reach,dt);objects(dt);updateCamera(dt);hud();
    if(shadowDirty&&elapsed-lastShadow>.22){renderer.shadowMap.needsUpdate=true;shadowDirty=false;lastShadow=elapsed;}
    renderer.render(scene,camera);firstFrame=false;schedule();
  }
  schedule();
  return {approach,joystick,near:()=>{if(near&&!focus&&!paused)approach(near);},leave(){focus=null;reach=0;contactTime=0;},
    pause(value){paused=value;keys.clear();joy.set(0,0);syncLoop();},
    open(id,value){opened[id]=value;if(id==='cake'&&!value)blown=false;},
    water(){water=1.65;},blow(){blown=true;},turn(){pageTurn=1;}};
}
