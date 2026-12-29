import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const script=read('site/history.js');
for(const route of ['history/index.html','es/history/index.html'])assert.match(read(route),/src="\/robot-radio-feed\/site\/history\.js\?v=6"/);
const root='https://lukasiewiczzachary-svg.github.io', base='/robot-radio-feed';
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.value='';this.textContent=''}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
}
const cardData=(key,original,opts={})=>({show:'sample-show',key,original,published:original,title:key,lang:'en',source:'https://science.nasa.gov/'+key,description:key,...opts});
const raw='https://raw.githubusercontent.com/lukasiewiczzachary-svg/robot-radio-feed/main/audio/';
const makeAudio=(guid)=>({id:guid,url:raw+guid+'.mp3'});
const catalog=[
 cardData('nov-history','1987-11-30',{source:'https://ntrs.nasa.gov/citations/123'}),
 cardData('nov-new','2023-11-30',{source:'https://www.mdpi.com/123'}),
 cardData('dec1-legacy','1970-12-01',{source:'https://image-ppubs.uspto.gov/123',audio:makeAudio('legacy')}),
 cardData('dec1-modern','2025-12-01',{source:'https://www.frontiersin.org/articles/123'}),
 cardData('dec2-new-audio','2024-12-02',{audio:makeAudio('dec2-new')}),
 cardData('dec3-new-audio','2024-12-03',{audio:makeAudio('dec3-new')}),
 cardData('dec3-held','2024-12-03',{audio:makeAudio('held')}),
 cardData('dec3-foreign','2024-12-03',{source:'https://example.test/source',lang:'es'}),
 cardData('current-year','2026-12-03'),
 cardData('future-year','2027-12-03'),
 cardData('bad-published','2025-12-03',{published:'2025-72-33'}),
 ...['javascript:alert(1)','data:text/plain,wrong','http://example.test/','https://name@elsewhere.test/','https://example.test:123/','https://example.test/?redirect=https://other.test/','/relative'].map((source,n)=>cardData('invalid-'+n,'2025-12-03',{source})),
];
const index=['legacy','dec2-new','dec3-new'].map(guid=>({show:'sample-show',lang:'en',guid,audio:raw+guid+'.mp3',duration:360}));
index.push({show:'other-show',lang:'en',guid:'held',audio:raw+'held.mp3',duration:360});
async function start(query='',opts={}){
 let now=Date.parse('2026-12-03T07:59:59Z'), href=root+base+(opts.es?'/es':'')+'/history/'+query,nextPatch=null,timer=null;
 const map={};for(const item of ['picker','month','day','today','date','stories','status'])map['rr-history-'+item]=new Element(item);
 const by=id=>map['rr-history-'+id], all=(e)=>[e,...e.children.flatMap(all)];
 const document={documentElement:{lang:opts.es?'es':'en'},getElementById:id=>map[id],createElement:x=>new Element(x),addEventListener(){}};
 const location={get href(){return href},get pathname(){return new URL(href).pathname},origin:root,search:query,replace(v){nextPatch=v}};
 const fetch=async path=>{if(path.endsWith('catalog-delta.json'))return {ok:!opts.deltaFail,json:async()=>opts.delta??[]};const isCatalog=path.endsWith('catalog.json');return {ok:!(isCatalog?opts.catalogFail:opts.indexFail),json:async()=>isCatalog?(opts.catalog??catalog):(opts.index??index)};};
 const DateMock=class extends Date{constructor(...args){super(...(args.length?args:[now]))}};
 vm.runInNewContext(script,{Date:DateMock,URL,URLSearchParams,Intl,document,fetch,location,history:{replaceState(_a,_b,x){href=x.href}},Option:class extends Element{constructor(label,value){super('option');this.textContent=label;this.value=value}},setInterval(fn){timer=fn},window:{addEventListener(){}}});
 await new Promise(resolve=>setImmediate(resolve));
 return {by,patch:()=>nextPatch,href:()=>href,status:()=>by('status').textContent,cards:()=>all(by('stories')).filter(x=>x.className==='rr-history-story'),links:()=>all(by('stories')).filter(x=>x.tag==='a'&&x.href),setTime:s=>{now=Date.parse(s)},tick:()=>timer()};
}
const testDates=[
 ['?month=11&day=30',2,0,'nov-new'],
 ['?month=12&day=01',2,1,'dec1-modern'],
 ['',1,1,'dec2-new-audio'],
 ['?month=12&day=03',2,1,'dec3-held']
];
for(const [q,count,audio,first] of testDates){
 const x=await start(q);assert.equal(x.cards().length,count,q);assert.equal(x.links().filter(a=>a.href.includes('/audio/')).length,audio,q);
 assert.equal(x.cards()[0].children[0].children[0].textContent,first,q);
}
for(const query of ['?month=11','?day=30','?month=13&day=01','?month=02&day=30','?month=11&month=12&day=30','?month=12&day=01&day=03']){
 const x=await start(query);assert.match(x.status(),/^Invalid date link/);assert.equal(x.by('month').value,12);assert.equal(x.by('day').value,2);assert.equal(new URL(x.href()).search,'');
}
const leap=await start('?month=02&day=29');assert.equal(leap.by('day').value,29);assert.match(leap.status(),/No published archive stories/);
const alias=await start('?month=12&day=03&lang=en-US');assert.equal(alias.cards().length,2);
const aliasLower=await start('?month=12&day=03&lang=en-us');assert.equal(aliasLower.cards().length,2);
const jump=await start('?month=12&day=03&lang=es-ES');assert.equal(jump.patch(),root+base+'/es/history/?month=12&day=03');
const spanish=await start('?month=12&day=03&lang=es-es',{es:true});assert.equal(spanish.cards().length,1);assert.match(spanish.status(),/1 historia/);
const unknown=await start('?month=12&day=03&lang=zzz');assert.match(unknown.status(),/No published archive edition/);assert.equal(unknown.cards().length,0);
const rollover=await start();rollover.setTime('2026-12-03T08:00:01Z');rollover.tick();assert.equal(rollover.by('day').value,3);assert.equal(rollover.cards().length,2);
const pinned=await start('?month=12&day=01');pinned.setTime('2026-12-03T08:00:01Z');pinned.tick();assert.equal(pinned.by('day').value,1);pinned.by('today').onclick();assert.equal(pinned.by('day').value,3);assert.equal(new URL(pinned.href()).search,'');
const fail=await start('',{catalogFail:true});assert.match(fail.status(),/could not be loaded/);
const noListen=await start('',{indexFail:true});assert.match(noListen.status(),/audio status unavailable/i);assert.equal(noListen.cards().length,1);
const empty=await start('',{catalog:[]});assert.match(empty.status(),/No published archive stories/);

