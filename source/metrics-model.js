/* WES Dual Metrics Lab 2, offline isolated model.
   Layout transcribed from the verified native9 static reference.
   No dependence on core WES, persistence, DOM or network. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.WESDualMetrics=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict';
  const SCHEMA='wes-dual-metrics-lab2';
  const MAX_GROUPS=20;
  const LIMITS=Object.freeze({intro:500,note:500,label:100,value:2000,desc:500});
  const LONG_TEXT=48,MAX_TEMPLATE_BYTES=512000;
  const longText=v=>Array.from(v).length>LONG_TEXT;
  const fail=msg=>{throw new Error(msg)};
  const exact=(obj,keys)=>obj!==null&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join('|')===keys.slice().sort().join('|');
  function text(value,key){
    if(typeof value!=='string'||value.length>LIMITS[key]||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))fail('Invalid '+key);
    // Single-paragraph fields may include visual wrapping but no embedded line
    // breaks. Reject, rather than silently normalize, unsupported characters.
    if(/[\r\n\t]/.test(value)||Array.from(value).some(c=>c.length===1&&c.charCodeAt(0)>=0xd800&&c.charCodeAt(0)<=0xdfff))fail('Invalid '+key);
    return value;
  }
  const SIDES=Object.freeze(['top','right','bottom','left']);
  const MIN_LEFT=25,MAX_LEFT=75,MAX_GAP=24;
  const defaultBorder=()=>({sides:{top:true,right:false,bottom:false,left:false},color:'#8BACA5',width:1});
  const defaultLayout=()=>({left:50,gap:12});
  function border(value){
    if(!exact(value,['sides','color','width'])||!exact(value.sides,SIDES)||
       !SIDES.every(side=>typeof value.sides[side]==='boolean')||
       typeof value.color!=='string'||!/^#[0-9A-Fa-f]{6}$/.test(value.color)||
       !Number.isInteger(value.width)||value.width<1||value.width>3)fail('Invalid border');
    return {sides:Object.fromEntries(SIDES.map(side=>[side,value.sides[side]])),color:value.color.toUpperCase(),width:value.width};
  }
  function geometry(value){
    if(!exact(value,['left','gap'])||!Number.isInteger(value.left)||value.left<MIN_LEFT||value.left>MAX_LEFT||
      !Number.isInteger(value.gap)||value.gap<0||value.gap>MAX_GAP)fail('Invalid ratio / gap');
    return {left:value.left,gap:value.gap};
  }
  // Optional data-only typography on the main field; no HTML, arbitrary CSS or URLs.
  const FORMAT_FIELDS=Object.freeze(['ink','bold','size','align','font','line']);
  const rich=()=>typeof WESRich!=='undefined'?WESRich:require('./rich-engine.js');
  const styles=()=>typeof WESStyle!=='undefined'?WESStyle:require('./style-engine.js');
  function format(value,raw){
    if(!exact(raw,['block','marks'])||!raw.block||typeof raw.block!=='object'||Array.isArray(raw.block)||
      Object.keys(raw.block).some(k=>!FORMAT_FIELDS.includes(k))||!raw.marks||typeof raw.marks!=='object'||Array.isArray(raw.marks)||
      Object.hasOwn(raw.marks,'link')||Object.values(raw.marks).some(r=>!Array.isArray(r)||r.length>1000))fail('Unsupported card formatting');
    const block=styles().validate({global:{},blocks:{0:raw.block},leading:0},value||' ').blocks[0];
    const marks=rich().normalize(value,raw.marks);
    return Object.keys(block).length||Object.keys(marks).length?{block,marks}:undefined;
  }
  const fieldFormat=key=>key==='value'?'format':key+'Format';
  const CARD_FIELDS=['label','value','desc'];
  function card(value,legacy=false){
    const keys=legacy?CARD_FIELDS:[...CARD_FIELDS,'border'];
    const formats=legacy?[]:CARD_FIELDS.map(fieldFormat).filter(k=>Object.hasOwn(value||{},k));
    if(!exact(value,[...keys,...formats]))fail('Invalid card');
    const result={label:text(value.label,'label'),value:text(value.value,'value'),desc:text(value.desc,'desc'),border:legacy?defaultBorder():border(value.border)};
    for(const key of CARD_FIELDS){const fkey=fieldFormat(key);if(formats.includes(fkey)){const f=format(result[key],value[fkey]);if(f)result[fkey]=f;}}
    return result;
  }
  function editField(c,key,next,hint){
    if(!CARD_FIELDS.includes(key))fail('Invalid field');
    const prev=card(c);text(next,key);const fkey=fieldFormat(key);
    if(prev[fkey]){
      const marks=Object.keys(prev[fkey].marks).length?rich().rebase(prev[key],next,prev[fkey].marks,hint):{};
      const f=Object.keys(prev[fkey].block).length||Object.keys(marks).length?{block:prev[fkey].block,marks}:null;
      delete prev[fkey];if(f)prev[fkey]=f;
    }
    prev[key]=next;return card(prev);
  }
  const editValue=(c,next,hint)=>editField(c,'value',next,hint);
  function group(value,legacy=false){
    const keys=legacy?['intro','cards','note']:['intro','cards','note','layout'];
    const hasPresentation=!legacy&&Object.hasOwn(value||{},'presentation');
    const hasSpacing=!legacy&&Object.hasOwn(value||{},'sourceSpacing');
    if(!exact(value,[...keys,...(hasPresentation?['presentation']:[]),...(hasSpacing?['sourceSpacing']:[])])||
      !Array.isArray(value.cards)||value.cards.length!==2)fail('Exactly two cards required');
    if(hasPresentation&&!['metric','body'].includes(value.presentation))fail('Invalid presentation');
    if(hasSpacing&&(!exact(value.sourceSpacing,['before','between','after'])||Object.values(value.sourceSpacing).some(n=>!Number.isInteger(n)||n<0||n>2000)))fail('Invalid source spacing');
    return {intro:text(value.intro,'intro'),cards:Array.from(value.cards,c=>card(c,legacy)),note:text(value.note,'note'),
      layout:legacy?defaultLayout():geometry(value.layout),...(hasPresentation&&value.presentation==='body'?{presentation:'body'}:{}),...(hasSpacing&&Object.values(value.sourceSpacing).some(Boolean)?{sourceSpacing:{...value.sourceSpacing}}:{})};
  }
  const formatCount=groups=>groups.reduce((n,g)=>n+g.cards.reduce((m,c)=>m+CARD_FIELDS.reduce((p,k)=>p+Object.values(c[fieldFormat(k)]?.marks||{}).reduce((r,a)=>r+a.length,0),0),0),0);
  function validate(groups,legacy=false){
    if(!Array.isArray(groups)||!groups.length||groups.length>MAX_GROUPS)fail('Invalid group count');
    const out=Array.from(groups,g=>group(g,legacy));if(formatCount(out)>10000)fail('Too many card formatting ranges');return out;
  }
  const empty=()=>({intro:'',cards:[{label:'',value:'',desc:'',border:defaultBorder()},{label:'',value:'',desc:'',border:defaultBorder()}],note:'',layout:defaultLayout()});
  function add(groups){const next=validate(groups);if(next.length>=MAX_GROUPS)fail('Group limit');next.push(empty());return next}
  function remove(groups,i){
    const next=validate(groups);if(!Number.isInteger(i)||i<0||i>=next.length||next.length===1)fail('Invalid removal');
    next.splice(i,1);return next;
  }
  function edit(groups,i,key,value,side){
    const next=validate(groups);
    if(!Number.isInteger(i)||i<0||i>=next.length)fail('Invalid group');
    if(key==='intro'||key==='note'){
      if(side!==undefined)fail('Invalid field');
      next[i][key]=text(value,key);
    }else if(['label','value','desc'].includes(key)&&(side===0||side===1)){
      next[i].cards[side]=editField(next[i].cards[side],key,value);
    }else fail('Invalid field');
    return next;
  }
  function setLayout(groups,i,value){
    const next=validate(groups);
    if(!Number.isInteger(i)||i<0||i>=next.length)fail('Invalid group');
    next[i].layout=geometry(value);return next;
  }
  function setBorder(groups,i,side,value){
    const next=validate(groups);
    if(!Number.isInteger(i)||i<0||i>=next.length||(side!==0&&side!==1))fail('Invalid card');
    next[i].cards[side].border=border(value);return next;
  }
  function encode(groups){return JSON.stringify({schema:SCHEMA,groups:validate(groups)},null,2)+'\n'}
  function decode(raw){
    if(typeof raw!=='string'||raw.length>MAX_TEMPLATE_BYTES)fail('Invalid file size');
    const data=JSON.parse(raw);
    // Explicitly accept the existing verified two-group reference array.
    if(Array.isArray(data))return validate(data,true);
    if(!exact(data,['schema','groups']))fail('Invalid template file');
    if(data.schema==='wes-dual-metrics-lab1')return validate(data.groups,true);
    if(data.schema!==SCHEMA)fail('Invalid template file');
    return validate(data.groups);
  }
  function missing(groups){
    const misses=[];validate(groups).forEach((g,i)=>g.cards.forEach((c,j)=>{if(!c.value.trim())misses.push({group:i,side:j})}));return misses;
  }
  function escape(value){return value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
  const p=(s,style)=>s.trim()?'<p style="'+style+'">'+escape(s)+'</p>':'';
  function topInset(c){return c.border.sides.top?8+c.border.width:0;}
  function valueHTML(c,presentation){
    const style=presentation==='body'?'margin:0 0 6px;font-size:16px;font-weight:normal;line-height:1.75;color:#273A36;white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;overflow-wrap:anywhere;':'margin:0 0 6px;font-size:24px;font-weight:bold;line-height:1.35;color:#17624E;overflow-wrap:break-word;';
    return formattedHTML(c.value,style,c.format);
  }
  function formattedHTML(value,style,f){
    if(!f)return p(value,style);
    if(!value.trim())return '';
    const {block,marks}=f;
    // Explicit original typography takes precedence over the presentation preset.
    const extra=[block.ink&&'color:'+block.ink,block.bold!==undefined&&'font-weight:'+(block.bold?'700':'400'),block.size!==undefined&&'font-size:'+block.size+'px',block.align&&'text-align:'+block.align,block.font&&'font-family:'+styles().fonts[block.font].replace(/"/g,'&quot;'),block.line!==undefined&&'line-height:'+block.line].filter(Boolean).join(';');
    return '<p style="'+style+'white-space:pre-wrap;overflow-wrap:anywhere;'+(extra?extra+';':'')+'">'+rich().html(value,marks)+'</p>';
  }
  function cardHTML(c,sharedTop,presentation){
    const b=c.border;
    const edge=SIDES.map(side=>'border-'+side+':'+(b.sides[side]?b.width+'px solid '+b.color:'0 none transparent')+';').join('');
    // Align paired content origins without stretching cards or changing the saved borders.
    const inset=SIDES.map(side=>side==='top'&&sharedTop!==undefined&&topInset(c)!==sharedTop?(sharedTop-(b.sides.top?b.width:0))+'px':b.sides[side]?'8px':'0').join(' ');
    const adaptive=['right','left'].map(side=>b.sides[side]?'padding-'+side+':min(8px,10%);':'').join('');
    return '<section class="metric-card" style="box-sizing:border-box;'+edge+'padding:'+inset+';'+adaptive+'overflow-wrap:break-word;word-break:normal;">'+
      formattedHTML(c.label,'margin:0 0 4px;font-size:12px;line-height:1.55;color:#425E59;',c.labelFormat)+
      valueHTML(c,presentation)+
      formattedHTML(c.desc,'margin:0;font-size:14px;line-height:1.7;color:#273A36;overflow-wrap:break-word;',c.descFormat)+'</section>';
  }
  function layout(groups,mode){
    if(mode!=='dual'&&mode!=='single')fail('Invalid layout');
    return validate(groups).map(g=>{
      const intro=p(g.intro,'margin:0 0 12px;font-size:15px;line-height:1.6;font-weight:bold;overflow-wrap:break-word;');
      const note=p(g.note,'margin:12px 0 0;font-size:13px;line-height:1.6;color:#536762;overflow-wrap:break-word;');
      const sharedTop=Math.max(...g.cards.map(topInset));
      const cards=mode==='dual'
        ?'<table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0;border:0 none transparent;margin:0;padding:0;"><tbody style="border:0 none transparent;"><tr style="border:0 none transparent;">'+
          g.cards.map((c,i)=>{
            const width=i===0?g.layout.left:100-g.layout.left,half=g.layout.gap/2;
            return '<td width="'+width+'%" valign="top" style="width:'+width+'%;vertical-align:top;box-sizing:border-box;border:0 none transparent;'+
              (i===0?'padding:0 '+half+'px 0 0;':'padding:0 0 0 '+half+'px;')+'">'+cardHTML(c,sharedTop,g.presentation)+'</td>';
          }).join('')+'</tr></tbody></table>'
        :g.cards.map(c=>'<section style="margin:0 0 16px;">'+cardHTML(c,undefined,g.presentation)+'</section>').join('');
      return '<section class="metric-group" style="margin:0 0 24px;">'+intro+cards+note+'</section>';
    }).join('');
  }
  function fragment(groups,mode){
    // Wrapper design identical to prior article; delivery has no max width,
    // app controls, links, CSS files, scripts or external assets.
    return '<section style="color:#273A36;font-family:Arial,sans-serif;">'+layout(groups,mode)+'</section>';
  }
  function plain(groups){
    return validate(groups).map(g=>g.sourceSpacing?'\n'.repeat(g.sourceSpacing.before)+[g.intro,...g.cards.slice(0,1).flatMap(c=>[c.label,c.value,c.desc])].filter(s=>s.trim()).join('\n')+'\n'.repeat(1+g.sourceSpacing.between)+[...g.cards.slice(1).flatMap(c=>[c.label,c.value,c.desc]),g.note].filter(s=>s.trim()).join('\n')+'\n'.repeat(g.sourceSpacing.after):[g.intro,...g.cards.flatMap(c=>[c.label,c.value,c.desc]),g.note].filter(s=>s.trim()).join('\n')).join('\n\n');
  }
  function delivery(groups,mode){
    if(missing(groups).length)fail('Each card needs a value');
    const html=fragment(groups,mode);
    return {html,plain:plain(groups)};
  }
  function documentHTML(groups,mode){
    // Same standalone width and padding as the static prototype.
    const {html}=delivery(groups,mode);
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>WES 固定指标模板 · 离线试样</title></head><body style="margin:0;"><main class="article" style="box-sizing:border-box;max-width:430px;margin:0 auto;padding:16px 14px;color:#273A36;font-family:Arial,sans-serif;">'+html+'</main></body></html>\n';
  }
  return Object.freeze({SCHEMA,MAX_GROUPS,LIMITS,LONG_TEXT,MAX_TEMPLATE_BYTES,longText,SIDES,MIN_LEFT,MAX_LEFT,MAX_GAP,defaultBorder,defaultLayout,FORMAT_FIELDS,format,formatCount,fieldFormat,editField,editValue,validate,empty,add,remove,edit,setLayout,setBorder,encode,decode,missing,layout,fragment,plain,delivery,documentHTML});
});
