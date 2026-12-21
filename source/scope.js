// The default workspace retains Phase 10 keys. Restored copies use dedicated keys.
const WES_UI_LANGUAGE_KEY = 'wes.ui.language.v1';
const WESScope = (() => {
  const match = /^#workspace=([a-zA-Z0-9_-]{1,100})$/.exec(location.hash);
  const id = match?.[1] || '';
  const key = scope => 'layvello.v1.workspace.' + scope;
  const backing = id ? {
    getItem(name) {
      const raw = localStorage.getItem(key(id));
      if (raw === null) throw Error('Workspace copy unavailable / 无法读取工作区副本');
      return JSON.parse(raw)[name] ?? null;
    },
    setItem(name, value) {
      const raw = localStorage.getItem(key(id));
      if (raw === null) throw Error('Workspace copy unavailable / 无法读取工作区副本');
      localStorage.setItem(key(id), JSON.stringify({...JSON.parse(raw), [name]: String(value)}));
    }
  } : {
    getItem: name => localStorage.getItem('layvello.v1.'+name),
    setItem: (name, value) => localStorage.setItem('layvello.v1.'+name, value)
  };
  const storage = {
    getItem: backing.getItem,
    setItem(name, value) {
      backing.setItem(name,value);
      document.dispatchEvent(new CustomEvent('wes-workspace-storage-write',{detail:name}));
    }
  };
  // Changing a workspace hash must reinitialize every controller together.
  addEventListener('hashchange', () => location.reload());
  return {id, key, storage};
})();
