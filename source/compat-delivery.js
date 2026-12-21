/* Explicit, local directory save. Never overwrite an existing named file.
   The browser exposes the selected folder name, not its absolute path. */
const WESCompatDelivery=(()=>{
 const extensions={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
 const fail=message=>{throw Error(message)};
 const basename=name=>String(name||'image').replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').replace(/^[. ]+|[. ]+$/g,'').slice(0,100)||'image';
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
 function blob(data,mime){
  const prefix='data:'+mime+';base64,';
  if(!Object.hasOwn(extensions,mime)||typeof data!=='string'||!data.startsWith(prefix))fail('Invalid local image data');
  const bytes=Uint8Array.from(atob(data.slice(prefix.length)),x=>x.charCodeAt(0));
  if(!bytes.length)fail('Empty image');
  return new Blob([bytes],{type:mime});
 }
 function bytes(file){return file.arrayBuffer?file.arrayBuffer():new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Readback failed'));reader.readAsArrayBuffer(file)})}
 async function exists(folder,name){try{await folder.getFileHandle(name);return true}catch(e){if(e.name==='NotFoundError')return false;throw e}}
 async function write(folder,name,file){
  if(await exists(folder,name))fail('File already exists; choose a fresh operation');
  const handle=await folder.getFileHandle(name,{create:true}),stream=await handle.createWritable();
  try{await stream.write(file);await stream.close()}catch(e){try{await stream.abort()}catch{}throw e}
  const saved=await handle.getFile(),a=new Uint8Array(await bytes(saved)),b=new Uint8Array(await bytes(file));
  if(a.length!==b.length||a.some((n,i)=>n!==b[i]))fail('Saved image readback mismatch');
 }
 async function savePair(folder,asset,output,current=()=>true,makeToken=token){
  const original=blob(asset.data,asset.mime),copy=blob(output.data,'image/png');
  if(original.size!==asset.bytes||!Number.isInteger(output.w)||!Number.isInteger(output.h)||output.w<1||output.h<1)fail('Image metadata mismatch');
  let originalName,outputName;
  for(let i=0;i<5;i++){
   const id=makeToken();if(!/^[a-f0-9]{16}$/.test(id))fail('Invalid delivery filename token');
   const stem=basename(asset.name)+'-'+id;
   originalName=stem+'-original.'+extensions[asset.mime];outputName=stem+'-compat-'+output.w+'x'+output.h+'.png';
   if(!await exists(folder,originalName)&&!await exists(folder,outputName))break;
   originalName=outputName=null;
  }
  if(!originalName)fail('Unable to allocate new file names');
  const result={folder:String(folder.name||''),originalName,outputName,copy,saved:[],attempted:[]};
  try{
   for(const [name,file] of [[originalName,original],[outputName,copy]]){
    if(!current())fail('Draft or image changed');
    result.attempted.push(name);await write(folder,name,file);result.saved.push(name);
   }
   if(!current())fail('Draft or image changed');
   return result;
  }catch(e){const error=Error(e.message);error.delivery=result;throw error}
 }
 return {savePair,blob,basename};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WESCompatDelivery;
