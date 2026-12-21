(function (root) {
  'use strict';
  const presets = Object.freeze({ '16:9': [16,9], '4:3': [4,3], '1:1': [1,1], '3:4': [3,4], '9:16': [9,16] });
  const hintLabels = Object.freeze({ zh: '左滑查看更多', en: 'Swipe to view', both: '左滑查看 · Swipe to view' });
  const alignments = Object.freeze({ top: ['top',0], middle: ['middle',0.5], bottom: ['bottom',1] });
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
  function ratioFor(choice, width, height) {
    if (choice === 'original') return null;
    if (Object.hasOwn(presets, choice)) return presets[choice][0] / presets[choice][1];
    if (choice !== 'custom' || !Number.isInteger(width) || !Number.isInteger(height) ||
        width < 1 || height < 1 || width > 10000 || height > 10000 || width / height < 1 / 8 || width / height > 8) {
      throw Error('自定义比例须为 1:8 至 8:1，宽和高请输入 1–10000 的整数。');
    }
    return width / height;
  }
  function geometry(w, h, ratio, fit, alignment = 'top') {
    const width = Math.max(1, Math.round(1200 * Math.min(ratio, 1)));
    const height = Math.max(1, Math.round(1200 / Math.max(ratio, 1)));
    const scale = (fit === 'cover' ? Math.max : Math.min)(width / w, height / h);
    const drawWidth = w * scale, drawHeight = h * scale;
    const anchor = Object.hasOwn(alignments,alignment) ? alignments[alignment][1] : 0;
    return { width, height, x: (width - drawWidth) / 2,
      y: (height - drawHeight) * (fit === 'cover' ? 0.5 : anchor), drawWidth, drawHeight };
  }
  function media(data, types) {
    const match = /^data:image\/([a-z]+);base64,[A-Za-z0-9+/]+={0,2}$/.exec(data);
    if (!match || !types.includes(match[1])) throw Error('图片格式无法复制。');
    return data;
  }
  const color = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  function captionMarkup(caption) {
    if (!caption.enabled || !caption.text.trim()) return '';
    const alignment = ['left','center','right'].includes(caption.align) ? caption.align : 'left';
    const size = [12,14,16,18].includes(caption.size) ? caption.size : 14;
    const box = caption.box ? 'padding:8px 10px;border-radius:4px;background-color:' + color(caption.background, '#edf3f4') + ';' : '';
    return '<p style="font-size:'+size+'px;line-height:1.55;margin:8px 0 0;text-align:'+alignment+
      ';white-space:normal;word-break:break-word;color:'+color(caption.color, '#233946')+';'+box+'">'+
      escape(caption.text.trim()).replace(/\r?\n/g, '<br>')+'</p>';
  }
  function hintMarkup(hint) {
    if (hint.mode === 'off') return '';
    const icon = hint.mode === 'gif'
      ? ' <img alt="" src="'+media(hint.data,['gif'])+'" style="display:inline-block;width:'+(hint.wide?36:28)+'px;max-width:100%;height:auto;vertical-align:middle;">'
      : ' →';
    return '<p style="font-size:13px;text-align:right;margin:0 0 6px;padding:0 5px;line-height:1.55;box-sizing:border-box;overflow-wrap:anywhere;">'+escape(hint.text)+icon+'</p>';
  }
  function imageMarkup({alt,data}) {
    return '<img alt="'+escape(alt)+'" src="'+media(data,['png','jpeg','webp'])+'" style="display:block;width:100%;height:auto;max-width:100%;">';
  }
  function fragment(cards, hint, layout, {alignment='top', spacing='spaced', protectPortrait=false}={}) {
    const horizontal = layout === 'inline' && cards.length > 1;
    const structure = horizontal ? 'overflow-x:auto;white-space:nowrap;' : 'display:block;';
    const vertical = Object.hasOwn(alignments,alignment) ? alignments[alignment][0] : 'top';
    const seamless = horizontal && spacing === 'flush';
    const frame = 'border:1px solid #aeb8bf;border-radius:8px;padding:8px;';
    const items = cards.map((card, index) => {
      const cardWidth = protectPortrait && card.width / card.height < 3 / 4 ? 92 : 82;
      const style = horizontal
        ? 'display:inline-block;vertical-align:'+vertical+';white-space:normal;width:'+cardWidth+'%;margin-right:'+(!seamless&&index < cards.length - 1 ? 12 : 0)+'px;'
        : 'display:block;width:100%;margin-bottom:12px;';
      const contents = imageMarkup(card)+captionMarkup(card.caption);
      // Paste can strip box-sizing. An auto-width inner frame keeps its padding inside the card.
      const framed = seamless ? contents : '<div style="'+frame+'">'+contents+'</div>';
      return '<section style="'+style+'">'+framed+'</section>';
    }).join('');
    return '<section style="max-width:100%;width:100%;box-sizing:border-box;">'+(horizontal ? hintMarkup(hint) : '')+
      '<section style="'+structure+'max-width:100%;width:100%;box-sizing:border-box;padding-bottom:4px;">'+items+'</section></section>';
  }
  function plain(cards, hint, layout) {
    const lines = layout === 'inline' && cards.length > 1 && hint.mode !== 'off' ? [hint.text] : [];
    for (const card of cards) {
      lines.push(card.alt);
      if (card.caption.enabled && card.caption.text.trim()) lines.push(card.caption.text.trim());
    }
    return lines.join('\n');
  }
  const api = { presets, hintLabels, ratioFor, geometry, imageMarkup, fragment, plain };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WESGallery = api;
})(globalThis);
