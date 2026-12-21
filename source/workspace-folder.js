const WESWorkspaceFolder = (() => {
  const maxBytes = 72 * 1024 * 1024;
  const schema = 'wes-folder-snapshot-v1';
  const filePattern = /^wes-backup-([a-f0-9]{32})(\.commit)?\.json$/;
  const names = id => ({backup:'wes-backup-'+id+'.json', commit:'wes-backup-'+id+'.commit.json'});
  const digest = async file => Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),
    byte => byte.toString(16).padStart(2,'0')
  ).join('');

  class InvalidSnapshot extends Error {}

  async function getFile(folder,name) {
    try {
      return await (await folder.getFileHandle(name)).getFile();
    } catch (error) {
      if (error.name === 'NotFoundError') return null;
      throw error;
    }
  }

  async function write(folder,name,contents) {
    const handle = await folder.getFileHandle(name,{create:true});
    const stream = await handle.createWritable();
    try {
      await stream.write(contents);
      await stream.close();
    } catch (error) {
      await stream.abort().catch(()=>{});
      throw error;
    }
  }

  async function read(folder,record) {
    const file = await getFile(folder,names(record.id).backup);
    if (!file || file.size !== record.bytes || await digest(file) !== record.sha256)
      throw new InvalidSnapshot('Missing or damaged backup');
    return file;
  }

  async function save(folder,blob) {
    if (!blob.size || blob.size > maxBytes) throw new InvalidSnapshot('Invalid backup size');
    const id = crypto.randomUUID().replaceAll('-','');
    const {backup,commit} = names(id);
    // Independent IDs let separate browser profiles save to the same folder.
    // No operation replaces a previous snapshot or claims to lock the folder.
    if (await getFile(folder,backup) || await getFile(folder,commit))
      throw new InvalidSnapshot('Backup name already exists');
    const record = {schema,id,created:new Date().toISOString(),bytes:blob.size,sha256:await digest(blob)};
    await write(folder,backup,blob);
    await read(folder,record);
    const manifest = JSON.stringify(record);
    await write(folder,commit,manifest);
    const stored = await getFile(folder,commit);
    if (!stored || stored.size !== manifest.length || await stored.text() !== manifest)
      throw new InvalidSnapshot('Backup record could not be verified');
    return backup;
  }

  async function list(folder) {
    const records = [];
    const files = new Set();
    let skipped = 0;
    for await (const [name,handle] of folder.entries()) {
      const match = filePattern.exec(name);
      if (!match || handle.kind !== 'file') continue;
      if (!match[2]) {
        files.add(match[1]);
        continue;
      }
      const file = await getFile(folder,name);
      if (!file || file.size > 1024) {
        skipped++;
        continue;
      }
      try {
        const value = JSON.parse(await file.text());
        if (value?.schema !== schema || value.id !== match[1] ||
            typeof value.created !== 'string' || !Number.isFinite(Date.parse(value.created)) ||
            !Number.isSafeInteger(value.bytes) || value.bytes <= 0 || value.bytes > maxBytes ||
            typeof value.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.sha256))
          throw new InvalidSnapshot('Invalid backup record');
        records.push(value);
      } catch (error) {
        if (!(error instanceof SyntaxError || error instanceof InvalidSnapshot)) throw error;
        skipped++;
      }
    }
    const available = records.filter(record => files.delete(record.id));
    skipped += records.length - available.length + files.size;
    available.sort((a,b)=>Date.parse(b.created)-Date.parse(a.created) || a.id.localeCompare(b.id));
    return {records:available, skipped};
  }

  function fingerprint(bundle) {
    const {created,...content} = bundle;
    return digest(new Blob([JSON.stringify(content)]));
  }
  return {maxBytes,InvalidSnapshot,isCommit:input=>input?.schema===schema,save,list,read,fingerprint};
})();
