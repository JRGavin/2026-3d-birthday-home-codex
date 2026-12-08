import * as T from 'three';
import art from '../assets/window.webp';
import { gift } from './gift.js';
import { createRoom } from './engine.js';

const $=id=>document.getElementById(id), game=$('game'), modal=$('modal'), content=$('content'), names={album:'窗边画册',cake:'草莓蛋糕',gift:'红丝带里的信'};
const icons={
  house:'<path d="M2.8 11.1 12 3.7l9.2 7.4M5.8 10v9.8h12.4V10M10 19.8v-6h4v6"/><path d="M16.5 6.6V4.3h2v4"/>',
  bag:'<rect x="4.5" y="7.5" width="15" height="13" rx="3"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2M9 13h6"/>',
  sound:'<path d="M3.5 9h4l4.5-4v14l-4.5-4h-4zM15.5 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14"/>',
  muted:'<path d="M3.5 9h4l4.5-4v14l-4.5-4h-4zM16 9l5 6m0-6-5 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.3.9-1.9 1.2-1.9 3m0 3h.01"/>',
  spark:'<path d="m12 3 1.9 6.2L20 11l-6.1 2L12 20l-2-7-6-2 6-1.8zM19 3v4m-2-2h4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',back:'<path d="m13.5 5.5-7 6.5 7 6.5M7 12h13"/>',
  gift:'<rect x="4" y="10" width="16" height="10" rx="1"/><path d="M3 7h18v4H3zM12 7v13M12 7C10 2 5 2 6 5q1 3 6 2c2-5 7-5 6-2q-1 3-6 2"/>',
  album:'<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
  cake:'<path d="M4 13q4-2 8 0 4 2 8 0v7H4zM4 13V9h16v4M12 9V6m0-4q3 3 0 4-3-1 0-4z"/>'
};
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[id]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(node=>{node.innerHTML=icon(node.dataset.icon);});
const key='twilight-home-keepsakes-v1', ids=['album','cake','gift'], opened={gift:false,cake:false,album:false,door:false};
let saved={found:[],audio:false},room=null,spot=null,spotInfo={},markers={},near=null,noticeTimer=0,allowAction=0,blown=false,watered=false,page=0,audioContext=null;
try{const value=JSON.parse(localStorage.getItem(key)||'{}');saved={found:ids.filter(id=>value?.found?.includes(id)),audio:value?.audio===true};}catch(e){console.warn('本次从空收藏开始',e);}
/** 收藏与声音开关留在收礼人自己的设备中。 */
function save(){try{localStorage.setItem(key,JSON.stringify(saved));}catch(e){console.warn('本次收藏保留在当前页面',e);}}
/** 显示短暂的小屋反馈。 */
function message(text){$('notice').textContent=text;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('notice').hidden=true;},2900);}
/** 用很短的琴声音阶回应翻书、开盒与收集。 */
function tone(notes=[392,523]){
  if(saved.audio){try{audioContext??=new AudioContext();void audioContext.resume().catch(e=>console.warn('声音尚未启用',e));const c=audioContext;
    notes.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.11;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.078,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.73);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+.75);});}
    catch(e){console.warn('声音设备不可用',e);}}
}
/** 更新收藏数、已探索的标记和最近物件的动作。 */
function status(){
  $('total').textContent=saved.found.length+' / 3';$('collection').setAttribute('aria-label','查看收藏，已发现 '+saved.found.length+' 件');
  for(const [id,m] of Object.entries(markers))m.classList.toggle('found',saved.found.includes(id));
  $('audio').setAttribute('aria-label',saved.audio?'关闭声音':'开启声音');$('audio').setAttribute('aria-pressed',String(saved.audio));$('audio').querySelector('i').innerHTML=icon(saved.audio?'sound':'muted');
  $('hintText').textContent=saved.found.length===3?'三份心意，都找到了':'屋里藏了三份心意';
  $('near').hidden=!near;if(near)$('near').textContent='查看'+spotInfo[near].name;
}
/** 首次真正看到内容时才计入收藏，之后仍可重温。 */
function collect(id){if(!saved.found.includes(id)){saved.found.push(id);save();status();console.info('发现小屋礼物',id);tone([392,494,587]);}}
/** 创建可被键盘、鼠标或触屏操作的真实场景标记。 */
function mount(spots){spotInfo=spots;for(const [id,s] of Object.entries(spots)){
  const b=document.createElement('button');b.className='hotspot';b.hidden=true;b.setAttribute('aria-label','走到'+s.name);
  const label=document.createElement('span');label.textContent=s.name;const dot=document.createElement('b');dot.setAttribute('aria-hidden','true');dot.textContent='✦';b.append(dot,label);b.onclick=()=>room.approach(id);$('spots').append(b);markers[id]=b;
}return markers;}
/** 根据物件的实际状态显示当前可以执行的动作。 */
function describe(){
  const states={
    gift:opened.gift?['盒子里躺着一封写给你的信。','读信']:['指尖碰到了一条绸缎蝴蝶结。','打开礼盒'],
    album:opened.album?['纸页间夹着两幅傍晚的风景。','翻看内页']:['这本布面画册，在这里等人翻开。','翻开封面'],
    cake:!opened.cake?['门上吸着一张小纸条，画着草莓。','打开冰箱']:blown?['愿刚才那个小小的心愿成真。','关上冰箱']:['先许个愿，再轻轻吹灭烛光。','吹灭蜡烛'],
    door:opened.door?['花香从门外飘了进来。','关上阳台门']:['玻璃门外，阳台上的花正开着。','推开阳台门'],
    plant:watered?['花瓣上还挂着小水珠。','再浇一点']:['土有些干了，旁边有一壶清水。','给花浇水']
  };
  const s=spotInfo[spot],state=states[spot];$('where').textContent=s.room;$('objectTitle').textContent=s.name;$('objectText').textContent=state[0];$('use').textContent=state[1];
}
/** 进入物品特写，避免走路时误触开盖或吹蜡烛。 */
function inspect(id){spot=id;game.classList.add('examining');$('inspect').hidden=false;cooldown(350);describe();}
/** 在动作进行中暂时禁用按钮，连续点击时也能看清开合过程。 */
function cooldown(ms){allowAction=performance.now()+ms;$('use').disabled=true;setTimeout(()=>{if(performance.now()>=allowAction-8){$('use').disabled=false;if(spot&&!modal.open)$('use').focus({preventScroll:true});}},ms);}
/** 退出特写后可继续从原位置探索。 */
function leave(){if(spot){spot=null;$('inspect').hidden=true;game.classList.remove('examining');room.leave();$('world').focus({preventScroll:true});status();}}
/** 弹窗内的文字始终使用文本节点，允许主人安全替换私信内容。 */
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
/** 打开或更新可通过 Escape 退出的阅读层。 */
function panel(parts,book=false){modal.classList.toggle('album-mode',book);content.replaceChildren(...parts);if(!modal.open){modal.showModal();room.pause(true);}}
const btn=(text,click)=>{const b=el('button',text,'solid');b.onclick=click;return b;};
/** 以信纸样式展示真正藏在盒子里的内容。 */
function letter(){panel([el('small',gift.recipient,'eyebrow'),el('h2',gift.title),el('p',gift.letter),el('p',gift.signature,'sign'),btn('收好这封信',()=>modal.close())]);}
/** 画册两页分别聚焦同一幅插画的左右细节。 */
function album(){
  const info=gift.album[page],img=el('img',undefined,'album-img');img.src=art;img.alt=page?'夕阳里窗边摆好的两杯茶':'猫趴在窗前看海湾的晚霞';
  const crop=el('div',undefined,'album-crop');crop.append(img);crop.style.setProperty('--page',page?'100%':'0%');
  const spread=el('div',undefined,'book-spread'),written=el('div',undefined,'book-text');
  written.append(el('small','窗边画册　'+(page+1)+' / '+gift.album.length,'eyebrow'),el('h2',info.title),el('p',info.text),btn(page===gift.album.length-1?'合上画册':'翻到下一页',()=>{
    if(page===gift.album.length-1){modal.close();room.open('album',false);opened.album=false;if(spot==='album')describe();}
    else{page++;room.turn();tone([440]);album();}
  }));spread.append(crop,written);panel([spread],true);
}
/** 收藏里可以重读整封信、画册和甜点便签。 */
function collection(){
  const list=el('div',undefined,'treasures');for(const id of ids){const got=saved.found.includes(id),b=el('button');b.disabled=!got;const glyph=el('i');glyph.innerHTML=icon(id);
    b.append(glyph,el('span',got?names[id]:'尚未发现'));b.onclick=()=>{if(id==='gift')letter();else if(id==='album'){page=0;album();}else panel([el('small','厨房 · 甜点便签','eyebrow'),el('h2','草莓蛋糕'),el('p','那颗最大最红的草莓，是特意留给你的。'),btn('收好便签',()=>modal.close())]);};list.append(b);}
  panel([el('small','已发现 '+saved.found.length+' / 3','eyebrow'),el('h2','我的收藏'),list]);
}
/** 一次操作只推进一个实体动作，给盒盖、书封和冰箱门留出运动时间。 */
function use(){
  if(!spot||modal.open||performance.now()<allowAction)return;
  cooldown(520);
  if(spot==='gift'&&opened.gift){collect('gift');letter();}
  else if(spot==='album'&&opened.album){collect('album');page=0;room.turn();album();}
  else if(spot==='cake'&&opened.cake&&!blown){blown=true;room.blow();collect('cake');message('愿望收好了。');}
  else if(spot==='plant'){watered=true;room.water();tone([440,554]);}
  else{opened[spot]=!opened[spot];room.open(spot,opened[spot]);if(spot==='cake'&&!opened.cake)blown=false;tone([330,415]);console.info('小屋物品开合',spot,opened[spot]);}
  describe();
}
$('use').onclick=use;$('back').onclick=leave;$('close').onclick=()=>modal.close();modal.addEventListener('close',()=>{room.pause(false);if(spot)$('use').focus({preventScroll:true});});
modal.addEventListener('click',e=>{const r=modal.getBoundingClientRect();if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();});
$('collection').onclick=collection;$('audio').onclick=()=>{saved.audio=!saved.audio;save();status();tone([392,494]);};
$('help').onclick=()=>panel([el('h2','探索指南'),el('p','点击地板，小人会绕开家具走过去。点物件上的星光，小人会走近它，镜头也会拉近。'),el('p','电脑用 WASD 或方向键走动，拖动画面环顾，按 E 互动、Esc 返回。手机用左下摇杆走动，在画面空白处滑动转身。'),el('p','轻点左侧星光提示可以去找下一件礼物。收藏会自动保存在这个浏览器。'),btn('回到小屋',()=>modal.close())]);
$('hint').onclick=()=>{const id=ids.find(i=>!saved.found.includes(i));if(id){message('去看看'+spotInfo[id].name+'。');room.approach(id);}else collection();};
$('near').onclick=()=>room.near();
window.addEventListener('keydown',e=>{if(modal.open||e.repeat||!room)return;if(e.code==='Escape'&&spot){e.preventDefault();leave();}else if(e.code==='KeyE'){e.preventDefault();if(spot)use();else room.near();}});
const pad=$('joy'), thumb=pad.firstElementChild;let finger=null;
/** 限制摇杆行程，抬手、失焦或系统取消触摸都会停步。 */
function stick(e){const r=pad.getBoundingClientRect(),v=new T.Vector2((e.clientX-r.left-r.width/2)/(r.width*.34),(e.clientY-r.top-r.height/2)/(r.height*.34)).clampLength(0,1);thumb.style.transform='translate('+v.x*24+'px,'+v.y*24+'px)';room?.joystick(v.x,v.y);}
function release(){finger=null;thumb.style.transform='';room?.joystick(0,0);}
pad.onpointerdown=e=>{finger=e.pointerId;pad.setPointerCapture(finger);stick(e);};pad.onpointermove=e=>{if(e.pointerId===finger)stick(e);};pad.onpointerup=release;pad.onpointercancel=release;window.addEventListener('blur',release);
/** 图片以内嵌数据加载，无需网络也能打开互动场景。 */
async function start(){
  const texture=await new T.TextureLoader().loadAsync(art);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  room=createRoom($('world'),texture,{mount,message,inspect,near:id=>{near=id;status();},room:name=>{$('room').textContent=name+' · 黄昏';}});
  status();$('loading').hidden=true;
}
void start().catch(error=>{console.error('小屋未能启动',error);$('loading').textContent='这间 3D 小屋需要 WebGL 2。请用开启硬件加速的 Chrome、Edge 或 Safari 打开。';});
