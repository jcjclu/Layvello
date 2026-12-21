/* isolated IndexedDB store, compare-and-swap writes. No network. */
const WESAssetStore=(()=>{
 const DB='layvello.v1.wes.visual.assets.v1', KEY='workspace';
 const PENDING_RESTORE='pending-restore-v1';
 const databaseName=scope=>scope?DB+'.'+scope:DB;
 function open(scope=typeof WESScope==='undefined'?'':WESScope.id){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('IndexedDB 不可用'));return}const r=indexedDB.open(databaseName(scope),1);r.onupgradeneeded=()=>r.result.createObjectStore('records');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('无法打开素材存储'));r.onblocked=()=>reject(Error('素材存储被其他窗口阻塞'))})}
 function read(db){return new Promise((resolve,reject)=>{const t=db.transaction('records','readonly'),r=t.objectStore('records').get(KEY);r.onsuccess=()=>resolve(r.result||{rev:0,groups:{}});r.onerror=()=>reject(r.error)})}
 function write(db,expected,groups){return new Promise((resolve,reject)=>{const t=db.transaction('records','readwrite'),s=t.objectStore('records'),r=s.get(KEY);let err,rev; r.onsuccess=()=>{const old=r.result||{rev:0};if(old.rev!==expected){err=Error('其他窗口已修改素材库；停止覆盖，请备份后重开');t.abort();return}rev=expected+1;s.put({rev,groups},KEY)};t.oncomplete=()=>{resolve(rev);document.dispatchEvent(new Event('wes-workspace-assets-written'))};t.onabort=()=>reject(err||t.error||Error('素材保存失败'));t.onerror=()=>{err=err||t.error}})}
 // The database and its first snapshot must commit together for a new workspace copy.
 function create(scope,groups,staged=false){
  if(!scope)throw Error('Missing workspace copy ID / 缺少工作区副本编号');
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open(databaseName(scope),1);
   let initialized=false,blocked=false,writeError;
   request.onupgradeneeded=()=>{
    const transaction=request.transaction;
    if(blocked){transaction.abort();return}
    try{
     const store=request.result.createObjectStore('records');
     if(staged)store.add(scope,PENDING_RESTORE);
     const snapshot=store.add({rev:1,groups},KEY);
     snapshot.onerror=()=>{writeError=snapshot.error};
     initialized=true;
    }catch(error){
     writeError=error;
     transaction.abort();
    }
   };
   request.onsuccess=()=>{
    request.result.close();
    if(initialized)resolve();
    else reject(Error('Workspace asset store ID collision / 工作区素材库编号冲突'));
   };
   request.onerror=()=>reject(writeError||request.error||Error('Unable to create workspace asset store / 无法创建工作区素材库'));
   request.onblocked=()=>{
    blocked=true;
    reject(Error('Workspace asset store creation blocked / 工作区素材库创建受阻'));
   };
  });
 }
 function discard(scope){
  return new Promise((resolve,reject)=>{
   if(!scope){resolve();return}
   const request=indexedDB.deleteDatabase(databaseName(scope));
   request.onsuccess=()=>resolve();
   request.onerror=()=>reject(request.error||Error('Unable to remove temporary asset store / 无法移除临时素材库'));
   request.onblocked=()=>reject(Error('Temporary asset store cleanup blocked / 临时素材库清理受阻'));
  });
 }
 function restoreLocks(){
  try{
   const locks=navigator.locks;
   return typeof locks?.request==='function'&&typeof indexedDB.databases==='function'?locks:null;
  }catch{return null;}
 }
 async function withRestoreLock(scope,restore){
  const locks=restoreLocks();
  if(!locks)return restore(false);
  let started=false;
  try{
   return await locks.request(databaseName(scope),()=>{
    started=true;
    return restore(true);
   });
  }catch(error){
   if(started)throw error;
   return restore(false);
  }
 }
 function openExisting(scope){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open(databaseName(scope));
   let missing=false,blocked=false;
   request.onupgradeneeded=()=>{
    missing=true;
    request.transaction.abort();
   };
   request.onsuccess=()=>{
    if(blocked)request.result.close();
    else resolve(request.result);
   };
   request.onerror=()=>missing?resolve(null):reject(request.error);
   request.onblocked=()=>{
    blocked=true;
    reject(Error('Temporary asset store is busy / 临时素材库正在使用'));
   };
  });
 }
 async function restoreMarker(scope,clear=false){
  const db=await openExisting(scope);
  if(!db){
   if(clear)throw Error('Missing workspace asset store / 工作区素材库不存在');
   return;
  }
  try{
   return await new Promise((resolve,reject)=>{
    const transaction=db.transaction('records',clear?'readwrite':'readonly');
    const store=transaction.objectStore('records');
    const request=clear?store.delete(PENDING_RESTORE):store.get(PENDING_RESTORE);
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=()=>reject(transaction.error||Error('Unable to access restore marker / 无法读取恢复标记'));
   });
  }finally{db.close();}
 }
 async function cleanupInterruptedRestores(hasWorkspace){
  const locks=restoreLocks();
  if(!locks)return;
  const prefix=DB+'.';
  for(const {name} of await indexedDB.databases()){
   if(!name?.startsWith(prefix))continue;
   const scope=name.slice(prefix.length);
   if(!/^[a-zA-Z0-9_-]{1,100}$/.test(scope)||hasWorkspace(scope))continue;
   // An open restore holds this same lock until its metadata has been saved.
   await locks.request(name,{ifAvailable:true},async lock=>{
    if(!lock||hasWorkspace(scope))return;
    if(await restoreMarker(scope)===scope&&!hasWorkspace(scope))await discard(scope);
   }).catch(()=>{});
  }
 }
 return {open,read,write,create,discard,withRestoreLock,cleanupInterruptedRestores,
  completeRestore:scope=>restoreMarker(scope,true)};
})();
