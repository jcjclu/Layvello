/* T0.5: non-destructive native visual layout presets. */
const WESVisualLayouts=(()=>{
 const E=typeof module!=='undefined'&&module.exports?require('./canvas-engine.js'):WESCanvas;
 const catalog=Object.freeze({
  cover:Object.freeze({count:1,w:1080,h:460,columns:1,rows:1}),
  compare:Object.freeze({count:2,w:1080,h:750,columns:2,rows:1}),
  grid:Object.freeze({count:4,w:1080,h:1080,columns:2,rows:2}),
  story:Object.freeze({count:3,w:1080,h:2400,columns:1,rows:3})
 });
 function geometry(kind,gap=24,margin=32){
  const k=catalog[kind];if(!Object.hasOwn(catalog,kind)||!Number.isInteger(gap)||gap<0||gap>80||!Number.isInteger(margin)||margin<0||margin>80)throw Error('Invalid visual layout');
  const w=k.w-2*margin-(k.columns-1)*gap,h=k.h-2*margin-(k.rows-1)*gap;
  return Array.from({length:k.count},(_,i)=>{const c=i%k.columns,r=Math.floor(i/k.columns),x=margin+Math.floor(w*c/k.columns)+c*gap,y=margin+Math.floor(h*r/k.rows)+r*gap;return {x,y,w:Math.floor(w*(c+1)/k.columns)-Math.floor(w*c/k.columns),h:Math.floor(h*(r+1)/k.rows)-Math.floor(h*r/k.rows)}});
 }
 function build(q,kind,ids,opts={}){
  E.validate(q);if(q.pages.length>=12)throw Error('Maximum 12 panels');const k=catalog[kind];if(!Object.hasOwn(catalog,kind)||!Array.isArray(ids)||ids.length!==k.count||new Set(ids).size!==ids.length)throw Error('Select distinct images for each slot');
  const {gap=24,margin=32,fit='cover',bg='#FFFFFF'}=opts;if(!['contain','cover'].includes(fit)||!/^#[0-9a-f]{6}$/i.test(bg))throw Error('Invalid layout options');
  const rects=geometry(kind,gap,margin),p=E.page(k.w,k.h);p.bg=bg.toUpperCase();
  p.layers=ids.map((id,i)=>{const a=q.assets.find(x=>x.id===id);if(!a)throw Error('Image no longer available');const r=rects[i],l={id:E.id(),assetId:id,visible:true};
   if(fit==='cover')return {...l,...r,crop:E.ratioCrop(a,r.w/r.h)};
   const f=E.fit(a.w,a.h,r);return {...l,...f,x:r.x+f.x,y:r.y+f.y};
  });
  E.validate({...q,pages:[...q.pages,p]});return p;
 }
 return Object.freeze({catalog,geometry,build});
})();if(typeof module!=='undefined'&&module.exports)module.exports=WESVisualLayouts;
