/* Deterministic local parser. No AI service, no network. */
const WESImport=(()=>{
 const label=/^(\*\*)?(文章标题|标题|Title|Titre|文章摘要|摘要|Digest|Article Summary|Summary|Résumé|正文|Body|Corps du texte)(\*\*)?\s*([:：])?\s*(.*)$/i;
 function meta(s){const m=s.trim().replace(/^#{2,6}\s+/, '').match(label);if(!m)return null;let tail=m[5];if(!m[4]&&tail)return null;if(m[1]&&!m[3]&&tail.startsWith('**'))tail=tail.slice(2).trimStart();return {kind:/标题|title|titre/i.test(m[2])?'title':/摘要|digest|summary|résumé/i.test(m[2])?'digest':'body',value:tail};}
 // Only pair single-layer delimiters. Whitespace on both sides denotes a
 // literal operator. Double underscores inside an identifier are literal too.
 function emphasis(s,cell=false){
  const tokens=cell?/\*+|_{2,}|~{2,}/g:/\*{2,}|_{2,}/g;
  const wordBefore=/[\p{L}\p{M}\p{N}]$/u,wordAfter=/^[\p{L}\p{M}\p{N}]/u;
  const ranges=[];let pending=null,at=0,text='';
  for(const m of s.matchAll(tokens)){
   const d=m[0],i=m.index,end=i+d.length;
   if(d.length>2){if(cell)throw Error('Unsupported rich Markdown cell');pending=null;continue}
   if(d==='__'&&wordBefore.test(s.slice(Math.max(0,i-2),i))&&wordAfter.test(s.slice(end,end+2)))continue;
   // Product dimensions such as 20*30*40 take precedence over intraword italics.
   if(d==='*'&&/\d/.test(s[i-1])&&/\d/.test(s[end]))continue;
   const opens=end<s.length&&!/\s/.test(s[end]),closes=i>0&&!/\s/.test(s[i-1]);
   if(!opens&&!closes)continue;
   if(pending&&pending.d===d&&closes){
    const value=s.slice(pending.end,i);
    if(cell&&/[*_~]/.test(value))throw Error('Nested Markdown formatting requires regular import');
    if(value&&!value.includes('\n')){
     text+=s.slice(at,pending.i);
     ranges.push([text.length,text.length+value.length,d==='*'?'italic':d==='~~'?'strike':'bold']);
     text+=value;at=end;
    }
    pending=null;continue;
   }
   if(cell&&(pending||!opens))throw Error('Unsupported rich Markdown cell');
   pending=opens?{d,i,end}:null;
  }
  if(cell&&pending)throw Error('Unsupported rich Markdown cell');
  return {text:text+s.slice(at),ranges};
 }
 function bold(s){const {text,ranges}=emphasis(s);return {text,ranges:ranges.map(([a,b])=>[a,b])}}
 function parse(raw,format=true){if(typeof raw!=='string'||raw.length>300000)throw Error('文案超过 300,000 字符或格式无效');const ls=raw.replace(/\r\n?|\u2028/g,'\n').split('\n');let title='',digest='',i=0;const warnings=[];const skip=()=>{while(i<ls.length&&!ls[i].trim())i++};skip();let m=meta(ls[i]||'');if(m?.kind==='title'){title=m.value;i++;if(!title){skip();title=ls[i++]||'';}}else if(/^#\s+/.test(ls[i]||'')){title=ls[i++].replace(/^#\s+/,'');}else{let j=i+1;while(j<ls.length&&!ls[j].trim())j++;if(meta(ls[j]||'')?.kind==='digest'&&ls[i]){title=ls[i++];warnings.push('根据摘要位置推测标题，请核对。');}}
 skip();m=meta(ls[i]||'');if(m?.kind==='digest'){digest=m.value;i++;if(!digest){skip();while(i<ls.length&&ls[i].trim()&&meta(ls[i])?.kind!=='body'&&!/^---+$/.test(ls[i].trim())){digest+=(digest?'\n':'')+ls[i++];}}if(digest.includes('\n'))warnings.push('摘要包含多行，请核对与正文的边界。');skip();if(/^---+$/.test((ls[i]||'').trim()))i++;skip();}m=meta(ls[i]||'');if(m?.kind==='body'){i++;if(m.value){ls.splice(i,0,m.value);}else skip();}
 if(!title)warnings.push('未识别明确标题：正文保留，请手动补充标题。');if(!digest)warnings.push('未识别摘要：留空，不自动生成。');
 const rows=ls.slice(i),roles={},marks={},blocks={};let last=-1,leading=0;const out=[];for(const line of rows){let s=line,role='body';if(format){if(/^\s*[-*_]{3,}\s*$/.test(s)&&/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(s)){if(last<0)leading++;else{blocks[last]??={};blocks[last].rules=(blocks[last].rules||0)+1;}continue;}if(/^#{1,6}\s+/.test(s)){role='heading';s=s.replace(/^#{1,6}\s+/,'');}else if(/^>\s?/.test(s)){role='quote';s=s.replace(/^>\s?/,'');}const b=bold(s);s=b.text;if(b.ranges.length)marks[out.length]=b.ranges;}if(s){const i=out.length;if(format&&last>=0&&roles[last]==='quote'&&!blocks[last]?.align&&/^\s*(?:—{1,2}|–)\s*\S/.test(s)){(blocks[i]??={}).align='right';}last=i;if(role!=='body')roles[last]=role;}out.push(s);}
 if(format){title=bold(title.replace(/^#{1,6}\s+/, '')).text;digest=bold(digest).text;}
 if(/\[[^\]]+\]\([^)]+\)|```|!\[/.test(raw))warnings.push('链接、代码块或图片 Markdown 不自动转换，请手动核对。');
 if(/^(?:以下是|下面是|如需|如果你|希望这|Here is|Let me know)/im.test(out.join('\n')))warnings.push('可能包含 GPT 说明或附言；没有自动删除，请确认正文范围。');
 if(title.length>64||digest.length>120)warnings.push('标题或摘要超过参考长度（64 / 120），未自动截断。');
 return {title,digest,body:out.join('\n'),roles,marks,style:leading||Object.keys(blocks).length?{global:{},blocks,leading}:null,warnings};}
 return {parse,emphasis};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESImport;
