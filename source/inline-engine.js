/* bounded advanced ranges, independent of legacy bold. */
const WESInline=(()=>{
 const R=typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js');
 function validate(body,m){if(!m||typeof m!=='object'||Array.isArray(m))throw Error('Invalid inline marks');const out={},lines=body.split('\n');let total=0;for(const [i,v] of Object.entries(m)){if(!/^\d+$/.test(i)||String(+i)!==i||+i>=lines.length||!v||typeof v!=='object'||Object.hasOwn(v,'bold'))throw Error('Invalid inline block');for(const a of Object.values(v)){if(!Array.isArray(a)||a.length>1000||(total+=a.length)>10000)throw Error('Too many inline ranges');}const n=R.normalize(lines[i],v);if(Object.keys(n).length)out[i]=n;}return out;}
 function split(m,at){const a={},b={};for(const [k,rs] of Object.entries(m)){a[k]=rs.filter(r=>r[0]<at).map(([x,y,v])=>[x,Math.min(y,at),v]);b[k]=rs.filter(r=>r[1]>at).map(([x,y,v])=>[Math.max(0,x-at),y-at,v]);}return [a,b];}
 function merge(a,b,at){const m={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))m[k]=[...(a[k]||[]),...(b[k]||[]).map(([x,y,v])=>[x+at,y+at,v])];return m;}
 return {validate,split,merge};
})();if(typeof module!=='undefined')module.exports=WESInline;
