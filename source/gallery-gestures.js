/* Editor-only interactions. No pointer state or markup enters the delivery model. */
const WESGalleryGestures=(()=>{
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));

  function label(button,icon,text){
    button.setAttribute('aria-label',text);
    if(!button.title || button.id!=='galleryMulti')button.title=text;
    if(!window.WESIcons){button.textContent=text;return;}
    const caption=document.createElement('span');
    caption.className='gallery-action-label';
    caption.textContent=text;
    button.classList.add('gallery-responsive');
    button.replaceChildren(WESIcons.create(icon,16),caption);
  }

  function panel(node,heading,pin,place,tr){
    const key='gallery.panel.position.v1';
    let point=null,drag=null,sizing=null;
    const grip=document.createElement('button');
    grip.type='button';
    grip.id='galleryResize';
    grip.dataset.wesLiteral='';
    node.append(grip);
    try{
      const saved=JSON.parse(WESScope.storage.getItem(key));
      if(Number.isFinite(saved?.x)&&Number.isFinite(saved?.y))point=saved;
    }catch{}
    function labels(){
      grip.title=tr('拖动或按方向键缩放 · 双击恢复自动布局','Drag or use arrows to resize · Double-click for auto layout','Glisser ou utiliser les flèches · Double-clic pour réinitialiser');
      grip.setAttribute('aria-label',grip.title);
      label(pin,point?'restoreCycle':'pin',point?tr('自动','Auto','Auto'):tr('固定','Pin','Fixer'));
      pin.title=point?tr('恢复自动定位','Return to auto placement','Placement automatique'):
        tr('固定当前位置','Pin here','Fixer ici');
      heading.title=tr('拖动标题栏定位，或聚焦后用方向键移动','Drag or focus and use arrow keys','Déplacez avec la souris ou les flèches');
    }
    function apply(){
      if(!point)return;
      if(Number.isFinite(point.w)&&Number.isFinite(point.h)){
        node.style.width=Math.min(innerWidth-12,Math.max(268,point.w))+'px';
        node.style.maxHeight=(innerHeight-12)+'px';
        node.style.height=Math.min(innerHeight-12,Math.max(160,point.h))+'px';
      }
      node.style.bottom='auto';
      node.style.left=clamp(point.x,6,innerWidth-node.offsetWidth-6)+'px';
      node.style.top=clamp(point.y,6,innerHeight-node.offsetHeight-6)+'px';
    }
    function save(){
      try{WESScope.storage.setItem(key,JSON.stringify(point));}catch{}
      labels();
      place();
    }
    function origin(){
      const {x,y}=node.getBoundingClientRect();
      return {...point,x,y};
    }
    function resize(start,dx,dy){
      point={x:start.x,y:start.y,w:clamp(start.width+dx,268,innerWidth-start.x-6),
        h:clamp(start.height+dy,160,innerHeight-start.y-6)};
      apply();
      node.toggleAttribute('data-short',node.offsetHeight<=218);
    }
    grip.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag||sizing)return;
      sizing={id:e.pointerId,x:e.clientX,y:e.clientY,start:node.getBoundingClientRect(),previous:point};
      grip.setPointerCapture(e.pointerId);
    });
    grip.addEventListener('pointermove',e=>{
      if(sizing?.id===e.pointerId)resize(sizing.start,e.clientX-sizing.x,e.clientY-sizing.y);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(type,e=>{
      if(sizing?.id!==e.pointerId)return;
      if(type!=='pointerup')point=sizing.previous;
      sizing=null;save();
    });
    grip.ondblclick=()=>{point=null;save();};
    grip.onkeydown=e=>{
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!delta)return;
      e.preventDefault();e.stopPropagation();
      resize(node.getBoundingClientRect(),delta[0]*16,delta[1]*16);
      save();
    };
    grip.onclick=e=>{if(!e.detail){point=null;save();}};
    pin.onclick=()=>{point=point?null:origin();save();};
    heading.tabIndex=0;
    heading.addEventListener('keydown',e=>{
      if(e.target!==heading || drag)return;
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!delta)return;
      e.preventDefault();e.stopPropagation();
      point=origin();
      point.x+=delta[0]*16;point.y+=delta[1]*16;
      apply();point=origin();save();
    });
    heading.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest('button')||drag||sizing)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:origin(),previous:point};
      heading.setPointerCapture(e.pointerId);
    });
    heading.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<4)return;
      drag.moved=true;
      point={...drag.start,x:drag.start.x+dx,y:drag.start.y+dy};
      apply();
    });
    function finish(e){
      if(drag?.id!==e.pointerId)return;
      const prior=drag;drag=null;
      if(!prior.moved)return;
      point=e.type==='pointerup'?origin():prior.previous;
      save();
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])heading.addEventListener(type,finish);
    return {apply,labels};
  }

  function sort(preview,tr,move){
    const selector='.gallery-rail > [data-gallery-card]';
    const list=rail=>Array.from(rail.querySelectorAll(':scope > [data-gallery-card]'));
    let drag=null,blockClick=false;
    const hint=()=>tr('长按拖动排序 · Alt + ← / →','Hold to reorder · Alt + ← / →','Maintenir pour déplacer · Alt + ← / →');
    function describe(card){
      card.title=hint();
      card.setAttribute('aria-keyshortcuts','Alt+ArrowLeft Alt+ArrowRight');
    }
    preview.addEventListener('keydown',e=>{
      const card=e.target.closest(selector);
      if(!card||!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key)||drag)return;
      e.preventDefault();e.stopPropagation();
      move(card.closest('[data-wes-gallery]'),card.dataset.galleryCard,
        list(card.parentElement).indexOf(card)+(e.key==='ArrowLeft'?-1:1));
    });
    preview.addEventListener('dragstart',e=>{
      if(e.target.closest(selector))e.preventDefault();
    });
    preview.addEventListener('click',e=>{
      if(blockClick && e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false;}
    },true);
    function finish(drop=false){
      if(!drag)return;
      const d=drag;drag=null;
      clearTimeout(d.timer);
      if(!d.marker)return;
      cancelAnimationFrame(d.frame);
      d.marker.remove();
      d.ghost?.remove();
      d.card.classList.remove('wes-moving-card');
      d.rail.classList.remove('wes-sorting');
      if(d.card.hasPointerCapture(d.id))d.card.releasePointerCapture(d.id);
      if(drop && d.shifted && d.card.isConnected && d.to!==d.from){
        move(d.host,d.card.dataset.galleryCard,d.to);
      }else d.rail.scrollLeft=d.scroll;
    }
    function render(d,time){
      if(!d.card.isConnected || document.hidden){finish();return;}
      if(d.ghost){
        const w=d.ghost.offsetWidth,h=d.ghost.offsetHeight;
        const gx=d.x+w+22>innerWidth?d.x-w-14:d.x+14;
        const gy=d.y+h+22>innerHeight?d.y-h-14:d.y+14;
        d.ghost.style.transform='translate3d('+clamp(gx,6,innerWidth-w-6)+'px,'+clamp(gy,6,innerHeight-h-6)+'px,0)';
      }
      const r=d.rail.getBoundingClientRect();
      const x=clamp(d.x,r.left,r.right);
      const edge=Math.min(48,r.width/4);
      const speed=clamp((x-r.right+edge)/edge,0,1)-clamp((r.left+edge-x)/edge,0,1);
      if(d.shifted && speed)d.rail.scrollLeft+=speed*Math.min(36,time-d.last)*.72;
      d.last=time;
      const boxes=d.cards.map(c=>c.getBoundingClientRect());
      d.to=d.shifted?boxes.reduce((n,b,i)=>n+Number(i!==d.from && x>b.left+b.width/2),0):d.from;
      const line=d.to>d.from?boxes[d.to].right:boxes[d.to].left;
      const left=clamp(line,r.left+3,r.right-4);
      const top=Math.max(0,r.top,preview.parentElement.getBoundingClientRect().top);
      d.marker.style.cssText='left:'+left+'px;top:'+top+'px;height:'+Math.max(0,Math.min(innerHeight,r.bottom)-top-10)+'px';
      d.marker.dataset.side=left>r.right-85?'left':'right';
      d.marker.textContent=(d.to+1)+' / '+boxes.length;
      d.frame=requestAnimationFrame(t=>render(d,t));
    }
    preview.addEventListener('pointerdown',e=>{
      if(drag||!e.isPrimary||e.button!==0)return;
      blockClick=false;
      const card=e.target.closest(selector);
      // Leave native touchscreen panning intact.
      if(!card||e.pointerType==='touch'||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const rail=card.parentElement,cards=list(rail);
      if(cards.length<2)return;
      const d=drag={card,rail,cards,host:card.closest('[data-wes-gallery]'),from:cards.indexOf(card),
        x:e.clientX,start:e.clientX,y:e.clientY,id:e.pointerId,scroll:rail.scrollLeft};
      d.timer=setTimeout(()=>{
        if(!card.isConnected || !card.matches(':hover')){finish();return;}
        try{card.setPointerCapture(d.id);}catch{finish();return;}
        blockClick=true;
        const img=card.querySelector('img');
        if(img){
          const ghost=d.ghost=new Image();
          ghost.alt='';ghost.draggable=false;
          ghost.setAttribute('aria-hidden','true');
          ghost.className='wes-gallery-ghost';
          ghost.src=img.currentSrc||img.src;
          document.body.append(ghost);
        }
        d.marker=document.createElement('div');
        d.marker.className='wes-insertion-line';
        d.marker.setAttribute('aria-hidden','true');
        document.body.append(d.marker);
        card.classList.add('wes-moving-card');
        rail.classList.add('wes-sorting');
        d.last=performance.now();
        render(d,d.last);
      },300);
    });
    window.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      if(!(e.buttons&1)){finish();return;}
      if(!drag.marker){
        if(Math.hypot(e.clientX-drag.start,e.clientY-drag.y)>7)finish();
        return;
      }
      drag.x=e.clientX;drag.y=e.clientY;
      if(Math.abs(drag.x-drag.start)>5)drag.shifted=true;
    });
    window.addEventListener('pointerup',e=>{
      if(drag?.id===e.pointerId)finish(true);
    },true);
    for(const type of ['lostpointercapture','pointercancel'])window.addEventListener(type,e=>{
      if(drag?.id===e.pointerId)finish();
    },true);
    window.addEventListener('blur',()=>finish());
    window.addEventListener('keydown',e=>{
      if(drag && e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish();}
    },true);
    return describe;
  }
  return {panel,sort,label};
})();
