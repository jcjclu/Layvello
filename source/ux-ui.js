/* Phase12.1 single right-hand text editing workspace. */
(()=>{
 const t=$('paraText'),b=$('body'),p=$('editParagraph'),w=$('editWhole'),pane=$('sourcepane');
 function setMode(whole){if(!window.WESFullTextView(whole))return false;if(!whole)fitText();return true;}
 p.onclick=()=>setMode(false);w.onclick=()=>setMode(true);
 function fitText(){if(!t.offsetHeight)return;t.style.height='auto';t.style.height=Math.min(440,Math.max(165,t.scrollHeight+4))+'px';}
 function boldState(){const a=t.selectionStart,z=t.selectionEnd;$('boldMark').setAttribute('aria-pressed',String(t.value===WES.bodyLines(b.value)[selected]&&WESUX.covered(marks[selected]||[],a,z,t.value.length)));$('editSelection').textContent=selected>=0?'第 '+(selected+1)+' 行 · '+(WES.bodyLines(b.value)[selected]?.length||0)+' 字符':'暂无段落';}
 window.WESBoldState=boldState;for(const ev of ['select','keyup','pointerup','input','focus'])t.addEventListener(ev,boldState);$('boldMark').addEventListener('pointerdown',e=>e.preventDefault());
 const old=update;update=function(){const r=old();boldState();fitText();return r};
 // Opening the editor selects paragraph mode. Preview-only is genuinely preview-only.
 // Full-text editing is a separate view; the paragraph inspector is the default.
 // Double-click opens the editor with the corresponding paragraph; avoid navigating away from uncommitted edits.
 $('preview').addEventListener('dblclick',e=>{if(!e.target.closest('[data-visual-line]')||!pendingGuard())return;if(setMode(false))t.focus()});
 const layout=$('editorContent');new ResizeObserver(()=>{layout.classList.toggle('compact-editor',layout.clientWidth<650);fitText()}).observe(layout);t.addEventListener('input',fitText);window.addEventListener('resize',fitText);boldState();fitText();
})();
