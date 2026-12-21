/* T0.3 — universal editorial colors, no brand-specific defaults. */
const WESPalette=(()=>{
 const gray=['#000000','#333333','#595959','#808080','#BFBFBF','#FFFFFF'];
 const standard=['#C00000','#FF0000','#ED7D31','#FFC000','#70AD47','#008000','#00B0F0','#0070C0','#203864','#7030A0','#D63384','#795548'];
 const pastel=['#F2F2F2','#FCE8E6','#FCE8D5','#FFF2CC','#E2F0D9','#D9EDE8','#DDEBF7','#E8E0F5','#FCE4EC','#F0E7DF','#E8F0FE','#FFFFFF'];
 const valid=x=>typeof x==='string'&&/^#[0-9A-Fa-f]{6}$/.test(x);
 function parseColor(input){
  if(typeof input!=='string')return null;
  const text=input.trim();
  if(/^#?[0-9a-f]{6}$/i.test(text))return '#'+text.replace(/^#/,'').toUpperCase();
  const match=/^(?:rgb\(\s*(\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3})\s*\)|(\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}))$/i.exec(text);
  if(!match)return null;
  const channels=(match[1]||match[2]).split(',').map(Number);
  return channels.every(n=>n<=255)?'#'+channels.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase():null;
 }
 function rgb(hex){return valid(hex)?hex.slice(1).match(/../g).map(channel=>parseInt(channel,16)).join(', '):'';}
 const articleColors=Object.freeze({
  text:Object.freeze(['#000000','#333333','#595959','#203864','#0070C0','#008000','#7030A0','#C00000']),
  background:Object.freeze(['#FFFFFF','#F2F2F2','#FFF2CC','#FCE8E6','#FCE8D5','#E2F0D9','#DDEBF7','#E8E0F5'])
 });
 const colorsFor=kind=>kind==='background'?articleColors.background:articleColors.text;
 const labels={zh:{neutral:'灰度',standard:'标准色',pale:'浅色背景',recent:'最近使用',more:'更多颜色',apply:'应用颜色',reset:'无填充 / 继承',hex:'HEX 色号'},en:{neutral:'Grayscale',standard:'Standard colors',pale:'Pale backgrounds',recent:'Recently used',more:'More colors',apply:'Apply color',reset:'No fill / inherit',hex:'HEX color'},fr:{neutral:'Niveaux de gris',standard:'Couleurs standard',pale:'Fonds clairs',recent:'Récentes',more:'Autres couleurs',apply:'Appliquer',reset:'Sans fond / hériter',hex:'Couleur HEX'}};
 const label=(key,language)=>labels[language]?.[key]||labels.en[key]||key;
 return Object.freeze({gray,standard,pastel,colorsFor,valid,label,parseColor,rgb});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESPalette;
