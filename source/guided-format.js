/* Local guided formatting. Only whole, recognized phrases can be resolved.
   Unsupported scope and content changes never become partial style actions. */
const WESGuidedFormat=(()=>{
  'use strict';
  const Plan=typeof WESFormatPlan!=='undefined'?WESFormatPlan:require('./format-plan.js');
  const colors=Object.freeze(['#B95832','#9E414A','#925E16','#764534']);
  const sizes=Object.freeze([16,18,20,22,24,28]);
  const stop=reason=>({status:'unsupported',reason});
  const relative=/^(?:(?:把)?(?:文字|字号|字|字体)?(?:调|调得|调到|再|稍微)?大(?:一?点|一些|些)|(?:make (?:it|the text) )?(?:(?:a little|a bit|slightly) )?(?:bigger|larger)|(?:un peu )?plus grand(?:e)?)$/u;
  const smaller=/^(?:(?:把)?(?:文字|字号|字|字体)?(?:调|调得|调到|再|稍微)?小(?:一?点|一些|些)|(?:make (?:it|the text) )?(?:(?:a little|a bit|slightly) )?smaller|(?:un peu )?plus petit(?:e)?)$/u;
  const smallSizes=Object.freeze([10,11,12,13,14,15]);
  const redo=/^(?:不对|不是|no|actually|non|plutôt)$/u;
  const warm=/^(?:(?:把)?(?:文字的颜色|文字颜色|文字|颜色|字色)?(?:调|调得|再|稍微)?暖(?:一?点|一些|些)|(?:make (?:it|the text|the text color) )?(?:(?:a little|a bit|slightly) )?warmer|(?:une )?(?:couleur )?(?:un peu )?plus chaud(?:e)?)$/u;
  const restricted=/(?:图片|照片|图像|插图|发布|删除|解锁|全文|整篇|全篇|所有段落|标题|\b(?:photo[s]?|images?|pictures?|publish|delete|unlock|entire|title|titre|supprim\w*|publi\w*|document)\b)/iu;
  const matchAbove=/^(?:(?:跟|和|与)上一段(?:一样|相同)|(?:same as|match) the previous paragraph|comme le paragraphe précédent)$/u;
  const fromDraft=/^(?:(?:字号|字|文字)?比(?:现在|当前|原来)(大|小)(?:一?点|一些|些)|(?:a bit |a little )?(smaller|bigger|larger) than (?:now|the current size)|(?:un peu )?plus (petit|grand)(?:e)? qu['’]actuellement)$/u;
  function previousParagraph(selection){
    if(selection?.scope!=='block'||selection.count!==1||selection.table)return stop('single');
    const above=selection.above;
    if(!above)return stop('first');
    if(above.table||above.linked||!Number.isInteger(above.size)||!above.color)return stop('unclear');
    let items;
    try{items=Plan.validate([{key:'size',value:above.size},{key:'color',value:above.color}])}
    catch{return stop('unclear')}
    return {status:'clarify',match:true,items,missing:['match']};
  }
  function draftChoices(value,direction){
    // Retain familiar presets, including the nearest legal integer.
    const nearest=direction<0?Math.ceil(value)-1:Math.floor(value)+1;
    const preferred=direction<0?[28,24,22,20,18,16,15,14,13,12,11,10]:sizes;
    const choices=[...new Set([nearest,...preferred,...sizeChoices(nearest,direction)])];
    return choices.filter(n=>n>=10&&n<=48&&(n-value)*direction>0)
      .slice(0,6).sort((a,b)=>(a-b)*direction);
  }
  function atom(raw){
    const current=fromDraft.exec(raw);
    if(current)return {key:'size',value:null,direction:['小','smaller','petit'].includes(current[1]||current[2]||current[3])?-1:1,fromDraft:true};
    if(relative.test(raw)||smaller.test(raw))return {key:'size',value:null,direction:smaller.test(raw)?-1:1};
    if(warm.test(raw))return {key:'color',value:null};
    const word=raw.replace(/^字号(?:改成|改为|设为|调到)\s*(?=\d)/u,'字号').replace(/^en (bleu|vert|gris foncé|gras|italique|souligné)$/u,'$1');
    try{
      const a=Plan.parse(word);
      if(a.length===1)return a[0];
    }catch{}
    return null;
  }
  // Never infer a retained property. Require explicit words or a separate UI choice.
  const keepSize=/^(?:(?:字号|字体大小)不变|(?:保留|保持)字号|keep (?:the )?(?:font )?size(?: unchanged)?|same (?:font )?size|(?:garde[rz]?|conserve[rz]?) la taille(?: du texte)?|même taille)$/u;
  const keepColor=/^(?:(?:颜色|字色|文字颜色)不变|(?:保留|保持)(?:颜色|字色)|keep (?:the )?(?:text )?colou?r(?: unchanged)?|same colou?r|(?:garde[rz]?|conserve[rz]?) la couleur|même couleur)$/u;
  const keepKey=part=>keepSize.test(part)?'size':keepColor.test(part)?'color':null;
  const warmNames=new Map([
    ['陶土',0],['陶土色',0],['clay',0],['argile',0],['玫瑰',1],['玫瑰色',1],['rose',1],
    ['琥珀',2],['琥珀色',2],['amber',2],['ambre',2],['可可',3],['可可色',3],['cocoa',3],['cacao',3]
  ]);
  function replacement(part,key){
    const value=part.replace(/^(?:(?:把)?(?:字号|颜色|字色)?(?:改成|改为|换成|调到|设为)\s*|(?:change|set) (?:the )?(?:(?:font )?size |(?:text )?colou?r )?to |(?:switch to|use|passe à|passer à|mets en|mettre en) )/u,'');
    if(key==='size'&&/颜色|字色|\bcolou?r\b|^mets? en |^mettre en /u.test(part))return null;
    if(key==='color'&&/字号|\bsize\b/u.test(part))return null;
    const step=warmNames.has(value)?{key:'color',value:colors[warmNames.get(value)]}:atom(value);
    return step?.key===key?step:null;
  }
  function sizeChoices(size,direction){
    return [1,2,3,4,6,8].map(n=>size+n*direction).filter(n=>n>=10&&n<=48);
  }
  function followUp(updated,previous,ask){
    if(!updated||updated.fromDraft)return stop('correction');
    let prior;
    try{prior=Plan.validate(previous)}catch{return stop('context')}
    if(prior.length!==2||!prior.every(a=>a.key==='size'||a.key==='color'))return stop('context');
    const other=prior.find(a=>a.key!==updated.key);
    const items=prior.map(a=>a.key===updated.key?updated:a);
    const missing=updated.value===null?[updated.key]:[];
    const plan={items,missing};
    if(ask){
      plan.optional=other.key;
      missing.unshift('carry');
    }else plan.retained=other.key;
    if(updated.direction){
      const size=prior.find(a=>a.key==='size').value;
      const options=sizeChoices(size,updated.direction);
      if(!options.length)return stop(updated.direction<0?'minimum':'maximum');
      plan.sizeChoices=options;
      plan.referenceSize=size;
    }
    plan.status=missing.length?'clarify':'resolved';
    return plan;
  }
  function correction(parts,previous){
    if(parts.length!==2)return stop('correction');
    const keep=parts.map(keepKey),index=keep[0]?0:1;
    if(keep[1-index])return stop('correction');
    const updated=replacement(parts[1-index],keep[index]==='size'?'color':'size');
    return followUp(updated,previous,false);
  }
  // Closed, three-clause grammar. A protection is never stripped from free text.
  // This parser cannot issue ordinary size actions for a whole-body request.
  const bodySize=/^(?:(?:把)?(?:所有|全部)?正文(?:字号)?统一(?:成|为|到)?|set all body text to |passe tout le corps du texte à )\s*([1-4][0-9])\s*(px|号)?$/u;
  const keepStyles=/^(?:(?:但是|但)?保留(?:原来)?(?:的)?加粗(?:和|与)链接|keep bold (?:and links|et les liens)|conserve le gras et les liens)$/u;
  const keepHeads=/^(?:(?:不要|别)(?:修改|调整|改动)标题|(?:and )?leave headings unchanged|sans modifier les titres)$/u;
  // Read only a complete request. Do not recover a scope from an earlier preview.
  const withdraw=/^(?:取消|cancel|annuler)$/u;
  const reviseSize=/^(?:改成|改为|use |plutôt )\s*([1-4][0-9])\s*(px|号)?$/u;
  const exception=/^(?:除了重点段落|重点段落除外|except (?:the )?(?:important|key) paragraphs|sauf les paragraphes (?:importants|clés))$/u;
  // The condition is exact. Do not remove unrecognized conditions from free text.
  const skipManual=/^(?:(?:如果|若)已有手动(?:设置的)?字号就跳过|跳过已手动设置字号的段落|skip paragraphs with (?:a )?manual font size|skip manually sized paragraphs|ignorer les paragraphes avec une taille manuelle|sauf les paragraphes à taille manuelle)$/u;
  function protectedSize(line){
    if(withdraw.test(line))return {status:'cancelled'};
    const parts=line.split(/[,;]/u).map(part=>part.trim().replace(/[ \t]+/gu,' '));
    if(parts.length<3||!keepStyles.test(parts[1])||!keepHeads.test(parts[2]))return null;
    let match=bodySize.exec(parts[0]);
    if(!match||Number(match[1])>48)return null;
    let askExclusions=false,skipSized=false;
    if(parts.length>3){
      const cancel=withdraw.test(parts[parts.length-1]);
      let count=parts.length-(cancel?1:0);
      if(skipManual.test(parts[count-1])){
        skipSized=true;
        count--;
      }else if(exception.test(parts[count-1])){
        askExclusions=true;
        count--;
      }
      if(count!==3){
        if(count!==5||!redo.test(parts[3]))return stop('boundary');
        match=reviseSize.exec(parts[4]);
        if(!match||Number(match[1])>48)return stop('boundary');
      }
      if(cancel)return {status:'cancelled'};
    }
    const unit=match[2]==='px';
    const missing=unit?['bodyScope']:['unit','bodyScope'];
    if(askExclusions)missing.unshift('exclude');
    return {status:'clarify',bodyOnly:true,size:Number(match[1]),missing,...(skipSized?{skipSized:true}:{})};
  }
  function interpret(input,previous,selection){
    if(typeof input!=='string'||input.length>160)return stop('length');
    const line=input.normalize('NFKC').trim().toLowerCase().replace(/[.!。]$/u,'');
    if(!line)return stop('empty');
    const protectedPlan=protectedSize(line);
    if(protectedPlan)return protectedPlan;
    if(matchAbove.test(line))return previousParagraph(selection);
    if(restricted.test(line))return stop('boundary');
    const parts=line.split(/[,;、\n]|\s+(?:and|et)\s+|以及|并且/u);
    const trimmed=parts.map(s=>s.trim());
    if(redo.test(trimmed[0])){
      const rest=trimmed.slice(1);
      if(rest.some(keepKey))return correction(rest,previous);
      if(rest.length!==1)return stop('correction');
      const updated=replacement(rest[0],'size')||replacement(rest[0],'color');
      return followUp(updated,previous,true);
    }
    if(trimmed.some(keepKey))return correction(trimmed,previous);
    if(previous&&trimmed.length===1&&(smaller.test(trimmed[0])||relative.test(trimmed[0])))return followUp(atom(trimmed[0]),previous,true);
    const fields=new Map();
    let lastKey,sizeDirection,referenceSize,explicitDraft;
    for(let i=0;i<parts.length;i++){
      let token=parts[i].trim();
      const correcting=redo.test(token);
      if(correcting){
        if(!fields.size||!parts[i+1])return stop('unknown');
        token=parts[++i].trim();
        if(!['size','color'].includes(lastKey))token=token.replace(/^(?:改成|改为|use )/u,'');
      }
      const step=correcting&&['size','color'].includes(lastKey)?replacement(token,lastKey):atom(token);
      if(step?.key==='size'){
        sizeDirection=step.direction;
        explicitDraft=step.fromDraft;
        if(correcting&&explicitDraft)return stop('conflict');
        referenceSize=correcting&&step.direction?fields.get('size'):null;
      }
      if(!step)return stop('unknown');
      if(correcting?step.key!==lastKey:fields.has(step.key))return stop('conflict');
      lastKey=step.key;fields.set(step.key,step.value);
    }
    const items=Array.from(fields,([key,value])=>({key,value}));
    const missing=items.filter(a=>a.value===null).map(a=>a.key);
    const plan={status:missing.length?'clarify':'resolved',items,missing};
    if(referenceSize){
      plan.referenceSize=referenceSize;
      plan.sizeChoices=sizeChoices(referenceSize,sizeDirection);
      if(!plan.sizeChoices.length)return stop(sizeDirection<0?'minimum':'maximum');
    }else if(sizeDirection&&(selection||explicitDraft)){
      if(!selection?.count)return stop('selection');
      if(selection.mixedSize)return stop('mixed');
      if(!Number.isFinite(selection.size))return stop('selection');
      plan.draftSize=selection.size;
      plan.sizeChoices=draftChoices(selection.size,sizeDirection);
      if(!plan.sizeChoices.length)return stop(sizeDirection<0?'draftMin':'draftMax');
    }else if(sizeDirection===-1)plan.sizeChoices=smallSizes;
    return plan;
  }
  function resolve(input,answers,previous,selection){
    const plan=interpret(input,previous,selection);
    if(plan.bodyOnly||plan.status==='cancelled')return plan;
    if(plan.match){
      const field=answers?.match;
      if(!['size','color','both'].includes(field))return {status:'clarify',missing:['match']};
      return {status:'resolved',actions:Plan.validate(plan.items.filter(a=>field==='both'||field===a.key))};
    }
    if(plan.status==='unsupported')return plan;
    const choice=answers?.carry;
    const items=plan.items.filter(a=>a.key!==plan.optional||choice==='keep').map(({key,value})=>{
      if(value!==null)return {key,value};
      const answer=answers?.[key],list=key==='size'?(plan.sizeChoices||sizes):colors;
      return {key,value:list.includes(answer)?answer:null};
    });
    const missing=items.filter(a=>a.value===null).map(a=>a.key);
    if(plan.optional&&choice!=='keep'&&choice!=='only')missing.unshift('carry');
    if(missing.length)return {status:'clarify',missing};
    return {status:'resolved',actions:Plan.validate(items)};
  }
  // Read only after rejection. Keep offsets in the original textarea, never in NFKC text.
  const matchesColor=text=>typeof text==='string'&&text.length<=160&&
    /^(?:检查(?:全稿|全文)?正文(?:字色|文字颜色|字体颜色)(?:是否统一|是否一致)?|检查全文字色(?:是否统一|是否一致)?|check body (?:text |font )?colou?rs?|check 正文字色|vérifier la couleur du (?:corps du )?texte)[?。.]?$/iu.test(text.normalize('NFKC').trim());

  const matchesLine=text=>typeof text==='string'&&text.length<=160&&
    /^(?:检查(?:全稿|全文)?正文(?:行距|行高)(?:是否统一|是否一致)?|检查全文行距(?:是否统一|是否一致)?|check body line (?:spacing|height)|check 正文行距|vérifier l['’]interligne du (?:corps du )?texte)[?。.]?$/iu.test(text.normalize('NFKC').trim());

  const matchesGap=text=>typeof text==='string'&&text.length<=160&&
    /^(?:检查(?:全稿|全文)?正文(?:段距|段落间距|段前距和段后距|段前段后距)(?:是否统一|是否一致)?|检查全文段距(?:是否统一|是否一致)?|check body paragraph spacing|check 正文段距|vérifier l['’]espacement des paragraphes)[?。.]?$/iu.test(text.normalize('NFKC').trim());

  const matchesAlign=text=>typeof text==='string'&&text.length<=160&&
    /^(?:检查(?:全稿|全文)?正文对齐(?:方式)?(?:是否统一|是否一致)?|检查全文对齐(?:方式)?(?:是否统一|是否一致)?|check body (?:text )?alignment|check 正文对齐|vérifier l['’]alignement du (?:corps du )?texte)[?。.]?$/iu.test(text.normalize('NFKC').trim());

  function issue(input,reason){
    if(typeof input!=='string'||!['boundary','conflict','unknown','length','correction'].includes(reason))return null;
    if(reason==='length'){
      const start=/[\uD800-\uDBFF]/.test(input[159])?159:160;
      return {start,end:input.length,kind:reason};
    }
    if(!input.trim())return null;
    const parts=[],separators=/[,;、\n，；﹐﹑﹔︐︑︔]|\s+(?:and|et)\s+|以及|并且/giu;
    let pos=0;
    function add(end){
      const raw=input.slice(pos,end),token=raw.trim();
      const start=pos+raw.length-raw.trimStart().length;
      const word=token.normalize('NFKC').toLowerCase().replace(/[.!。]$/u,'');
      parts.push({start,end:start+token.length,word});
    }
    for(const match of input.matchAll(separators)){add(match.index);pos=match.index+match[0].length}
    add(input.length);
    const range=(p,kind)=>({start:p.start,end:p.end,kind});
    if(parts.length>1&&(matchesColor(parts[0].word)||matchesLine(parts[0].word)||matchesGap(parts[0].word)||matchesAlign(parts[0].word))){
      const tail=parts.slice(1).filter(p=>p.word);
      if(tail.length)return range(tail.find(p=>restricted.test(p.word))||tail[0],'boundary');
      return {start:input.length-1,end:input.length,kind:'separator'};
    }
    if(reason==='boundary'){
      const blocked=parts.find(p=>restricted.test(p.word)&&!keepHeads.test(p.word));
      if(blocked)return range(blocked,reason);
      // A valid heading exception should not absorb an invalid correction.
      const delimiters=[...input.matchAll(/[,;，；﹐﹔︐︔]/gu)];
      if(delimiters.length>=3&&protectedSize(input.slice(0,delimiters[2].index).normalize('NFKC').trim().toLowerCase())?.bodyOnly){
        const tail=parts.filter(p=>p.start>delimiters[2].index&&p.word);
        if(tail.length){
          let i=0;
          if(redo.test(tail[0].word)&&tail[1]){
            const value=reviseSize.exec(tail[1].word);
            i=value&&Number(value[1])<=48&&tail[2]?2:1;
          }
          if((exception.test(tail[i].word)||skipManual.test(tail[i].word))&&tail[i+1])i++;
          return range(tail[i],reason);
        }
        return {start:delimiters[2].index,end:delimiters[2].index+1,kind:'separator'};
      }
      const other=parts.find(p=>restricted.test(p.word));
      if(other)return range(other,reason);
    }
    const seen=new Set();
    let correcting=false,last=null;
    for(const p of parts){
      if(p.start===p.end){
        const at=Math.min(p.start,input.length-1);
        return {start:at,end:at+1,kind:'separator'};
      }
      if(redo.test(p.word)){correcting=true;continue}
      if(keepKey(p.word))continue;
      const step=correcting&&last?replacement(p.word,last):atom(p.word);
      if(!step){
        if(reason==='correction'&&(replacement(p.word,'size')||replacement(p.word,'color')))continue;
        const kind=/^(?:字号(?:改成|改为|设为|调到)?\s*)?[+-]?\d+(?:\.\d+)?\s*(?:号|px)?$/u.test(p.word)?'size':
          p.word.startsWith('#')?'color':reason;
        return range(p,kind);
      }
      if(seen.has(step.key)&&!correcting)return range(p,'conflict');
      seen.add(step.key);last=step.key;correcting=false;
    }
    return range(parts.at(-1),reason);
  }
  return Object.freeze({interpret,resolve,sizes,colors,issue,matchesColor,matchesLine,matchesGap,matchesAlign});
})();
if(typeof module!=='undefined')module.exports=WESGuidedFormat;
