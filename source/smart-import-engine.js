/* local, bounded source normalization; never attach source DOM. */
const WESSmartImport=(()=>{
 const LIMIT=1500000, MAX_NODES=30000, MAX_RULES=400, MAX_IMAGES=30;
 const dataRE=/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=\s]+)$/i;
 const props=new Set(['font-weight','font-style','text-decoration','text-decoration-line','color','background-color','background','font-size','text-align','padding']);
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 function html(raw){if(raw.length>LIMIT)throw Error('HTML exceeds import limit');const t=document.createElement('template');t.innerHTML=raw;const nodes=[...t.content.querySelectorAll('*')];if(nodes.length>MAX_NODES)throw Error('HTML is too complex');const notes=[],refs=[],rules=[];const omitted={};let discarded=0,matched=0,blocked=0,total=0;
  // The restricted selector grammar avoids arbitrary CSS evaluation. Inline styles still take precedence.
  for(const st of t.content.querySelectorAll('style')){const css=st.textContent.replace(/\/\*[\s\S]*?\*\//g,'');if(css.length>100000){discarded++;continue}for(const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){if(rules.length>=MAX_RULES){discarded++;break}const selectors=m[1].split(',').map(x=>x.trim());const decl=[];for(const x of m[2].split(';')){const i=x.indexOf(':');if(i<0)continue;const k=x.slice(0,i).trim().toLowerCase(),v=x.slice(i+1).trim();if(props.has(k)&&!/[{}<>]|url\s*\(|expression\s*\(|!important/i.test(v))decl.push(k+':'+v);else discarded++;}if(decl.length)for(const selector of selectors){const parts=selector.split(/\s*>\s*|\s+/);if(rules.length>=MAX_RULES||selector.length>200||parts.length>4||parts.some(x=>! /^(?:[a-z][\w-]*)?(?:[.#][\w-]+)+$|^[a-z][\w-]*$/i.test(x))){discarded++;continue}rules.push({selector,decl:decl.join(';'),specificity:(selector.match(/#/g)||[]).length*100+(selector.match(/\./g)||[]).length*10+parts.filter(x=>/^[a-z]/i.test(x)).length});}}st.remove();}
  rules.sort((a,b)=>a.specificity-b.specificity);let budget=0;for(const rule of rules){let matches;try{matches=t.content.querySelectorAll(rule.selector)}catch{discarded++;continue}budget+=matches.length;if(budget>50000){discarded++;break}for(const n of matches){n.__wesCSS=(n.__wesCSS||'')+rule.decl+';';matched++;}}
  for(const n of nodes){
   if(n.__wesCSS)n.setAttribute('style',n.__wesCSS+(n.getAttribute('style')||''));
   if(n.tagName!=='IMG')continue;
   n.removeAttribute('data-wes-docx');
   const src=(n.getAttribute('src')||'').trim(),srcset=n.getAttribute('srcset'),m=src.match(dataRE);
   const alt=(n.getAttribute('alt')||'').slice(0,150);
   n.removeAttribute('src');n.removeAttribute('srcset');
   let reason;
   if(n.closest('script,object,iframe,svg,template,noscript'))reason='unsafe';
   else if(!src)reason=srcset?'external':'missing';
   else if(!m)reason=/^data:image\/(?:png|jpeg);/i.test(src)?'invalid':/^data:/i.test(src)?'unsupported':'external';
   else{
    const data=m[2].replace(/\s/g,'');
    const bytes=Math.floor(data.length*3/4)-(data.endsWith('==')?2:data.endsWith('=')?1:0);
    if(refs.length>=MAX_IMAGES||bytes>8*1024*1024||total+bytes>20*1024*1024)reason='limit';
    else{
     const id='html-image-'+refs.length,ext=m[1].toLowerCase()==='png'?'png':'jpg';
     const base=(alt||id).replace(/[^\p{L}\p{N}_. -]/gu,'_').slice(0,100)||id;
     refs.push({id,name:base+'.'+ext,data,mime:'image/'+m[1].toLowerCase(),source:'HTML'});
     total+=bytes;n.setAttribute('data-wes-docx',id);continue;
    }
   }
   omitted[reason]=(omitted[reason]||0)+1;blocked++;
   if(!alt)n.setAttribute('alt','[Image unavailable]');
  }
  if(matched)notes.push(`Smart HTML: ${matched} local CSS rule matches applied (restricted selectors).`);if(discarded)notes.push(`Smart HTML: ${discarded} unsupported CSS rules/declarations or limits; review original formatting.`);if(blocked)notes.push(`Smart HTML: ${blocked} image(s) unavailable, remote, unsupported or above limits; alt text/marker retained; no network requests.`);if(refs.length)notes.push(`Smart HTML: ${refs.length} embedded PNG/JPEG occurrence(s) detected; consent and preview required.`);return {source:t.innerHTML,notes,refs,omitted,mediaCount:refs.length};}
 async function extract(refs){const items=[],skipped=[];let bytes=0;for(const ref of refs){try{const s=atob(ref.data),a=Uint8Array.from(s,c=>c.charCodeAt(0));bytes+=a.length;if(bytes>20*1024*1024)throw Error('Image byte limit');const info=WESFileImport.rasterInfo(a);if(info.mime!==ref.mime)throw Error('Image type mismatch');const blob=new Blob([a],{type:info.mime}),im=await createImageBitmap(blob);try{if(im.width!==info.w||im.height!==info.h)throw Error('Image dimensions mismatch')}finally{im.close()}items.push({id:ref.id,name:ref.name,blob,w:info.w,h:info.h,source:'HTML'});}catch(e){skipped.push(ref.name+' — '+e.message)}}return {items,skipped};}
 function detect(plain,rich){if(rich&&rich.length<=LIMIT){const t=document.createElement('template');t.innerHTML=rich;if(t.content.querySelector('h1,h2,h3,h4,h5,h6,table,ul,ol,blockquote,img,b,strong,i,em,u,s,mark,font,a,style,[style]'))return 'html';if(!plain)return 'html'}if(/^\s*#{1,6}\s+\S/m.test(plain)||/\*\*[^*\n]+\*\*/.test(plain))return 'markdown';return rich&&!plain?'html':'plain'}
 return {html,extract,detect,htmlLimit:LIMIT};})();

// Move explicit front-matter fields while retaining ordinary paragraphs and their indices.
function WESExtractImportMetadata(parsed,source){
 const lines=parsed.body.split('\n'),t=document.createElement('template');t.innerHTML=source;
 const first=[...t.content.querySelectorAll('h1,h2,h3,h4,h5,h6,p,blockquote,li,td')].find(n=>n.textContent.trim());
 const titleMatch=first?.tagName==='H1'&&parsed.roles[0]==='heading'&&first.textContent.trim().replace(/\s+/g,' ')===lines[0].trim().replace(/\s+/g,' ')&&lines[0].length<=150;
 const removed=new Set(),media=parsed.media||[],blocks=parsed.style?.blocks||{};
 const isStructural=i=>media.some(x=>x.line===i)||blocks[i]?.rules||blocks[i]?.tableRow;
 if(titleMatch&&!parsed.style?.leading&&!isStructural(0))removed.add(0);
 let digest=parsed.digest;
 const start=titleMatch?1:0;
 // Permit short front matter, such as a sample notice, before an explicitly labeled summary.
 for(let i=start;!digest&&i<Math.min(lines.length,start+4);i++){
  if(parsed.roles[i]==='heading'||isStructural(i))break;
  const match=lines[i].match(/^\s*(?:摘要|内容摘要|summary|abstract|résumé)\s*[:：]\s*(\S.*)$/iu);
  if(match){digest=match[1];removed.add(i)}
 }
 const index=new Map(),body=[];
 for(const [i,line] of lines.entries())if(!removed.has(i)){index.set(i,body.length);body.push(line)}
 if(!removed.size||!body.some(line=>line.trim()))return parsed;
 const remap=values=>Object.fromEntries(Object.entries(values||{}).filter(([i])=>index.has(+i)).map(([i,value])=>[index.get(+i),value]));
 return {...parsed,title:removed.has(0)&&titleMatch?lines[0].trim():parsed.title,digest,body:body.join('\n'),roles:remap(parsed.roles),marks:remap(parsed.marks),inlineMarks:remap(parsed.inlineMarks),style:parsed.style?{...parsed.style,blocks:remap(blocks)}:null,media:media.map(x=>({...x,line:index.get(x.line)})),metadataExtracted:removed.size};
}
