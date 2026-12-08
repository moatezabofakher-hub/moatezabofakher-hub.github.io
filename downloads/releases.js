'use strict';
const TiqanyReleases = (() => {
  const targets = {
    'main-android':'المحاسب الرئيسي — أندرويد',
    'main-win64':'المحاسب الرئيسي — ويندوز 64 بت',
    'employee-android':'موظف البيع — أندرويد',
    'employee-win64':'موظف البيع — ويندوز 64 بت',
    'employee-win32':'موظف البيع — ويندوز 32 بت',
    'guarantee-android':'الضمان — أندرويد',
    'guarantee-win64':'الضمان — ويندوز 64 بت'
  };
  const versionPattern = /^[0-9]+(?:\.[0-9]+){0,3}$/;
  const buildPattern = /^[0-9]+$/;
  const repositoryPattern = /^[a-z0-9][a-z0-9-]*\/[a-z0-9._-]+$/i;
  function tagFor(key, version, build = '') {
    if (!Object.hasOwn(targets,key) || !versionPattern.test(version) || (build && !buildPattern.test(build))) {
      throw new Error('Invalid update target or version');
    }
    return key+'-v'+version+(build ? '-b'+build : '');
  }
  function readManifest(manifest, repository) {
    if (!manifest?.releases || Array.isArray(manifest.releases) || typeof manifest.releases!=='object') throw new Error('Invalid catalog');
    const releases={};
    const base='https://github.com/'+repository+'/releases/download/';
    for(const [key,row] of Object.entries(manifest.releases)) {
      if (!Object.hasOwn(targets,key) || row?.key!==key || typeof row.url!=='string' || !row.url.startsWith(base)) continue;
      const assetPath=row.url.slice(base.length).split('/');
      if(assetPath.length!==2 || !assetPath[0].startsWith(key+'-v') || !/^([0-9]+(?:\.[0-9]+){0,3})(?:-b([0-9]+))?$/.test(assetPath[0].slice((key+'-v').length))) continue;
      let name;
      try { name=decodeURIComponent(assetPath[1]); } catch { continue; }
      const allowed=key.endsWith('-android') ? /\.apk$/i : key==='guarantee-win64' ? /\.(msi|exe)$/i : /\.exe$/i;
      if (name!==row.name || !allowed.test(name) || /[\/\\?#]/.test(name) || !Number.isSafeInteger(row.size) || row.size<1 ||
          typeof row.version!=='string' || !row.version.trim() || !/^[a-f0-9]{64}$/i.test(row.sha256)) continue;
      releases[key]={...row,url:base+assetPath[0]+'/'+encodeURIComponent(name)};
    }
    return releases;
  }
  async function configuration() {
    const r=await fetch('./catalog.json',{cache:'no-cache'});
    if(!r.ok) throw new Error('Catalog unavailable');
    const c=await r.json();
    if(typeof c.repository!=='string' || !repositoryPattern.test(c.repository)) throw new Error('Repository unavailable');
    return c;
  }
  async function getManifest(url,repository) {
    const response=await fetch(url,{cache:'no-cache',referrerPolicy:'no-referrer'});
    if(!response.ok) throw new Error('Catalog unavailable');
    const payload=await response.json();
    return readManifest(payload,repository);
  }
  async function load(onSnapshot) {
    const {repository,branch='main',directory='downloads'}=await configuration();
    if(!/^[a-z0-9_-]+$/i.test(branch) || !/^[a-z0-9_-]+$/i.test(directory)) throw new Error('Invalid catalog location');
    let local;
    try {
      local=await getManifest('./releases.json',repository);
      onSnapshot?.(local);
    } catch {}
    try {
      return await getManifest('https://raw.githubusercontent.com/'+repository+'/'+branch+'/'+directory+'/releases.json',repository);
    } catch(error) {
      if(local) return local;
      throw error;
    }
  }
  return {targets,tagFor,readManifest,configuration,load};
})();
