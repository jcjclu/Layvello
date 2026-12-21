
(() => {
  const schema = 'wes-workspace-v1';
  const language = 'wes.ui.language.v1';
  const widths = 'wes.workspace.widths.v1';
  const previewWidth = 'wes.preview.width.v1';
  const bilingual = (zh, en) => WESLocale.pair(zh,en);
  const local = (zh,en,fr) => ({zh,en,fr}[WESLocale.language]||zh);
  const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value);
  const json = value => JSON.stringify(value, null, 2);
  const download = (name, blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const notify = message => $('status').textContent = message;
  function button(id, label, parent, action) {
    const node = document.createElement('button');
    node.id = id;
    node.type = 'button';
    node.textContent = label;
    node.onclick = action;
    parent.append(node);
    return node;
  }
  function preferences() {
    const palette=window.WESAppearance?.get();
    const appearance=WESAppearancePreferences.encode(palette??'light',WESMotion.get());
    return {
      language: WESLocale.language,
      widths: JSON.parse(WESScope.storage.getItem(widths) || 'null'),
      previewWidth: $('width').dataset.wmFrameWidth||$('width').value,
      ...appearance,
      ...(window.WESVisualPreferences?{visual:WESVisualPreferences.read()}: {})
    };
  }
  function validatePreferences(p) {
    // Older backups may contain an unused QA profile. Only active preferences are restored.
    if (!p || !['zh','en','fr'].includes(p.language) || !/^\d+$/.test(p.previewWidth)||Number(p.previewWidth)<240||Number(p.previewWidth)>760)
      throw Error('Invalid preferences / 无效偏好');
    if (p.widths !== null && (!p.widths || !Number.isFinite(p.widths.left) ||
        !Number.isFinite(p.widths.right) || p.widths.left<160 || p.widths.left>420 ||
        p.widths.right<260 || p.widths.right>520)) throw Error('Invalid panel widths / 无效面板宽度');
    WESAppearancePreferences.validate(p);
    if(p.visual!==undefined) WESVisualPreferences.validate(p.visual);
  }
  function validateComponentLibrary(input){const c=WESComponents.library(input??WESComponents.empty());if(c.components.some(x=>WESComponents.builtins().some(y=>y.id===x.id)))throw Error('Built-in component ID collision');return c;}
  function validateRecipeLibrary(input){const r=WESRecipes.library(input??{schema:WESRecipes.LIB,recipes:[]});WESRecipes.mergeRecipes(WESRecipeCatalog,r.recipes);return r;}
  function workspace(captureDraft = true) {
    if (draftLibraryReadFailed) throw Error(local(
      '启动时无法读取草稿库。可从已有备份恢复。',
      'The draft library could not load at startup. Restore from an existing backup.',
      'La bibliothèque de brouillons n’a pas pu être lue au démarrage. Restaurez une sauvegarde existante.'
    ));
    if (captureDraft) capture();
    const templates = JSON.parse(WESScope.storage.getItem(WESTemplates.KEY) ||
      '{"schema":"wes-templates-v1","templates":[]}');
    return {
      schema:WESDrafts.library(lib).schema===9||!['360','375','390'].includes(preferences().previewWidth)?'wes-workspace-v3':WESDrafts.library(lib).schema===8?'wes-workspace-v2':schema, created: now(), drafts: WESDrafts.library(lib),
      templates: WESTemplates.library(templates), groups: WESWorkspaceAssets(),
      recipes: validateRecipeLibrary(JSON.parse(WESScope.storage.getItem(WESRecipes.KEY)||'{"schema":"wes-article-recipe-library-v1","recipes":[]}')),
      components:validateComponentLibrary(JSON.parse(WESScope.storage.getItem(WESComponents.KEY)||'{"schema":"wes-component-library-v1","components":[]}')),
      designKits:WESDesignKits.library(JSON.parse(WESScope.storage.getItem(WESDesignKits.KEY)||JSON.stringify(WESDesignKits.empty()))),
      metricLayouts:WESMetricLayouts.read(WESScope.storage).library,
      galleryStyles:WESGalleryModel.library(JSON.parse(WESScope.storage.getItem(WESGalleryModel.KEY)||'null')??undefined),
      preferences: preferences()
    };
  }
  function imageOwners(groups) {
    const owners = new Map();
    for (const [groupId, {assets}] of Object.entries(groups)) {
      for (const {id} of assets) {
        if (!validId(id)) throw Error(local('图片编号无效','Invalid image ID','Identifiant d’image invalide'));
        if (owners.has(id)) throw Error(local('图片编号重复','Duplicate image ID','Identifiant d’image dupliqué'));
        owners.set(id, groupId);
      }
    }
    return owners;
  }
  function backupCoverage(drafts,groups) {
    const owners = imageOwners(groups);
    const affected = [];
    let current = 0, history = 0;
    for (const draft of drafts.drafts) {
      const currentIds = new Set();
      const historicalIds = new Set();
      for (const assetId of WESGalleryModel.references(draft.state)) {
        if (owners.get(assetId) !== draft.id) currentIds.add(assetId);
      }
      for (const {state} of draft.versions) {
        for (const assetId of WESGalleryModel.references(state)) {
          if (!currentIds.has(assetId) && owners.get(assetId) !== draft.id) historicalIds.add(assetId);
        }
      }
      if (currentIds.size || historicalIds.size) {
        const label = draft.state.title.trim() || draft.name;
        affected.push(label.length>100 ? label.slice(0,100)+'...':label);
      }
      current += currentIds.size;
      history += historicalIds.size;
    }
    return {current,history,affected};
  }
  async function imageBytes(asset) {
    const prefix = 'data:'+asset.mime+';base64,';
    const encoded = asset.data.slice(prefix.length);
    if (!asset.data.startsWith(prefix) || encoded.length > Math.ceil(WESAssets.MAX_FILE/3)*4 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length%4)
      throw Error('Invalid base64 image / 图片数据无效');
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    if (bytes.length !== asset.bytes) throw Error('Image size mismatch / 图片大小不符');
    return bytes;
  }
  async function checkBackupImage(original) {
    const asset = WESAssets.normalizeStoredImage(original);
    await imageBytes(asset);
    const img = new Image();
    img.src = asset.data;
    await img.decode();
    if (img.naturalWidth !== asset.w || img.naturalHeight !== asset.h)
      throw Error('Image dimensions mismatch / 图片尺寸不符');
    return asset;
  }
  async function preflight(input) {
    if (![schema,'wes-workspace-v2','wes-workspace-v3'].includes(input?.schema) || !Number.isFinite(Date.parse(input.created)))
      throw Error('Unsupported backup / 不支持的备份');
    const drafts = migrateIds(WESDrafts.library(input.drafts));
    const templates = WESTemplates.library(input.templates);
    const originalGroups = WESAssetAdvanced.validateGroups(input.groups,{deferImageData:true});
    imageOwners(originalGroups);
    validatePreferences(input.preferences);
    const recipes = validateRecipeLibrary(input.recipes);
    const components = validateComponentLibrary(input.components);
    const metricLayouts=input.metricLayouts===undefined?WESMetricLayouts.empty():WESMetricLayouts.library(input.metricLayouts);
    const designKits = input.designKits===undefined?WESDesignKits.empty():WESDesignKits.library(input.designKits);
    const groups = Object.create(null);
    const damaged = [];
    let correctedFormats = 0;
    for (const [id,group] of Object.entries(originalGroups)) {
      const assets = [];
      for (const original of group.assets) {
        try {
          const asset = await checkBackupImage(original);
          assets.push(asset);
          if (asset !== original) correctedFormats++;
        } catch (error) {
          if (error?.name!=='EncodingError'&&error?.name!=='InvalidCharacterError'&&error?.constructor!==Error) throw error;
          damaged.push(original.name);
        }
      }
      groups[id] = {...group,assets};
    }
    for (const draft of drafts.drafts) {
      const originalAssets = originalGroups[draft.id]?.assets;
      if (draft.state.assetAnchors!==undefined||!originalAssets||
          originalAssets.length===groups[draft.id].assets.length) continue;
      draft.state.assetAnchors = WESAnchorLedger.capture(draft.state,originalAssets);
    }
    const coverage = backupCoverage(drafts,groups);
    const galleryStyles = WESGalleryModel.library(input.galleryStyles);
    return {drafts, templates, groups, coverage, correctedFormats, damaged, recipes, components, designKits, galleryStyles, metricLayouts, preferences: input.preferences};
  }
  function remap(bundle) {
    const ids = new Map(bundle.drafts.drafts.map(d => [d.id,uid()]));
    const groupIds = new Map(Object.keys(bundle.groups).map(id => [id,ids.get(id) || uid()]));
    const assetIds = new Map([...imageOwners(bundle.groups).keys()].map(id => [id,uid()]));
    const remapAsset=id=>{if(!assetIds.has(id))assetIds.set(id,uid());return assetIds.get(id);};
    const remapState=s=>{const out=clone(s);if(out.assetAnchors)out.assetAnchors=out.assetAnchors.map(r=>({...r,assetId:remapAsset(r.assetId)}));if(out.galleries)out.galleries=WESGalleryModel.remap(out.galleries,remapAsset);return out;};
    const drafts = WESDrafts.library({...bundle.drafts,
      active: ids.get(bundle.drafts.active) || null,
      drafts: bundle.drafts.drafts.map(d => ({...d, id: ids.get(d.id),
        state:remapState(d.state),versions: d.versions.map(v => ({...v,id:uid(),state:remapState(v.state)}))}))
    });
    const templates = WESTemplates.library({...bundle.templates,
      templates: bundle.templates.templates.map(t => ({...t,id:uid()}))});
    const groups = Object.fromEntries(Object.entries(bundle.groups).map(([oldId,group]) => [
      groupIds.get(oldId), {...group,assets:group.assets.map(asset => ({
        ...asset,id:assetIds.get(asset.id),
        placement: asset.placement.replace(/^(草稿：[^\n]*（)([a-zA-Z0-9_-]+)(）\n在第 )/,
          (match, start, id, end) => {
            const mapped = ids.get(id) || groupIds.get(id);
            return mapped ? start + mapped + end : match;
          })
      }))}
    ]));
    return {drafts,templates,groups,recipes:bundle.recipes,components:bundle.components,designKits:bundle.designKits,galleryStyles:bundle.galleryStyles,metricLayouts:bundle.metricLayouts,preferences:bundle.preferences};
  }
  const hasWorkspace = scope => localStorage.getItem(WESScope.key(scope)) !== null;
  const cleanInterruptedRestores = () => WESAssetStore.cleanupInterruptedRestores(hasWorkspace).catch(()=>{});
  cleanInterruptedRestores();

  function restoreCopy(bundle) {
    const result = remap(bundle);
    const scope = uid();
    const key = WESScope.key(scope);
    const p = result.preferences;
    const appearance=WESAppearancePreferences.decode(p);
    const records = {
      [WESDrafts.KEY]: JSON.stringify(result.drafts),
      [WESTemplates.KEY]: JSON.stringify(result.templates),
      [WESRecipes.KEY]: JSON.stringify(result.recipes),
      [WESComponents.KEY]: JSON.stringify(result.components),
      [WESGalleryModel.KEY]: JSON.stringify(result.galleryStyles),
      [WESMetricLayouts.KEY]: JSON.stringify(result.metricLayouts),
      [WESDesignKits.KEY]: JSON.stringify(result.designKits),
      [language]: p.language,
      [widths]: JSON.stringify(p.widths),
      [previewWidth]: p.previewWidth,
      ...(appearance.palette?{'wes.ui.appearance.v1':appearance.palette}:{}),
      ...(appearance.motion?{[WESMotion.key]:appearance.motion}:{}),
      ...(p.visual?{[WESVisualPreferences.KEY]:JSON.stringify(p.visual)}:{})
    };
    return WESAssetStore.withRestoreLock(scope,async staged => {
      if (hasWorkspace(scope)) throw Error('Workspace ID collision / 工作区编号冲突');
      await WESAssetStore.create(scope,result.groups,staged);
      let registered = false;
      try {
        if (hasWorkspace(scope)) throw Error('Workspace ID collision / 工作区编号冲突');
        localStorage.setItem(key,JSON.stringify(records));
        registered = true;
        if (staged) await WESAssetStore.completeRestore(scope);
      } catch (error) {
        try {
          if (registered) localStorage.removeItem(key);
          await WESAssetStore.discard(scope);
        } catch (cleanupError) {
          throw Error(local(
            '恢复失败，临时素材库清理受阻。原工作区和原备份保留。',
            'Restore failed and the temporary asset store could not be removed. The original workspace and backup are intact.',
            'La restauration a échoué et la médiathèque temporaire n’a pas pu être supprimée. L’espace et la sauvegarde d’origine sont conservés.'
          ),{cause:cleanupError});
        }
        throw error;
      }
      return scope;
    });
  }

  const sampleJobs = new Map();
  window.WESGetMediaSample = () => {
    const lang = WESLocale.language;
    if (sampleJobs.has(lang)) return sampleJobs.get(lang);
    const job = (async () => {
      const storageKey = 'layvello.v1.media-sample.v1.'+lang;
      let saved;
      try{saved=localStorage.getItem(storageKey)}catch{}
      if(validId(saved)&&hasWorkspace(saved))return saved;
      const palette = WESAppearance.get();
      const bundle = await preflight(WESMediaSample.workspace(lang,{
        previewWidth:'375',...WESAppearancePreferences.encode(palette,WESMotion.get())
      }));
      if(bundle.damaged.length||bundle.coverage.affected.length)throw Error(local(
        '示例图片无法读取。','Sample images could not be read.','Les images de l’exemple sont illisibles.'
      ));
      const scope = await restoreCopy(bundle);
      try{localStorage.setItem(storageKey,scope)}catch{}
      return scope;
    })();
    sampleJobs.set(lang,job);
    job.finally(()=>sampleJobs.delete(lang)).catch(()=>{});
    return job;
  };

  const menu = $('moreMenu').querySelector('.menu');
  const dialog = document.createElement('dialog');
  dialog.id = 'workspaceRecoveryDialog';
  dialog.className = 'wes-workspace-dialog';
  dialog.setAttribute('aria-labelledby','workspaceRecoveryTitle');
  dialog.innerHTML = `
    <div class="workspace-dialog-head">
      <h2 id="workspaceRecoveryTitle" tabindex="-1">工作区备份与恢复</h2>
    </div>
    <div class="workspace-dialog-body">
      <p id="workspaceRecoveryScope" class="workspace-help" data-wes-literal></p>
      <p id="workspaceRecoveryWarning" class="workspace-feedback" data-tone="warning" role="status" data-wes-literal hidden></p>
      <section class="workspace-task" aria-labelledby="workspaceSaveTitle">
        <h3 id="workspaceSaveTitle" data-wes-literal></h3>
        <div class="workspace-actions" id="workspaceSaveActions"></div>
        <div id="workspaceFolderConnection" hidden>
          <p id="workspaceFolderConnectionLabel" class="workspace-help" data-wes-literal></p>
        </div>
        <div id="workspaceFolderAuto" data-wes-literal hidden>
          <label for="workspaceFolderAutoToggle">
            <input id="workspaceFolderAutoToggle" type="checkbox" aria-describedby="workspaceFolderAutoHelp">
            <span id="workspaceFolderAutoLabel"></span>
          </label>
          <p id="workspaceFolderAutoHelp" class="workspace-help"></p>
        </div>
      </section>
      <section class="workspace-task" aria-labelledby="workspaceRestoreTitle">
        <h3 id="workspaceRestoreTitle" data-wes-literal></h3>
        <p id="workspacePickerHint" class="workspace-help" data-wes-literal></p>
        <div class="workspace-actions" id="workspacePickActions"></div>
        <input id="workspaceRecoveryFile" type="file" accept=".json,application/json" hidden>
        <fieldset id="workspaceFolderChoices" hidden data-wes-literal>
          <legend id="workspaceFolderLabel"></legend>
          <div class="workspace-versions"></div>
        </fieldset>
        <div class="workspace-actions" id="workspaceRestoreActions"></div>
      </section>
      <details class="workspace-backup-details">
        <summary><span id="workspaceDetailsTitle" data-wes-literal></span></summary>
        <dl id="workspaceBackupContents" class="workspace-backup-contents" data-wes-literal>
          <dt id="workspaceIncludedTitle"></dt><dd id="workspaceIncludedText"></dd>
          <dt id="workspaceExcludedTitle"></dt><dd id="workspaceExcludedText"></dd>
        </dl>
        <p id="workspaceDetailsText" class="workspace-help" data-wes-literal></p>
      </details>
    </div>`;
  document.body.append(dialog);
  const actions = $('workspaceRestoreActions');
  const saveActions = $('workspaceSaveActions');
  const folderConnection = $('workspaceFolderConnection');
  const pickActions = $('workspacePickActions');
  const recoveryHint = $('workspaceRecoveryWarning');
  const file = $('workspaceRecoveryFile');
  const folderChoices = $('workspaceFolderChoices');
  const versionList = folderChoices.querySelector('.workspace-versions');
  const folderNotice = coverageMessage('workspaceFolderNotice',$('workspaceSaveTitle'));
  const restoreNotice = coverageMessage('workspaceFolderRestoreNotice',actions);
  const summary = coverageMessage('workspaceRecoverySummary',actions);
  const restoreCoverage = coverageMessage('workspaceRestoreCoverage',actions,'warning');
  const restoreFormats = coverageMessage('workspaceRestoreFormats',actions);
  const restoreDamage = coverageMessage('workspaceRestoreDamage',actions,'warning');
  const exportCoverage = coverageMessage('workspaceBackupCoverage',saveActions,'warning');
  const folderPickerAvailable = window.isSecureContext && typeof window.showDirectoryPicker === 'function'
    && Boolean(window.crypto?.subtle && window.crypto?.randomUUID);
  let restoreFolderHandle, saveFolderHandle, saveFolderFingerprint;
  function coverageMessage(id,before,tone='info') {
    const node = document.createElement('p');
    node.id = id;
    node.className = 'workspace-feedback';
    node.dataset.tone = tone;
    node.dataset.wesLiteral = '';
    node.setAttribute('role','status');
    node.setAttribute('aria-atomic','true');
    node.hidden = true;
    before.before(node);
    return node;
  }
  function showMessage(node,message,tone='info',detail='') {
    const heading = document.createElement('strong');
    heading.textContent = message;
    node.replaceChildren(heading);
    if (detail) {
      const description = document.createElement('span');
      description.textContent = detail;
      node.append(description);
    }
    node.dataset.tone = tone;
    node.hidden = !message;
  }
  function showCoverage(node,coverage) {
    const {current=0,history=0,affected=[]} = coverage || {};
    const messages = [];
    if (current) messages.push(local(
      `当前稿件缺少 ${current} 个关联图片。需补齐后才能导出这些稿件的完整 Post ZIP。`,
      `Current drafts reference ${current} missing images. Recover them before exporting the affected drafts as a full Post ZIP.`,
      `Les brouillons actuels référencent ${current} images manquantes. Récupérez-les avant d’exporter les Post ZIP complets.`
    ));
    if (history) messages.push(local(
      `仅历史版本缺少 ${history} 个关联图片。`,
      `Only saved versions reference ${history} additional missing images.`,
      `Seules les versions enregistrées référencent ${history} images manquantes supplémentaires.`
    ));
    if (affected.length) {
      const names = affected.slice(0,5).join(' · ');
      const remaining = affected.length - 5;
      messages.push(local(
        `相关稿件：${names}${remaining>0?' 等 '+affected.length+' 篇':''}。`,
        `Affected drafts: ${names}${remaining>0?' and '+remaining+' more':''}.`,
        `Brouillons concernés : ${names}${remaining>0?' et '+remaining+' autres':''}.`
      ));
    }
    node.textContent = messages.join(' ');
    node.hidden = !messages.length;
  }
  const destination = document.createElement('a');
  destination.hidden = true;
  destination.target = '_blank';
  destination.rel = 'noopener';
  destination.className = 'workspace-open-copy';
  actions.append(destination);
  let checked, working = false;
  function setWorking(value) {
    working = file.disabled = openJson.disabled = closeRecovery.disabled = value;
    folderSave.disabled = folderOpen.disabled = folderDisconnect.disabled = value;
    folderChoices.disabled = value;
    refreshRestoreActions();
    refreshAutoBackup();
  }
  async function performRestore() {
    if (!checked || working) return;
    setWorking(true);
    try {
      const partial = checked.damaged.length > 0 || checked.coverage.affected.length > 0;
      const scope = await restoreCopy(checked);
      checked = null;
      destination.href = '#workspace='+scope;
      destination.hidden = false;
      showMessage(summary,partial ? local(
        '已将可恢复的内容存入独立工作区。请核对缺失图片。',
        'Available content restored in a separate workspace. Review the image gaps above.',
        'Les éléments disponibles ont été restaurés dans un espace distinct. Vérifiez les images manquantes ci-dessus.'
      ) : local('已恢复为独立副本','Restored to a separate copy','Restauration dans une copie distincte terminée'),partial?'warning':'success');
      destination.focus({preventScroll:true});
    } catch (e) {
      showMessage(summary,e.message,'danger');
    } finally {
      setWorking(false);
    }
  }
  const action = button('workspaceRestore','恢复为独立副本',actions,performRestore);
  const partialAction = button('workspaceRestorePartial','恢复可用内容为独立副本',actions,performRestore);
  for (const control of [action,partialAction]) {
    control.dataset.wesLiteral = '';
    control.setAttribute('aria-describedby',[restoreCoverage.id,restoreFormats.id,restoreDamage.id].join(' '));
  }
  partialAction.className = 'workspace-warning-action';
  action.className = 'workspace-primary-action';
  function refreshRestoreActions() {
    const damaged = Boolean(checked?.damaged.length);
    action.hidden = damaged || !destination.hidden;
    action.disabled = working || !checked || damaged;
    partialAction.hidden = !damaged;
    partialAction.disabled = working || !damaged;
    const availableLabel = local('恢复可用内容为独立副本','Restore available content to a separate copy','Restaurer les éléments disponibles dans une copie distincte');
    partialAction.textContent = availableLabel;
    action.textContent = checked?.coverage.affected.length
      ? availableLabel
      : local('恢复为独立副本','Restore as a separate copy','Restaurer dans une copie distincte');
    action.dataset.partial = String(Boolean(checked?.coverage.affected.length));
  }
  refreshRestoreActions();
  const closeRecovery=button('workspaceClose','',dialog.querySelector('.workspace-dialog-head'),() => {if(!working)dialog.close()});
  closeRecovery.className = 'workspace-close';
  closeRecovery.dataset.wesLiteral = '';
  const openJson = button('workspaceOpenJson','',pickActions,() => file.click());
  openJson.dataset.wesLiteral = '';
  dialog.addEventListener('cancel',e=>{if(working)e.preventDefault()});
  dialog.addEventListener('close',() => {
    clearFolderChoices();
    clearBackupCheck();
    showMessage(folderNotice,'');
  });
  function clearBackupCheck() {
    checked = null;
    showMessage(summary,'');
    destination.hidden = true;
    showCoverage(restoreCoverage,null);
    restoreFormats.hidden = true;
    restoreFormats.textContent = '';
    restoreDamage.hidden = true;
    restoreDamage.textContent = '';
    refreshRestoreActions();
  }
  async function checkSelectedBackup(selectedFile,parsedInput) {
    if (selectedFile.size > WESWorkspaceFolder.maxBytes) throw Error('Backup exceeds 72 MiB / 备份超过 72 MiB');
    showMessage(summary,local('正在检查备份…','Checking backup…','Vérification de la sauvegarde…'));
    const input = parsedInput===undefined?JSON.parse(await selectedFile.text()):parsedInput;
    if (WESWorkspaceFolder.isCommit(input)) throw Error(local(
      '这是校验记录。请选择同编号、文件名不含 .commit 的 JSON，或选择整个文件夹。',
      'This is a verification record. Choose the JSON with the same ID and no .commit suffix, or choose the folder.',
      'C’est un fichier de contrôle. Choisissez le JSON de même identifiant sans .commit, ou le dossier.'
    ));
    if(WESDrafts.backupKind(input)==='draft')throw Error(local(
      '这是草稿 JSON，不是完整工作区备份。请关闭此窗口，使用「内容导入」选择该文件（不含图片原文件）。',
      'This is draft JSON, not a full workspace backup. Close this window and select it through Content import (original images not included).',
      'Ce JSON de brouillons n’est pas une sauvegarde complète. Fermez cette fenêtre et utilisez Importer le contenu (images originales non incluses).'
    ));
    checked = await preflight(input);
    showCoverage(restoreCoverage,checked.coverage);
    if (checked.correctedFormats) {
      const count = checked.correctedFormats;
      restoreFormats.textContent = local(
        `恢复副本会校正 ${count} 张图片的格式记录，保留原图字节。`,
        `The copy will correct ${count} image format labels and keep the original bytes.`,
        `La copie corrigera ${count} formats d’image et conservera les octets d’origine.`
      );
      restoreFormats.hidden = false;
    }
    if (checked.damaged.length) {
      const count = checked.damaged.length;
      const examples = checked.damaged.slice(0,5).join(' · ');
      restoreDamage.textContent = local(
        `${count} 张图片无法读取，将从恢复副本跳过。原备份保留。涉及图片：${examples}`,
        `${count} unreadable images will be skipped in the recovered copy. Keep the original backup. Affected images: ${examples}`,
        `${count} images illisibles seront omises de la copie. Conservez la sauvegarde d’origine. Images concernées : ${examples}`
      );
      restoreDamage.hidden = false;
    }
    const d = checked.drafts.drafts;
    const orphan = Object.entries(checked.groups).filter(([id]) => !d.some(x => x.id === id));
    const count = Object.values(checked.groups).reduce((n,g) => n + g.assets.length,0);
    const versions = d.reduce((n,x) => n + x.versions.length,0);
    const locks = d.filter(x => x.state.locked).length;
    const partial = checked.damaged.length || checked.coverage.affected.length;
    const detail = local(
      `${d.length} 篇草稿 · ${versions} 个版本 · ${locks} 篇锁定 · ${checked.templates.templates.length} 套模板 · ${count} 张图片 · ${orphan.length} 个未关联分组 · 保留偏好`,
      `${d.length} drafts · ${versions} versions · ${locks} locked · ${checked.templates.templates.length} templates · ${count} images · ${orphan.length} unlinked groups · preferences included`,
      `${d.length} brouillons · ${versions} versions · ${locks} verrouillés · ${checked.templates.templates.length} modèles · ${count} images · ${orphan.length} groupes non associés · préférences incluses`);
    const metricCount=checked.metricLayouts.layouts.length;
    const layoutDetail=metricCount?local(' · '+metricCount+' 个指标版式',' · '+metricCount+' metric layouts',' · '+metricCount+' styles d’indicateurs'):'';
    showMessage(summary,partial
      ? local('可恢复部分内容','Partial recovery available','Restauration partielle disponible')
      : local('备份检查通过','Backup checked','Sauvegarde vérifiée'),partial?'warning':'success',detail+layoutDetail);
  }
  async function reviewFile(selectedFile,parsedInput) {
    if (working || !selectedFile) return;
    setWorking(true);
    clearFolderChoices();
    clearBackupCheck();
    try {
      await checkSelectedBackup(selectedFile,parsedInput);
    } catch (e) {
      showMessage(summary,e.message,'danger');
    } finally {
      setWorking(false);
      file.value = '';
    }
  }
  file.onchange=()=>reviewFile(file.files[0]);
  // One recovery UI for full backup JSON selected in any supported import entry.
  // Routing never restores; preflight and explicit independent-copy confirmation remain.
  window.WESReviewWorkspaceBackup=(selectedFile,parsedInput,opener)=>{
    if(working||dialog.open||document.querySelector('dialog[open]')!==opener||
       (opener&&!['gptDialog','wesSettings'].includes(opener.id)))return false;
    opener?.close();
    $('workspaceTools').click();
    if(!dialog.open)return false;
    void reviewFile(selectedFile,parsedInput);
    return true;
  };
  button('workspaceTools','工作区备份与恢复',menu,() => {
    $('moreMenu').open = false;
    cleanInterruptedRestores();
    $('workspaceRecoveryScope').textContent = local(
      '统一备份覆盖整个工作区，而非仅当前草稿。恢复会创建独立副本，不覆盖原工作区。',
      'Unified backup covers the entire workspace, not just the current draft. Recovery creates a separate copy without overwriting the original.',
      'La sauvegarde couvre tout l’espace, pas seulement le brouillon actif. La restauration crée une copie sans écraser l’original.'
    );
    $('workspaceSaveTitle').textContent = local('保存备份','Save a backup','Enregistrer une sauvegarde');
    $('workspaceRestoreTitle').textContent = local('恢复备份','Restore a backup','Restaurer une sauvegarde');
    $('workspacePickerHint').textContent = folderPickerAvailable ? local(
      '系统窗口只用于选文件夹。确认后，备份版本会列在这里。已有单个备份 JSON 也可直接选择。',
      'Choose a folder in the system window. Its backup versions appear here. You can also choose a backup JSON directly.',
      'Choisissez un dossier dans la fenêtre système. Ses sauvegardes s’affichent ici. Vous pouvez aussi choisir un JSON directement.'
    ) : local(
      '此浏览器未提供文件夹访问，可直接保存或选择备份 JSON。',
      'Folder access is unavailable in this browser. Download or choose a backup JSON.',
      'Ce navigateur ne permet pas l’accès au dossier. Téléchargez ou choisissez une sauvegarde JSON.'
    );
    $('workspaceDetailsTitle').textContent = local('备份包含什么？','What is included?','Que contient la sauvegarde ?');
    $('workspaceIncludedTitle').textContent=local('包含','Included','Inclus');
    $('workspaceIncludedText').textContent=local(
      '全部草稿及版本、图片原文件与定位、模板与组件库、设计套件、指标与图集样式、语言 / 主题 / 动效 / 预览及侧栏宽度 / 视觉色板与预设。',
      'All drafts and versions, original images and placements, templates and components, design kits, metric and gallery styles, language / theme / motion / preview and panel widths / visual palettes and presets.',
      'Tous les brouillons et versions, images originales et positions, modèles et composants, kits de design, styles d’indicateurs et de galerie, langue / thème / animations / largeurs d’aperçu et de volets / palettes et préréglages.'
    );
    $('workspaceExcludedTitle').textContent=local('不包含','Not included','Non inclus');
    $('workspaceExcludedText').textContent=local(
      '独立画布工程、未应用的图像编辑、本次会话撤销记录、工具密度与界面风格偏好、助手连接偏好、文件夹授权。请单独导出设计工程。',
      'Separate canvas projects, unapplied image edits, session undo history, tool density and interface style preferences, assistant connection preference, and folder permissions. Export canvas projects separately.',
      'Projets du canevas séparés, retouches non appliquées, historique d’annulation de session, densité et style de l’interface, préférence de connexion de l’assistant et autorisations de dossier. Exportez les projets séparément.'
    );
    $('workspaceDetailsText').textContent = local(
      '文件夹备份请将同编号的 JSON 和 .commit.json 校验记录一起保留。',
      'For folder backups, keep the backup JSON and its matching .commit.json verification record together.',
      'Pour les sauvegardes par dossier, conservez ensemble le JSON et son fichier de contrôle .commit.json.'
    );
    backupScope();
    draftBackup.hidden = true;
    showCoverage(exportCoverage,null);
    refreshSaveFolder();
    folderOpen.textContent = local('选择备份文件夹','Choose backup folder','Choisir le dossier de sauvegarde');
    openJson.textContent = local('选择单个备份 JSON','Choose backup JSON','Choisir un fichier JSON');
    destination.textContent = local('打开恢复副本','Open restored copy','Ouvrir la copie restaurée');
    closeRecovery.setAttribute('aria-label',local('关闭','Close','Fermer'));
    refreshRestoreActions();
    dialog.showModal();
    $('workspaceRecoveryTitle').focus({preventScroll:true});
  });

  function backupScope() {
    recoveryHint.hidden = !(blocked || draftSaveFailed) || draftLibraryReadFailed;
    recoveryHint.textContent = recoveryHint.hidden ? '' : local(
      '本标签页的自动保存失败或已暂停。备份会保留本标签页的稿件和可读取的素材，其他标签页的新改动可能不在其中。',
      'Autosave failed or paused in this tab. The backup includes drafts from this tab and readable assets. Recent changes in other tabs may be absent.',
      'La sauvegarde automatique a échoué ou a été suspendue dans cet onglet. La sauvegarde inclut les brouillons de cet onglet et les ressources lisibles. Des modifications récentes dans d’autres onglets peuvent manquer.'
    );
    draftBackup.textContent = local('仅备份草稿与版本','Back up drafts and versions only','Sauvegarder seulement les brouillons et les versions');
  }
  function canBackUp() {
    if (working) return false;
    if (!window.WESE1b?.isComposing() && !hasUnappliedParagraph()) return true;
    showMessage(folderNotice,local(
      '请先完成输入或应用当前段落的修改，再导出备份。',
      'Finish text composition or apply the current paragraph edit before exporting a backup.',
      'Terminez la saisie ou appliquez la modification du paragraphe avant d’exporter une sauvegarde.'
    ),'warning');
    return false;
  }
  function clearFolderChoices() {
    restoreFolderHandle = null;
    folderChoices.hidden = true;
    folderOpen.setAttribute('aria-expanded','false');
    versionList.replaceChildren();
    showMessage(restoreNotice,'');
  }
  const folderAccessErrors = new Set(['NotAllowedError','SecurityError','NotReadableError','NotFoundError']);
  function folderError(error) {
    if (error.name === 'AbortError') return local(
      '已取消选择或操作。', 'Folder selection or operation cancelled.', 'Sélection ou opération annulée.'
    );
    if (folderAccessErrors.has(error.name)) return local(
      '无法访问所选文件夹。请重新选择，或使用统一备份 JSON。',
      'Folder access failed. Choose it again or use the workspace backup JSON.',
      'Accès au dossier impossible. Choisissez-le à nouveau ou utilisez la sauvegarde JSON.'
    );
    if (error instanceof WESWorkspaceFolder.InvalidSnapshot) return local(
      '备份校验失败。请选择其他版本或使用已有的统一备份 JSON。',
      'Backup verification failed. Choose another version or use an existing workspace backup JSON.',
      'La vérification a échoué. Choisissez une autre version ou utilisez une sauvegarde JSON existante.'
    );
    if (error.name === 'QuotaExceededError') return local(
      '可用空间不足，未能完成备份。之前的备份仍保留。',
      'Out of space before the backup finished. Earlier backups are still available.',
      'Espace insuffisant pour terminer la sauvegarde. Les sauvegardes précédentes sont conservées.'
    );
    return error.message;
  }
  async function runFolder(notice,action) {
    if (working) return;
    setWorking(true);
    try { await action(); }
    catch (error) { showMessage(notice,folderError(error),error.name==='AbortError'?'info':'warning'); }
    finally { setWorking(false); }
  }
  function backupBlob(bundle) {
    const blob = new Blob([JSON.stringify(bundle)],{type:'application/json'});
    if (blob.size > WESWorkspaceFolder.maxBytes) throw Error('Backup exceeds 72 MiB / 备份超过 72 MiB');
    return blob;
  }
  function refreshSaveFolder() {
    const name = saveFolderHandle?.name;
    folderConnection.hidden = !saveFolderHandle;
    folderSave.textContent = saveFolderHandle
      ? local('备份到已连接文件夹','Back up to connected folder','Sauvegarder dans le dossier connecté')
      : local('保存备份到文件夹','Save backup to folder','Enregistrer la sauvegarde dans un dossier');
    $('workspaceFolderConnectionLabel').textContent = name ? local(
      `已连接 · ${name}（当前标签页）`,
      `Connected · ${name} (this tab)`,
      `Dossier connecté · ${name} (cet onglet)`
    ) : '';
    folderDisconnect.textContent = local('断开连接','Disconnect','Déconnecter');
    refreshAutoBackup();
  }
  const folderDisconnect = button('workspaceFolderDisconnect','',folderConnection,() => {
    saveFolderHandle = null;
    saveFolderFingerprint = null;
    pauseAutoBackup();
    refreshSaveFolder();
    showMessage(folderNotice,local(
      '已断开备份文件夹。之前的备份文件已保留。',
      'Backup folder disconnected. Earlier backups are still available.',
      'Dossier déconnecté. Les sauvegardes précédentes sont conservées.'
    ));
    folderSave.focus({preventScroll:true});
  });
  folderDisconnect.dataset.wesLiteral = '';
  const folderSave = button('workspaceFolderSave','',saveActions,() => {
    if (!canBackUp()) return;
    backupScope();
    showCoverage(exportCoverage,null);
    showMessage(folderNotice,'');
    runFolder(folderNotice,async () => {
      const connected = saveFolderHandle;
      try {
        const picked = connected || await window.showDirectoryPicker({id:'wes-workspace-backups',mode:'readwrite'});
        // Request permission in the explicit save gesture, before capture or validation.
        if (typeof connected?.requestPermission === 'function' && await connected.requestPermission({mode:'readwrite'}) !== 'granted')
          throw new DOMException('Backup folder permission denied','NotAllowedError');
        await saveFolderSnapshot(picked);
      } catch (error) {
        if (connected && folderAccessErrors.has(error.name)) {
          saveFolderHandle = null;
          saveFolderFingerprint = null;
          if (autoEnabled) pauseAutoBackup('access');
          refreshSaveFolder();
        }
        throw error;
      }
    });
  });
  folderSave.setAttribute('aria-describedby','workspaceFolderConnectionLabel');
  async function saveFolderSnapshot(picked) {
    showMessage(folderNotice,local('正在校验并保存备份…','Validating and saving the backup…','Vérification et enregistrement de la sauvegarde…'));
    const bundle = workspace();
    const coverage = backupCoverage(bundle.drafts,bundle.groups);
    showCoverage(exportCoverage,coverage);
    const blob = backupBlob(bundle);
    if (!await completeFolderSnapshot(bundle,coverage)) {
      showMessage(folderNotice,local(
        '当前快照有缺失或无法读取的图片。补齐图片后再保存，或通过「导出统一备份」保留可恢复内容。',
        'This snapshot has missing or unreadable images. Repair them before saving, or download a workspace JSON to keep recoverable content.',
        'Des images sont manquantes ou illisibles. Réparez-les avant l’enregistrement ou téléchargez la sauvegarde JSON.'
      ),'warning');
      return;
    }
    const name = await WESWorkspaceFolder.save(picked,blob);
    saveFolderHandle = picked;
    saveFolderFingerprint = await WESWorkspaceFolder.fingerprint(bundle).catch(()=>null);
    refreshSaveFolder();
    clearFolderChoices();
    clearBackupCheck();
    const location = [picked.name,name].filter(Boolean).join(' / ');
    showMessage(folderNotice,local('工作区备份已保存并校验','Workspace backup saved and verified','Sauvegarde de l’espace enregistrée et vérifiée'),
      'success',local(`文件位置 · ${location}`,`File location · ${location}`,`Emplacement · ${location}`));
  }
  async function completeFolderSnapshot(bundle,coverage=backupCoverage(bundle.drafts,bundle.groups)) {
    return !coverage.affected.length && !(await preflight(bundle)).damaged.length;
  }
  const folderOpen = button('workspaceFolderOpen','',pickActions,openBackupFolder);
  async function openBackupFolder() {
    let opened = false;
    await runFolder(restoreNotice,async () => {
      const picked = await window.showDirectoryPicker({id:'wes-workspace-backups',mode:'read'});
      opened = true;
      clearFolderChoices();
      clearBackupCheck();
      const {records,skipped} = await WESWorkspaceFolder.list(picked);
      restoreFolderHandle = picked;
      $('workspaceFolderLabel').textContent = local(
        `${picked.name || '文件夹'} · ${records.length} 个备份版本`,
        `${picked.name || 'Folder'} · ${records.length} backup versions`,
        `${picked.name || 'Dossier'} · ${records.length} sauvegardes`
      );
      const versions = records.map(record => {
        const row = document.createElement('label');
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'workspaceBackupVersion';
        radio.value = record.id;
        const date = document.createElement('time');
        date.dateTime = record.created;
        date.textContent = new Date(record.created).toLocaleString(WESLocale.language);
        const meta = document.createElement('small');
        meta.textContent = new Intl.NumberFormat(WESLocale.language,{style:'unit',unit:'kilobyte',maximumFractionDigits:0})
          .format(Math.ceil(record.bytes/1000))+' · '+record.id.slice(0,8);
        row.append(radio,date,meta);
        radio.onchange = async () => {
          await runFolder(restoreNotice,async () => {
            clearBackupCheck();
            showMessage(restoreNotice,'');
            await checkSelectedBackup(await WESWorkspaceFolder.read(restoreFolderHandle,record));
          });
          if (dialog.open) radio.focus({preventScroll:true});
        };
        return row;
      });
      versionList.replaceChildren(...versions);
      folderChoices.hidden = !records.length;
      folderOpen.setAttribute('aria-expanded',String(Boolean(records.length)));
      let damaged = 0;
      for (const record of records) {
        try {
          await checkSelectedBackup(await WESWorkspaceFolder.read(picked,record));
          break;
        } catch (error) {
          if (!(error instanceof WESWorkspaceFolder.InvalidSnapshot)) throw error;
          damaged++;
        }
      }
      if (checked) versions[damaged].firstChild.checked = true;
      if (skipped || damaged || !checked) showMessage(restoreNotice,local(
        checked ? '已跳过不完整或校验失败的文件。' : '此文件夹中没有可校验的备份。',
        checked ? 'Incomplete or invalid backup files were skipped.' : 'No verifiable backups in this folder.',
        checked ? 'Les fichiers incomplets ou non valides ont été ignorés.' : 'Aucune sauvegarde vérifiable dans ce dossier.'
      ),'warning');
      if (records.length) folderChoices.scrollIntoView({block:'nearest'});
    });
    const option = opened && (versionList.querySelector(':checked') || versionList.querySelector('input'));
    (option || folderOpen).focus({preventScroll:true});
  }
  folderOpen.setAttribute('aria-controls',folderChoices.id);
  folderOpen.setAttribute('aria-expanded','false');
  folderOpen.setAttribute('aria-describedby','workspacePickerHint');
  folderSave.className = 'workspace-save-action';
  folderOpen.className = 'workspace-primary-action';
  pickActions.prepend(folderOpen);
  folderSave.hidden = folderOpen.hidden = !folderPickerAvailable;
  for (const control of [folderSave,folderOpen]) control.dataset.wesLiteral = '';
  $('uiLanguage').addEventListener('change',refreshSaveFolder);

  const autoDelay = 120000;
  const autoLimit = 10;
  const autoControl = $('workspaceFolderAuto');
  const autoToggle = $('workspaceFolderAutoToggle');
  const autoStatus = coverageMessage('workspaceFolderAutoStatus',autoControl);
  autoStatus.tabIndex = -1;
  autoToggle.setAttribute('aria-describedby',`workspaceFolderAutoHelp ${autoStatus.id}`);
  const autoSupported = folderPickerAvailable && typeof navigator.locks?.request === 'function';
  autoControl.hidden = !autoSupported;
  let autoEnabled = false, autoRunning = false, autoCount = 0, autoReason = '', autoTimer, autoRevision = 0;
  const autoToast = document.createElement('aside');
  autoToast.id = 'workspaceFolderAutoToast';
  autoToast.dataset.wesLiteral = '';
  autoToast.hidden = true;
  const toastActions = document.createElement('div');
  toastActions.className = 'workspace-actions';
  autoToast.append(toastActions);
  const toastStatus = coverageMessage('workspaceFolderAutoToastStatus',toastActions,'warning');
  const toastView = button('workspaceFolderAutoView','',toastActions,() => {
    dismissAutoToast();
    if (!dialog.open) $('workspaceTools').click();
    autoStatus.focus();
  });
  const toastClose = button('workspaceFolderAutoDismiss','',toastActions,() => {
    const focused = autoToast.contains(document.activeElement);
    dismissAutoToast();
    if (focused) (dialog.open ? autoStatus : $('workspaceTools')).focus();
  });
  document.body.append(autoToast);
  let autoToastTimer;
  function dismissAutoToast() {
    clearTimeout(autoToastTimer);
    autoToast.hidden = true;
  }
  function autoLimitCopy() {
    return [
      local(`目录自动备份已暂停 · ${autoCount}/${autoLimit}`,`Automatic folder backup paused · ${autoCount}/${autoLimit}`,`Sauvegarde automatique en pause · ${autoCount}/${autoLimit}`),
      local(
        `本次会话的 ${autoCount} 份备份均已保存并校验。草稿仍会在浏览器中自动保存，你也可以手动备份到文件夹。`,
        `All ${autoCount} backups this session were saved and verified. Browser autosave continues, and manual folder backup remains available.`,
        `Les ${autoCount} sauvegardes de cette session ont été enregistrées et vérifiées. L’enregistrement dans le navigateur et la sauvegarde manuelle restent disponibles.`
      )
    ];
  }
  function showAutoMessage(node,title,tone='info',detail='') {
    if (node.hidden === !title && node.dataset.tone === tone &&
        (node.firstElementChild?.textContent || '') === title &&
        (node.lastElementChild?.tagName === 'SPAN' ? node.lastElementChild.textContent : '') === detail) return;
    showMessage(node,title,tone,detail);
  }
  function refreshAutoBackup() {
    if (!autoSupported) return;
    const connected = typeof saveFolderHandle?.queryPermission === 'function';
    const limitReached = autoCount >= autoLimit;
    autoToggle.disabled = working || !connected || limitReached;
    autoToggle.checked = autoEnabled;
    $('workspaceFolderAutoLabel').textContent = local('本次会话自动备份到文件夹','Automatically back up to folder in this session','Sauvegarder automatiquement dans le dossier pour cette session');
    $('workspaceFolderAutoHelp').textContent = connected
      ? local('编辑停稳 2 分钟后备份有变化的工作区。','Back up workspace changes after 2 minutes without edits.','Sauvegarde les modifications après 2 minutes sans édition.')
      : local('先手动备份一次以连接支持权限检查的文件夹。','Make a manual backup first to connect a folder with permission checks.','Effectuez d’abord une sauvegarde manuelle pour connecter un dossier avec contrôle des autorisations.');
    const [title,detail] = autoLimitCopy();
    toastView.textContent = local('查看备份','View backups','Voir les sauvegardes');
    toastClose.textContent = local('关闭提示','Dismiss','Fermer');
    if (limitReached) showAutoMessage(autoStatus,title,'warning',detail);
    else if (autoReason) {
      const reason = {
        access:local('请手动备份以重新确认目录权限，再开启自动备份。','Make a manual backup to reauthorize the folder, then enable automatic backup again.','Effectuez une sauvegarde manuelle pour réautoriser le dossier, puis réactivez la sauvegarde automatique.'),
        source:local('浏览器草稿或素材存储发生冲突或不可用。请核对工作区，必要时导出统一备份。','Browser draft or image storage changed or is unavailable. Check your workspace and export a workspace JSON if needed.','Le stockage des brouillons ou des images a changé ou est indisponible. Vérifiez l’espace et exportez un JSON si nécessaire.'),
        failed:local('快照校验或写入失败。请检查素材、目录和可用空间。已有备份文件保留。','Snapshot validation or writing failed. Check the images, folder and free space. Existing backups are kept.','La vérification ou l’écriture a échoué. Vérifiez les images, le dossier et l’espace disponible. Les sauvegardes existantes sont conservées.')
      };
      showAutoMessage(autoStatus,local('目录自动备份已暂停','Automatic folder backup paused','Sauvegarde automatique en pause'),'warning',reason[autoReason]);
    } else if (autoEnabled) showAutoMessage(autoStatus,local(
      `目录自动备份已开启 · ${autoCount}/${autoLimit}`,
      `Automatic folder backup is on · ${autoCount}/${autoLimit}`,
      `Sauvegarde automatique activée · ${autoCount}/${autoLimit}`
    ));
    else showAutoMessage(autoStatus,'');
    if (!autoToast.hidden) showAutoMessage(toastStatus,title,'warning',detail);
  }
  function announceAutoLimit() {
    const host = document.activeElement?.closest('dialog[open]') || (dialog.open ? dialog : document.body);
    host.append(autoToast);
    toastStatus.setAttribute('aria-live',dialog.open?'off':'polite');
    autoToast.hidden = false;
    refreshAutoBackup();
    autoToastTimer = setTimeout(()=>{if(!autoToast.contains(document.activeElement))dismissAutoToast();},12000);
  }
  document.addEventListener('close',event=>{
    if (!autoToast.hidden && event.target.contains(autoToast)) document.body.append(autoToast);
  },true);
  function pauseAutoBackup(reason='') {
    clearTimeout(autoTimer);
    autoRevision++;
    autoEnabled = false;
    autoReason = reason;
    refreshAutoBackup();
  }
  function scheduleAutoBackup(delay=autoDelay) {
    clearTimeout(autoTimer);
    if (autoEnabled) autoTimer = setTimeout(attemptAutoBackup,delay);
  }
  function autoBackupActivity() {
    if (!autoEnabled) return;
    autoRevision++;
    scheduleAutoBackup();
  }
  function autoSourceIsCurrent() {
    return !blocked && !draftLibraryReadFailed && !draftSaveFailed
      && storage.getItem(WESDrafts.KEY) === lastRaw;
  }
  function autoSourceIsBusy() {
    return working || dirty || window.WESE1b?.isComposing() || hasUnappliedParagraph()
      || WESAssetBackupState() === 'busy';
  }
  async function attemptAutoBackup() {
    if (!autoEnabled) return;
    if (autoRunning) {scheduleAutoBackup(3000);return;}
    const target = saveFolderHandle, revision = autoRevision;
    const unchanged = () => autoEnabled && revision === autoRevision && target === saveFolderHandle;
    autoRunning = true;
    try {
      await navigator.locks.request(`wes-gate08-folder-auto:${WESScope.id}`,{ifAvailable:true},async lock=>{
        if (!unchanged()) return;
        if (!lock) {scheduleAutoBackup(3000);return;}
        if (!autoSourceIsCurrent() || WESAssetBackupState() === 'unavailable') {pauseAutoBackup('source');return;}
        if (autoSourceIsBusy()) {scheduleAutoBackup(3000);return;}
        const permission = await target.queryPermission({mode:'readwrite'});
        if (!unchanged()) return;
        if (permission !== 'granted') {pauseAutoBackup('access');return;}
        if (autoSourceIsBusy()) {scheduleAutoBackup(3000);return;}
        const bundle = workspace(false);
        const fingerprint = await WESWorkspaceFolder.fingerprint(bundle);
        if (!unchanged() || fingerprint === saveFolderFingerprint) return;
        const blob = backupBlob(bundle);
        const complete = await completeFolderSnapshot(bundle);
        if (!unchanged()) return;
        if (!complete) {pauseAutoBackup('failed');return;}
        if (autoSourceIsBusy()) {scheduleAutoBackup(3000);return;}
        const assetsCurrent = await WESAssetBackupIsCurrent();
        if (!unchanged()) return;
        if (!assetsCurrent || !autoSourceIsCurrent()) {pauseAutoBackup('source');return;}
        if (autoSourceIsBusy()) {scheduleAutoBackup(3000);return;}
        setWorking(true);
        try {
          await WESWorkspaceFolder.save(target,blob);
          saveFolderFingerprint = fingerprint;
          autoCount++;
          if (autoCount === autoLimit) {
            pauseAutoBackup();
            announceAutoLimit();
          }
        } finally {setWorking(false);}
      });
    } catch (error) {
      if (autoEnabled && target === saveFolderHandle) pauseAutoBackup(folderAccessErrors.has(error.name)?'access':'failed');
    } finally {autoRunning = false;}
  }
  autoToggle.onchange = () => {
    if (!autoToggle.checked) {pauseAutoBackup();return;}
    autoEnabled = true;
    autoReason = '';
    refreshAutoBackup();
    autoBackupActivity();
  };
  function isWorkspaceBackupKey(name) {
    return [WESDrafts.KEY,WESTemplates.KEY,WESRecipes.KEY,WESComponents.KEY,WESDesignKits.KEY,WESGalleryModel.KEY,WESMetricLayouts.KEY,
      language,widths,previewWidth,WESMotion.key,'wes.ui.appearance.v1',window.WESVisualPreferences?.KEY].includes(name);
  }
  document.addEventListener('wes-workspace-storage-write',event=>{
    if (autoEnabled && isWorkspaceBackupKey(event.detail)) autoBackupActivity();
  });
  document.addEventListener('wes-workspace-assets-written',autoBackupActivity);
  document.addEventListener('input',event=>{
    if (event.target.matches?.('#title,#digest,#body,#paraText')) autoBackupActivity();
  });
  window.addEventListener('storage',event=>{
    if (!autoEnabled || event.storageArea !== localStorage) return;
    const prefix = 'layvello.v1.';
    const affectsWorkspace = WESScope.id
      ? event.key === WESScope.key(WESScope.id)
      : event.key?.startsWith(prefix) && isWorkspaceBackupKey(event.key.slice(prefix.length));
    if (event.key === null || affectsWorkspace) pauseAutoBackup('source');
  });
  window.addEventListener('pagehide',()=>{
    if (autoEnabled) pauseAutoBackup();
    dismissAutoToast();
  });
  button('workspaceBackup','导出统一备份',saveActions,() => {
    draftBackup.hidden = true;
    backupScope();
    showCoverage(exportCoverage,null);
    if (!canBackUp()) return;
    try {
      const bundle = workspace();
      const coverage = backupCoverage(bundle.drafts,bundle.groups);
      const blob = backupBlob(bundle);
      const recovery = blocked || draftSaveFailed;
      const name = (recovery ? 'wechat-workspace-recovery-' : 'wechat-workspace-')+now().slice(0,10)+'.json';
      download(name,blob);
      showCoverage(exportCoverage,coverage);
      showMessage(folderNotice,recovery ? local(
        '已发起下载本标签页的工作区恢复备份',
        'Workspace recovery backup download requested for this tab',
        'Téléchargement de la sauvegarde de récupération demandé pour cet onglet'
      ) : local('已发起下载工作区备份','Workspace backup download requested','Téléchargement de la sauvegarde de l’espace demandé'),
      'info',local(`请在浏览器下载列表中查看 ${name}`,`Find ${name} in your browser downloads.`,`Retrouvez ${name} dans les téléchargements du navigateur.`));
    } catch (e) {
      draftBackup.hidden = draftLibraryReadFailed;
      showMessage(folderNotice,e.message,'danger');
    }
  });
  const draftBackup = button('workspaceDraftsOnly','仅备份草稿与版本',saveActions,() => {
    if (draftLibraryReadFailed || !canBackUp()) return;
    try {
      const json = draftLibraryBackup();
      download('wechat-drafts-recovery-'+now().slice(0,10)+'.json',new Blob([json],{type:'application/json'}));
      showMessage(folderNotice,local(
        '已请求下载草稿和版本，保留文稿排版。图片文件与工作区设置需另行恢复。',
        'Drafts and versions requested with their formatting. Image files and workspace settings require separate recovery.',
        'Téléchargement des brouillons et versions demandé, avec leur mise en forme. Les images et réglages doivent être récupérés séparément.'
      ));
    } catch (e) { showMessage(folderNotice,e.message,'danger'); }
  });
  draftBackup.hidden = true;
  draftBackup.dataset.wesLiteral = '';
  if (WESScope.id) {
    const home = document.createElement('a');
    home.href = location.href.split('#')[0];
    home.textContent = '返回主工作区';
    dialog.querySelector('.workspace-dialog-body').append(home);
  }

  const search = document.createElement('input');
  search.id = 'draftSearch';
  search.type = 'search';
  search.placeholder = '搜索草稿标题或正文';
  search.setAttribute('aria-label', search.placeholder);
  const resultCount = document.createElement('small');
  resultCount.dataset.wesLiteral = '';
  $('draftList').before(search,resultCount);
  window.WESDraftMatches = d => {
    const query = search.value.trim().normalize('NFKC').toLowerCase();
    return !query || [d.name,d.state.title,d.state.digest,d.state.body].some(
      field => field.normalize('NFKC').toLowerCase().includes(query));
  };
  search.oninput = () => {
    renderLibrary();
    const hits = lib.drafts.filter(WESDraftMatches).length;
    resultCount.textContent = search.value.trim() ? bilingual(`${hits} 篇匹配`,`${hits} matches`) : '';
  };
  $('uiLanguage').addEventListener('change',search.oninput);
  try {
    const savedWidth = WESScope.storage.getItem(previewWidth);
    if (['360','375','390'].includes(savedWidth)) {
      $('width').value = savedWidth;
      $('width').dispatchEvent(new Event('change'));
    }
  } catch {}
  $('width').addEventListener('change',() => {
    try { if($('width').value!=='custom')WESScope.storage.setItem(previewWidth,$('width').value); } catch {}
  });

  const imageToggle = button('jointPreview','图文预览',$('width').parentElement,() => {
    imageToggle.setAttribute('aria-pressed',String(imageToggle.getAttribute('aria-pressed') !== 'true'));
    WESRefreshImages();
  });
  imageToggle.setAttribute('aria-pressed','true');
  const imageInfo = document.createElement('button');
  imageInfo.type='button';imageInfo.hidden=true;
  imageInfo.dataset.wesLiteral = '';imageInfo.id='wesPreviewAssetInfo';imageInfo.className='wm-image-warning';
  $('storageState').after(imageInfo);
  imageInfo.onclick=()=>{if($('navAssets').getAttribute('aria-pressed')!=='true')$('navAssets').click();};
  const updateWarningAttention=WESWarningAttention.bind(imageInfo);
  function showImageWarning(pending,missing,available){
    const show=available&&!!(pending||missing);
    const message=show?local(
      `图片：${pending} 待定位 · ${missing} 缺失。点击管理素材。`,
      `Images: ${pending} unplaced · ${missing} missing. Open asset manager.`,
      `Images : ${pending} à placer · ${missing} manquantes. Ouvrir les médias.`):'';
    const changed=imageInfo.hidden===show||imageInfo.dataset.wesTooltip!==message;
    if(changed){
      imageInfo.hidden=!show;
      imageInfo.dataset.severity=missing?'danger':'warning';
      imageInfo.dataset.wesTooltip=message;
      imageInfo.setAttribute('aria-label',message);
      document.dispatchEvent(new Event('wes-image-warning-changed'));
    }
  }
  const missingImages = document.createElement('details');
  missingImages.id = 'wesPreviewMissingImages';
  missingImages.className = 'wes-preview-missing';
  missingImages.dataset.wesLiteral = '';
  missingImages.hidden = true;
  const missingSummary = document.createElement('summary');
  const missingLinks = document.createElement('div');
  missingImages.append(missingSummary,missingLinks);
  $('phone').before(missingImages);
  let lastMissingPreview = '';
  function refreshMissingImageLinks(){
    const options = window.WESMissingImageOptions();
    const available = WESVisualAssets.available();
    const key = JSON.stringify([options,available,WESLocale.language]);
    if (key===lastMissingPreview) return;
    lastMissingPreview = key;
    missingImages.hidden = !options.length;
    if (!options.length) missingImages.open = false;
    missingSummary.textContent = local(
      `缺图位置（${options.length}）`,
      `Missing image positions (${options.length})`,
      `Emplacements des images manquantes (${options.length})`
    );
    const controls = options.map(({id,label})=>{
      const node = document.createElement('button');
      node.type = 'button';
      node.textContent = label;
      node.dataset.missingRef = id;
      node.disabled = !available;
      node.onclick = ()=>window.WESOpenMissingImageRepair(id);
      return node;
    });
    missingLinks.replaceChildren(...controls);
  }
  let lastImageRender=null;
  const joinedMargins=new Map();
  function restoreImageMargins(){for(const [node,style] of joinedMargins){node.style.marginTop=style.top;node.style.marginBottom=style.bottom;}joinedMargins.clear();}
  function joinImageEdges(blockMap){restoreImageMargins();if(styleConfig?.global?.joinBackground===false)return;
    const fills=new Map();for(const [i,node] of blockMap){const b=WESStyle.blockStyle(styleConfig?.global||{},roles[i]||'body',styleConfig?.blocks?.[i]);if(!node||b.tableRow||b.rules||roles[i]==='quote'||!b.box)continue;fills.set(node,current.advanced?node.firstElementChild:node);}
    const zero=(node,edge)=>{if(!node)return;if(!joinedMargins.has(node))joinedMargins.set(node,{top:node.style.marginTop,bottom:node.style.marginBottom});node.style[edge]='0px';};
    // Evaluate each actual sibling edge once, after all images have been inserted.
    // Only image/image and image/explicit-fill edges join; structural and normal text spacing remains intact.
    const isImage=node=>node?.hasAttribute('data-wes-preview-image');
    const edgeNode=node=>isImage(node)?node:fills.get(node);
    for(const img of $('preview').querySelectorAll('[data-wes-preview-image]:not([data-wes-gallery])')){
      const prev=img.previousElementSibling,next=img.nextElementSibling;
      if(edgeNode(prev)){zero(edgeNode(prev),'marginBottom');zero(img,'marginTop');}
      if(fills.has(next)){zero(img,'marginBottom');zero(edgeNode(next),'marginTop');}
    }
  }
  window.WESRefreshMediaStatus = () => {
    const available=WESVisualAssets.available();
    const mediaPlan=available?WESDeliveryPlan.forArticle(snapshot(),WESPreviewAssets()):null;
    showImageWarning(mediaPlan?.unplaced.length||0,mediaPlan?.missing||0,available);
    updateWarningAttention(active()?.id,mediaPlan);
    window.WESRefreshTemplateMedia?.();
  };
  window.WESRefreshImages = () => {
    const preview = $('preview'),pane=$('visualpane'),scroll=pane.scrollTop;
    const oldImages=[...preview.querySelectorAll('[data-wes-preview-image]:not([data-wes-gallery])')];
    window.WESRefreshGalleries?.();
    const restoreScroll=()=>{pane.scrollTop=scroll;};
    refreshMissingImageLinks();
    const on = imageToggle.getAttribute('aria-pressed') === 'true';
    const body=$('body').value;
    const assets=WESPreviewAssets(),byId=new Map(assets.map(a=>[a.id,a]));
    WESRefreshMediaStatus();
    if (!on){restoreImageMargins();oldImages.forEach(node=>node.remove());lastImageRender=null;restoreScroll();return;}
    const visible=WESVisual.slots(body);
    const blocks = [...(current.advanced ? preview.querySelectorAll('[data-wes-line]') : preview.children)].filter(n=>!n.hasAttribute('data-wes-preview-image')&&!n.hasAttribute('data-wes-metrics'));
    const blockMap=new Map(visible.map((i,j)=>[i,blocks[j]]));
    const sequence=WESVisual.sequence(body,assets);
    // Do not tear down images twice after a synchronous full render. Compare the
    // actual block nodes and asset values, not a large serialized data URL string.
    const signature=sequence.filter(x=>x.kind==='image').map(x=>{const a=byId.get(x.id);return [a.id,a.data,a.name,a.w,a.h,a.anchor.line,a.anchor.side,a.anchor.order]});
    const same=lastImageRender&&blocks.length===lastImageRender.blocks.length&&blocks.every((n,i)=>n===lastImageRender.blocks[i])&&signature.length===lastImageRender.signature.length&&signature.every((v,i)=>v.every((x,j)=>x===lastImageRender.signature[i][j]))&&oldImages.length===signature.length;
    if(!same){restoreImageMargins();oldImages.forEach(node=>node.remove());
    const tails=new Map();
    for(const item of sequence){if(item.kind!=='image')continue;const asset=byId.get(item.id),anchor=asset.anchor,block=blockMap.get(anchor.line);if(!block)continue;
      const image=document.createElement('img');image.dataset.wesPreviewImage=asset.id;image.src=asset.data;image.alt=asset.name;if(asset.w>0&&asset.h>0){image.width=asset.w;image.height=asset.h;image.style.aspectRatio=asset.w+' / '+asset.h;}image.style.cssText='display:block;width:100%;height:auto;margin:8px 0';if(asset.w>0&&asset.h>0)image.style.aspectRatio=asset.w+' / '+asset.h;
      image.dataset.wesPreviewImageSide=anchor.side||'after';
      if(anchor.side==='before')block.before(image);else{(tails.get(block)||block).after(image);tails.set(block,image);}
    }
    lastImageRender={blocks,signature};joinImageEdges(blockMap);restoreScroll();}
  };
  // Re-render after Phase 10 replaces paragraph nodes.
  new MutationObserver(records => {
    const relevant = node => node.nodeType !== 1 || !node.hasAttribute('data-wes-preview-image')&&!node.hasAttribute('data-wes-metrics');
    if (records.some(record => [...record.addedNodes,...record.removedNodes].some(relevant)))
      WESRefreshImages();
  }).observe($('preview'),{childList:true});
  $('uiLanguage').addEventListener('change',WESRefreshImages);

  function zip(entries) {
    const encoder = new TextEncoder();
    const local = [], central = [];
    let offset = 0, centralSize = 0;
    const header = size => new DataView(new ArrayBuffer(size));
    const word = (h,i,value) => h.setUint16(i,value,true);
    const long = (h,i,value) => h.setUint32(i,value,true);
    const table = Uint32Array.from({length:256},(_,n) => {
      for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
      return n;
    });
    for (const [path, content] of entries) {
      const name = encoder.encode(path);
      const bytes = typeof content === 'string' ? encoder.encode(content) : content;
      let crc = 0xffffffff;
      for (const byte of bytes) crc = (crc>>>8)^table[(crc^byte)&255];
      crc ^= 0xffffffff;
      const l = header(30), c = header(46);
      long(l,0,0x04034b50); word(l,4,20); word(l,6,0x800); word(l,12,33);
      long(l,14,crc); long(l,18,bytes.length); long(l,22,bytes.length); word(l,26,name.length);
      long(c,0,0x02014b50); word(c,4,20); word(c,6,20); word(c,8,0x800); word(c,14,33);
      long(c,16,crc); long(c,20,bytes.length); long(c,24,bytes.length); word(c,28,name.length); long(c,42,offset);
      local.push(l.buffer,name,bytes); central.push(c.buffer,name);
      offset += 30 + name.length + bytes.length;
      centralSize += 46 + name.length;
    }
    const end = header(22);
    long(end,0,0x06054b50); word(end,8,entries.length); word(end,10,entries.length);
    long(end,12,centralSize); long(end,16,offset);
    return new Blob([...local,...central,end.buffer],{type:'application/zip'});
  }
  window.WESDeliveryZip = Object.freeze({zip,imageBytes,download});
  button('exportPost','导出当前 Post 交付包',menu,async () => {
    try {
      if (!pendingGuard() || !update()) return;
      capture();
      const draft = WESDrafts.draft(active());
      const assets = WESWorkspaceAssets()[draft.id]?.assets || [];
      const q = qaRender();

      const plan=WESDeliveryPlan.forArticle(draft.state,assets);
      if(plan.missing)throw Error('Missing linked images; restore them before Post ZIP export / 请先恢复缺失关联图片');
      const article=await WESGalleryArticle();
      const documents = {
        'draft.json':json({schema:WESDrafts.hasMetrics(draft)?9.1:WESDrafts.hasRich(draft)?8.1:4.1,kind:'draft',draft}),
        'title.txt':draft.state.title,
        'digest.txt':draft.state.digest,
        'body.txt':draft.state.body,
        'body.html':'<!doctype html><meta charset="utf-8"><main>'+article.html+'</main>',
        'qa.json':json(WESQA.report({...q,draftName:draft.name,created:now()})),
        'README.txt':'Post handoff / 文章交付\nLocal editorial material. Human review and WeChat preview required.\n图片含本地原图及权限记录。定位图片按文章顺序排列，待定位图片在末尾且清单单独标记。正文 HTML 内嵌已定位的独立插图与图集。若微信未接收部分图片，请按素材清单补传。对外共享前请核对权限。'
      };
      const manifest = [];
      const imageEntries = [];
      const imageFiles=WESDeliveryPlan.postImages(plan,WESAssets.normalizeStoredImage);
      for (const {asset,path,placement,order,locations} of imageFiles) {
        const {data,...metadata} = asset;
        imageEntries.push([path,await imageBytes(asset)]);
        manifest.push({...metadata,path,deliveryPlacement:placement,deliveryOrder:order,deliveryLocations:locations});
      }
      documents['assets.json']=json({draftId:draft.id,placed:plan.placed.length,unplaced:plan.unplaced.length,missing:plan.missing,assets:manifest});
      const entries = WESDeliveryPlan.postDocuments
        .filter(path=>path!=='assets.json')
        .map(path=>[path,documents[path]])
        .concat(imageEntries,[['assets.json',documents['assets.json']]]);
      if(imageFiles.length)entries.push(['assets.txt',WESDeliveryPlan.postImageText(imageFiles,WESLocale.language)]);
      download('wechat-post-'+draft.id+'.zip',zip(entries));
    } catch (e) { notify(e.message); }
  });
})();
