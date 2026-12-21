/* T0.3 component templates — editable text, typed styles, optional manual media plans. */
const WESComponents=(()=>{
 const SCHEMA='wes-component-v1',LIB='wes-component-library-v1',KEY='wes.editorial.components.v1';
 const copy=x=>JSON.parse(JSON.stringify(x));
 const fail=x=>{throw Error(x)};
 const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
 const clean=x=>typeof x==='string'&&x.length<=200&&!/[\x00-\x08\x0B-\x1F]/.test(x);
 const goodText=x=>typeof x==='string'&&x.length>=1&&x.length<=600&&!/[\r\n]/.test(x)&&!/<\s*(script|iframe|img|object|svg)[\s>]/i.test(x);
 const S=()=>typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');
 const D=()=>typeof WESDrafts!=='undefined'?WESDrafts:require('./draft-engine.js');
 const categories=['Heading','Quote','Highlight','Media','Data','Profile','Awards','CTA','Brand','Comparison'];
 function validate(c){if(!c||typeof c!=='object'||Array.isArray(c)||c.schema!==SCHEMA||!id(c.id)||!clean(c.name)||!c.name.trim()||!categories.includes(c.category)||c.status!=='Draft'||!Array.isArray(c.blocks)||!c.blocks.length||c.blocks.length>12||!Array.isArray(c.mediaSlots)||c.mediaSlots.length>8)fail('Invalid component / 无效组件');
  const blocks=c.blocks.map(b=>{if(!b||!goodText(b.text)||!['body','heading','quote','bold'].includes(b.role))fail('Invalid component text/role');const style=b.style===undefined?undefined:S().validate({global:{},blocks:{0:b.style},leading:0},b.text).blocks['0'];return {text:b.text,role:b.role,...(style?{style}:{})}});
  const mediaSlots=c.mediaSlots.map(m=>{if(!m||!['image','video','qr'].includes(m.type)||!clean(m.label)||!m.label.trim())fail('Invalid media slot');return {type:m.type,label:m.label}});
  if(c.language!==undefined&&!['mul','zh','en','fr'].includes(c.language))fail('Invalid language');
  return {schema:SCHEMA,id:c.id,name:c.name.trim(),category:c.category,status:'Draft',language:c.language||'mul',blocks,mediaSlots};}
 function library(x){if(!x||x.schema!==LIB||!Array.isArray(x.components)||x.components.length>80)fail('Invalid component library');const components=x.components.map(validate);if(new Set(components.map(c=>c.id)).size!==components.length||JSON.stringify(components).length>600000)fail('Duplicate component ID or oversize');return {schema:LIB,components};}
 const empty=()=>({schema:LIB,components:[]});
 function write(storage,next,expected){const val=JSON.stringify(library(next));if(storage.getItem(KEY)!==expected)fail('Component library changed; export then reopen / 组件库已被其他窗口修改');storage.setItem(KEY,val);return val;}
 function insert(state,c,after,newIds){const s=D().state(state),v=validate(c);if(s.locked)fail('Source Lock: unlock before inserting text / 原文锁定：不可插入正文');const lines=s.body.split('\n'),at=Math.min(lines.length,Math.max(0,Number.isInteger(after)?after+1:lines.length)),n=v.blocks.length;
  if(lines.length+n>5000||s.body.length+v.blocks.reduce((z,b)=>z+b.text.length+1,0)>300000)fail('Document too large');
  const body=[...lines.slice(0,at),...v.blocks.map(b=>b.text),...lines.slice(at)].join('\n');
  const shiftMap=m=>Object.fromEntries(Object.entries(m||{}).map(([key,val])=>[String(+key>=at?+key+n:+key),copy(val)]));
  const roles=shiftMap(s.roles),marks=shiftMap(s.marks),inlineMarks=shiftMap(s.inlineMarks||{}),style=copy(s.style||{global:{},blocks:{},leading:0});style.blocks=shiftMap(style.blocks);
  v.blocks.forEach((b,j)=>{roles[at+j]=b.role;if(b.style)style.blocks[at+j]=copy(b.style)});
  if(!Array.isArray(newIds)||newIds.length!==n||new Set(newIds).size!==n||newIds.some(x=>!id(x)||(s.blockIds||[]).includes(x)))fail('Invalid fresh block IDs');
  const out={...s,body,roles,marks,selected:at,blockIds:[...s.blockIds.slice(0,at),...newIds,...s.blockIds.slice(at)],style};
  if(Object.keys(inlineMarks).length){out.inlineVersion=1;out.inlineMarks=inlineMarks;}else{delete out.inlineVersion;delete out.inlineMarks}
  return D().state(out);
 }
 // Template media are positional reminders, never automatic image assignments.
 // The component schema has no per-block anchor/required flag; all its existing
 // slots are optional, after the last inserted paragraph.
 function insertion(state,c,after,newIds,existingPlan=[]){
  const v=validate(c),next=insert(state,v,after,newIds),old=D().mediaPlan(existingPlan);
  const added=v.mediaSlots.map(m=>({type:m.type,label:m.label,required:false,blockId:newIds.at(-1)}));
  return {state:next,mediaPlan:D().mediaPlan([...old,...added]),added:added.length};
 }
 function capture(state,name,idValue){const s=D().state(state),i=s.selected;if(i<0||!s.body.split('\n')[i]||!clean(name)||!name.trim())fail('Select a nonempty paragraph');const role=s.roles[i]||'body';return validate({schema:SCHEMA,id:idValue,name,category:role==='heading'?'Heading':role==='quote'?'Quote':'Highlight',status:'Draft',language:'mul',blocks:[{text:'[Replace with your content]',role,...(s.style?.blocks?.[i]?{style:s.style.blocks[i]}:{})}],mediaSlots:[]});}
 function builtins(){const a=(id,name,category,blocks,mediaSlots=[])=>validate({schema:SCHEMA,id,name,category,status:'Draft',language:'mul',blocks:blocks.map(x=>typeof x==='string'?{text:x,role:'body'}:x),mediaSlots});return [
  a('CMP-HEADER','Article Header','Brand',[{text:'Article heading',role:'heading'},'Short introduction']),
  a('CMP-SECTION','Section Heading','Heading',[{text:'Section heading',role:'heading',style:{ink:'#0070C0',bold:true}}]),
  a('CMP-QUOTE','Executive Quote','Quote',[{text:'A key insight or statement.',role:'quote',style:{bg:'#E8F0FE',box:true,padding:12,ink:'#203864'}},'— Source / speaker']),
  a('CMP-HIGHLIGHT','Highlight Panel','Highlight',[{text:'Key message or important detail.',role:'body',style:{bg:'#FFF2CC',box:true,padding:12}}]),
  a('CMP-IMAGE','Image & Caption','Media',[{text:'Image caption / description.',role:'body',style:{size:13,ink:'#595959'}}],[{type:'image',label:'Insert the image manually'}]),
  a('CMP-COLLAGE','Image Collage','Media',['Image group caption.'],[{type:'image',label:'Image A'},{type:'image',label:'Image B'}]),
  a('CMP-COMPARE','Comparison','Comparison',[{text:'Comparison title',role:'heading'},'Option A — replace with details','Option B — replace with details']),
  a('CMP-INSIGHT','Data & Insight','Data',[{text:'Key data point',role:'heading'},'Context, methodology and source.']),
  a('CMP-SPEAKER','Speaker Profile','Profile',[{text:'Speaker name and role',role:'heading'},'Short professional bio.'],[{type:'image',label:'Portrait (manual)'}]),
  a('CMP-AWARD','Awards Showcase','Awards',[{text:'Award or recognition',role:'heading'},'Project, evidence and attribution.']),
  a('CMP-CTA','Call To Action','CTA',[{text:'Next step or call to action',role:'heading'},'Add a verified link or QR code.'],[{type:'qr',label:'Optional QR code'}]),
  a('CMP-FOOTER','Brand Footer','Brand',['Contact or credits (replace with authorized information).'])]}
 return Object.freeze({SCHEMA,LIB,KEY,validate,library,empty,write,insert,insertion,capture,builtins});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESComponents;
