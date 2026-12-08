import * as T from 'three';
import { V,box,contact,cord,group,oval,plant,random,rod,surface,texture,tube } from './model.js';
import { framed,lamp,mug } from './decor.js';
import { albumSill } from './floorplan.js';

const oak='#ae8964',darkWood='#665242',cream='#ece6d7',metal='#393d3b';
/** 灰色三人直排沙发贴着次卧隔墙，三个坐垫使用相同进深。 */
function couch(p){
  const sofa=group(p,1.35,0,-.31);sofa.rotation.y=-Math.PI/2;sofa.scale.set(.74,.88,.79);
  for(const x of [-1.64,1.64])for(const z of [-.44,.43])tube(sofa,x,.12,z,.073,.058,.24,darkWood);
  box(sofa,0,.23,0,3.72,.18,1.15,oak,1);box(sofa,0,.41,0,3.78,.42,1.19,'#959997',2);
  box(sofa,0,.85,-.48,3.66,.82,.31,'#a0a4a3',2);
  const weave=texture(128,128,(c,w,h)=>{const r=random(89);c.fillStyle='#abaeac';c.fillRect(0,0,w,h);for(let i=0;i<8500;i++){c.fillStyle=i%2?'#64696b24':'#e3e4e242';c.fillRect(r()*w,r()*h,1,2);}});
  weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(3,3);const fabric=surface(weave);
  for(const x of [-1.12,0,1.12]){box(sofa,x,.59,.13,1.10,.22,.82,fabric,2);const pad=box(sofa,x,.93,-.336,1.11,.68,.26,fabric,2);pad.rotation.x=-.13;
    cord(sofa,[V(x-.45,.588,.531),V(x-.27,.595,.546),V(x+.28,.595,.546),V(x+.45,.588,.531)],.007,'#848a88');}
  for(const x of [-1.81,1.81])box(sofa,x,.64,.015,.27,.64,1.24,'#aaacab',2);
  for(const [x,c,a] of [[-1.3,'#819377',-.27],[1.23,'#c29579',.23]]){const p=box(sofa,x,.92,-.1,.56,.54,.17,c,2);p.rotation.set(-.18,0,a);}
  box(sofa,-1.46,.72,.27,.41,.049,.66,'#a7b29a',1);box(sofa,-1.46,.505,.60,.41,.42,.037,'#a7b29a',1);
  for(let i=0;i<9;i++)box(sofa,-1.63+i*.044,.281,.60,.014,.054,.017,'#d1cbb3');
}
const cotton={sheet:'#f4efdf',pillow:'#e3dacc',fold:'#d6d1c6',throw:'#8b9288',stripe:'#c1c5b6'};
const rose={sheet:'#c37f86',pillow:'#c88088',fold:'#c16e79',throw:'#803948',stripe:'#d79199'};
/** 单人床与双人床共用床架，按床头朝向铺置被单、枕头和床尾毯。 */
function bed(p,x,z,width,angle,quilt,linen=cotton){
  const g=group(p,x,0,z);g.rotation.y=angle;
  contact(g,0,0,width+.32,2.28);box(g,0,.22,0,width,.33,2.01,oak,1);box(g,0,.70,-1.01,width+.06,1.14,.10,darkWood,1);
  box(g,0,.43,0,width,.24,1.97,linen.sheet,2);
  for(const s of [-1,1])box(g,s*width*.24,.60,-.69,width*.43,.15,.41,linen.pillow,2).rotation.z=s*.031;
  box(g,0,.56,.24,width+.018,.16,1.49,quilt,2);box(g,0,.644,-.37,width+.028,.045,.21,linen.fold,1);
  box(g,0,.65,.64,width+.035,.044,.34,linen.throw,1);for(const z of [.50,.78])box(g,0,.676,z,width-.008,.009,.014,linen.stripe);
}
/** 衣柜的分扇与嵌入式拉手朝向房间。 */
function wardrobe(p,x,z,w,angle){
  const g=group(p,x,0,z);g.rotation.y=angle;
  box(g,0,1.12,0,w,2.24,.51,'#7d7265',1);
  const n=Math.ceil(w/.70);for(let i=0;i<n;i++){const px=-w/2+(i+.5)*w/n;box(g,px,1.13,.265,w/n-.016,2.14,.035,i%2?'#66635e':'#77736b',1);box(g,px+w/n*.32,1.06,.293,.021,.37,.022,'#c4aa82',1);}
}
/** 两卫的盆和马桶都沿西墙，按各自入口向窗依次排布，玻璃屏风留出靠过道一侧的入口。 */
function bath(p,west,entry,back,block){
  const inward=Math.sign(back-entry),sinkZ=entry+inward*.43,wcZ=entry+inward*1.12;
  const sink=group(p,west+.34,0,sinkZ);sink.rotation.y=Math.PI/2;
  box(sink,0,.53,0,.59,.59,.43,'#b39a7d',1);box(sink,0,.86,0,.63,.09,.49,'#dedcd3',1);
  oval(sink,0,.915,.02,.236,.059,.157,'#fcfaf1');oval(sink,0,.955,.02,.167,.015,.09,'#dddcd3');
  cord(sink,[V(.18,.91,-.13),V(.18,1.06,-.13),V(.18,1.09,-.052),V(.18,1.04,-.03)],.012,metal);
  box(sink,0,1.59,-.248,.56,.71,.038,'#7c796e',1);box(sink,0,1.59,-.222,.52,.67,.015,'#c2d3ce',1);block(west+.34,sinkZ,.49,.63);
  const wc=group(p,west+.37,0,wcZ);wc.rotation.y=Math.PI/2;
  box(wc,0,.59,-.19,.38,.62,.17,'#e4e2d9',2);oval(wc,0,.276,.01,.179,.23,.235,'#efece3');
  oval(wc,0,.428,.07,.207,.063,.268,'#f7f4ed');box(wc,0,.897,-.17,.066,.01,.032,metal,1);block(west+.37,wcZ,.64,.42);
  // 俯视下公卫原朝向逆时针转 90°，主卫原朝向顺时针转 90°，两套花洒均固定在西墙。
  const z=back-inward*.44,shower=group(p,west+.89,0,z);shower.rotation.y=-Math.PI/2;
  box(shower,0,.026,0,.72,.04,1.60,'#c9ccc4',1);tube(shower,.14,.05,.47,.044,.044,.01,metal);
  rod(shower,V(0,.92,.79),V(0,2.04,.79),.017,metal);rod(shower,V(0,2.04,.79),V(0,2.04,.45),.017,metal);
  tube(shower,0,2.02,.45,.096,.10,.022,metal);box(shower,0,.99,.78,.23,.048,.07,'#aaa99a',1);
  const screenX=-inward*.36,glass=new T.MeshStandardMaterial({color:'#c0dcda',transparent:true,opacity:.19,roughness:.2,depthWrite:false});
  box(shower,screenX,.96,.36,.018,1.88,.84,glass);box(shower,screenX,.97,-.06,.030,1.90,.030,metal);
  box(shower,screenX,1.90,.36,.031,.028,.84,metal);block(west+.53,z+screenX,.84,.034);
}
/** 三边地柜共享断面，转角台面按净宽相接，柜门朝向厨房过道。 */
function cabinet(p,x,z,length,angle){
  const g=group(p,x,0,z);g.rotation.y=angle;
  box(g,0,.43,0,length,.84,.48,'#b69a77',1);box(g,0,.891,0,length,.074,.52,'#929599',1);
  const count=Math.ceil(length/.69),w=length/count;
  for(let j=0;j<count;j++){const xx=(j+.5)*w-length/2;box(g,xx,.46,.244,w-.016,.74,.026,'#d3c3a9',1);box(g,xx,.74,.271,.155,.020,.024,metal);}
  return g;
}
/** 从右侧冰箱取菜，依次经过旁边的水槽、窗下砧板和左侧灶台。 */
function kitchenUnits(p,block){
  const left=cabinet(p,-3.84,-.64,2.58,Math.PI/2);
  const right=cabinet(p,-2.19,-1.13,1.60,-Math.PI/2),sink=group(right,.27,0,0);
  const prep=cabinet(p,-3.015,-1.72,1.13,0),board=group(prep,0,.929,-.004);
  box(board,0,.018,0,.63,.036,.35,'#b08963',1);box(board,.344,.018,0,.075,.032,.12,'#a98764',2);
  for(let i=0;i<5;i++)box(board,-.20+i*.095,.037,-.002,.004,.002,.284,'#bc9b73');
  box(sink,0,.941,0,.56,.024,.36,'#8e9a93',1);box(sink,0,.954,0,.45,.015,.27,'#73847e',1);
  cord(sink,[V(.18,.95,-.15),V(.18,1.22,-.15),V(.18,1.25,-.01),V(.18,1.16,.02)],.017,'#85918a');
  box(left,.18,.939,0,.63,.021,.36,'#474c48',1);
  for(const xx of [.02,.33])tube(left,xx,.958,0,.11,.11,.015,'#777e73');
  tube(left,.02,1.045,0,.094,.095,.16,'#b58d71');rod(left,V(.02,1.08,.05),V(.05,1.10,.22),.024,darkWood);
  box(left,.18,1.88,-.03,.66,.12,.40,'#737976',1);box(left,.18,2.19,-.12,.29,.53,.18,'#a6a9a1',1);
  for(const xx of [-.86,.93])box(left,xx,2.11,-.07,.59,.67,.33,'#e9e4d5',1);
  block(-3.84,-.64,.52,2.58);block(-2.19,-1.13,.52,1.60);block(-3.015,-1.72,1.13,.52);
}
/** 西墙柜体共用靠墙方向和镂空构造，台面高度分别适合咖啡机和电视。 */
function recessedCabinet(p,z,width,counterTop,block){
  const x=-1.54,g=group(p,x,0,z),top=2.68,upperBottom=2.18,side=.34,base=counterTop-.065;
  g.rotation.y=Math.PI/2;
  box(g,0,base/2,0,width,base,.43,oak,1);box(g,0,counterTop-.0325,.012,width,.065,.465,'#d7c4a8',1);
  const panel=width/5;
  for(let j=0;j<5;j++){
    const px=(j-2)*panel;box(g,px,base/2+.018,.222,panel-.014,base-.09,.025,'#c9af90',1);box(g,px,base-.092,.242,.115,.013,.019,'#83705d');
  }
  for(const sign of [-1,1]){
    const px=sign*(width-side)/2,h=upperBottom-counterTop;
    box(g,px,counterTop+h/2,0,side,h,.42,'#b99a77',1);box(g,px,counterTop+h/2,.217,side-.023,h-.032,.024,'#d4bea2',1);
  }
  box(g,0,(upperBottom+counterTop)/2,-.194,width-2*side,upperBottom-counterTop,.035,'#b69a7a');
  box(g,0,(top+upperBottom)/2,-.012,width,top-upperBottom,.40,'#d7c6af',1);
  for(let j=0;j<5;j++)box(g,(j-2)*panel,(top+upperBottom)/2,.194,panel-.014,top-upperBottom-.023,.022,'#ddcdb6',1);
  box(g,0,upperBottom-.012,.06,width-2*side,.022,.15,'#e7ca9e',1);
  block(x,z,.49,width);return g;
}
/** 餐柜朝东，咖啡机放在上下柜之间的开放操作台。 */
function coffeeWall(p,block){
  const g=recessedCabinet(p,3.37,2.39,.945,block);
  const machine=group(g,.17,.949,.016);
  box(machine,0,.032,0,.34,.06,.31,metal,1);box(machine,0,.18,-.105,.32,.32,.12,'#58605c',2);
  box(machine,0,.32,.003,.344,.14,.30,'#727772',2);tube(machine,0,.236,.068,.056,.060,.058,'#464944');
  rod(machine,V(.025,.249,.075),V(.113,.25,.141),.012,'#393934');box(machine,0,.081,.061,.28,.014,.16,'#979c94',1);
  mug(machine,0,.093,.064,.53,cream);for(const x of [-.08,.08])oval(machine,x,.339,.153,.018,.018,.008,'#d0c0a6');
  mug(g,-.26,.946,.045,.69);
}
/** 按平面图的家具朝向分区搭建，所有大件同时登记实际占地。 */
export function furnish(groups,picture,block,wallDecor){
  const living=groups['客厅'],north=groups['北次卧'],south=groups['南次卧'],master=groups['主卧'],kitchen=groups['厨房'],dining=groups['餐厅'],balcony=groups['阳台'];
  couch(living);block(1.35,-.31,.99,2.88);
  const coffee=group(living,0,0,-.48);
  box(coffee,0,.466,0,.89,.064,1.52,'#af8c66',1);box(coffee,0,.229,0,.72,.048,1.30,'#b79a78',1);
  for(const x of [-.35,.35])for(const z of [-.63,.63])box(coffee,x,.224,z,.063,.44,.063,darkWood,1);
  mug(coffee,-.11,.498,-.53,.74);block(0,-.48,.89,1.52);
  const tv=recessedCabinet(wallDecor.tv,-.65,2.59,.59,block);
  box(tv,0,1.38,-.114,1.62,.93,.085,'#333b39',1);box(tv,0,1.38,-.064,1.565,.872,.012,'#475658',1);
  box(tv,0,.632,.036,.63,.077,.105,'#474742',2);
  const wallArt=group(wallDecor.art,1.81,1.93,-.38);wallArt.rotation.y=-Math.PI/2;framed(wallArt,0,0,0,1.18,.79,picture);framed(wallArt,-.95,.05,0,.49,.66,1);
  lamp(living,.98,0,-1.67,1.64);block(.98,-1.67,.32,.32);
  // 西墙加柜后，餐桌略微收窄并居中，让人物能沿两侧经过。
  const table=group(dining,-.13,0,3.03),tableWidth=1.14;box(table,0,.77,0,tableWidth,.075,.73,'#d4bc95',1);
  for(const s of [-1,1])for(const t of [-1,1]){box(table,s*.50,.375,t*.267,.067,.75,.067,oak);const chair=group(table,s*.30,0,t*.59);box(chair,0,.44,0,.36,.074,.35,'#dfd9c8',2);box(chair,0,.60,t*.16,.36,.29,.054,'#e6dfd0',2);
    for(const a of [-1,1])for(const b of [-1,1])rod(chair,V(a*.147,.02,b*.14),V(a*.12,.42,b*.12),.017,oak);
    tube(table,s*.35,.813,t*.21,.107,.101,.014,'#e9e9df');}
  block(table.position.x,table.position.z,tableWidth,1.53);coffeeWall(dining,block);
  cord(dining,[V(table.position.x,2.87,3.03),V(table.position.x,2.56,3.03),V(table.position.x,2.35,3.03)],.009,metal);
  tube(dining,table.position.x,2.23,3.03,.09,.246,.24,'#b39b74');tube(dining,table.position.x,2.107,3.03,.24,.24,.013,'#fff0cf');
  // 北次卧从南往北进门，衣柜沿右侧东墙布置，床头贴南侧隔墙并让开门洞。
  bed(north,2.69,.034,1.23,Math.PI,'#d2cfc4');block(2.69,.034,1.30,2.12);
  wardrobe(north,4.49,-.73,1.88,-Math.PI/2);block(4.49,-.73,.57,1.88);
  const sill=albumSill;box(north,sill.x,sill.top-.037,sill.z,sill.width,.074,sill.depth,oak,1);
  block(sill.x,sill.z,sill.width,sill.depth);
  // 南次卧从北侧进门，右手侧西墙放衣柜，左边床头靠北，床尾朝南窗。
  bed(south,5.00,3.55,1.48,0,'#b3b0a8');block(5.00,3.55,1.54,2.10);
  wardrobe(south,3.29,4.51,2.03,Math.PI/2);block(3.29,4.51,.57,2.03);
  bed(master,8.34,3.32,1.78,-Math.PI/2,'#a64856',rose);block(8.34,3.32,2.08,1.84);
  wardrobe(master,6.26,3.69,2.28,Math.PI/2);block(6.26,3.69,.57,2.28);
  for(const z of [2.12,4.53]){box(master,9.08,.30,z,.44,.56,.43,oak,1);box(master,8.852,.34,z,.019,.18,.37,'#c6ad8b',1);lamp(master,9.08,.59,z,.46);block(9.08,z,.46,.44);}
  bath(groups['公卫'],1.13,2.38,4.66,block);bath(groups['主卫'],4.83,1.16,-1.32,block);
  kitchenUnits(kitchen,block);
  const laundry=group(balcony,-3.73,0,-2.80);laundry.rotation.y=Math.PI/2;
  for(const x of [-.33,.33]){box(laundry,x,.44,0,.62,.86,.61,'#c1c6c0',1);box(laundry,x,.73,.312,.55,.13,.023,'#dfe0d6',1);
    const rim=tube(laundry,x,.39,.323,.218,.218,.040,'#666d69',40);rim.rotation.x=Math.PI/2;const drum=tube(laundry,x,.39,.347,.167,.167,.021,'#94a5a5',40);drum.rotation.x=Math.PI/2;box(laundry,x+.12,.744,.336,.093,.039,.01,metal);}
  block(-3.73,-2.80,.63,1.32);
  const flowers=group(balcony,1.44,0,-2.83);box(flowers,0,.64,0,.56,.067,1.04,oak,1);
  for(const x of [-.22,.22])for(const z of [-.43,.43])box(flowers,x,.32,z,.04,.64,.04,darkWood);
  plant(flowers,-.02,.675,-.17,.57,true,'#a7755e');plant(flowers,.015,.675,.27,.36,false,'#ceba9a');block(1.44,-2.83,.57,1.04);
}
