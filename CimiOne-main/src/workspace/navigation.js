const screens=new Set(['home','work','project','task','asset','memory','proactive','agents','search','resources']);
const flags=new Set(['onlyMine','allRequests','showAll','talk','expanded','compare']);
const transient=new Set(['form','focusTalk','picker','quote']);

export function workspaceUrl(route) {
  const params=new URLSearchParams();
  const object=route.screen==='project'?route.p:route.id;
  for (const [key,value] of Object.entries(route)) {
    if (value==null || value==='' || typeof value==='object' || transient.has(key) || key==='screen' || key==='id' || (key==='p' && route.screen==='project')) continue;
    params.set(key,String(value));
  }
  return '#/'+route.screen+(object?'/'+encodeURIComponent(object):'')+(params.size?'?'+params:'');
}

export function currentRoute() {
  const hash=location.hash;
  if (history.state?.workspaceRoute && history.state.hash===hash) return {...history.state.workspaceRoute};
  return routeFromHash(hash);
}

export function routeFromHash(hash) {
  const [path,query='']=hash.replace(/^#\/?/,'').split('?');
  const [screen,encoded]=path.split('/');
  if (!screens.has(screen)) return {screen:'home'};
  const route={screen};
  try {
    if (encoded) route[screen==='project'?'p':'id']=decodeURIComponent(encoded);
    for (const [key,value] of new URLSearchParams(query)) {
      if (!/^[a-zA-Z][a-zA-Z0-9]{0,24}$/.test(key) || ['screen','id','constructor','prototype','toString'].includes(key)) continue;
      route[key]=flags.has(key)?value==='true':key==='limit'?Math.max(1,Number(value)||6):value;
    }
  } catch {return {screen:'home'};}
  return route;
}

export function writeRoute(route,push=false) {
  const hash=workspaceUrl(route),depth=(history.state?.workspaceDepth || 0)+(push?1:0);
  const state={workspaceRoute:route,workspaceDepth:depth,hash};
  if (push) history.pushState(state,'',hash);
  else history.replaceState(state,'',hash);
}

export function readWorkspace(key) {
  try {
    const saved=JSON.parse(localStorage.getItem(key) || 'null');
    return saved?.format===1 && saved.data && typeof saved.data==='object'?saved.data:null;
  } catch {return null;}
}
