/* direct-edit intent: single visible paragraph, explicit grapheme-safe offsets. */
const WESDirect=(()=>{
 const S=typeof WESSelection!=='undefined'?WESSelection:require('./selection-engine.js');
 const fail=m=>{throw Error(m)};
 function intent(old,a,z,type,data=''){
  if(!S.well(old)||!S.boundary(old,a)||!S.boundary(old,z)||a>z)fail('Invalid character selection');
  if(type==='deleteContentBackward'||type==='deleteContentForward'){
   if(a===z){if(type.endsWith('Backward')){if(!a)return null;do{a--}while(!S.boundary(old,a));}else{if(z===old.length)return null;do{z++}while(!S.boundary(old,z));}}
   data='';
  }else if(!['insertText','insertReplacementText','insertFromPaste','deleteByCut','deleteContent'].includes(type))fail('Unsupported direct edit; use the source editor for structural edits');
  if(type==='deleteByCut'||type==='deleteContent')data='';
  if(typeof data!=='string'||!S.well(data)||/[\r\n\u0000]/.test(data))fail('Only single-line plain text is supported');
  const next=old.slice(0,a)+data+old.slice(z);if(next===old)return null;if(!next)fail('Use the source editor to remove an entire paragraph');
  return {start:a,end:z,text:data,caret:a+data.length,next};
 }
 function composition(old,next,a,z){if(old===next)return null;const c=S.change(old,next,{value:old,start:a,end:z,type:'insertCompositionText'},true);if(!c.exact)fail('Composition range could not be verified');return intent(old,c.start,c.end,'insertText',c.text);}
 return {intent,composition};
})();if(typeof module!=='undefined')module.exports=WESDirect;
