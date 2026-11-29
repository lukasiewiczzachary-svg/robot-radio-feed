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
