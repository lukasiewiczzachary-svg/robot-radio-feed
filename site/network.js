(()=>{'use strict';
const B='/robot-radio-feed', l=document.body.dataset.lang, v=document.body.dataset.view, t=window.RR_LOCALES[l], qs=new URLSearchParams(location.search), show=qs.get('show'), query=(qs.get('q')||'').trim();
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase(l), by=id=>document.getElementById(id), route=(view='')=>B+(l==='es'?'/es':'')+'/'+(view?view+'/':''), load=async path=>{const r=await fetch(B+'/'+path);if(!r.ok)throw new Error('HTTP '+r.status);return r};
let catalogRequest;
function loadCatalog(){
 return catalogRequest??=Promise.all([
   load('site/catalog.json').then(r=>r.json()),
   load('site/catalog-delta.json').then(r=>r.json()).catch(()=>[])
 ]).then(([base,delta])=>{
   const rows=Array.isArray(delta)?delta:[];
   const key=a=>[a.show,a.lang,a.key].join('/');
   const pending=rows.filter(a=>a&&a.show&&a.lang&&a.key);
   const ids=new Set(pending.map(key));
   return [...pending,...base.filter(a=>!ids.has(key(a)))];
 });
}
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x}, link=(href,text,cls)=>Object.assign(el('a',text,cls),{href}), msg=(id,key)=>by(id)?.replaceChildren(el('p',t[key],'muted')), article=a=>B+'/articles/'+a.show+'/'+l+'/'+a.key+'/', find=(hay)=>!query||norm(hay).includes(norm(query));
try{const p=localStorage.getItem('rr.interface.locale');if(v==='home'&&l==='en'&&p==='es'&&!qs.has('lang')){location.replace(B+'/es/'+location.search+location.hash);return;}if(v==='home'&&l==='es')localStorage.setItem('rr.interface.locale','es')}catch{}
document.querySelectorAll('[data-locale-choice]').forEach(a=>{if(v!=='article'&&location.search){const dest=new URL(a.href);for(const k of ['show','q','sort','period','topic','date'])if(qs.has(k))dest.searchParams.set(k,qs.get(k));a.href=dest.href}if(location.hash==='#all-stories'&&(v==='home'||v==='news')){const u=new URL(a.href);u.hash=location.hash;a.href=u.href}if(v==='home'&&a.dataset.localeChoice==='en'){const u=new URL(a.href);u.searchParams.set('lang','en');a.href=u.href}a.addEventListener('click',()=>{if(v==='home'||v==='news'){const dest=new URL(a.href), current=new URL(location.href);for(const k of ['sort','period','topic','date']){if(current.searchParams.has(k))dest.searchParams.set(k,current.searchParams.get(k));else dest.searchParams.delete(k)}a.href=dest.href}try{localStorage.setItem('rr.interface.locale',a.dataset.localeChoice)}catch{}})});
const modes=['front','trending','hot','new','top'], periods=['all','week','month','year'], day=864e5;
const pick=(value,allowed,fallback)=>allowed.includes(value)?value:fallback;
const slugTopics=['all',...Object.keys(window.RR_TOPICS)];
const facet=(language,mode,period,topic)=>B+(language==='es'?'/es':'')+'/news/by/'+mode+'/'+period+'/'+topic+'/';
const pathState=/\/news\/by\/([^/]+)\/([^/]+)\/([^/]+)\/?$/.exec(location.pathname);
const selectedMode=pick(pathState?.[1]||qs.get('sort'),modes,'front');
const topWindow=pick(pathState?.[2]||qs.get('period'),periods,'all');
const selectedTopic=pick(pathState?.[3]||qs.get('topic'),slugTopics,'all');
if(!pathState&&['home','news'].includes(v)&&['sort','period','topic','date'].some(k=>qs.has(k))){
 location.replace(facet(l,selectedMode,topWindow,selectedTopic));return;
}
const activityKey='rr.reading.local.v1', storyID=a=>[a.show,a.lang,a.key].join('/');
function activity(){try{const data=JSON.parse(localStorage.getItem(activityKey)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}}
if(v==='article'&&!document.querySelector('meta[name=robots]')){
 try{const key=location.pathname.slice((B+'/articles/').length).replace(/\/$/,''), now=Date.now(), state=activity();
 if(/^[\w-]+\/(?:es|en)\/[\w-]+$/.test(key)){const prev=Array.isArray(state[key])?state[key]:[];
 if(!prev.some(n=>typeof n==='number'&&now-n<60e3&&now>=n)){
  state[key]=[now,...prev.filter(n=>typeof n==='number'&&now-n<=365*day&&now>=n)].slice(0,60);
  const all=Object.entries(state).filter(([,a])=>Array.isArray(a)).sort((a,b)=>(b[1][0]||0)-(a[1][0]||0)).slice(0,500);
  localStorage.setItem(activityKey,JSON.stringify(Object.fromEntries(all)));
 }}
 }catch{}
}
const revision=a=>Date.parse((a.published||'')+'T00:00:00Z')||0;
const original=a=>Date.parse((a.original||'')+'T00:00:00Z')||0;
function periodStart(n,period){
 const d=new Date(n), y=d.getUTCFullYear(), m=d.getUTCMonth(), dayOfMonth=d.getUTCDate();
 if(period==='year')return Date.UTC(y,0,1);
 if(period==='month')return Date.UTC(y,m,1);
 if(period==='week')return Date.UTC(y,m,dayOfMonth-(d.getUTCDay()+6)%7);
 return -Infinity;
}
function discovery(rows){
 const mode=selectedMode, period=topWindow, topic=selectedTopic;
 const topics=by('story-topic'), select=by('top-window'), note=by('discovery-note'), out=by('archive-results');
 if(!out)return;
 const topical={deployments:/\b(?:deployment|deploy(?:ed|s|ing)?|rollout|pilot|dispatch|despliegue|implementaci[oó]n)\b/i,fundraising:/\b(?:fundrais\w*|funding|capital raise|series [a-g]|financiaci[oó]n|levantamiento de capital)\b/i};
 const relevant=a=>topic==='all'||window.RR_TOPICS[topic][2].split(' ').includes(a.show)||topical[topic]?.test(a.title+' '+a.description);
 const now=Date.now(), history=activity(), start=periodStart(now,period);
 document.body.dataset.newsOrder=mode==='front' && pathState ? 'filtered' : mode;
 const eligible=rows.filter(a=>relevant(a)&&original(a)>=start&&original(a)<=now);
 const score=a=>{
  const opens=(Array.isArray(history[storyID(a)])?history[storyID(a)]:[]).filter(n=>typeof n==='number'&&n<=now&&n>=start);
  const age=Math.max(0,(now-revision(a))/day);
  if(mode==='top')return opens.length;
  if(mode==='hot')return opens.reduce((n,x)=>n+1/(1+(now-x)/day),0)/(1+age*.1);
  if(mode==='trending'){
   const last=opens.filter(n=>now-n<=2*day).length, previous=opens.filter(n=>now-n>2*day&&now-n<=8*day).length;
   return last?Math.max(.01,last-previous/3)/(1+age*.18):0;
  }return 0;
 };
 const dateForOrder=mode==='new'?revision:original;
 const sorted=eligible.map((a,i)=>({a,i,score:score(a)})).sort((a,b)=>b.score-a.score||dateForOrder(b.a)-dateForOrder(a.a)||a.i-b.i);
 if(note){note.hidden=mode==='front';note.textContent=mode==='front'?'':t[(mode==='top'?'best':mode)+'_note'];if(mode!=='front'&&mode!=='new'&&!sorted.some(x=>x.score>0))note.append(' '+t.no_activity)}
 for(const tab of document.querySelectorAll('[data-sort-mode]')){
  const s=tab.dataset.sortMode;
  if(s===mode)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current');
  if(s==='front'&&!pathState)tab.href=route(v==='home'?'':'news');else tab.href=facet(l,s,period,topic);
 }
 const hop=(m,p,k)=>location.assign(facet(l,m,p,k));
 if(select){select.value=period;select.addEventListener('change',()=>hop(mode,select.value,topic));}
 if(topics){topics.value=topic;topics.addEventListener('change',()=>hop(mode,period,topics.value));}
 out.replaceChildren(...(sorted.length?(v==='home'&&mode==='front'?sorted.slice(0,10):sorted).map(({a})=>makeStory(a,'archive-story')):[el('p',t.no_period,'muted')]));
}

const menu=document.querySelector('.lang-menu');document.addEventListener('click',e=>{if(menu?.open&&!menu.contains(e.target))menu.open=false});menu?.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}});
if(by('q'))by('q').value=query;
function player(section){const audio=section.querySelector('audio');if(!audio||section.dataset.enhanced)return;section.dataset.enhanced='true';const btn=el('button','▶ '+t.play,'btn primary'), seek=el('input'), timer=el('span','0:00','rr-time');seek.type='range';seek.min=0;seek.max=1;seek.step=.25;seek.value=0;seek.disabled=true;seek.setAttribute('aria-label',t.seek);btn.type='button';
const stamp=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
const reset=()=>{btn.textContent=(audio.paused?'▶ '+t.play:'❚❚ '+t.pause);btn.setAttribute('aria-label',audio.paused?t.play:t.pause);if(Number.isFinite(audio.duration)&&audio.duration>0){seek.disabled=false;seek.max=audio.duration;seek.value=audio.currentTime;timer.textContent=stamp(audio.currentTime)+' / '+stamp(audio.duration)}};
['play','pause','loadedmetadata','timeupdate','ended'].forEach(x=>audio.addEventListener(x,reset));btn.addEventListener('click',()=>audio.paused?audio.play().catch(()=>{audio.controls=true;audio.hidden=false}):audio.pause());seek.addEventListener('input',()=>audio.currentTime=Number(seek.value));audio.controls=false;audio.hidden=true;const line=el('div',null,'rr-player-ui');line.append(btn,seek,timer);section.prepend(line);
}
document.querySelectorAll('[data-player]').forEach(player);

