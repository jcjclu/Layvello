/* E1b.2a: durable placement metadata shares the draft commit, image bytes stay in IDB. */
const WESAnchorLedger=(()=>{
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x);
 const clone=x=>JSON.parse(JSON.stringify(x));
 function validate(state,refs){if(!state.blockIds||!Array.isArray(refs)||refs.length>100)throw Error('Invalid placement ledger');const lines=state.body.split('\n'),seen=new Set();return refs.map(r=>{if(!r||!validId(r.assetId)||seen.has(r.assetId)||!['before','after'].includes(r.side)||!Number.isSafeInteger(r.order)||r.order<0||r.order>1000000||!['placed','unplaced','unresolved'].includes(r.status))throw Error('Invalid image reference');seen.add(r.assetId);if(r.status==='placed'){const i=state.blockIds.indexOf(r.blockId);if(i<0||!lines[i])throw Error('Image reference targets missing block');}else if(r.blockId!==null)throw Error('Unresolved image reference has a block');return {assetId:r.assetId,blockId:r.blockId,side:r.side,order:r.order,status:r.status};});}
 function capture(state,assets,previous=[],removed=[]){const V=typeof WESVisual!=='undefined'?WESVisual:require('./visual-engine.js');const present=new Set(assets.map(a=>a.id)),gone=new Set(removed);const refs=assets.map(a=>{const valid=V.anchorValid(a.anchor,state.body);return {assetId:a.id,blockId:valid?state.blockIds[a.anchor.line]:null,side:a.anchor?.side==='before'?'before':'after',order:Number.isSafeInteger(a.anchor?.order)&&a.anchor.order>=0&&a.anchor.order<=1000000?a.anchor.order:0,status:valid?'placed':a.anchor?'unresolved':'unplaced'};});for(const r of previous)if(!present.has(r.assetId)&&!gone.has(r.assetId))refs.push(r.status==='placed'&&(!state.blockIds.includes(r.blockId)||!state.body.split('\n')[state.blockIds.indexOf(r.blockId)])?{...r,blockId:null,status:'unresolved'}:r);return validate(state,refs);}
 function project(state,assets,refs){const V=typeof WESVisual!=='undefined'?WESVisual:require('./visual-engine.js');const ledger=validate(state,refs),byId=new Map(ledger.map(r=>[r.assetId,r])),present=new Set(assets.map(a=>a.id));const records=assets.map(a=>{const r=byId.get(a.id);let anchor=null,placement=a.placement;if(r?.status==='placed'){const i=state.blockIds.indexOf(r.blockId);anchor=V.position(state.body,i,r.side,r.order);if(!V.anchorValid(a.anchor,state.body)||a.anchor.line!==i||(a.anchor.side||'after')!==r.side||(a.anchor.order??0)!==r.order)placement=`E1 · ${r.side==='before'?'before':'after'} line ${i+1}: ${anchor.text.slice(0,160)}`;}else if(a.anchor&&(!r||r.status==='unresolved')){anchor={...a.anchor,e1Unresolved:true};placement='E1 · placement needs review / 插入位置待确认';}return {id:a.id,anchor,placement};});return {records,missing:ledger.filter(r=>!present.has(r.assetId)).map(r=>r.assetId),unresolved:records.filter(r=>r.anchor?.e1Unresolved).map(r=>r.id)};}
 function historical(current,target){if(target.assetAnchors!==undefined)return clone(target.assetAnchors);return (current.assetAnchors||[]).map(r=>r.status==='placed'&&target.blockIds.includes(r.blockId)&&target.body.split('\n')[target.blockIds.indexOf(r.blockId)]?r:{...r,blockId:null,status:r.status==='unplaced'?'unplaced':'unresolved'});}
 function migrate(library,make){const out=clone(library);for(const d of out.drafts)for(const s of [d.state,...d.versions.map(v=>v.state)]){if(!s.blockIds)s.blockIds=s.body.split('\n').map(()=>make());}return out;}
 // Local import is not an article edit. Only carry genuinely new unplaced
 // references through ordinary editing history; any existing anchor change,
 // missing identity, or invalid/over-limit historical ledger fails closed.
 function extendUnplaced(previous,next,addedIds,history,future){
  if(!Array.isArray(next)||!Array.isArray(addedIds)||!addedIds.length)return null;
  const ids=new Set(addedIds),added=next.filter(r=>ids.has(r.assetId)),existing=next.filter(r=>!ids.has(r.assetId)),before=previous||[];
  if(ids.size!==addedIds.length||added.length!==ids.size||added.some(r=>r.status!=='unplaced'||r.blockId!==null||r.side!=='after'||r.order!==0)||before.some(r=>ids.has(r.assetId))||JSON.stringify(existing)!==JSON.stringify(before))return null;
  try{
   const extend=list=>list.map(s=>{
    if(s.assetAnchors===undefined&&before.length)throw Error('Legacy history without an anchor ledger');
    const old=s.assetAnchors||[];
    if(old.some(r=>ids.has(r.assetId)))throw Error('History asset ID collision');
    return {...s,assetAnchors:validate(s,[...old,...added])};
   });
   return {history:extend(history),future:extend(future)};
  }catch{return null;}
 }
 return {validate,capture,project,historical,migrate,extendUnplaced};
})();if(typeof module!=='undefined'&&module.exports)module.exports=WESAnchorLedger;
