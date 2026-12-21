const fs = require('node:fs');
const path = require('node:path');

const version = '1.0.0';
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const joinSources = names => names.map(read).join('\n');
const scriptsAtMarkers = [
  ['/*STYLE_ENGINE*/', 'style-engine.js'],
  ['/*ENGINE*/', 'studio-engine.js'],
  ['/*DRAFT_ENGINE*/', 'draft-engine.js'],
  ['/*STYLE_UI*/', 'style-ui.js'],
  ['/*DRAFT_UI*/', 'draft-ui.js'],
  ['/*QA_ENGINE*/', 'qa-engine.js'],
  ['/*QA_UI*/', 'qa-ui.js'],
  ['/*ASSET_ENGINE*/', 'asset-engine.js'],
  ['/*ASSET_STORE*/', 'asset-store.js'],
  ['/*ASSET_ADVANCED*/', 'asset-advanced-engine.js'],
  ['/*ASSET_UI*/', 'asset-ui.js'],
  ['/*WORKSPACE_UI*/', 'workspace-ui.js'],
  ['/*GPT_ENGINE*/', 'gpt-import-engine.js'],
  ['/*GPT_UI*/', 'import-workspace-ui.js'],
  ['/*TEMPLATE_ENGINE*/', 'template-engine.js'],
  ['/*TEMPLATE_UI*/', 'template-ui.js'],
];
const editorScripts = [
  'color-palette-engine.js',
  'component-engine.js',
  'visual-engine.js',
  'delivery-plan-engine.js',
  'workspace-folder.js',
  'compat-delivery.js',
  'phase11-ui.js',
  'gallery-raster-engine.js',
  'gallery-scroll-cue.js',
  'gallery-gestures.js',
  'media-picker-ui.js',
  'gallery-ui.js',
  'visual-ui.js',
  'ux-ui.js',
  'scroll-progress-ui.js',
  'motion-ui.js',
  'canvas-engine.js',
  'visual-layout-engine.js',
  'polish-ui.js',
  'canvas-ui.js',
  'e1-engine.js',
  'formatting-scope-engine.js',
  'e1b-ui.js',
  'inline-ui.js',
  'direct-engine.js',
  'direct-ui.js',
  'floating-ui.js',
  'formatting-scope-ui.js',
  'image-handoff-ui.js',
  'beginner-ui.js',
  'multi-ui.js',
  'presentation-ui.js',
  'demo-workspace-ui.js',
  'draft-picker-ui.js',
  'batch-draft-ui.js',
  'image-processing-ui.js',
  'unified-image-ui.js',
  'manual-batch-ui.js',
  'image-save-ui.js',
  'quick-adjust-ui.js',
  'compose-engine.js',
  'compose-ui.js',
  'image-output-ui.js',
  'operation-history-ui.js',
  'design-system-ui.js',
  'delivery-menu-ui.js',
  'outline-reorder-ui.js',
  'recipe-engine.js',
  'recipe-catalog-data.js',
  'library-preview-ui.js',
  'recipe-structure-ui.js',
  'recipe-catalog-ui.js',
  'component-library-ui.js',
  'onboarding-delivery-ui.js',
  'recipe-media-review.js',
  'design-kit-engine.js',
  'logo-trim-engine.js',
  'logo-trim-ui.js',
  'cover-layout-ui.js',
  'design-kit-ui.js',
  'editor-style-ui.js',
  'mobile-preview-ui.js',
  'experience-ui.js',
  'source-lock-feedback.js',
  'action-feedback.js',
  'format-plan.js', 'guided-selection.js', 'guided-size-audit.js', 'guided-format.js', 'guided-format-ui.js', 'assistant-preferences.js', 'format-plan-ui.js',
  'native-metrics-ui.js','tooltip-policy.js','workbench-refine.js','interaction-policy.js','lively-motion.js',
];

function insert(template, marker, source) {
  if (!template.includes(marker)) throw new Error(`Missing build marker: ${marker}`);
  return template.replace(marker, () => source);
}

const translations = Object.fromEntries(read('i18n.tsv').trim().split(/\r?\n/)
  .filter(line => line.includes('\t'))
  .map(line => line.split('\t').map(text => text.replaceAll('\\n', '\n'))));
const french = JSON.parse(read('fr.json'));
const locale = insert(insert(read('locale-ui.js'), '/*LOCALE_DICT*/{}', JSON.stringify(translations)),
  '/*FR_DICT*/{}', JSON.stringify(french));

let html = read('index-template.html');
const brandSources = Object.fromEntries([16,32].map(size=>[size,'data:image/png;base64,'
  + fs.readFileSync(path.join(__dirname,'brand',`wes-folded-page-${size}.png`)).toString('base64')]));
