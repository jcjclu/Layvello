/* Fictional sample content; the build embeds reused Preview 29 illustrations. */
const WESMediaSample = (() => {
 const images=/*MEDIA_SAMPLE_IMAGES*/[];
 const articles={
  zh:{
   title:'沿着河岸慢一点',
   digest:'一篇虚构的城市散步手记。从河面、桥影到灯光，用三张原创插画记录一段黄昏。',
   lines:[
    '入秋以后，河岸的颜色会比钟表更早提醒人们傍晚到了。今天我们从渡口出发，沿着水面看三处光线。',
    '01 · 河面先暗下来',
    '远处仍然亮着，水里的倒影已经散开。停在这里几分钟，能看见风从对岸一点点走过来。',
    '“最值得留住的那一刻，往往发生在我们决定再等一分钟之后。”',
    '02 · 桥影与灯光',
    '左滑看看同一段河岸的两种光线。先经过桥，再到灯下。',
    '散步清单',
    '• 在渡口停一下，留意水面的颜色。',
    '• 走过桥，再回头看同一条岸线。',
    '◆ 这是一篇 Layvello 示范稿。地点、文字和插画均为虚构示例。'
   ],
   captions:['桥下的最后一束光','灯亮起来的时候'],
   credit:'Layvello 原创示例插画'
  },
  en:{
   title:'A slow walk by the river',
   digest:'A fictional evening walk in three original illustrations, from the river to the bridge and the lamps.',
   lines:[
    'In early autumn, the colour of the river tells you it is evening before your watch does. We set off from the landing to see how the light changes along the bank.',
    '01 · The water darkens first',
    'The far bank is still bright, but the reflections are already breaking up. Stay a few minutes and you can see the wind cross the river.',
    '“The moment worth keeping often arrives when we decide to wait one more minute.”',
    '02 · The bridge and the lamps',
    'Swipe to see two views of the same riverbank, first by the bridge and then under the lamps.',
    'A short walking list',
    '• Pause at the landing and notice the colour of the water.',
    '• Cross the bridge and take one last look back.',
    '◆ A fictional Layvello sample with original illustrations.'
   ],
   captions:['The last light beneath the bridge','When the lamps come on'],
   credit:'Original Layvello sample illustration'
  },
  fr:{
   title:'Une promenade au bord de l’eau',
   digest:'Une promenade imaginaire au crépuscule, en trois illustrations originales.',
   lines:[
    'Au début de l’automne, la couleur de l’eau annonce le soir avant la montre. Nous partons de l’embarcadère pour observer la lumière le long de la rive.',
    '01 · L’eau s’assombrit en premier',
    'L’autre rive est encore claire, mais les reflets se dispersent déjà. En restant quelques minutes, on voit le vent traverser la rivière.',
    '« Le moment que l’on garde arrive souvent quand on décide d’attendre encore une minute. »',
    '02 · Le pont et les lampadaires',
    'Faites défiler les deux images de la rive, du pont jusqu’aux lampadaires.',
    'Quelques idées pour la promenade',
    '• Faites une pause à l’embarcadère et observez la couleur de l’eau.',
    '• Traversez le pont, puis regardez une dernière fois en arrière.',
    '◆ Un exemple fictif pour Layvello, avec des illustrations originales.'
   ],
   captions:['La dernière lumière sous le pont','Quand les lampadaires s’allument'],
   credit:'Illustration originale de Layvello'
  }
 };
 function workspace(language,preferences){
  const story=articles[language]||articles.zh,draftId='media-sample',created=new Date().toISOString();
  const body=story.lines.join('\n'),blockIds=story.lines.map((_,i)=>'sample-line-'+i);
  const assets=images.map((image,i)=>({
   ...image,id:'sample-image-'+i,source:story.credit,rights:'cleared',note:'',placement:'',stitch:true
  }));
  assets[0].anchor=WESVisual.position(body,2,'after',0);
  const state={
   title:story.title,digest:story.digest,body,blockIds,roles:{1:'heading',3:'quote',4:'heading',6:'heading'},
   marks:{},locked:null,template:'newsroom',selected:0,
   metrics:{"zh": [{"id": "sample-river-dual", "anchor": "sample-line-0", "mode": "dual", "groups": [{"intro": "", "cards": [{"label": "", "value": "步行距离", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}, {"label": "", "value": "沿岸用时", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}], "note": "", "layout": {"left": 50, "gap": 12}}, {"intro": "", "cards": [{"label": "", "value": "3.2 公里", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}, {"label": "", "value": "45 分钟", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}], "note": "", "layout": {"left": 50, "gap": 12}}]}], "en": [{"id": "sample-river-dual", "anchor": "sample-line-0", "mode": "dual", "groups": [{"intro": "", "cards": [{"label": "", "value": "Distance", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}, {"label": "", "value": "Walking time", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}], "note": "", "layout": {"left": 50, "gap": 12}}, {"intro": "", "cards": [{"label": "", "value": "3.2 km", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}, {"label": "", "value": "45 min", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}], "note": "", "layout": {"left": 50, "gap": 12}}]}], "fr": [{"id": "sample-river-dual", "anchor": "sample-line-0", "mode": "dual", "groups": [{"intro": "", "cards": [{"label": "", "value": "Distance", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}, {"label": "", "value": "Durée", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}], "note": "", "layout": {"left": 50, "gap": 12}}, {"intro": "", "cards": [{"label": "", "value": "3,2 km", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}, {"label": "", "value": "45 min", "desc": "", "border": {"sides": {"top": true, "right": false, "bottom": false, "left": false}, "color": "#8BACA5", "width": 1}}], "note": "", "layout": {"left": 50, "gap": 12}}]}]}[language]||[],
   galleries:[{
    id:'sample-gallery',blockId:blockIds[5],hint:language==='fr'?'off':'gif',motion:'guide',language:language==='zh'?'zh':'en',
    cards:assets.slice(1).map((asset,i)=>({id:'sample-card-'+i,assetId:asset.id,caption:story.captions[i]}))
   }]
  };
  state.assetAnchors=WESAnchorLedger.capture(state,assets);
  const draft=WESDrafts.makeDraft(story.title,state,draftId,created);
  return {
   schema:'wes-workspace-v1',created,drafts:{...WESDrafts.empty(),active:draftId,drafts:[draft]},
   templates:{schema:'wes-templates-v1',templates:[]},groups:{[draftId]:{name:story.title,assets}},
   preferences:{...preferences,language,widths:null}
  };
 }
 return {workspace,cover:images[0]};
})();
