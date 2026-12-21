/* Local, closed vocabulary. Unrecognized or conflicting instructions invalidate the whole plan. */
const WESFormatPlan=(()=>{
  const names=new Map();
  function add(key,value,...aliases){for(const alias of aliases)names.set(alias,{key,value});}
  add('bold',true,'加粗','粗体','bold','gras');
  add('italic',true,'斜体','italic','italique');
  add('underline',true,'下划线','underline','souligné');
  add('color','#245FA7','蓝色','蓝','blue','bleu');
  add('color','#273345','深灰','深灰色','dark gray','dark grey','gris foncé');
  add('color','#19654C','绿色','绿','green','vert');
  function parse(input){
    if(typeof input!=='string'||input.length>160)throw Error('input');
    const parts=input.normalize('NFKC').toLowerCase().trim().replace(/[。.！!]$/,'').split(/[,;、\n]/);
    return validate(parts.map(raw=>{
      const label=raw.trim();
      let action=names.get(label);
      if(/^#[a-f0-9]{6}$/.test(label))action={key:'color',value:label.toUpperCase()};
      const size=/^(?:字号\s*)?(\d{2})\s*(?:号|px)?$/.exec(label);
      if(size){
        const value=Number(size[1]);
        action={key:'size',value};
      }
      if(!action)throw Error('unknown');
      return action;
    }));
  }
  // Accept decoded style proposals only. The editor owns scope, overwrite and commit.
  function validate(actions){
    if(!Array.isArray(actions)||!actions.length||actions.length>5)throw Error('actions');
    const used=new Set(),out=[];
    for(const action of actions){
      if(!action||Object.getPrototypeOf(action)!==Object.prototype||Object.keys(action).length!==2||
         !Object.hasOwn(action,'key')||!Object.hasOwn(action,'value'))throw Error('shape');
      let {key,value}=action;
      if(used.has(key))throw Error('conflict');
      used.add(key);
      if(key==='size'){
        if(!Number.isInteger(value)||value<10||value>48)throw Error('size');
      }else if(key==='color'){
        if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))throw Error('color');
        value=value.toUpperCase();
      }else if(!['bold','italic','underline'].includes(key)||value!==true)throw Error('style');
      out.push(Object.freeze({key,value}));
    }
    return Object.freeze(out);
  }
  async function preview(doc,actions,{scope,ids=[],overwrite=false,pin=false,signal},beforeStep){
    if(signal?.aborted)return null;
    const engine=typeof WESFormattingScope!=='undefined'?WESFormattingScope:require('./formatting-scope-engine.js');
    const steps=validate(actions);
    if(!Array.isArray(ids)||typeof overwrite!=='boolean'||typeof pin!=='boolean')throw Error('options');
    const selected=[...ids];
    const id=doc.selectedId;
    const targets=engine.targets(doc,scope,id,selected);
    if(!targets.length||(scope==='multi'&&(selected.length<2||targets.length!==selected.length)))throw Error('targets');
    const targetIds=new Set(targets.map(b=>b.id));
    // E1 documents are plain serializable data. Only a yielding preview can
    // race a change to the caller's selection, content or protected metadata.
    const original=beforeStep?JSON.stringify(doc):null;
    let next=doc;
    for(const [index,step] of steps.entries()){
      if(signal?.aborted)return null;
      if(beforeStep&&!(await beforeStep(index,steps.length)))return null;
      // A delayed or non-cooperative producer may resolve even after cancellation.
      if(signal?.aborted||(beforeStep&&JSON.stringify(doc)!==original))return null;
      next=engine.apply(next,{scope,ids:selected,id,overwrite,...step},{pin});
    }
    const changedIds=[];
    for(let i=0;i<doc.blocks.length;i++){
      const a=doc.blocks[i],b=next.blocks[i];
      if(JSON.stringify(a.marks)!==JSON.stringify(b.marks)||JSON.stringify(a.inline)!==JSON.stringify(b.inline))changedIds.push(a.id);
    }
    if(changedIds.some(key=>!targetIds.has(key)))throw Error('targets');
    const unresolved=engine.unresolved(next,targetIds,steps);
    return {doc:next,changedIds,targetCount:targets.length,unresolved};
  }

  // Local controls supply the entire resolved request and own all permissions.
  // This is a gate for decoded proposals, never a natural-language interpreter.
  async function previewConfirmed(doc,required,reply,options,beforeStep){
    const signal=options.signal;
    if(signal?.aborted)return null;
    if(!reply||Object.getPrototypeOf(reply)!==Object.prototype||
       Object.keys(reply).length!==2||!Object.hasOwn(reply,'status')||
       !Object.hasOwn(reply,'actions')||!Array.isArray(reply.actions))throw Error('reply');
    const {status,actions}=reply;
    if(status!=='propose'){
      if(!['clarify','unsupported'].includes(status)||actions.length)throw Error('reply');
      return {status};
    }
    const expected=validate(required);
    const proposed=validate(actions);
    const values=new Map(proposed.map(a=>[a.key,a.value]));
    if(values.size!==expected.length||expected.some(a=>values.get(a.key)!==a.value)){
      return {status:'mismatch'};
    }
    // Normalized, locally chosen order only. A partial candidate never escapes.
    const context=()=>JSON.stringify([doc,required,options.scope,options.ids,options.overwrite,options.pin]);
    const initial=context();
    const result=await preview(doc,expected,options,beforeStep);
    if(!result||signal?.aborted||signal!==options.signal||initial!==context())return null;
    const {unresolved,changedIds}=result;
    if(unresolved.length)return {status:changedIds.length?'partial':'protected',unresolved};
    if(!changedIds.length)return {status:'unchanged'};
    return {status:'ready',...result};
  }
  // Each attempt is scoped to one open editor context. The deadline covers
  // computation only. Reading a finished preview has no time limit.
  function createAttempt(key,onTimeout,timeoutMs=15000){
    const controller=new AbortController();
    const deadline=performance.now()+timeoutMs;
    let state='pending';
    function abort(){
      clearTimeout(timer);
      state='closed';
      controller.abort();
    }
    function expire(){
      if(state!=='pending')return;
      abort();
      onTimeout();
    }
    const timer=setTimeout(expire,timeoutMs);
    function accept(){
      if(state!=='pending')return false;
      // Background tabs can resume a callback before processing the timer.
      if(performance.now()>=deadline){expire();return false}
      clearTimeout(timer);
      state='ready';
      return true;
    }
    function consume(){
      if(state!=='ready')return false;
      state='consumed';
      return true;
    }
    return Object.freeze({key,signal:controller.signal,abort,accept,consume});
  }
  return Object.freeze({parse,validate,preview,previewConfirmed,createAttempt});
})();
if(typeof module!=='undefined')module.exports=WESFormatPlan;