const badAudio=[root+base+'/audio/legacy.mp3','https://raw.githubusercontent.com/another/repo/main/audio/legacy.mp3',raw+'legacy.mp3?x=1',raw+'legacy.mp3#x',raw+'other.mp3','http://raw.githubusercontent.com/lukasiewiczzachary-svg/robot-radio-feed/main/audio/legacy.mp3'];
for(const url of badAudio){const x=await start('?month=12&day=01',{catalog:[cardData('audio-negative','1970-12-01',{audio:{id:'legacy',url}})]});assert.equal(x.links().filter(a=>a.href.includes('/audio/')).length,0,url);assert.match(x.status(),/0 with audio/);}

const delta = cardData('delta-only','1981-10-13',{audio:makeAudio('legacy')});
const added = await start('?month=10&day=13',{delta:[delta],catalog:[]});
assert.equal(added.cards().length,1);
assert.equal(added.links().filter(a=>a.href.includes('/audio/')).length,1);
const dup = await start('?month=10&day=13',{delta:[delta],catalog:[delta]});
assert.equal(dup.cards().length,1);
const optional = await start('?month=12&day=01',{deltaFail:true});
assert.equal(optional.cards().length,2);

const datedAudio=[
 ['d1e8dd17-ee38-5da7-bcd3-830b3674c649',raw+'2026-12-18/d1e8dd17-ee38-5da7-bcd3-830b3674c649.mp3'],
 ['258d63f1-c714-5fac-9f32-79a41545c874',raw.replace('/main/audio/','/main/audio-batches/')+'2026-12-29/258d63f1-c714-5fac-9f32-79a41545c874.mp3'],
];
const audioDate='?month=12&day=20';
const listenLinks=x=>x.links().filter(a=>a.textContent==='Listen').map(a=>a.href);
for(const [id,url] of datedAudio){
 const row=cardData('dated-audio','1970-12-20',{audio:{id,url}});
 const entry={show:row.show,lang:row.lang,guid:id,audio:url,duration:360};
 const good=await start(audioDate,{catalog:[row],index:[entry]});
 assert.deepEqual(listenLinks(good),[url]);
 assert.match(good.status(),/1 with audio/);
 for(const mismatch of [{show:'other-show'},{lang:'es'},{guid:'different-guid'},{audio:raw+id+'.mp3'},{duration:0}]){
  const x=await start(audioDate,{catalog:[row],index:[{...entry,...mismatch}]});
  assert.deepEqual(listenLinks(x),[],JSON.stringify(mismatch));
  assert.match(x.status(),/0 with audio/);
 }
 for(const rejected of [
  url.replace('/main/','/other-ref/'),url.replace('/robot-radio-feed/','/other-repo/'),
  url.replace('raw.githubusercontent.com','other.test'),url.replace('https:','http:'),
  url.replace(/2026-12-\d{2}/,'2026-02-29'),
  url.replace(id,'extra/'+id),url.replace(id,'not-a-guid'),url+'?x=1',url+'#x',
  url.replace('https://','https://user@'),url.replace('.com/','.com:8443/'),
 ]){
  const x=await start(audioDate,{catalog:[{...row,audio:{id,url:rejected}}],index:[{...entry,audio:rejected}]});
  assert.deepEqual(listenLinks(x),[],rejected);
  assert.match(x.status(),/0 with audio/);
 }
}
console.log('History regressions pass: original dates, legacy and dated audio, index identity, URL refusals, unavailable/empty, locale, and Pacific midnight.');
