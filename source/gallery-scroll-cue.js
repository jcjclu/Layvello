/* Scroll hints do not intercept the rail. Rebase after restoring a saved offset. */
const WESGalleryScrollCue = (() => {
  function bind(rail, cue, {dismissed=false,restoreAfter=0,onChange=()=>{}} = {}) {
    let position=rail.scrollLeft, timer;
    function replay(){
      clearTimeout(timer);
      position=rail.scrollLeft;
      dismissed=false;
      update();
    }
    function update() {
      cue.classList.toggle('wes-cue-dismissed',dismissed);
      if(dismissed)cue.setAttribute('aria-hidden','true');
      else cue.removeAttribute('aria-hidden');
      onChange(dismissed);
    }
    rail.addEventListener('scroll',()=>{
      if(!dismissed && Math.abs(rail.scrollLeft-position)>=24){
        dismissed=true;
        update();
      }
      if(dismissed && restoreAfter){
        clearTimeout(timer);
        timer=setTimeout(()=>{if(rail.isConnected)replay();},restoreAfter);
      }
    },{passive:true});
    update();
    return {
      rebase(){position=rail.scrollLeft;},
      replay,
    };
  }
  return Object.freeze({bind});
})();
