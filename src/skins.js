// Each skin owns one complete rig. Changing the visible rig leaves the hit and speech clocks running.
const picker=$('skinPicker'), chooser=$('skins'), choices=[...picker.querySelectorAll('[data-choice]')];
const wardrobe=new Map([...document.querySelectorAll('#scene [data-skin]')].map(layer=>{
 const parts={};
 for(const part of layer.querySelectorAll('[data-j]'))parts[part.dataset.j]=part;
 return [layer.dataset.skin,{layer,j:parts,arms:[...layer.querySelectorAll('[data-arm]')],bars:[...layer.querySelectorAll('[data-bar]')],twists:[...layer.querySelectorAll('[data-twist]')],lips:[parts.rest,...layer.querySelectorAll('[data-lip]')],mood:'normal',speaking:false}];
}));
const keySkin='codex.whip.skin';
let currentSkin='D',rig=wardrobe.get('D'),readyToPaint=false;
function skinName(item){return item.dataset[language]}
function renderSkinLabels(){
 const en=language==='en';
 const selected=choices.find(item=>item.dataset.choice===currentSkin);
 const title=en?'Change skin':'换皮肤';
 text('skinTitle',en?'Choose a skin':'选择皮肤');
 text('skinButtonText',en?'Skins':'换皮肤');
 text('shortcutNote',en?'Press A–F to switch skins.':'按 A 至 F 可直接切换');
 label('skinClose',en?'Close':'关闭',true);
 label('skins',title+' · '+currentSkin+' '+skinName(selected),true);
 for(const b of choices){
  const key=b.dataset.choice;
  b.lastElementChild.lastElementChild.textContent=skinName(b);
  b.setAttribute('aria-label',key+' '+skinName(b));
  b.setAttribute('aria-pressed',String(key===currentSkin));
 }
}
function closePicker(){
 if(!picker.open)return;
 picker.close();
 chooser.setAttribute('aria-expanded','false');
 if(pet)window.webkit.messageHandlers.companion.postMessage({wardrobe:false});
}
function openPicker(){
 if(picker.open||$('booth').open)return;
 if(pet)window.webkit.messageHandlers.companion.postMessage({wardrobe:true});
 picker.showModal();
 chooser.setAttribute('aria-expanded','true');
 const b=choices.find(el=>el.dataset.choice===currentSkin);
 b.focus({preventScroll:true});
}
function selectSkin(code,persist=true){
 if(!wardrobe.has(code))return false;
 if(currentSkin!==code){
  rig.layer.style.display='none';
  currentSkin=code;
  rig=wardrobe.get(code);
 }
 rig.layer.style.display='inline';
 document.documentElement.dataset.skin=currentSkin;
 renderSkinLabels();
 if(readyToPaint)paint(performance.now());
 if(persist){
  if(pet)window.webkit.messageHandlers.companion.postMessage({skin:currentSkin});
  else try{localStorage.setItem(keySkin,currentSkin)}catch{}
 }
 closePicker();return true;
}
chooser.addEventListener('click',openPicker);
$('skinClose').addEventListener('click',closePicker);
picker.addEventListener('cancel',e=>{e.preventDefault();closePicker()});
picker.addEventListener('click',e=>{
 e.stopPropagation();
 const b=e.target.closest('[data-choice]');
 if(b){selectSkin(b.dataset.choice);return}
 if(e.target===picker){
  const r=picker.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePicker();
 }
});
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.repeat||e.isComposing||$('booth').open||e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
 if(picker.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePicker();return}
 if(/^[a-f]$/i.test(e.key)){e.preventDefault();selectSkin(e.key.toUpperCase());return}
 if(!picker.open)return;
 const i=choices.indexOf(document.activeElement);
 const offset={ArrowRight:1,ArrowLeft:-1,ArrowUp:-3,ArrowDown:3}[e.key];
 if(offset&&i!==-1){e.preventDefault();choices[(i+offset+6)%6].focus()}
});
if(pet)window.choosePetSkin=code=>selectSkin(code);
let savedSkin;
try{savedSkin=pet?window.petSkin:localStorage.getItem(keySkin)}catch{}
selectSkin(wardrobe.has(savedSkin)?savedSkin:'D',false);