// Only published, provider-specific destinations, keyed by canonical show edition and RSS GUID.
const rrProviderLocales={en:'en-us',es:'es', 'en-us':'en-us', 'es-es':'es-es','es-mx':'es-mx','en-au':'en-au','en-gb':'en-gb','en-ie':'en-ie','en-za':'en-za','de-de':'de-de','fr-ca':'fr-ca','fr-fr':'fr-fr','it-it':'it-it','pt-br':'pt-br','pt-pt':'pt-pt'};
const rrProviderNames={spotify:'Spotify',pocketcasts:'Pocket Casts',amazon:'Amazon Music',apple:'Apple Podcasts'};
const rrProviderMarks={spotify:'spotify.png',pocketcasts:'pocketcasts.png',amazon:'amazon.png'};
const rrDiscoveryStyle=el('link');rrDiscoveryStyle.rel='stylesheet';rrDiscoveryStyle.href=B+'/site/story-discovery-ui.css?v=1';document.head.append(rrDiscoveryStyle);
const rrUuid='[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}',rrSlug='[a-z0-9]+(?:-[a-z0-9]+)*';
const rrSpotify='/[A-Za-z0-9]{22}',rrPocket='/podcast/'+rrSlug+'/'+rrUuid;
const rrProviders={
 spotify:{host:'open.spotify.com',show:'/show'+rrSpotify,episode:'/episode'+rrSpotify},
 pocketcasts:{host:'pocketcasts.com',show:rrPocket,episode:rrPocket+'/'+rrSlug+'/'+rrUuid},
 amazon:{host:'music.amazon.com',show:'/podcasts/'+rrUuid+'(?:/'+rrSlug+')?',episode:'/podcasts/'+rrUuid+'/episodes/'+rrUuid+'(?:/'+rrSlug+')?'},
 apple:{host:'podcasts.apple.com',show:'/[a-z]{2}/podcast/'+rrSlug+'/id[0-9]+',episode:'/[a-z]{2}/podcast/'+rrSlug+'/id[0-9]+'}};
