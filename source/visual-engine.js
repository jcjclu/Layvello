/* deterministic block order and source-safe image anchors. */
const WESVisual=(()=>{
 const lines=b=>String(b).split(/\r\n|\r|\n/);
 const slots=b=>lines(b).flatMap((s,i)=>s?[i]:[]);
 function signature(b){let a=2166136261,c=5381;for(let i=0;i<b.length;i++){const n=b.charCodeAt(i);a=Math.imul(a^n,16777619);c=Math.imul(c,33)^n}return b.length+':'+(a>>>0).toString(16)+':'+(c>>>0).toString(16)}
 function anchorValid(a,b){const l=lines(b);return !!a&&!a.e1Unresolved&&Number.isInteger(a.line)&&typeof a.text==='string'&&!!a.text&&l[a.line]===a.text&&(l.filter(s=>s===a.text).length===1||a.signature===signature(b))&&(!a.side||['before','after'].includes(a.side));}
 function sequence(b,assets=[]){const out=[],valid=assets.filter(a=>anchorValid(a.anchor,b));for(const i of slots(b)){for(const side of ['before','after']){if(side==='after')out.push({kind:'text',id:i});const set=valid.filter(a=>a.anchor.line===i&&(a.anchor.side||'after')===side).sort((a,b)=>(a.anchor.order??0)-(b.anchor.order??0));out.push(...set.map(a=>({kind:'image',id:a.id})));}}return out}
 function move(seq,from,to,after=false){const eq=(a,b)=>a.kind===b.kind&&a.id===b.id;const i=seq.findIndex(x=>eq(x,from));if(i<0||eq(from,to))return seq.slice();const out=seq.slice();const [x]=out.splice(i,1);const j=out.findIndex(y=>eq(y,to));if(j<0)throw Error('Unknown drop target');out.splice(j+(after?1:0),0,x);return out}
 function reorder(b,order,roles={},marks={},style=null){const ids=slots(b);if(order.length!==ids.length||new Set(order).size!==ids.length||order.some(i=>!ids.includes(i)))throw Error('Invalid block order');const pieces=String(b).split(/(\r\n|\r|\n)/),old=lines(b),map=new Map();order.forEach((i,j)=>{map.set(i,ids[j]);pieces[ids[j]*2]=old[i]});const remap=o=>Object.fromEntries(Object.entries(o||{}).filter(([i])=>map.has(+i)).map(([i,v])=>[map.get(+i),v]));return {body:pieces.join(''),roles:remap(roles),marks:remap(marks),style:style?{...style,blocks:remap(style.blocks)}:null,map}}
 function position(b,line,side,order){const text=lines(b)[line];if(!text||!['before','after'].includes(side)||!Number.isInteger(order)||order<0)throw Error('Invalid image position');return {line,text,side,order,signature:signature(b)}}
 function plan(seq,b,map){const out=new Map();let last=null,rank=0;for(let j=0;j<seq.length;j++){const x=seq[j];if(x.kind==='text'){last=map.get(x.id);rank=0;continue}const next=seq.slice(j+1).find(t=>t.kind==='text');const line=last??(next?map.get(next.id):null);if(line==null)throw Error('No text anchor');out.set(x.id,position(b,line,last===null?'before':'after',rank++))}return out}
 function contrast(a,b){const lum=s=>{const v=s.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
 // Capture the actual paragraph identity before opening a file chooser. A changed
 // body or ID array requires opening the picker again rather than guessing.
 function mediaTarget(draft,state,line,allowStart=false){
  if(!draft||!state||!Array.isArray(state.blockIds)||state.blockIds.length!==lines(state.body).length)return null;
  const blockId=slots(state.body).includes(line)?state.blockIds[line]:allowStart?null:undefined;
  if(blockId===undefined||blockId===null&&!allowStart||blockId!==null&&(!blockId||state.blockIds.filter(id=>id===blockId).length!==1))return null;
  return {draft,body:state.body,ids:state.blockIds.slice(),blockId};
 }
 function mediaLine(request,draft,state){
  if(!request||request.draft!==draft||request.body!==state.body||!Array.isArray(state.blockIds)||request.ids.length!==state.blockIds.length||!request.ids.every((id,i)=>id===state.blockIds[i]))return null;
  if(request.blockId===null)return -1;
  const line=state.blockIds.indexOf(request.blockId);
  return slots(state.body).includes(line)?line:null;
 }
 // One standalone reference per asset. Replacing must not steal a different
 // placed/unresolved reference; gallery references are independent and unchanged.
 const recordEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function replacementTarget(draft,state,records,id){
  const old=records.find(r=>r.id===id);
  if(!old||!anchorValid(old.anchor,state.body))return null;
  const target=mediaTarget(draft,state,old.anchor.line);
  return target?{...target,original:JSON.parse(JSON.stringify(old))}:null;
 }
 function replacementValid(target,draft,state,records){
  return !!target?.original&&mediaLine(target,draft,state)!==null&&
   records.some(r=>r.id===target.original.id&&recordEqual(r,target.original)&&anchorValid(r.anchor,state.body));
 }
 function replacementPatch(target,draft,state,records,id){
  if(!replacementValid(target,draft,state,records)||id===target.original.id)return null;
  const old=records.find(r=>r.id===target.original.id),next=records.find(r=>r.id===id);
  // An unresolved anchor is not an unused image.
  if(!next||next.anchor)return null;
  const updated=new Map([[old.id,{id:old.id,anchor:null,placement:''}],[id,{...next,anchor:{...old.anchor},placement:old.placement}]]);
  const desired=sequence(state.body,records).map(x=>x.kind==='image'&&x.id===old.id?{kind:'image',id}:x);
  const project=()=>records.map(r=>updated.get(r.id)||r);
  // Legacy anchors can tie on order; normalize only the affected paragraph side
  // if swapping IDs changes sequence due to the tie. All other slots stay exact.
  if(!recordEqual(desired,sequence(state.body,project()))){
   const gap=desired.filter(x=>x.kind==='image').map(x=>updated.get(x.id)||records.find(r=>r.id===x.id)).filter(r=>r.anchor.line===old.anchor.line&&(r.anchor.side||'after')===(old.anchor.side||'after'));
   gap.forEach((r,order)=>updated.set(r.id,{...r,anchor:{...r.anchor,order}}));
  }
  if(!recordEqual(desired,sequence(state.body,project())))return null;
  const before=records.filter(r=>updated.has(r.id)&&!recordEqual(r,updated.get(r.id)));
  return {before,after:before.map(r=>updated.get(r.id))};
 }
 return {lines,slots,signature,anchorValid,sequence,move,reorder,position,plan,contrast,mediaTarget,mediaLine,replacementTarget,replacementValid,replacementPatch};
})();if(typeof module!=='undefined'&&module.exports)module.exports=WESVisual;
