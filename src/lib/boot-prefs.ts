// Build-time inputs for the tiny inline boot script in BaseLayout. The script
// restores layout preferences before first paint; the real client helpers keep
// their own validation and take over after hydration.

export interface BootManifest {
  /** Sidebar registry ids in their default order (slot = array index). */
  sidebarIds: string[];
  /** Project slug -> stable slot in the server-rendered catalog. */
  projectSlots: Record<string, number>;
  /** For each sort key: slot -> position. */
  projectRanks: Record<'updated' | 'added' | 'stars' | 'name', Record<string, number>>;
  projectSlugs: string[];
  /** Valid "groupId:nodeId" keys for pinned/recent tags. */
  tagKeys: string[];
}

/** Inline, dependency-free script. All storage values are validated. */
export function buildBootScript(manifest: BootManifest): string {
  return `(()=>{try{
const d=document.documentElement,m=${JSON.stringify(manifest).replace(/</g,'\\u003c')};
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const json=k=>{try{return JSON.parse(get(k)||'null')}catch(e){return null}};
const list=k=>{const v=json(k);if(!Array.isArray(v))return [];const out=[];for(const x of v){if(typeof x!=='string')continue;const s=x.trim();if(s&&!out.includes(s))out.push(s)}return out};
const q=new URLSearchParams(location.search);
if([...q.keys()].some(k=>k!=='view'&&k!=='sort'))d.dataset.catalogPending='1';
const one=(v,ok)=>ok.includes(v)?v:null;
const view=one(q.get('view'),['grid','list'])||one(get('sudo98-view'),['grid','list'])||'grid';
const sort=one(q.get('sort'),['updated','added','stars','name'])||one(get('sudo98-sort'),['updated','added','stars','name'])||'updated';
const col=get('sudo98-sidebar-collapsed')==='1'?'1':get('sudo98-sidebar-collapsed')==='0'?'0':'0';
const rawW=get('sudo98-sidebar-width'),n=rawW===null?NaN:Number(rawW),width=Number.isFinite(n)?Math.min(500,Math.max(234,n)):256;
const flag=k=>get(k)==='0'?'0':'1';
const about=get('sudo98-project-about-open')==='0'?'0':'1';
d.dataset.view=view;d.dataset.sort=sort;d.dataset.sidebarCollapsed=col;d.dataset.sidebarWidth=String(width);
d.style.setProperty('--sidebar-width',width+'px');d.dataset.pinnedOpen=flag('sudo98-sidebar-pinned-open');d.dataset.recentsOpen=flag('sudo98-sidebar-recents-open');d.dataset.projectAbout=about;
const storedOrder=list('sudo98-sidebar-order'),known=new Set(m.sidebarIds),order=[];
for(const id of storedOrder)if(known.has(id)&&!order.includes(id))order.push(id);
for(const id of m.sidebarIds)if(!order.includes(id))order.push(id);
m.sidebarIds.forEach((id,i)=>{d.dataset['sbOrder'+i]=String(order.indexOf(id))});
const hidden=list('sudo98-sidebar-hidden');
m.sidebarIds.forEach((id,i)=>{if(hidden.includes(id))d.dataset['sbHidden'+i]='1'});
const projects=new Set(m.projectSlugs),tags=new Set(m.tagKeys);
const validProjects=k=>list(k).filter(s=>projects.has(s));
const recentProjects=k=>list(k).slice(0,5).filter(s=>projects.has(s));
const tagsFrom=(k,recent)=>{const v=json(k);if(!Array.isArray(v))return [];const out=[],seen=new Set();for(const x of v){if(!x||typeof x!=='object'||typeof x.groupId!=='string'||typeof x.nodeId!=='string')continue;const key=x.groupId+':'+x.nodeId;if(seen.has(key)||(recent&&key.startsWith('persian-support:')))continue;seen.add(key);if(recent&&seen.size>5)break;out.push(key)}return out.filter(key=>tags.has(key))};
const pinnedTags=tagsFrom('sudo98-pinned-tags',false),recentTags=tagsFrom('sudo98-recent-tags',true);
const pinnedP=validProjects('sudo98-pinned-projects'),recentP=recentProjects('sudo98-recent-projects').filter(s=>!pinnedP.includes(s));
const pinnedT=pinnedTags,recentT=recentTags.filter(k=>!pinnedT.includes(k));
const pinned=pinnedP.length+pinnedT.length,recents=recentP.length+recentT.length;
d.dataset.pinnedCount=String(pinned);d.dataset.recentsCount=String(recents);
d.style.setProperty('--pinned-rows',String(pinned));d.style.setProperty('--recents-rows',String(recents));
}catch(e){}})();`;
}

/** Static CSS for deterministic first-paint view, sort, sidebar and panel state. */
export function buildBootCss(manifest: BootManifest): string {
  const rules: string[] = [];
  manifest.sidebarIds.forEach((_, slot) => {
    rules.push(
      `html:not([data-sidebar-hydrated])[data-sb-hidden-${slot}] [data-sidebar-slot="${slot}"]{display:none}`,
    );
    manifest.sidebarIds.forEach((__, pos) => {
      rules.push(
        `html:not([data-sidebar-hydrated])[data-sb-order-${slot}="${pos}"] [data-sidebar-slot="${slot}"]{order:${pos}}`,
      );
    });
  });
  for (const sort of ['updated', 'added', 'stars', 'name'] as const) {
    const ranks = manifest.projectRanks[sort];
    for (const [slot, rank] of Object.entries(ranks)) {
      rules.push(`html[data-sort="${sort}"] [data-catalog-slot="${slot}"]{order:${rank}}`);
    }
  }
  return rules.join('\n');
}
