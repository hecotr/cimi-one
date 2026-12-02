export function localFileStore(workspaceKey) {
  let connection;
  async function database() {
    if (!connection) {
      connection=new Promise((resolve,reject)=>{
        const req=indexedDB.open(workspaceKey+'.files',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('files');
        req.onerror=()=>reject(req.error);
        req.onsuccess=()=>{
          const db=req.result;
          db.onversionchange=()=>{db.close();connection=null;};
          resolve(db);
        };
      }).catch(error=>{connection=null;throw error;});
    }
    return connection;
  }
  async function access(mode,operation) {
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('files',mode),request=operation(tx.objectStore('files'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error || new Error('文件存储已中断'));
      tx.onerror=()=>reject(tx.error || request.error);
    });
  }
  return {
    async add(file) {
      const id=crypto.randomUUID();
      const canRead=file.type.startsWith('text/') || /\.(md|txt|json|csv|ya?ml|log|xml)$/i.test(file.name);
      const excerpt=canRead?(await file.slice(0,2400).text()).replaceAll('\u0000','').trim().slice(0,600):'';
      await access('readwrite',s=>s.put(file,id));
      return {kind:'file',id,name:file.name,size:file.size,excerpt};
    },
    get(id) {return access('readonly',s=>s.get(id));},
    remove(id) {return access('readwrite',s=>s.delete(id));}
  };
}
