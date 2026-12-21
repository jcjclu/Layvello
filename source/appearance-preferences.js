/* Backups encode a legacy-safe fallback and optional cosmetic-only overrides. */
const WESAppearancePreferences = (() => {
  const extra = Object.freeze({
    forest:'light','forest-night':'dark',clay:'light','clay-night':'dark',
    noel:'light','noel-night':'dark',lunar:'light','lunar-night':'dark'
  });
  const legacy = Object.freeze({system:'system',light:'light',dark:'dark',mist:'light',sand:'light','deep-sea':'dark'});
  const valid = id => Object.hasOwn(extra,id)||Object.hasOwn(legacy,id);
  const base = id => Object.hasOwn(extra,id)?extra[id]:Object.hasOwn(legacy,id)?legacy[id]:undefined;
  function encode(palette,motion) {
    if(!valid(palette)||!['system','reduce','lively'].includes(motion))throw Error('Invalid appearance preference');
    const appearance=base(palette),enhanced=Object.hasOwn(extra,palette);
    return {appearance,...(!enhanced&&palette!==appearance?{palette}:{}),
      motion:motion==='lively'?'system':motion,
      ...(enhanced||motion==='lively'?{appearanceV2:{...(enhanced?{palette}:{}),...(motion==='lively'?{motion:'lively'}:{})}}:{})};
  }
  function validate(p) {
    if(p.appearance!==undefined&&!['light','dark','system'].includes(p.appearance))throw Error('Invalid appearance preference');
    if(p.palette!==undefined&&(!Object.hasOwn(legacy,p.palette)||p.palette===p.appearance||base(p.palette)!==p.appearance))throw Error('Invalid workspace palette');
    if(p.motion!==undefined&&!['system','reduce'].includes(p.motion))throw Error('Invalid motion preference');
    const v=p.appearanceV2;
    if(v===undefined)return;
    if(!v||typeof v!=='object'||Array.isArray(v)||!Object.keys(v).length||Object.keys(v).some(k=>!['palette','motion'].includes(k)))throw Error('Invalid appearance extension');
    if(Object.hasOwn(v,'palette')&&(!Object.hasOwn(extra,v.palette)||base(v.palette)!==p.appearance||p.palette!==undefined))throw Error('Invalid extended palette');
    if(Object.hasOwn(v,'motion')&&(v.motion!=='lively'||p.motion!=='system'))throw Error('Invalid extended motion');
  }
  function decode(p) {
    validate(p);
    return {palette:p.appearanceV2?.palette??p.palette??p.appearance,motion:p.appearanceV2?.motion??p.motion};
  }
  return Object.freeze({extra,valid,base,encode,validate,decode});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESAppearancePreferences;
