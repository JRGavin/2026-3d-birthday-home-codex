import * as T from 'three';
import { V,batch,box,contact,cord,group,mesh,oval,tube } from './model.js';

const hair='#302825',chestnut='#443832',skin='#e9b695',navy='#243550',cuff='#31435d',leather='#4b3833';
/** 按横截面裁出衣片和头发，褶量随高度改变。 */
function drape(parent,rings,color,from=0,to=Math.PI*2,segments=64){
  const pos=[],uv=[],indices=[];
  for(let i=0;i<rings.length;i++){
    const [y,rx,rz,cz,fold]=rings[i];
    for(let j=0;j<=segments;j++){
      const u=j/segments,a=from+(to-from)*u,r=1+fold*(.75*Math.cos(a*10)+.25*Math.cos(a*5+.8));
      pos.push(rx*Math.sin(a)*r,y,cz+rz*Math.cos(a)*r);uv.push(u,i/(rings.length-1));
      if(j<segments&&i<rings.length-1){const n=i*(segments+1)+j;indices.push(n,n+1,n+segments+1,n+1,n+segments+2,n+segments+1);}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  return mesh(parent,geo,color,0,0,0);
}
/** 两圈黑色塑料镜框顺着脸颊弯曲，中间架鼻梁，两端接镜腿。 */
function glasses(head){
  for(const s of [-1,1]){
    const outline=[[-.083,.030],[-.079,.052],[-.056,.060],[.052,.061],[.081,.050],[.086,.022],[.079,-.032],[.056,-.052],[-.047,-.054],[-.070,-.043],[-.082,-.013],[-.083,.030]];
    const pts=outline.map(([x,y])=>{const px=s*(.111+x);return V(px,.004+y,.246-.80*px*px);});
    cord(head,pts,.0115,'#211f21');
    cord(head,[V(s*.190,.042,.216),V(s*.218,.043,.177),V(s*.262,.032,.054),V(s*.263,.012,-.013)],.009,'#29272a');
    box(head,s*.188,.048,.221,.014,.006,.008,'#b7b1a6',1);
  }
  cord(head,[V(-.032,.025,.244),V(-.015,.038,.247),V(.013,.038,.247),V(.032,.025,.244)],.009,'#292529');
}
/** 长直发女生使用独立的裙身、头部与四肢，走路和取物时分别跟随。 */
export function makePerson(scene){
  const actor=group(scene),body=group(actor),core=group(body),skirt=group(body),head=group(body,0,1.41,.012),legs=[],arms=[];
  const shadow=contact(scene,0,0,.64,.49,.042);
  drape(skirt,[[.195,.294,.196,0,.065],[.215,.298,.198,0,.066],[.35,.273,.178,0,.058],[.56,.236,.158,0,.043],[.73,.196,.137,0,.022],[.78,.177,.126,0,.01]],'#88878b');
  drape(skirt,[[.201,.295,.197,0,.066],[.211,.299,.199,0,.066]],'#75757b');
  drape(core,[[.753,.182,.130,0,0],[.792,.180,.132,0,0],[.91,.197,.144,.002,0],[1.071,.222,.149,.003,0],[1.125,.224,.127,0,0],[1.154,.114,.093,-.002,0],[1.15,.079,.071,0,0]],navy);
  drape(core,[[.751,.184,.132,0,0],[.783,.184,.133,0,0]],cuff);tube(core,0,1.165,0,.075,.082,.114,skin);
  const neck=tube(core,0,1.153,0,.088,.101,.019,cuff);neck.scale.z=.87;
  oval(head,0,0,.009,.252,.267,.220,skin);oval(head,0,.110,-.025,.260,.196,.222,hair);
  // 后发片从头顶贴着后脑落到背部，在肩部展开，前面保留额头与眼镜轮廓。
  drape(head,[[-.536,.211,.124,-.088,.035],[-.49,.238,.136,-.089,.04],[-.27,.261,.155,-.068,.03],[-.10,.266,.193,-.047,.018],[.069,.263,.220,-.027,.012],[.17,.245,.209,-.027,.008],[.245,.171,.139,-.032,0],[.282,.086,.079,-.036,0]],hair,1.02,Math.PI*2-1.02);
  for(const s of [-1,1]){
    oval(head,s*.238,-.025,.018,.041,.063,.041,skin);
    const eyeX=s*.108;oval(head,eyeX,.003,.208,.038,.042,.012,'#f8eddd');oval(head,eyeX,.004,.218,.026,.038,.009,'#49403a');oval(head,eyeX-.006,.015,.227,.008,.009,.004,'#fff7df');
    oval(head,eyeX,.080,.197,.044,.012,.012,'#4b3932').rotation.z=s*.09;
    oval(head,s*.157,-.068,.173,.035,.013,.009,'#dfa489');
    const lock=oval(head,s*.235,-.136,.067,.050,.255,.057,hair);lock.rotation.z=-s*.043;
    cord(head,[V(s*.204,.163,.098),V(s*.249,.030,.085),V(s*.250,-.152,.085),V(s*.240,-.316,.091)],.008,chestnut);
    for(let j=0;j<3;j++){
      const a=1.56+j*.45;cord(head,[V(s*Math.sin(a)*.17,.212,-.032+Math.cos(a)*.15),V(s*Math.sin(a)*.265,.015,-.046+Math.cos(a)*.19),V(s*Math.sin(a)*.26,-.25,-.072+Math.cos(a)*.155),V(s*Math.sin(a)*.206,-.508,-.09+Math.cos(a)*.135)],.005,j%2?chestnut:'#3a302d');
    }
  }
  const fringe=oval(head,-.084,.183,.131,.160,.077,.073,hair);fringe.rotation.z=.35;
  oval(head,.114,.179,.129,.118,.071,.071,hair).rotation.z=-.52;
  oval(head,0,-.047,.222,.024,.027,.023,'#dda586');cord(head,[V(-.040,-.101,.202),V(-.003,-.108,.208),V(.039,-.099,.201)],.005,'#a3685c');glasses(head);
  for(const s of [-1,1]){
    const leg=group(body,s*.108,.61,0);legs.push(leg);oval(leg,0,-.31,0,.061,.229,.068,skin);
    const shoe=group(leg,0,-.53,.018);oval(shoe,0,-.042,.027,.082,.018,.144,'#342e2d');box(shoe,0,-.053,-.060,.142,.030,.089,'#302b29',1);
    oval(shoe,0,.004,.04,.079,.054,.140,leather);oval(shoe,0,.037,-.017,.071,.043,.081,leather);
    box(shoe,0,.049,.063,.145,.022,.046,'#72534b',2);box(shoe,0,.064,.064,.040,.004,.009,'#2f2826',1);
    cord(shoe,[V(-.058,.030,.062),V(-.056,.033,.124),V(0,.032,.154),V(.056,.033,.124),V(.058,.030,.062)],.0035,'#a38572');
    const arm=group(body,s*.219,1.084,0);arms.push(arm);
    oval(arm,s*.025,-.160,0,.053,.161,.063,skin);oval(arm,s*.039,-.289,.010,.052,.10,.058,skin);
    const sleeve=tube(arm,s*.013,-.054,0,.080,.086,.162,navy);sleeve.rotation.z=s*.12;sleeve.scale.z=1.08;
    oval(arm,s*.006,.001,0,.080,.069,.089,navy);tube(arm,s*.024,-.126,0,.086,.087,.018,cuff).scale.z=1.08;
  }
  for(const part of [core,skirt,head,...arms,...legs])batch(part);
  /** 长裙下的步幅较小，裙摆随重心轻晃，伸手动作由右臂完成。 */
  function pose(t,walk,reach,dt){
    const wave=Math.sin(t*8.5)*walk,smooth=1-Math.exp(-dt*13);
    for(let i=0;i<2;i++){const v=i?wave:-wave;legs[i].rotation.x=T.MathUtils.lerp(legs[i].rotation.x,v*.34,smooth);
      arms[i].rotation.x=T.MathUtils.lerp(arms[i].rotation.x,-v*.40-(i?reach*1.18:0),smooth);arms[i].rotation.z=(i?1:-1)*.047;}
    skirt.rotation.z=T.MathUtils.lerp(skirt.rotation.z,wave*.036,smooth);skirt.rotation.y=wave*.024;
    body.position.y=.003+Math.abs(wave)*.023+Math.sin(t*2.3)*.002;head.rotation.z=wave*.016;head.rotation.x=reach*.12;
    shadow.position.x=actor.position.x;shadow.position.z=actor.position.z;
  }
  return {actor,pose,shadow};
}
