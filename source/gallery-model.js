/* Draft gallery references and local style presets. Raster data stays in the asset store. */
const WESGalleryModel = (() => {
  const KEY = 'gallery.styles.v1';
  const SCHEMA = 'wes-gallery-styles-v1';
  const MAX_GALLERIES = 8;
  const MAX_CARDS = 6;
  const MOTIONS = Object.freeze(['guide','double','track','cards','steps']);
  const WAVE_COUNTS = Object.freeze([3,4]);
  const MOTION_ASSETS = Object.freeze([...MOTIONS,...WAVE_COUNTS.map(count=>`wave${count}`)]);
  const motionAsset = gallery => gallery.motion==='guide'&&WAVE_COUNTS.includes(gallery.arrowCount)
    ? `wave${gallery.arrowCount}` : gallery.motion;
  const id = value => {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(value)) throw Error('Invalid gallery ID');
    return value;
  };
  function choice(value, options, fallback) {
    if (value === undefined) return fallback;
    if (!options.includes(value)) throw Error('Invalid gallery setting');
    return value;
  }
  function caption(value = '') {
    if (typeof value !== 'string' || value.length > 160) throw Error('Invalid gallery caption');
    return value;
  }
  function cardStyle(raw = {}) {
    const ratio = choice(raw.ratio, ['original','16:9','4:3','1:1','3:4','9:16','custom'], 'original');
    const result = {
      ratio,
      fit: choice(raw.fit,['contain','cover'],'contain'),
      showCaption: choice(raw.showCaption,[true,false],true),
      captionAlign: choice(raw.captionAlign,['left','center','right'],'left'),
    };
    if (ratio === 'custom') {
      const { ratioWidth, ratioHeight } = raw;
      if (!Number.isInteger(ratioWidth) || !Number.isInteger(ratioHeight) || ratioWidth < 1 || ratioHeight < 1 ||
          ratioWidth > 10000 || ratioHeight > 10000 || ratioWidth / ratioHeight < 1 / 8 || ratioWidth / ratioHeight > 8)
        throw Error('Invalid custom gallery ratio');
      Object.assign(result,{ratioWidth,ratioHeight});
    }
    return result;
  }
  function appearance(raw = {}) {
    const motion=choice(raw.motion,MOTIONS,'guide');
    const arrowCount=choice(raw.arrowCount,WAVE_COUNTS,undefined);
    return {
      alignment: choice(raw.alignment,['top','middle','bottom'],'top'),
      spacing: choice(raw.spacing,['spaced','flush'],'spaced'),
      protectPortrait: choice(raw.protectPortrait,[true,false],true),
      hint: choice(raw.hint,['gif','static','off'],'gif'),
      motion,
      ...(motion==='guide'&&arrowCount?{arrowCount}:{}),
      language: choice(raw.language,['zh','en','both'],'zh'),
    };
  }
  function galleries(value = []) {
    if (!Array.isArray(value) || value.length > MAX_GALLERIES) throw Error('Invalid gallery list');
    const ids = new Set();
    const uniqueId = value => {
      const parsed = id(value);
      if (ids.has(parsed)) throw Error('Duplicate gallery or card ID');
      ids.add(parsed);
      return parsed;
    };
    return value.map(g => {
      if (!g || !Array.isArray(g.cards) || !g.cards.length || g.cards.length > MAX_CARDS) throw Error('Invalid gallery cards');
      return {
        id: uniqueId(g.id), blockId:g.blockId === null ? null : id(g.blockId), ...appearance(g),
        cards:g.cards.map(card=>({id:uniqueId(card.id),assetId:id(card.assetId),caption:caption(card.caption),
          output:choice(card.output,['original','png','opaque'],'original'),...cardStyle(card)})),
      };
    });
  }
  function references(state) {
    return [...new Set([...(state.assetAnchors || []).map(x=>x.assetId),...(state.galleries || []).flatMap(g=>g.cards.map(c=>c.assetId))])];
  }
  function placements(state) {
    const lines = String(state.body).split(/\r\n|\r|\n/);
    const blocks = new Map((state.blockIds || []).map((id,index)=>[id,index]).filter(([,index])=>lines[index]));
    return (state.galleries || []).flatMap((g,index)=>g.cards.map((card,cardIndex)=>({
      assetId:card.assetId,line:blocks.get(g.blockId) ?? lines.length,order:index * MAX_CARDS+cardIndex,gallery:index+1,card:cardIndex+1,
    })));
  }
  function remap(value, assetId) {
    return galleries(value.map(g=>({...g,cards:g.cards.map(c=>({...c,assetId:assetId(c.assetId)}))})));
  }
  function patch(value, galleryId, selected, changes) {
    return galleries(value.map(g=>g.id === galleryId ? {
      ...g, cards:g.cards.map(c=>selected.has(c.id) ? {...c,...changes} : c),
    } : g));
  }
  function removeCards(value, galleryId, selected) {
    return galleries(value.flatMap(g=>{
      if (g.id!==galleryId) return [g];
      const cards=g.cards.filter(c=>!selected.has(c.id));
      return cards.length ? [{...g,cards}] : [];
    }));
  }
  function library(value = {schema:SCHEMA,styles:[]}) {
    if (!value || value.schema !== SCHEMA || !Array.isArray(value.styles) || value.styles.length > 50)
      throw Error('Invalid gallery style library');
    const names = new Set();
    const styles = value.styles.map(style=>{
      const {name,cards} = style;
      if (typeof name !== 'string' || !name.trim() || name.length > 64 || names.has(name.trim()) ||
          !Array.isArray(cards) || !cards.length || cards.length > MAX_CARDS) throw Error('Invalid or duplicate gallery style');
      names.add(name.trim());
      return {name:name.trim(),...appearance(style),cards:cards.map(cardStyle)};
    });
    return {schema:SCHEMA,styles};
  }
  function saveStyle(data, name, gallery) {
    return library({schema:SCHEMA,styles:[...data.styles.filter(style=>style.name !== name),{name,...appearance(gallery),cards:gallery.cards.map(cardStyle)}]});
  }
  function applyStyle(value, galleryId, style) {
    return galleries(value.map(g=>g.id === galleryId ? {...g,arrowCount:undefined,...appearance(style),cards:g.cards.map((card,index)=>({
      ...card, ...cardStyle(style.cards[index] || style.cards.at(-1)),
    }))} : g));
  }
  return Object.freeze({KEY,MAX_GALLERIES,MAX_CARDS,MOTIONS,WAVE_COUNTS,MOTION_ASSETS,motionAsset,galleries,references,placements,remap,patch,removeCards,library,saveStyle,applyStyle});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WESGalleryModel;
