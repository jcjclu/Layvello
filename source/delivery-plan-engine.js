/* Shared ordered delivery plan. No mutation, image encoding or uploads. */
const WESDeliveryPlan=(()=>{
 const V=typeof module!=='undefined'&&module.exports?require('./visual-engine.js'):WESVisual;
 function build(body,assets=[],refs=[],galleryPlacements=[]){
  const byId=new Map();for(const a of assets){if(!a?.id||byId.has(a.id))throw Error('Invalid or duplicate image ID');byId.set(a.id,a);}
  const sequence=V.sequence(body,assets);
  const positions=sequence.filter(entry=>entry.kind==='image').map(({id})=>{
   const {line,side,order}=byId.get(id).anchor;
   return {assetId:id,line,side,order:order??0};
  });
  const ends=V.lines(body).length;
  positions.push(...galleryPlacements.filter(p=>byId.has(p.assetId)).map(p=>({...p,side:p.line>=ends?'end':'gallery'})));
  const rank={before:0,after:1,gallery:2,end:3};
  positions.sort((a,b)=>a.line-b.line||rank[a.side]-rank[b.side]||a.order-b.order);
  const paragraphs=new Map(V.slots(body).map((line,i)=>[line,i+1]));
  const locations=new Map();
  for(const p of positions){
   if(!locations.has(p.assetId))locations.set(p.assetId,[]);
   const location={side:p.side,paragraph:paragraphs.get(p.line)??null};
   if(p.gallery)Object.assign(location,{gallery:p.gallery,card:p.card});
   locations.get(p.assetId).push(location);
  }
  const placed=[...locations.keys()].map(id=>byId.get(id));
  const unplaced=assets.filter(a=>!locations.has(a.id));
  const missingIds=[...new Set(refs.map(r=>r.assetId).filter(id=>!byId.has(id)))];
  const all=[...placed,...unplaced];
  const rows=all.map((asset,index)=>({
   asset,order:index+1,number:String(index+1).padStart(2,'0'),
   placement:index<placed.length?'placed':'unplaced',locations:locations.get(asset.id)||[]
  }));
  return {sequence,placed,unplaced,missing:missingIds.length,missingIds,all,rows};
 }
 function forArticle(state,assets){
  const G=typeof module!=='undefined'&&module.exports?require('./gallery-model.js'):WESGalleryModel;
  return build(state.body,assets,G.references(state).map(assetId=>({assetId})),G.placements(state));
 }
 // Match by visible text boundary. Before the next block and after the current block
 // describe the same gap. One gallery is one placement, irrespective of its card count.
 function review(state,slots,assets){
  const lines=V.slots(state.body),positions=new Map(),counts=new Map();
  lines.forEach((line,i)=>positions.set(state.blockIds?.[line],i+1));
  const add=gap=>counts.set(gap,(counts.get(gap)||0)+1);
  const present=new Set(assets.map(a=>a.id));
  const indexes=new Map(lines.map((line,i)=>[line,i]));
  for(const a of assets)if(V.anchorValid(a.anchor,state.body))add(indexes.get(a.anchor.line)+(a.anchor.side==='before'?0:1));
  for(const g of state.galleries||[]){
   if(positions.has(g.blockId)&&g.cards.every(c=>present.has(c.assetId)))add(positions.get(g.blockId));
  }
  const rows=slots.map(m=>({...m,gap:m.blockId===null&&lines.length?0:positions.get(m.blockId)}));
  // Required image slots get first use of a candidate. Other formats require human review.
  for(const required of [true,false])for(const row of rows){
   if(row.required!==required)continue;
   if(row.gap===undefined)row.status='detached';
   else if(row.type!=='image')row.status='manual';
   else if(counts.get(row.gap)>0){row.status='candidate';counts.set(row.gap,counts.get(row.gap)-1)}
   else row.status='empty';
  }
  return rows;
 }
 // A slot is a positional reminder, not a content match. Never move an already
 // delivered image or assign a detached/manual slot. Required gaps get priority.
 function slotTarget(state,slots,assets,index,assetId){
  if(!Number.isInteger(index)||index<0||index>=slots.length)return null;
  const rows=review(state,slots,assets),row=rows[index];
  if(row.type!=='image'||row.status!=='empty'||!forArticle(state,assets).unplaced.some(a=>a.id===assetId))return null;
  const priority=rows.map((r,i)=>({r,i})).filter(({r})=>r.type==='image'&&r.status==='empty'&&r.gap===row.gap).sort((a,b)=>Number(b.r.required)-Number(a.r.required)||a.i-b.i);
  if(priority[0]?.i!==index)return null;
  const line=row.blockId===null?V.slots(state.body)[0]:state.blockIds?.indexOf(row.blockId);
  if(!Number.isInteger(line)||line<0||!V.lines(state.body)[line]||!state.blockIds?.[line])return null;
  return {blockId:state.blockIds[line],side:row.blockId===null?'before':'after'};
 }
 const postDocuments=Object.freeze(['draft.json','title.txt','digest.txt','body.txt','body.html','qa.json','README.txt','assets.json']);
 const imageExtensions=Object.freeze({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'});
 function postImages(plan,assetForDelivery=asset=>asset){
  return plan.rows.map(row=>{
   const asset=assetForDelivery(row.asset);
   const extension=imageExtensions[asset.mime];
   if(!extension||!Object.hasOwn(imageExtensions,asset.mime))throw Error('Unsupported image format');
   return {...row,asset,path:'assets/'+row.number+'.'+extension};
  });
 }
 function postFilePaths(images){
  return images.length?[...postDocuments,'assets.txt']:postDocuments;
 }
 function locationText(locations,language){
  const words={
   zh:['第 {n} 段前','第 {n} 段后','第 {n} 段后','文末','图集 {g} · 第 {c} 张','待定位'],
   en:['Before paragraph {n}','After paragraph {n}','After paragraph {n}','End of article','Gallery {g} · image {c}','Unplaced'],
   fr:['Avant le paragraphe {n}','Après le paragraphe {n}','Après le paragraphe {n}','Fin de l’article','Galerie {g} · image {c}','Non placée']
  }[language]||['第 {n} 段前','第 {n} 段后','第 {n} 段后','文末','图集 {g} · 第 {c} 张','待定位'];
  return locations.map(p=>{
   const label=words[{before:0,after:1,gallery:2,end:3}[p.side]].replace('{n}',p.paragraph);
   return p.gallery?label+' · '+words[4].replace('{g}',p.gallery).replace('{c}',p.card):label;
  }).join(' / ')||words[5];
 }
 function postImageText(images,language){
  const [heading,placed,unplaced]={
   zh:['ZIP 路径 | 定位状态 | 原文件名','已定位','待定位'],
   en:['ZIP path | Placement | Original filename','Placed','Unplaced'],
   fr:['Chemin ZIP | Placement | Nom d’origine','Placée','Non placée']
  }[language]||['ZIP path | Placement | Original filename','Placed','Unplaced'];
  return [heading,...images.map(file=>{
   const name=String(file.asset.name||'').replace(/[\r\n\t|]/g,' ');
   return `${file.path} | ${file.placement==='placed'?placed:unplaced} | ${name}`;
  })].join('\r\n')+'\r\n';
 }
 return Object.freeze({build,forArticle,review,slotTarget,locationText,postDocuments,postImages,postFilePaths,postImageText});
})();if(typeof module!=='undefined'&&module.exports)module.exports=WESDeliveryPlan;else window.WESDeliveryPlan=WESDeliveryPlan;
