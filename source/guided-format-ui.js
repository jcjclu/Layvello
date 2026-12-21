/* Guided mode shares the editor's existing detached preview and Apply boundary. */
const WESGuidedPanel=(()=>{
  'use strict';
  function mount({el,tr,form,scope,facts,dialog,bodyRows,readSelection,input,examples,help,title,full,compact,promptLabel,change,run}){
    const guide=WESGuidedFormat;
    const box=el('div','fpChoices',form);
    const questions=el('div','fpQuestions',box);
    const recap=el('div','fpRecap',box);
    const picks=new Map();
    const label=()=>tr('排版助手','Style assistant','Assistant de mise en forme');
    let answers={},previous=null,previousScope=null;
    // Freeze the reference per input, including while editing a completed
    // correction. Never use a preview to change its own question retroactively.
    let reference=null,referenceScope=null;
    let selection=null,contextExample=null;
    function updateExample(){
      if(!contextExample)return;
      const match=guide.interpret('跟上一段一样',null,selection).match;
      const smaller=selection.size>10;
      contextExample.hidden=!match&&!smaller;
      contextExample.textContent=match?tr('跟上一段一样','Match previous','Comme le précédent'):
        tr('比现在小一点','Smaller than now','Plus petit qu’actuellement');
      contextExample.title=match?tr('跟上一段一样','Match the previous paragraph','Comme le paragraphe précédent'):
        contextExample.textContent;
    }
    function refresh(){
      selection=readSelection();updateExample();
      const roles={body:tr('正文','Body','Corps'),heading:tr('标题','Heading','Titre'),
        quote:tr('引用','Quote','Citation'),bold:tr('加粗段落','Bold paragraph','Paragraphe gras')};
      const mixed=tr('混合','Mixed','Mixte');
      const role=selection.table?tr('含表格','Includes table','Avec tableau'):roles[selection.role]||mixed;
      const size=selection.size?selection.size+' px':tr('多种字号','Mixed sizes','Tailles mixtes');
      const color=selection.linked?tr('含链接','Includes links','Avec liens'):
        selection.color||tr('多种颜色','Mixed colors','Couleurs mixtes');
      facts.replaceChildren();
      if(!selection.count){facts.textContent=messages.selection();return}
      const origin={
        template:tr('模板','Template','Modèle'),global:tr('全局','Article','Global'),
        role:tr('正文类型','Body role','Style du corps'),paragraph:tr('段落固定','Fixed by paragraph','Fixée au paragraphe'),
        inline:tr('文字固定','Fixed on text','Fixée au texte'),partial:tr('局部标记','Partial override','Taille partielle')
      }[selection.sizeOrigin];
      el('span','',facts).textContent=tr('原稿','Draft','Brouillon')+' · '+role+' · '+size+(origin?' · '+origin:'');
      const sample=el('span','',facts);
      if(selection.color){
        const dot=el('i','',sample);dot.style.backgroundColor=selection.color;
        dot.setAttribute('aria-hidden','true');
      }
      el('span','',sample).textContent=color;
    }
    let bodyChoice=null;
    const inspect=()=>guide.interpret(input.value,reference,selection);
    function serialize(){
      const plan=inspect();
      return JSON.stringify([selection?.scope,bodyChoice?.confirmed,bodyChoice?.readExcluded?.(),answers.size,answers.color,answers.carry,answers.match,
        plan.retained||plan.optional?reference:null]);
    }
    function remember(steps){
      // Only a completed size + color preview can supply a value. Never cache
      // the draft, a job handle, replacement permission or the selected scope.
      previous=steps?.length===2&&steps.every(a=>a.key==='size'||a.key==='color')?steps:null;
      previousScope=previous?scope.value:null;
      help.hidden=!previous;
      if(!previous){
        help.textContent='';
        return;
      }
      const size=previous.find(a=>a.key==='size').value;
      const color=previous.find(a=>a.key==='color').value;
      const pair=size+' px · '+color;
      const next=size===10?11:size-1;
      help.textContent=tr('上次预览为 '+pair+'。试试「不对，换成蓝色」或「'+next+' px，颜色不变」。',
        'Last preview · '+pair+'. Try “No, blue” or “'+next+' px, keep the color”.',
        'Dernier aperçu · '+pair+'. Essayez « Non, en bleu » ou « '+next+' px, garde la couleur ».');
    }
    const messages={
      selection:()=>tr('请先选中有文字的段落。','Select a paragraph with text.','Sélectionnez un paragraphe contenant du texte.'),
      mixed:()=>tr('原稿中有多种字号。请指定统一字号，例如「18 px」，或缩小范围。',
        'The draft has mixed sizes. Enter a size such as 18 px or narrow the scope.',
        'Les tailles varient. Précisez une taille, par exemple 18 px, ou réduisez la sélection.'),
      draftMin:()=>tr('原稿已是最小字号 10 px。','The draft is already at 10 px.','Le brouillon est déjà à 10 px.'),
      draftMax:()=>tr('原稿已是最大字号 48 px。','The draft is already at 48 px.','Le brouillon est déjà à 48 px.'),
      single:()=>tr('请把范围设为「当前整段」，并选择普通文字段落。','Use Current paragraph on a text paragraph.','Choisissez Paragraphe actif sur un paragraphe de texte.'),
      first:()=>tr('前面没有可参考的非空段落。','No earlier paragraph with text.','Aucun paragraphe précédent avec du texte.'),
      unclear:()=>tr('上一段含表格、链接或无法直接复用的样式，请明确指定字号和颜色。',
        'The previous paragraph has a table, links or incompatible styles. Specify size and color.',
        'Tableau, lien ou styles incompatibles dans le paragraphe précédent. Précisez la taille et la couleur.'),
      minimum:()=>tr('上次预览已是最小字号 10 px。','The previous preview is already at the 10 px minimum.',
        'Le dernier aperçu utilise déjà la taille minimale de 10 px.'),
      maximum:()=>tr('上次预览已是最大字号 48 px。','The previous preview is already at the 48 px maximum.',
        'Le dernier aperçu utilise déjà la taille maximale de 48 px.'),
      correction:()=>tr('请只改一项，明确保留另一项。例如「字号不变，换成蓝色」。',
        'Change one value and keep the other, e.g. “keep size, blue”.',
        'Modifiez un seul réglage, par exemple « garde la taille, en bleu ».'),
      context:()=>tr('请在当前范围先预览一组字号和颜色，例如「20 px，蓝色」。',
        'Preview a size and color together in this scope first, e.g. “20 px, blue”.',
        'Prévisualisez d’abord une taille et une couleur dans cette sélection, par exemple « 20 px, bleu ».'),
      length:()=>tr('指令超过 160 个字符，请缩短后重试。','Shorten the request to 160 characters.','Limitez la demande à 160 caractères.'),
      empty:()=>tr('输入排版指令，或试试上面的示例。','Enter a request or choose an example.','Saisissez une demande ou choisissez un exemple.'),
      boundary:()=>tr('这里只调整所选范围内的文字样式。整条指令已停止。','Only text styles in the selected scope are supported. Nothing applied.','Seuls les styles du texte sélectionné sont pris en charge. Aucune modification.'),
      conflict:()=>tr('同一种样式有多个值，请只留一个。','Keep one value for each style.','Gardez une seule valeur par style.'),
      unknown:()=>tr('没能识别完整指令。请参考示例，未应用任何部分。','Part of the request was unclear. Nothing applied. Try an example.','Demande partiellement comprise. Aucun changement. Essayez un exemple.')
    };
    function summary(){
      const plan=inspect();
      if(!plan.items){recap.textContent='';recap.hidden=true;return}
      const names={bold:tr('加粗','Bold','Gras'),italic:tr('斜体','Italic','Italique'),
        underline:tr('下划线','Underline','Souligné')};
      recap.hidden=false;
      if(plan.match&&!answers.match){
        recap.textContent=tr('请选择要参考的样式。','Choose what to match.','Choisissez le style à reprendre.');return;
      }
      recap.textContent=plan.items.filter(a=>!plan.match||answers.match==='both'||answers.match===a.key)
        .filter(a=>a.key!==plan.optional||answers.carry==='keep').map(a=>{
        const v=a.value??answers[a.key];
        const kept=(plan.retained===a.key||plan.optional===a.key)?tr('（沿用）',' (kept)',' (conservé)'):'';
        if(a.key==='size')return v?v+' px'+kept:tr('字号待选','Choose size','Taille à choisir');
        if(a.key==='color')return v?v+kept:tr('颜色待选','Choose color','Couleur à choisir');
        return names[a.key];
      }).join('  ·  ');
    }
    function choose(key,value){
      if(answers[key]===value||!picks.get(key)?.some(([,v])=>v===value))return;
      answers[key]=value;
      for(const [b,v] of picks.get(key))b.setAttribute('aria-pressed',String(v===value));
      summary();
      change();
      run();
    }
    function askCarry(plan){
      const size=plan.optional==='size';
      const value=plan.items.find(a=>a.key===plan.optional).value+(size?' px':'');
      const group=el('fieldset','fpCarryPicks',questions);
      const legend=el('legend','',group);
      legend.textContent=size?
        tr('还要用上次的字号吗？','Keep the previous size?','Garder la taille précédente ?'):
        tr('还要用上次的颜色吗？','Keep the previous color?','Garder la couleur précédente ?');
      const row=el('div','',group),items=[];
      const choices=[
        ['keep',tr('保留 '+value,'Keep '+value,'Garder '+value)],
        ['only',size?tr('只改颜色','Color only','Couleur seule'):tr('只改字号','Size only','Taille seule')]
      ];
      for(const [v,text] of choices){
        const b=el('button','',row);
        if(!size&&v==='keep'){
          const dot=el('span','',b);dot.className='fp-dot';
          dot.style.backgroundColor=value;dot.setAttribute('aria-hidden','true');
        }
        el('span','',b).textContent=text;
        b.setAttribute('aria-pressed','false');
        b.onclick=()=>{if(picks.get('carry')===items)choose('carry',v)};items.push([b,v]);
      }
      picks.set('carry',items);
    }
    function askMatch(plan){
      const group=el('fieldset','fpMatchPicks',questions);
      el('legend','',group).textContent=tr('沿用上一段的哪项样式？','What should match the previous paragraph?','Que reprendre du paragraphe précédent ?');
      const row=el('div','',group),items=[];
      const [size,color]=plan.items.map(a=>a.value);
      const opts=[['size',tr('仅字号','Size only','Taille seule')+' · '+size+' px'],
        ['color',tr('仅字色','Color only','Couleur seule')+' · '+color],
        ['both',tr('字号和字色','Size and color','Taille et couleur')]];
      for(const [value,text] of opts){
        const b=el('button','',row);
        if(value==='color'){
          const dot=el('span','',b);dot.className='fp-dot';dot.style.backgroundColor=color;
          dot.setAttribute('aria-hidden','true');
        }
        el('span','',b).textContent=text;b.setAttribute('aria-pressed','false');
        b.onclick=()=>{if(picks.get('match')===items)choose('match',value)};
        items.push([b,value]);
      }
      picks.set('match',items);
    }
    function ask(key,plan){
      if(key==='match')return askMatch(plan);
      if(key==='carry')return askCarry(plan);
      const size=key==='size';
      const group=el('fieldset',size?'fpSizePicks':'fpColorPicks',questions);
      const legend=el('legend','',group);
      legend.textContent=size?tr('字号用多少？','Which font size?','Quelle taille de texte ?'):
        tr('想用哪种暖色？','Which warm color?','Quelle teinte chaude ?');
      const row=el('div','',group),items=[];
      if(size&&plan.draftSize){
        const base=plan.draftSize+' px';
        legend.textContent=tr('原稿为 '+base+'，改成多少？','Draft · '+base+'. Which size?',
          'Brouillon · '+base+'. Quelle taille ?');
      }
      if(size&&plan.referenceSize){
        const base=plan.referenceSize+' px';
        legend.textContent=tr('上次为 '+base+'，现在用多少？','Previously '+base+'. Which size now?',
          'Taille précédente · '+base+'. Quelle taille choisir ?');
      }
      const names=[tr('陶土','Clay','Argile'),tr('玫瑰','Rose','Rose'),
        tr('琥珀','Amber','Ambre'),tr('可可','Cocoa','Cacao')];
      (size?(plan.sizeChoices||guide.sizes):guide.colors).forEach((value,i)=>{
        const b=el('button','',row);
        if(!size){
          const dot=el('span','',b);dot.className='fp-dot';
          dot.style.backgroundColor=value;dot.setAttribute('aria-hidden','true');
          b.setAttribute('aria-label',names[i]+' '+value);b.title=value;
        }
        el('span','',b).textContent=size?value+' px':names[i];
        b.setAttribute('aria-pressed','false');
        b.onclick=()=>{if(picks.get(key)===items)choose(key,value)};items.push([b,value]);
      });
      picks.set(key,items);
    }
    function reset(keepPrevious=false){
      if(!keepPrevious)remember(null);
      reference=previous;referenceScope=previousScope;
      bodyChoice=null;delete dialog.dataset.bodySize;delete dialog.dataset.skipSized;
      answers={};picks.clear();questions.replaceChildren();recap.hidden=true;recap.textContent='';
    }
    function start(){
      contextExample=null;reset();refresh();
      title.textContent=label();
      full.textContent=tr('离线 · 本地规则','Offline · Local rules','Hors ligne · Règles locales');
      compact.textContent=tr('离线','Offline','Hors ligne');
      promptLabel.textContent=tr('想怎么调整？','What would you like to change?','Que souhaitez-vous modifier ?');
      examples.replaceChildren();
      const samples=[
        tr('字号大一点，颜色暖一点','Make it a little bigger and a bit warmer.','Un peu plus grand et plus chaud.'),
        tr('再大一点，蓝色','A little bigger, blue','Un peu plus grand, en bleu.'),
        tr('19 px，加粗','19 px, bold','19 px, gras')
      ];
      input.placeholder=samples[0];
      samples.forEach((text,i)=>{
        const b=el('button','',examples);
        b.textContent=[tr('放大与暖色','Larger & warmer','Agrandir et réchauffer'),
          tr('放大与蓝色','Larger & blue','Agrandir en bleu'),tr('19 px 加粗','19 px bold','19 px gras')][i];
        b.title=text;b.onclick=()=>{input.value=text;reset();change();run()};
      });
      contextExample=el('button','fpContextExample',examples);
      contextExample.onclick=()=>{input.value=contextExample.title;reset();change();run()};
      updateExample();
      const check=el('button','fpCheckSize',examples);
      check.textContent=tr('检查正文字号','Check body font sizes','Vérifier la taille du texte');
      check.onclick=()=>{input.value=check.textContent;reset();change();run()};
      const colorCheck=el('button','fpCheckColor',examples);
      colorCheck.textContent=tr('检查正文字色','Check body text colors','Vérifier la couleur du texte');
      colorCheck.onclick=()=>{input.value=colorCheck.textContent;reset();change();run()};
      const lineCheck=el('button','fpCheckLine',examples);
      lineCheck.textContent=tr('检查正文行距','Check body line spacing','Vérifier l’interligne du texte');
      lineCheck.onclick=()=>{input.value=lineCheck.textContent;reset();change();run()};
      const gapCheck=el('button','fpCheckGap',examples);
      gapCheck.textContent=tr('检查正文段距','Check body paragraph spacing','Vérifier l’espacement des paragraphes');
      gapCheck.onclick=()=>{input.value=gapCheck.textContent;reset();change();run()};
      const alignCheck=el('button','fpCheckAlign',examples);
      alignCheck.textContent=tr('检查正文对齐','Check body alignment','Vérifier l’alignement du texte');
      alignCheck.onclick=()=>{input.value=alignCheck.textContent;reset();change();run()};
    }
    function confirmBody(plan){
      const size=plan.size+' px',rows=bodyRows(plan.skipSized),count=rows.length;
      if(plan.skipSized&&!count){
        reset();dialog.dataset.bodySize='yes';dialog.dataset.skipSized='yes';
        return {kind:'error',message:tr('跳过已有手动字号的段落后，没有可调整的正文。原稿未变。',
          'No body paragraphs remain after skipping manual sizes. Draft unchanged.',
          'Aucun paragraphe admissible après exclusion des tailles manuelles. Brouillon intact.')};
      }
      const ask=plan.missing.includes('exclude');
      if(ask&&count<2)return {kind:'clarify',message:tr('可调整的正文不足两段。请核对排除范围，原稿未变。',
        'Fewer than two eligible paragraphs. Check the exception. Draft unchanged.',
        'Moins de deux paragraphes admissibles. Vérifiez l’exclusion. Brouillon intact.')};
      if(!count)return {kind:'error',message:tr('没有可调整的正文段落。','No eligible body paragraphs.','Aucun paragraphe admissible.')};
      if(!bodyChoice||bodyChoice.text!==input.value){
        reset();dialog.dataset.bodySize='yes';
        const question=el('fieldset','fpBodyQuestion',questions);
        const unit=plan.missing.includes('unit');
        const legend=el('legend','',question);
        legend.textContent=unit?tr('你指的是 '+size+' 吗？','Do you mean '+size+'?','Voulez-vous dire '+size+' ?'):
          tr('确认正文范围','Confirm body paragraphs','Confirmer les paragraphes');
        const note=el('p','',question);
        note.textContent=tr('整稿中仅调整 '+count+' 段正文的字号。保留加粗，跳过标题、引用、强调段、表格和含链接的段落。',
          'Change size only in '+count+(count===1?' body paragraph.':' body paragraphs.')+' Keep bold. Skip headings, quotes, emphasis blocks, tables and paragraphs with links.',
          'Taille seule pour '+count+(count===1?' paragraphe':' paragraphes')+' du corps du texte. Gras conservé. Titres, citations, blocs en gras, tableaux et paragraphes avec liens exclus.');
        if(plan.skipSized){
          dialog.dataset.skipSized='yes';
          const n=bodyRows().length-count;
          const rule=el('p','fpSkipSized',question);
          rule.textContent=tr('已跳过 '+n+' 段。哪怕只手动改过一个字的字号，也保留整段。',
            'Skipped '+n+'. A manual font size on even one character protects the whole paragraph.',
            'Paragraphes exclus pour taille manuelle : '+n+'. Un seul caractère redimensionné suffit à protéger tout le paragraphe.');
        }
        const exceptions=ask?el('section','fpExceptions',question):null;
        const button=el('button','fpBodyPreview',question);
        button.textContent=tr('预览正文','Preview body text','Aperçu du corps du texte')+' · '+size;
        const choice={text:input.value,button,confirmed:false};
        bodyChoice=choice;
        if(ask){
          const title=el('strong','fpExcludeTitle',exceptions);
          title.textContent=tr('哪些正文段落要保持原样？','Which body paragraphs should stay unchanged?',
            'Quels paragraphes garder tels quels ?');
          const list=el('section','fpExcludeList',exceptions);
          const status=el('p','fpExcludeStatus',exceptions);
          status.setAttribute('aria-live','polite');
          const boxes=rows.map(({line,text,id})=>{
            const label=el('label','',list);
            const box=el('input','fpKeepLine'+line,label);
            box.type='checkbox';box.checked=false;
            const caption=el('span','',label);
            caption.textContent=tr('第 '+line+' 行','Line '+line,'Ligne '+line)+' · '+text;
            return {box,id};
          });
          choice.readExcluded=()=>boxes.filter(row=>row.box.checked).map(row=>row.id);
          choice.first=boxes[0].box;
          const refresh=()=>{
            const kept=choice.readExcluded().length,n=count-kept;
            button.disabled=!kept||!n;
            button.hidden=false;
            button.setAttribute('aria-pressed','false');
            note.textContent=tr('保留加粗。标题、引用、强调段、表格和含链接段落已排除。',
              'Bold stays. Headings, quotes, emphasis blocks, tables and linked paragraphs are already excluded.',
              'Gras conservé. Titres, citations, blocs en gras, tableaux et paragraphes avec liens déjà exclus.');
            status.textContent=!kept?tr('请至少勾选一段保留。','Check at least one paragraph to keep.','Cochez au moins un paragraphe à conserver.'):
              !n?tr('全部保留，无需修改。','All kept. No changes.','Tout est conservé. Aucun changement.'):
              tr('保留 '+kept+' 段，仅调整其余 '+n+' 段字号。','Keep '+kept+' · Resize '+n,'Conserver '+kept+' · Redimensionner '+n);
          };
          const initial=legend.textContent;
          for(const {box} of boxes)box.onchange=()=>{
            if(!dialog.open||bodyChoice!==choice||choice.text!==input.value)return;
            choice.confirmed=false;choice.excluded=null;legend.textContent=initial;
            refresh();change();run();box.focus();
          };
          refresh();
        }
        button.onclick=()=>{
          if(!dialog.open||bodyChoice!==choice||choice.text!==input.value||choice.confirmed)return;
          if(ask){
            const excluded=choice.readExcluded();
            if(button.disabled||!excluded.length||excluded.length>=count)return;
            choice.excluded=Object.freeze(excluded);
          }
          choice.confirmed=true;button.setAttribute('aria-pressed','true');
          legend.textContent=tr('正文','Body text','Corps du texte')+' · '+size;
          button.disabled=true;button.hidden=true;input.focus();change();run();
        };
      }
      if(ask&&bodyChoice.confirmed&&JSON.stringify(bodyChoice.readExcluded())!==JSON.stringify(bodyChoice.excluded)){
        reset();return confirmBody(plan);
      }
      if(!bodyChoice.confirmed)return {kind:'clarify',first:bodyChoice.first||bodyChoice.button,
        message:tr('请核对范围和像素值。原稿未变。','Check scope and pixel size. Draft unchanged.',
          'Vérifiez la portée et la taille en pixels. Brouillon intact.')};
      return {bodyOnly:true,skipSized:plan.skipSized,excluded:bodyChoice.excluded||null,steps:[{key:'size',value:plan.size}]};
    }
    function review(){
      if(selection.scope!==scope.value||(reference&&referenceScope!==scope.value))changeScope();
      const request=inspect();
      if(!request.retained&&!request.optional&&request.reason!=='minimum'&&request.reason!=='maximum'){
        if(previous)remember(null);
        reference=null;referenceScope=null;
      }
      const plan=guide.resolve(input.value,answers,reference,selection);
      if(plan.status==='cancelled'){
        reset();
        return {kind:'stopped',message:tr('已取消本次排版，原稿未变。','Formatting cancelled. Draft unchanged.',
          'Mise en forme annulée. Brouillon intact.')};
      }
      if(plan.bodyOnly)return confirmBody(plan);
      if(bodyChoice)reset();
      if(plan.status==='unsupported'){
        const clarify=['mixed','unclear'].includes(plan.reason);
        return {message:messages[plan.reason](),kind:clarify?'clarify':'error',issue:guide.issue(input.value,plan.reason)};
      }
      if(plan.status==='clarify'){
        for(const key of plan.missing)if(!picks.has(key))ask(key,request);
        summary();
        return {kind:'clarify',first:picks.get(plan.missing[0])[0][0],
          message:tr('选好参数后自动预览，不会直接修改原稿。',
            'Choose the missing values for a preview. Your draft stays unchanged.',
            'Choisissez les valeurs manquantes pour voir l’aperçu. Le brouillon reste intact.')};
      }
      summary();return {steps:plan.actions};
    }
    function focusChoice(){
      if(bodyChoice){input.focus();return}
      for(const [key,items] of picks){
        const selected=items.find(([,value])=>value===answers[key]);
        if(selected){selected[0].focus();return}
      }
      input.focus();
    }
    function changeScope(){
      reset();refresh();
    }
    const readExcluded=()=>bodyChoice?.readExcluded?.()??null;
    return {box,start,review,reset,serialize,label,focusChoice,remember,changeScope,readExcluded};
  }
  return Object.freeze({mount});
})();
