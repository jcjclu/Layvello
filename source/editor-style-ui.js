/* An editor-only style preference, independent of desktop and reader color modes. */
(()=>{
 'use strict';
 const key='wes.ui.editor-style.v1';
 const choices=[
  {id:'wesEditorStyleClassic',value:'classic',label:['经典','Classic','Classique']},
  {id:'wesEditorStyleFocus',value:'focus',label:['简约','Minimal','Épuré']},
 ];
 const section=document.getElementById('wesTheme-light').closest('.wes-settings-section');
 const html=document.documentElement;
 const labels=[];
 const translate=(words)=>words[{zh:0,en:1,fr:2}[WESLocale.language]??0];
 let preferred='classic',persistenceError=false;
 try{if(WESScope.storage.getItem(key)==='focus')preferred='focus'}catch{}

 const panel=document.createElement('section');
 panel.className='wes-settings-card';
 panel.dataset.wesLiteral='';
 function label(tag,words){
  const node=document.createElement(tag);
  node.dataset.wesLiteral='';
  labels.push(()=>node.textContent=translate(words));
  return node;
 }
 const heading=label('h4',['界面风格','Interface style','Style de l’interface']);
 heading.id='wesEditorStyleHeading';
 const help=label('p',[
   '经典风格显示主题色调。简约风格保留所选深浅模式，用灰阶突出内容。',
   'Classic shows the theme colors. Minimal keeps the selected light or dark mode and uses grayscale.',
   'Le style classique affiche les couleurs du thème. Le style épuré conserve le mode clair ou sombre en niveaux de gris.',
 ]);
 help.className='hint';
 const group=document.createElement('div');
 group.className='wes-theme-options wes-editor-style-options';
 group.setAttribute('role','group');
 group.setAttribute('aria-labelledby',heading.id);
 for(const {id,value,label:words} of choices){
  const option=document.createElement('button');option.className='wes-icon-action';
  const swatch=document.createElement('span');swatch.className='wes-theme-swatch';swatch.setAttribute('aria-hidden','true');
  swatch.append(WESIcons.create(value==='classic'?'layout':'text',15));
  const tick=WESIcons.create('checkmark',14);tick.classList.add('wes-theme-tick');
  option.append(swatch,label('span',words),tick);
  option.id=id;
  option.type='button';
  option.dataset.style=value;
  option.addEventListener('click',()=>selectStyle(value));
  group.append(option);
 }
 const feedback=document.createElement('p');
 feedback.className='hint';
 feedback.dataset.wesLiteral='';
 feedback.setAttribute('role','status');
 panel.append(heading,help,group,feedback);
 section.querySelector('#wesMotionOptions').before(panel);

 function refresh(){
  html.dataset.wesEditorStyle=preferred;
  for(const button of group.children)button.setAttribute('aria-pressed',String(button.dataset.style===preferred));
  feedback.textContent=persistenceError?translate([
   '本次会话已切换风格。浏览器未能保存偏好。',
   'Style changed for this session. The browser could not save the preference.',
   'Style modifié pour cette session. Le navigateur n’a pas pu enregistrer la préférence.',
  ]):'';
 }
 function selectStyle(value){
  preferred=value;
  try{WESScope.storage.setItem(key,value);persistenceError=false}catch{persistenceError=true}
  refresh();
 }
 function localize(){labels.forEach(apply=>apply());refresh()}
 document.getElementById('uiLanguage').addEventListener('change',localize);
 localize();
})();