const favicons = Object.entries(brandSources).map(([size,src])=>
  `<link rel="icon" type="image/png" sizes="${size}x${size}" href="${src}">`).join('\n');
html = insert(html, '<!-- WES_FAVICON -->', favicons);
html = insert(html, '<!-- WES_BRAND_MARK -->',
  `<img class="wes-brand-mark" width="28" height="28" alt="" src="${brandSources[32]}">`);
for (const [marker, name] of scriptsAtMarkers) html = insert(html, marker, name === 'draft-engine.js'
  ? joinSources(['gallery-model.js', 'metrics-model.js','native-metrics.js','metric-layout-library.js','draft-engine.js']) : read(name));
html = insert(html, '/*POLISH_CSS*/', joinSources([
  'polish.css', 'design-system.css', 'editor-style.css', 'mobile-preview.css', 'experience.css', 'gallery-ui.css', 'workspace-dialogs.css', 'motion-preference.css', 'settings-appearance.css', 'workspace-controls.css', 'format-plan.css', 'guided-format.css','native-metrics.css','workbench-refine.css','icon-policy.css','portfolio-palettes.css','lively-motion.css',
]));
html = insert(html, '/*SAFE_IMPORT*/', joinSources([
  'safe-import-engine.js', 'file-import-engine.js', 'smart-import-engine.js', 'source-audit-engine.js',
  'import-transaction-engine.js',
]));
html = insert(html, 'const WES = (()=>{', joinSources([
  'ux-engine.js', 'selection-engine.js', 'rich-engine.js', 'inline-engine.js',
]) + '\nconst WES = (()=>{');
html = insert(html, 'const WESDrafts=(()=>{', read('anchor-ledger.js') + '\nconst WESDrafts=(()=>{');
html = insert(html, '/*LOCALE_UI*/', locale);
html = insert(html, '/*SAMPLE_ARTICLE*/', read('sample-article.js'));
html = insert(html, '<script>', '<script>' + joinSources(['scope.js','motion-preference.js','appearance-preferences.js','seasonal-appearance.js','warning-attention.js']) + '\n');
const motionIds = require('./gallery-model.js').MOTION_ASSETS;
const imageData = (id, mime) => 'data:image/'+mime+';base64,'
  + fs.readFileSync(path.join(__dirname, 'gallery-fixtures', id+'.'+mime)).toString('base64');
const sampleMedia = ['01-Canal.png','02-Bridge.png','03-Lanterns.png'].map(name => {
  const data = fs.readFileSync(path.join(__dirname,'sample-media',name));
  return {name,mime:'image/png',bytes:data.length,w:data.readUInt32BE(16),h:data.readUInt32BE(20),
    data:'data:image/png;base64,'+data.toString('base64')};
});
const sampleScript = insert(read('sample-media.js'), '/*MEDIA_SAMPLE_IMAGES*/[]', JSON.stringify(sampleMedia));
const motions = Object.fromEntries(motionIds.map(id=>[id,{gif:imageData(id,'gif'),poster:imageData(id,'png')}]));
html = insert(html, '</script></body></html>', read('gallery-render-engine.js') + '\nconst WESGalleryMotion = '
  + JSON.stringify(motions) + ';\n' + sampleScript + '\nconst WES_GATE07_METRICS='+JSON.stringify(JSON.parse(read('fictional-metrics.json'))).replace(/</g,'\\u003c')+';\n' + joinSources(editorScripts) + '</script></body></head>');
fs.writeFileSync(path.join(__dirname, 'studio-template-p0-dev.html'), html.replaceAll('__WES_BUILD_VERSION__', version).replace('</head>',()=> '<!--\n'+read('../NOTICE')+'\n'+read('../LICENSE')+'\n-->\n</head>'));

let cueDemo = read('gallery-fixtures/scroll-cues.html');
cueDemo = insert(cueDemo, '/*SCROLL_CUE_RUNTIME*/', read('gallery-scroll-cue.js'));
cueDemo = insert(cueDemo, '/*SCROLL_CUE_WAVES*/{}', JSON.stringify({wave3:motions.wave3,wave4:motions.wave4}));
const demoImages = ['A','B','C'].map(letter => 'data:image/png;base64,'
  + fs.readFileSync(path.join(__dirname, 'gallery-tests', '4x3-'+letter+'.png')).toString('base64'));
cueDemo = insert(cueDemo, '/*SCROLL_CUE_IMAGES*/[]', JSON.stringify(demoImages));
fs.writeFileSync(path.join(__dirname, 'studio-scroll-cues.html'), cueDemo);
