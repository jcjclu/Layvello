/* WES phase 02 alpha — pure local serializer, no dependencies. */
const WES = (()=>{
 const presets=Object.freeze({standard:Object.freeze({name:'Standard Editorial',size:15,line:1.75,after:8,letter:0.5,quote:'rule'}),classic:Object.freeze({name:'Classic PR',size:15,line:1.8,after:12,letter:0.5,quote:'rule'}),newsroom:Object.freeze({name:'Modern Newsroom',size:15,line:1.85,after:12,letter:0.5,quote:'panel'}),creative:Object.freeze({name:'Creative Showcase · 实验',size:15,line:1.75,after:8,letter:0.5,quote:'rule',accent:'#E01992'})});
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 // Keep every character, including blank lines and CRLF. Styles address nonempty lines by physical line index.
 const lines=s=>String(s).split(/(\r\n|\r|\n)/);
 const bodyLines=s=>lines(s).filter((_,i)=>i%2===0);
 function emphasis(s,ranges){
  if(!Array.isArray(ranges))return esc(s);
  const valid=ranges.filter(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isInteger)&&r[0]>=0&&r[1]<=s.length&&r[0]<r[1]).sort((a,b)=>a[0]-b[0]);
  const merged=[];for(const r of valid){const last=merged.at(-1);if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1]);else merged.push([...r]);}
  let out='',at=0;for(const [a,b] of merged){out+=esc(s.slice(at,a))+'<strong style="font-weight:700;">'+esc(s.slice(a,b))+'</strong>';at=b;}return out+esc(s.slice(at));
 }
 function render(body,template='standard',roles={},marks={},custom=null,inline={}){
 const rich=Object.keys(inline).length?(typeof WESInline!=='undefined'?WESInline:require('./inline-engine.js')).validate(body,inline):{};
 const fmt=(s,r)=>r&&!Array.isArray(r)?(typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js')).html(s,r):emphasis(s,r);
 if(Object.keys(rich).length){marks={...marks};for(const [i,m] of Object.entries(rich)){marks[i]={...m,...(marks[i]?.length?{bold:(typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js')).fromLegacy(bodyLines(body)[i],(typeof WESUX!=='undefined'?WESUX:require('./ux-engine.js')).normalize(marks[i],bodyLines(body)[i].length)).bold}:{})};}}
  if(!Object.hasOwn(presets,template))throw Error('Unknown template');
  const p=presets[template];
  const S=typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');
  let alignOnly={};
  const layoutFillAt=i=>{const b=alignOnly[i]||{};return b.bg||(b.box?'#E8F0FA':'');};
  const fillAt=i=>S.paintFill(alignOnly[i]||{},'','#E8F0FA')??layoutFillAt(i);
  if(custom){const cfg=S.validate(custom,body);if(cfg.leading||Object.keys(cfg.global).length||Object.entries(cfg.blocks).some(([i,b])=>Object.keys(b).some(k=>!['align','bg','box','fill'].includes(k))||(roles[i]==='quote'&&b.box)))return S.render(body,template,p,roles,marks,cfg,fmt);alignOnly=cfg.blocks;}
  const style=(size=p.size,line=p.line,after=p.after,align='left')=>`font-size:${size}px;line-height:${line};letter-spacing:${p.letter}px;color:#222222;text-align:${align};margin:0 0 ${after}px 0;`;
  const nonempty=bodyLines(body).map((s,i)=>s?i:-1).filter(i=>i>=0),joinAfter=new Set();for(let j=1;j<nonempty.length;j++){const a=nonempty[j-1],b=nonempty[j];if(alignOnly[a]?.box&&alignOnly[b]?.box&&layoutFillAt(a)===layoutFillAt(b)&&roles[a]!=='quote'&&roles[b]!=='quote')joinAfter.add(a);}
  const html=bodyLines(body).map((s,i)=>{
   if(s==='')return ''; // blank source lines are retained in plain output; paragraph margins set visual spacing
   const role=Object.hasOwn(roles,i)?roles[i]:'body';const text=fmt(s,marks[i]);const align=alignOnly[i]?.align||'left',fill=fillAt(i)?`background-color:${fillAt(i)};`:'',after=joinAfter.has(i)?0:p.after;
   if(role==='heading')return `<p style="font-size:18px;font-weight:700;color:${p.accent||'#7DA4DE'};line-height:1.5;letter-spacing:0.5px;${alignOnly[i]?.align?`text-align:${align};`:``}margin:0 0 ${after}px 0;${fill}">${text}</p>`;
   if(role==='bold')return `<p style="${style(p.size,p.line,after,align)}${fill}"><strong style="font-weight:700;">${text}</strong></p>`;
   if(role==='quote')return p.quote==='panel'?`<section style="background-color:${fillAt(i)||'#E8F0FA'};padding:16px;margin:0 0 12px 0;"><p style="${style(16,1.75,0,align)}">${text}</p></section>`:`<section style="border-left:2px solid #7DA4DE;padding:0 0 0 12px;margin:0 0 12px 0;${fill}"><p style="${style(15,1.75,0,align)}">${text}</p></section>`;
   return `<p style="${style(p.size,p.line,after,align)}${fill}">${text}</p>`;
  }).join('');
  return {html,plain:String(body),paragraphs:bodyLines(body).filter(s=>s!=='')};
 }
 function assertLocked(source,title,body,digest){return !source||(source.title===title&&source.body===body&&(!Object.hasOwn(source,'digest')||source.digest===digest));}
 function validateRendered(result,doc){const t=doc.createElement('template');t.innerHTML=result.html;const actual=Array.from(result.advanced?t.content.querySelectorAll('[data-wes-line]'):t.content.children).map(n=>n.hasAttribute('data-wes-table-row')?[...n.querySelectorAll('td,th')].map(c=>c.textContent).join(' | '):n.textContent);return actual.length===result.paragraphs.length&&actual.every((s,i)=>s===result.paragraphs[i]);}
 return Object.freeze({presets,bodyLines,render,assertLocked,validateRendered});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WES;
