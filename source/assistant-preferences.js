/* A preference never grants permission to install or send. This build has no online provider. */
const WESAssistantPreferences=(()=>{
  'use strict';
  const key='wes.ui.styleAssistant.mode.v1';
  const modes=['offline','online','smart'];
  function mount({el,tr,editor,settings,storage}){
    let saved='offline',pending=null,volatile=false;
    try{
      const value=storage?.getItem(key);
      if(modes.includes(value))saved=value;
    }catch{}
    const card=el('section','wesAssistantSettings',editor);
    card.className='wes-settings-card';
    const title=el('h4','',card),label=el('label','',card);
    const select=el('select','wesAssistantMode',card);
    label.htmlFor=select.id;
    const options=modes.map(value=>{
      const o=el('option','',select);o.value=value;return o;
    });
    const details=el('p','wesAssistantDetails',card);
    details.className='hint';select.setAttribute('aria-describedby',details.id);
    const controls=el('div','wesAssistantConfirm',card);
    const cancel=el('button','wesAssistantCancel',controls),save=el('button','wesAssistantSave',controls);
    save.className='primary';
    const status=el('div','wesAssistantStatus',card);status.setAttribute('role','status');
    function sync(){
      const value=pending||saved;
      select.value=value;
      controls.hidden=!pending;
      details.textContent=value==='offline'?tr('仅在本机处理排版指令。','Process requests on this device only.','Traitement uniquement sur cet appareil.'):
        (value==='smart'?tr('优先离线。切换到在线前需逐次确认。','Local first. Each online switch requires confirmation.','Priorité au traitement local. Chaque passage en ligne exige confirmation.'):
        tr('安装在线组件和发送指令均需另行确认。','Installation and sending each require separate approval.','Installation et envoi nécessitent des accords distincts.'))+
        tr(' 当前版本未接入在线服务，仅保存偏好，继续离线。',' No online service in this build. Saves preference only and stays offline.',' Service en ligne indisponible. Préférence conservée, traitement hors ligne.');
      status.textContent=volatile?tr('仅本次打开有效。','Only active for this session.','Valable pour cette session seulement.'):'';
      status.hidden=!volatile;window.WESAssistantConnection=Object.freeze({mode:saved,available:false,online:false});if(typeof Event==='function'&&typeof document.dispatchEvent==='function')document.dispatchEvent(new Event('wes-assistant-connection'));
    }
    function labels(){
      title.textContent=tr('排版助手','Style assistant','Assistant de mise en forme');
      label.textContent=tr('处理模式','Processing mode','Mode de traitement');
      const names=[tr('离线','Offline','Hors ligne'),tr('在线','Online','En ligne'),tr('智能切换','Smart switching','Bascule intelligente')];
      options.forEach((o,i)=>o.textContent=names[i]);
      cancel.textContent=tr('取消','Cancel','Annuler');
      save.textContent=tr('确认偏好','Confirm preference','Confirmer le choix');
      sync();
    }
    function revert(){pending=null;sync()}
    select.onchange=()=>{
      pending=modes.includes(select.value)&&select.value!==saved?select.value:null;
      sync();
    };
    save.onclick=()=>{
      if(!settings.open||!pending||pending!==select.value)return revert();
      saved=pending;
      try{storage.setItem(key,saved);volatile=storage.getItem(key)!==saved}catch{volatile=true}
      revert();select.focus();
    };
    cancel.onclick=()=>{revert();select.focus()};
    settings.addEventListener('close',revert);
    settings.addEventListener('cancel',revert);
    function badge(){
      const compact=tr('离线','Offline','Hors ligne');
      const full=saved==='smart'?tr('智能 · 离线','Smart · Offline','Auto · Hors ligne'):
        saved==='online'?tr('离线 · 在线不可用','Offline · Online unavailable','Hors ligne · Service indisponible'):
        tr('离线 · 本地规则','Offline · Local rules','Hors ligne · Règles locales');
      return {full,compact,title:full};
    }
    return {labels,badge,mode:()=>saved};
  }
  return Object.freeze({mount});
})();
