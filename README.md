# Layvello 1.0.0

Free, local-first article editor for WeChat Official Accounts. Independent software by Jiaxi LU (Jc).

## 中文 · 快速开始

1. 解压后用桌面 Chrome 打开 Layvello-1.0.0.html。使用固定文件夹和浏览器配置，移动文件前先备份。
2. 点击「工作流程与引导」逐步了解工具。也可在顶部圆形信息按钮中重新打开引导。
3. 点击「试用示例」，打开独立工作区。检查河岸手记里的双列、单图、引文和滑动图集。编辑前可先试用手机预览。
4. 交付中心可帮助核对图片及正文。复制到微信后请保存草稿、退出重开，再用手机预览。

此版本不自动打开旧版工作区。先在旧版导出工作区备份，保留原文件，再在新版中恢复为独立副本。画布项目、未应用的修改、撤销历史、部分偏好和文件夹授权需另行保留或重设。不要把备份或私人稿件提交到公开仓库。

## English · First steps

Extract the ZIP and open Layvello-1.0.0.html in desktop Chrome. Start with **Workflow guide**, then **Try sample**. The separate river walk sample includes two columns, a quotation, one image and a gallery. Use the information button to replay the guide. Check the phone preview, then follow the delivery checklist. Save and reopen the draft in WeChat and check it on a phone.

## Français · Premiers pas

Décompressez l’archive et ouvrez Layvello-1.0.0.html dans Chrome sur ordinateur. Suivez le **Guide de prise en main**, puis choisissez **Essayer un exemple**. Le carnet de promenade s’ouvre dans un espace distinct avec deux colonnes, une citation, une image et une galerie. Le bouton d’information permet de revoir le guide. Après le transfert, enregistrez le brouillon dans WeChat, rouvrez-le et vérifiez le rendu sur votre téléphone.

## Local data and limits

No account or installation is required. No online AI provider, microphone service or automatic publishing is included. Online settings only store preferences. Author links open external destinations on request. The financial support entry is inactive.

Drafts and images depend on browser storage and file location. Before an upgrade, move or cleanup, export a workspace backup, keep the old app and restore a separate copy. Save independent canvas projects and pending edits separately. Session undo, some preferences and folder permissions are not fully backed up. File access depends on browser support. Upload compatibility and final layout depend on WeChat.

## Source and verification

Run `node source/build.cjs` with Node.js 24.24.0 from the extracted directory. No npm dependencies are required. Compare source/studio-template-p0-dev.html with Layvello-1.0.0.html using SHA-256. The separate scroll cue demo is a build by-product. Run `node --test qa/seasonal.test.cjs` for calendar boundaries. The accompanying calendar.cjs reproduces the date list on the documented runtime. SHA256SUMS.txt covers all other distributed files.

## License and brand

Apache-2.0 for original work. Keep LICENSE and NOTICE with redistributions. See NOTICE for icon licenses, artwork fingerprints and data provenance. Layvello is the subject of French word mark application 5335064, filed 21 December 2026 in class 9. The name filing does not cover the separate folded-page logo. No registration is claimed. See [INPI](https://data.inpi.fr/) for the current public record.