let rrProviderCache;
const rrProviderData=()=>rrProviderCache??=(load('site/provider-links.json').then(r=>r.json()).then(x=>x?.version===1&&x.shows&&typeof x.shows==='object'?x.shows:{}).catch(()=>({})));
function rrProviderURL(provider,raw,kind,parent){
 try{
  if(!Object.hasOwn(rrProviders,provider)||typeof raw!=='string')return null;
  const rule=rrProviders[provider],u=new URL(raw);
  if(u.protocol!=='https:'||u.hostname!==rule.host||u.port||u.username||u.password||u.hash||!new RegExp('^'+rule[kind]+'/?$').test(u.pathname))return null;
  if(provider==='apple'&&kind==='episode'){if(!/^\?i=[0-9]+$/.test(u.search))return null;}else if(u.search)return null;
  if(kind==='episode'&&['pocketcasts','amazon','apple'].includes(provider)){
   const show=rrProviderURL(provider,parent,'show');if(!show)return null;
   const p=new URL(show).pathname.replace(/\/$/,'');
   if(provider==='pocketcasts'&&!u.pathname.startsWith(p+'/'))return null;
   if(provider==='amazon'&&u.pathname.split('/')[2]!==p.split('/')[2])return null;
   if(provider==='apple'&&u.pathname.replace(/\/$/,'')!==p)return null;
  }
  return u.href;
 }catch{return null;}
}
function rrProviderButtons(reg,container,showID,locale,guid,title){
 if(!container||container.querySelector('.rr-provider-links')||!reg||!Object.hasOwn(reg,showID))return;
 const show=reg[showID]?.[rrProviderLocales[locale]];if(!show)return;
 const item=guid?(Object.hasOwn(show.episodes||{},guid)?show.episodes[guid]:null):show;
 if(!item||typeof title!=='string'||typeof item.title!=='string'||item.title.normalize('NFC')!==title.trim().normalize('NFC'))return;
 const itemLinks=item.links??(guid&&typeof item.spotify==='string'?{spotify:item.spotify}:null);
 if(!itemLinks||typeof itemLinks!=='object'||Array.isArray(itemLinks))return;
 const group=el('span',null,'controls rr-provider-links');
 for(const [provider,url] of Object.entries(itemLinks)){
  const href=rrProviderURL(provider,url,guid?'episode':'show',show.links?.[provider]);if(!href)continue;
  const a=link(href,rrProviderNames[provider],'btn rr-provider-link');
  a.setAttribute('aria-label',(locale.startsWith('es')?'Abrir en ':'Open on ')+rrProviderNames[provider]+': '+title);
  a.title=a.getAttribute('aria-label');
  const mark=rrProviderMarks[provider];
  if(mark){const img=el('img');img.src=B+'/site/provider-brand/'+mark;img.alt='';img.width=22;img.height=22;img.decoding='async';a.classList.add('rr-provider-mark');a.replaceChildren(img);}
  group.append(a);
 }
 if(group.childElementCount)container.append(group);
}
function rrAudioURL(s){try{const u=new URL(s,location.href);if(u.origin!=='https://raw.githubusercontent.com'||u.username||u.password||u.port||u.search||u.hash)return null;const base='/lukasiewiczzachary-svg/robot-radio-feed/main/';if(!u.pathname.startsWith(base))return null;const path=u.pathname.slice(base.length);if(/^audio\/[a-z0-9-]+\.mp3$/.test(path))return u;const m=path.match(new RegExp('^(?:audio|audio-batches)/(\\d{4}-\\d{2}-\\d{2})/'+rrUuid+'\\.mp3$'));if(!m)return null;const d=new Date(m[1]+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===m[1]?u:null}catch{return null}}
function rrArticleProvider(){
 if(v!=='article')return;
 const m=location.pathname.match(new RegExp('^'+B+'/articles/('+rrSlug+')/([a-z]+(?:-[a-z0-9]+)*)/'+rrSlug+'/?$'));
 const box=document.querySelector('#listen[data-player]');
 if(!m||!box)return;
 const [,showID,locale]=m, controls=box.querySelector('.controls')||box;
 const crumb=Array.from(document.querySelectorAll('a[data-show-label]')).find(a=>a.dataset.showLabel===showID&&a.closest('nav'));
 const showTitle=crumb?.textContent?.trim();
 const spanish=locale.split('-')[0]==='es';
 const showPath=B+(spanish?'/es':'')+'/shows/';
 if(crumb&&showTitle&&!controls.querySelector('.rr-episode-show-link')){
  try{
   const dest=new URL(crumb.href,location.href);
   const exact=dest.origin===location.origin&&dest.pathname===showPath&&dest.searchParams.get('show')===showID;
   if(exact){
    const a=link(dest.href,(spanish?'Ver programa: ':'View show: ')+showTitle,'rr-episode-show-link');
    controls.append(document.createTextNode(' '),a);
   }
  }catch{}
 }
 const audio=box.querySelector('audio'), title=document.querySelector('article h1')?.textContent;
 let guid;
 if(audio&&title)try{
  const u=rrAudioURL(audio.src);
  const g=u?.pathname.match(new RegExp('/('+rrUuid+')\\.mp3$'));
  if(g)guid=g[1];
 }catch{}
 rrProviderData().then(reg=>{
  if(guid)rrProviderButtons(reg,controls,showID,locale,guid,title);
  const entry=reg[showID]?.[rrProviderLocales[locale]];
  const verifiedTitle=entry?.title;
  if(!verifiedTitle||box.querySelector('.rr-article-show-apps'))return;
  const apps=el('div',null,'controls rr-article-show-apps');
  const label=el('span',spanish?'Programa en aplicaciones: ':'Show in podcast apps: ');
  apps.append(label);
  rrProviderButtons(reg,apps,showID,locale,null,verifiedTitle);
  if(apps.querySelector('.rr-provider-links'))box.append(apps);
 });
}
rrArticleProvider();

const feedOf=(id)=>'shows/'+id+(l==='es'?'/es':'')+'/feed.xml';
const safeAudio=s=>!!rrAudioURL(s);
function rrShowEpisodeCopy(box,row,val,story){
 const original=val(row,'description').trim(), normal=original.replace(/\s+/g,' '), summary=String(story?.description||'').trim();
 const brief=rrCompleteIntro(summary||original,280);
 if(brief)box.append(el('p',brief,'muted show-episode-summary'));
 if(story)box.append(link(article(story),l==='es'?'Leer el artículo completo':'Read the full article','show-episode-article'));
 if(normal&&normal!==brief){
  const details=el('details',null,'show-episode-notes');details.append(el('summary',l==='es'?'Notas completas del episodio':'Full episode notes'));
  for(const para of original.split(/\r?\n\s*\r?\n/).map(x=>x.trim()).filter(Boolean))details.append(el('p',para));
  box.append(details);
 }
}
async function showDetail(id){const out=by('show-results');if(by('directory-tools'))by('directory-tools').hidden=true;try{const xml=new DOMParser().parseFromString(await(await load(feedOf(id))).text(),'application/xml');const channel=xml.querySelector('channel');if(!channel||xml.querySelector('parsererror'))throw Error('rss');const val=(x,n)=>x.querySelector(n)?.textContent||'', title=val(channel,'title'), pane=el('section',null,'show-detail');const heading=el('h2',title);const back=link(route(v==='listen'?'listen':'shows'),t.back_shows,'back-link');pane.append(back);const cover=val(channel,'image > url');if(cover&&new URL(cover,location.href).origin===location.origin&&new URL(cover,location.href).pathname.startsWith(B+'/shows/')){const img=el('img');img.src=cover;img.alt='';img.width=96;img.height=96;img.addEventListener('error',()=>img.remove());pane.append(img)}pane.append(heading,el('p',val(channel,'description')),link(B+'/'+feedOf(id),t.feed,'btn'),el('h3',t.episodes));const rrShowLinks=el('div',null,'controls');pane.insertBefore(rrShowLinks,pane.lastElementChild);const rrLocale=val(channel,'language').trim().toLowerCase(),rrLinks=await rrProviderData();rrProviderButtons(rrLinks,rrShowLinks,id,rrLocale,null,title);if(!rrShowLinks.childElementCount)rrShowLinks.remove();const storiesByAudio=new Map();try{for(const story of await loadCatalog()){if(story.lang!==l||story.show!==id||!story.audio?.url||!safeAudio(story.audio.url))continue;const url=new URL(story.audio.url,location.href).href;storiesByAudio.set(url,storiesByAudio.has(url)?null:story)}}catch{}const items=[...channel.querySelectorAll('item')];if(!items.length)pane.append(el('p',t.notlive,'muted'));
for(const row of items){const box=el('article',null,'show-episode');const label=val(row,'title');box.append(el('h3',label));const src=row.querySelector('enclosure')?.getAttribute('url');const story=src&&safeAudio(src)?storiesByAudio.get(new URL(src,location.href).href):null;rrShowEpisodeCopy(box,row,val,story);if(src&&safeAudio(src)){const play=el('section',null,'rr-player');const a=el('audio');a.src=src;a.controls=true;a.preload='none';a.setAttribute('aria-label',t.listen+': '+label);play.append(a,link(src,t.open_audio));box.append(play);player(play);const rrGuid=val(row,'guid').trim();if(rrGuid)rrProviderButtons(rrLinks,play,id,rrLocale,rrGuid,label)}pane.append(box)}out.replaceChildren(pane);
}catch{out.replaceChildren(el('p',t.unavailable),link(route('shows'),t.overview,'btn'))}}
async function shows(){const index=await(await load('site/show-locales.json')).json();const rows=index[l]||{};const preferred=['robot-foundation-models','humanoid-dispatch','the-robot-cell','autonomous-delivery-vans','robotics-capital'];if(by('topic-links'))by('topic-links').replaceChildren(...preferred.filter(k=>rows[k]).map(k=>link(route('shows')+'?show='+k,rows[k].title,'chip')));for(const x of document.querySelectorAll('[data-show-label]'))if(rows[x.dataset.showLabel])x.textContent=rows[x.dataset.showLabel].title;
if(!by('show-results'))return;if(show&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(show))return showDetail(show);
const input=by('filter-shows'), count=by('directory-count'), out=by('show-results');
 let directoryProviders={};
 function render(){const filter=input?.value.trim()||query;const entries=Object.entries(rows).filter(([id,r])=>!filter||norm(r.title+' '+r.description).includes(norm(filter))).sort((a,b)=>a[1].title.localeCompare(b[1].title,l));
 if(count)count.textContent=entries.length+' '+t.results;
 const cards=entries.map(([id,r])=>{const card=el('article',null,'directory-card');const h=el('h3');h.append(link(route(v==='listen'?'listen':'shows')+'?show='+id,r.title));const rss=link(B+'/'+feedOf(id),t.rss_short,'directory-rss');rss.setAttribute('aria-label',t.feed+': '+r.title);card.append(h,el('p',r.description,'muted'),rss);rrProviderButtons(directoryProviders,card,id,l,null,r.title);return card;});
 out.replaceChildren(...(cards.length?cards:[el('p',t.empty,'muted')]));}
 input?.addEventListener('input',render);render();
 void rrProviderData().then(links=>{if(Object.keys(links).length){directoryProviders=links;render();}});
 const shelf=by('locale-feature');
if(shelf)void loadCatalog().then(catalog=>{
 const chosen=Array.from(new Map(catalog.filter(a=>a.lang===l&&a.audio).map(a=>[a.show,a]).reverse()).values()).reverse().slice(0,3);
 if(chosen.length){const list=el('ul');for(const a of chosen){const li=el('li');li.append(el('small',rows[a.show]?.title||a.show_name),link(article(a)+'#listen',a.title));list.append(li)}shelf.replaceChildren(el('h2',t.featured_audio),list);shelf.hidden=false}
}).catch(()=>{});
}
const storyPhotos={
 "robbyant-robot-map-memory-2026-11-27":{"show":"robot-foundation-models","file":"mapping-robot","en":"A lidar-equipped mobile research robot. File photo, not Robbyant’s hardware.","es":"Robot móvil de investigación equipado con lidar. Foto de archivo, no del equipo de Robbyant.","credit":"S. Winkvist","page":"https://commons.wikimedia.org/wiki/File:LIDAR_equipped_mobile_robot.jpg","license":null,"licenseName":null,"height":1005,"width":1280},
 "volvo-hexagon-ghent-2026-11-26":{"show":"humanoid-dispatch","file":"humanoid-research","en":"Researchers with the R1 humanoid in Genoa. File photo, not Volvo’s trial.","es":"Investigadores con el humanoide R1 en Génova. Foto de archivo, no de la prueba de Volvo.","credit":"European Commission / © European Union, 2026","page":"https://commons.wikimedia.org/wiki/File:P058324-237007.jpg","license":"https://creativecommons.org/licenses/by/4.0/","licenseName":"CC BY 4.0","height":853,"width":1280},
 "embo-seed-2026-11-23":{"show":"robotics-capital","file":"robot-demonstration","en":"A researcher demonstrates an object handoff to a Baxter robot. File photo, not Embo’s lab.","es":"Una investigadora demuestra cómo entregar un objeto a un robot Baxter. Foto de archivo, no del laboratorio de Embo.","credit":"QuarkyTale","page":"https://commons.wikimedia.org/wiki/File:Hold_my_cup%2C_Baxter%21.jpg","license":"https://creativecommons.org/licenses/by-sa/4.0/","licenseName":"CC BY-SA 4.0","height":718,"width":1280},
 "motional-robotaxi-review-scope-2026-11-19":{"show":"the-safety-case","file":"ioniq-robotaxi","en":"A Hyundai Ioniq 5 robotaxi at IAA 2021. File photo, not a vehicle in the safety reviews.","es":"Robotaxi Hyundai Ioniq 5 en IAA 2021. Foto de archivo, no de los vehículos evaluados.","credit":"Alexander Migl","page":"https://commons.wikimedia.org/wiki/File:Hyundai_Ioniq_5_Robotaxi_IAA_2021_1X7A0002.jpg","license":"https://creativecommons.org/licenses/by-sa/4.0/","licenseName":"CC BY-SA 4.0","height":854,"width":1280},
 "fort-listing-disclosure-2026-11-16":{"show":"robotics-capital","file":"industrial-stop","en":"An emergency stop on a factory control panel. File photo, not a FORT product.","es":"Parada de emergencia en un panel industrial. Foto de archivo, no de un producto de FORT.","credit":"Shixart1985 / Nenad Stojković","page":"https://commons.wikimedia.org/wiki/File:Emergency_stop_button_on_a_control_panel_in_a_factory.jpg","license":"https://creativecommons.org/licenses/by/2.0/","licenseName":"CC BY 2.0","height":851,"width":1280},

 'ohio-hb1034-introduced-2026-10-28':{file:'waymo',en:'A Waymo vehicle in San Francisco, 2023. File photo.',es:'Vehículo de Waymo en San Francisco, 2023. Foto de archivo.',credit:'Dllu',page:'https://commons.wikimedia.org/wiki/File:Waymo_Jaguar_I-Pace_in_San_Francisco_2023_dllu.jpg',license:'https://creativecommons.org/licenses/by/4.0/',licenseName:'CC BY 4.0'},
 'westinghouse-docking-1970-12-29':{file:'noaa',en:'NOAA’s Deep Discoverer, 2026. A modern ROV, not the 1970 prototype.',es:'Deep Discoverer de la NOAA, 2026. Vehículo actual, no el diseño de 1970.',credit:'NOAA Ocean Exploration',page:'https://oceanexplorer.noaa.gov/multimedia/deep-discoverer-at-work/'},
 'turner-baggage-routing-1970-07-14':{file:'baggage',en:'Baggage claim at Zurich Airport, 2023. File photo.',es:'Recogida de equipaje en Zúrich, 2023. Foto de archivo.',credit:'Asurnipal',page:'https://commons.wikimedia.org/wiki/File:Zuerich_airport-Baggage_handling_system-02ASD.jpg',license:'https://creativecommons.org/licenses/by-sa/4.0/',licenseName:'CC BY-SA 4.0'}
};
function deskArt(a,cls){if(!['lead-story','secondary-story','archive-story'].includes(cls))return null;const r=storyPhotos[a.key];if(!r){
 const cover=link(article(a),null,'photo-link');cover.setAttribute('aria-label',t.read+': '+a.title);
 const figure=el('figure',null,'editorial-photo episode-thumbnail'), img=el('img');img.src=article(a)+'cover.svg';img.alt='';img.width=1040;img.height=585;img.loading=cls==='lead-story'?'eager':'lazy';img.decoding='async';cover.append(img);figure.append(cover);img.addEventListener('error',()=>figure.remove());return figure;
 }
 const figure=el('figure',null,'editorial-photo');figure.dataset.photo=r.file;
 const img=el('img');img.src=B+'/site/photo-'+r.file+'.jpg';img.alt=r[l];img.width=r.width||1180;img.height=r.height||664;img.decoding='async';img.loading=cls==='lead-story'?'eager':'lazy';if(cls==='lead-story')img.fetchPriority='high';
 const cap=el('figcaption');cap.append(document.createTextNode(r[l]+' '),link(r.page,r.credit));
 if(r.license)cap.append(document.createTextNode(' · '),link(r.license,r.licenseName),document.createTextNode(l==='es'?' · recorte':' · cropped'));
 const creditDisclosure=el('details',null,'photo-credit-disclosure');
 const archival=/\bfile photo\b|,\s*not\b/i.test(r.en||'')||/\bfoto de archivo\b|,\s*no\b/i.test(r.es||'');
 const creditLabel=l==='es'?'Créditos de la foto':'Photo credits';
 const fileLabel=l==='es'?'Foto de archivo':'File photo';
 const creditToggle=el('summary',archival?fileLabel+' · '+creditLabel:creditLabel);
 const attribution=el('div');attribution.append(...Array.from(cap.childNodes));
 creditDisclosure.append(creditToggle,attribution);cap.append(creditDisclosure);
 const cover=link(article(a),null,'photo-link');cover.setAttribute('aria-label',t.read+': '+a.title);cover.append(img);figure.append(cover,cap);img.addEventListener('error',()=>figure.remove());return figure;}

const rrTopicDetails=[
 ['robot demonstrations','demostraciones robóticas',/(?:\bdemonstrations?\b|\bdemostraci[oó]n(?:es)?\b)/i],
 ['imitation learning','aprendizaje por imitación',/(?:\bimitation learning\b|\baprendizaje por imitaci[oó]n\b)/i],
 ['robot grippers','pinzas robóticas',/(?:\bgrippers?\b|\bpinzas?\b)/i],
 ['lidar','lidar',/\blidar\b/i],
 ['robotaxis','robotaxis',/\brobotaxis?\b/i],
 ['simulation','simulación',/(?:\bsimulations?\b|\bsimulaci[oó]n\b)/i],
 ['human–robot collaboration','colaboración humano-robot',/(?:human[-– ]robot (?:collaboration|interaction)|colaboraci[oó]n humano[- ]robot)/i],
 ['force feedback','retroalimentación de fuerza',/(?:\bforce feedback\b|retroalimentaci[oó]n de fuerza)/i],
 ['warehouse automation','automatización de almacenes',/(?:warehouse automation|automatizaci[oó]n de almacenes)/i],
 ['field testing','pruebas de campo',/(?:\bfield test(?:s|ing)?\b|\bpruebas? de campo\b)/i]
];
function rrTopicChips(row,withLabel=false){
 if(!row||!window.RR_TOPICS)return null;
 const isES=row.lang==='es', topics=[];
 const groups=Object.entries(window.RR_TOPICS).filter(([,x])=>x[2].split(' ').includes(row.show));
 for(const [slug,entry] of groups.slice(0,2))topics.push([entry[isES?1:0],facet(row.lang,'front','all',slug)]);
 const line=(row.title||'')+' '+(row.description||'');
 // Query equals the precise matched phrase so the result set can include this story.
 for(const [en,es,re] of rrTopicDetails){
  const m=line.match(re);if(!m)continue;
  const words=m[0], u=new URL(route('search'),location.origin);u.searchParams.set('q',words);
  topics.push([isES?es:en,u.pathname+u.search]);
  if(topics.length>=4)break;
 }
 if(!topics.length)return null;
 const block=el('nav',null,'rr-story-topics');block.setAttribute('aria-label',isES?'Temas de esta noticia':'Story topics');
 if(withLabel)block.append(el('span',isES?'Temas':'Topics','rr-topic-label'));
 const list=el('ul',null,'rr-topic-chips');
 for(const [label,url] of topics){const li=el('li');li.append(link(url,label,'rr-topic-chip'));list.append(li);}
 block.append(list);return block;
}
function rrCompleteIntro(text,limit=245){
 const lines=String(text||'').trim().replace(/\s+/g,' ');
 if(lines.length<=limit)return lines;
 const m=[...lines.slice(0,limit).matchAll(/[.!?](?=\s|$)/g)].filter(x=>x.index>=45);
 if(m.length)return lines.slice(0,m.at(-1).index+1);
 const blank=lines.lastIndexOf(' ',limit-1);return blank>0?lines.slice(0,blank)+'…':lines.slice(0,limit-1)+'…';
}
async function rrArticleTopics(){
 if(v!=='article'||document.querySelector('meta[name=robots]'))return;
 const header=document.querySelector('.article-hero');if(!header)return;
 const r=await loadCatalog();
 const path=location.pathname.replace(/\/$/,'')+'/';
 const items=r.filter(x=>x.lang===l);
 const current=items.find(x=>article(x)===path);
 const chips=rrTopicChips(current,true);
 if(chips)header.querySelector('.lede')?.after(chips);
 const list=document.querySelector('.article-aside .article-more ul');
 if(!list)return;
 const prior=[...list.querySelectorAll('li > a')];if(!prior.length)return;
 const map=new Map(items.map(x=>[article(x),x]));
 const pairs=prior.map(a=>[a,map.get(new URL(a.href).pathname)]);if(!pairs.every(([,x])=>x?.description))return;
 const more=el('div',null,'rr-related-cards');
 for(const [a,x] of pairs){
  const card=el('article',null,'rr-related-item'), thumb=link(a.href,null,'rr-related-thumb');
  thumb.tabIndex=-1;thumb.setAttribute('aria-hidden','true');
  const img=el('img');img.alt='';img.src=article(x)+'cover.svg';img.width=1040;img.height=585;img.loading='lazy';img.decoding='async';
  img.addEventListener('error',()=>{const fig=deskArt(x,'');const other=fig?.querySelector('img');if(other&&other.src!==img.src)img.src=other.src;else{thumb.remove();card.style.gridTemplateColumns='1fr';}},{once:true});
  thumb.append(img);const copy=el('div'),title=el('h3');title.append(a);copy.append(title,el('p',rrCompleteIntro(x.description),'rr-related-summary'));card.append(thumb,copy);more.append(card);
 }
 list.replaceWith(more);
}
rrArticleTopics().catch(()=>{});

function makeStory(a,cls){const x=el('article',null,cls);const k=el('p',a.show_name,'eyebrow');k.dataset.showLabel=a.show;
const title=el('h3');title.append(link(article(a),a.title));const time=el('time',new Intl.DateTimeFormat(l,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(a.original+'T12:00:00Z')));time.dateTime=a.original;
const meta=el('div',null,'story-meta');meta.append(el('span','Robot Radio','desk-byline'),el('span','·'),time);if(a.audio)meta.append(el('span','·'),link(article(a)+'#listen',t.listen,'listen-link'));
const figure=deskArt(a,cls);if(figure)x.append(figure);x.append(k,title,el('p',a.description,'summary'),meta);if(['lead-story','secondary-story','story-card'].includes(cls)){const chips=rrTopicChips(a);if(chips)x.append(chips);}return x}
async function stories(){if(!by('story-results')&&!by('archive-results'))return;const catalog=await loadCatalog();const picked=catalog.filter(a=>a.lang===l&&find(a.title+' '+a.description+' '+a.paragraphs.join(' ')));
if(pathState){discovery(picked);return;}
if(!picked.length){by('all-stories')?.setAttribute('hidden','');return msg('story-results','empty');}
if(v==='home'||v==='news'){
 const photos=picked.filter(x=>storyPhotos[x.key]).slice(0,3);const front=[...photos,...picked.filter(x=>!photos.includes(x))].slice(0,3);
 const remaining=picked.filter(x=>!front.includes(x));const rail=el('aside',null,'desk-rail headline-list');
 rail.append(el('h2',t.rail_v8));for(const a of remaining.slice(0,6))rail.append(makeStory(a,'headline'));
 const lead=el('div',null,'front-stack');lead.append(makeStory(front[0],'lead-story'));
 const second=el('div',null,'front-secondaries');for(const a of front.slice(1))second.append(makeStory(a,'secondary-story'));
 const grid=by('story-results');
 if(!remaining.length){
  const lists=(await(await load('site/show-locales.json')).json())[l]||{};
  for(const key of ['robot-foundation-models','orbit-workshop','robotics-capital','the-robot-cell','warehouse-on-wheels']){
   const info=lists[key];if(!info)continue;
   const row=el('article',null,'headline suggested-show'), title=el('h3');
   title.append(link(route('shows')+'?show='+key,info.title));row.append(title,el('small',t.shows,'story-meta'));rail.append(row);
  }
 }
 if(front.length===1){grid.classList.add('sparse-edition');grid.replaceChildren(lead,rail);}else grid.replaceChildren(lead,second,rail);
 discovery(picked);
}else by('story-results').replaceChildren(...picked.map(a=>makeStory(a,'story-card')));}

async function listenEdition(){
 const out=by('listen-results'),select=by('listen-show'),more=by('listen-more');if(!out||!select)return;
 const data=(await(await load('site/listen-index.json')).json()).filter(x=>x.lang===l&&safeAudio(x.audio));const rrLinks=await rrProviderData();
 const menu=Array.from(new Map(data.map(x=>[x.show,x.show_name]))).sort((a,b)=>a[1].localeCompare(b[1],l));
 for(const [key,value] of menu){const opt=el('option',value);opt.value=key;select.append(opt);}
 const requested=qs.get('show')||'';if(menu.some(x=>x[0]===requested))select.value=requested;
 let limit=18;
 function render(){
  const filtered=data.filter(x=>!select.value||x.show===select.value);
  const rows=filtered.slice(0,limit).map(x=>{
   const box=el('article',null,'listen-entry'), k=el('p',null,'eyebrow'), title=el('h3',x.title);
   const stamp=el('time',new Intl.DateTimeFormat(l,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(x.date)));stamp.dateTime=x.date;
   k.append(link(route('shows')+'?show='+x.show,x.show_name),document.createTextNode(' · '),stamp);
   if(x.duration)k.append(document.createTextNode(' · '+Math.floor(x.duration/60)+':'+String(x.duration%60).padStart(2,'0')));
   const playerBox=el('section',null,'rr-player'),a=el('audio');a.src=x.audio;a.preload='none';a.controls=true;a.setAttribute('aria-label',t.listen+': '+x.title);
   a.addEventListener('play',()=>{for(const other of document.querySelectorAll('.listen-entry audio'))if(other!==a)other.pause()});
   playerBox.append(a,link(x.audio,t.open_audio),document.createTextNode(' · '),link(x.feed,t.feed));box.append(k,title,el('p',x.description,'listen-summary'),playerBox);player(playerBox);if(x.guid)rrProviderButtons(rrLinks,playerBox,x.show,x.lang,x.guid,x.title);
   return box;
  });
  out.replaceChildren(...(rows.length?rows:[el('p',t.no_live,'muted')]));more.hidden=limit>=filtered.length;
 }
 select.addEventListener('change',()=>{limit=18;const u=new URL(location.href);if(select.value)u.searchParams.set('show',select.value);else u.searchParams.delete('show');history.replaceState(null,'',u);render()});
 more.addEventListener('click',()=>{limit+=18;render()});render();
}

const run=async()=>{try{await stories()}catch{msg('story-results','failed')}try{await shows()}catch{msg('show-results','failed')}try{await listenEdition()}catch{msg('listen-results','failed')}};run();
})();
;(()=>{'use strict';
 const base='/robot-radio-feed', panel=document.querySelector('.lang-menu .lang-panel');
 const tab=document.querySelector('nav.tabs'), activeLang=document.documentElement.lang.toLowerCase();
 const historyBase=base+(activeLang==='es'||activeLang.startsWith('es-')?'/es':'')+'/history/';
 const inHistory=document.body.dataset.view==='history';
 if(tab&&!tab.querySelector('[data-rr-history]')){
   const link=document.createElement('a');link.className='tab';link.dataset.rrHistory='';
   link.href=historyBase+(/^(en|es)$/.test(activeLang)?'':'?lang='+encodeURIComponent(activeLang));
   link.textContent=activeLang.startsWith('es')?'Hoy en la historia':'Today in History';tab.append(link);
 }
 const historyRoute=(code)=>{const u=new URL(base+(code==='es'||code.startsWith('es-')?'/es':'')+'/history/',location.origin);for(const name of ['month','day']){const value=new URLSearchParams(location.search).get(name);if(value)u.searchParams.set(name,value)}if(!/^(en|es)$/.test(code))u.searchParams.set('lang',code);return u.href};
 if(!panel)return;
 if(inHistory){const refresh=()=>panel.querySelectorAll('a[hreflang]').forEach(a=>{a.href=historyRoute(a.hreflang)});refresh();document.getElementById('rr-history-picker')?.addEventListener('change',refresh);document.getElementById('rr-history-today')?.addEventListener('click',refresh);}

 const routes=new Set(['news','shows','listen','search','feeds','sitemap']);
 const locale=/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
 const words=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 const parts=location.pathname.startsWith(base+'/')?location.pathname.slice(base.length+1).split('/').filter(Boolean):[];
 const article=parts.length===4&&parts[0]==='articles'&&words.test(parts[1])&&locale.test(parts[2])&&words.test(parts[3]);
 const own=article?parts[2]:document.documentElement.lang.toLowerCase();
 const main=document.body.dataset.view;
 const view=routes.has(main)?main:routes.has(parts[parts.length-1])?parts[parts.length-1]:'';
 fetch(base+'/site/live-locales.json',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(data=>{
  if(!data||!Array.isArray(data.entries))return;
  for(const row of data.entries){
   if(!row||typeof row.code!=='string'||!locale.test(row.code)||row.code===own||typeof row.label!=='string'||row.label.length>100)continue;
   if(panel.querySelector('[hreflang="'+row.code+'"]'))continue;
   const candidate=article?'/articles/'+parts[1]+'/'+row.code+'/'+parts[3]+'/':null;
   let suffix='/'+row.code+'/'+(view?view+'/':'');
   if(candidate&&row.articles&&row.articles[parts[1]+'/'+parts[3]]===candidate)suffix=candidate;
   const a=document.createElement('a');a.lang=row.code;a.hreflang=row.code;a.href=inHistory?historyRoute(row.code):base+suffix;
   a.textContent=(typeof row.flag==='string'&&row.flag.length<=12?row.flag+' ':'')+row.label;
   if(candidate===suffix&&location.hash==='#listen')a.hash='#listen';
   panel.append(a);
  }
 }).catch(()=>{});
})();
