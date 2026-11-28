'use strict';
const language=document.querySelector('#language');
const search=document.querySelector('#search');
const cards=Array.from(document.querySelectorAll('[data-locale]'));
const empty=document.querySelector('#empty');
const note=document.querySelector('#filter-status');
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function apply(){
 const q=fold(search.value); let count=0;
 cards.forEach(c=>{let show=(!language.value||language.value===c.dataset.locale)&&(!q||fold(c.textContent).includes(q));c.hidden=!show;if(show)count++;});
 empty.hidden=count>0;note.textContent=count+' / '+cards.length+' articles / artículos';
}
language.addEventListener('change',apply);search.addEventListener('input',apply);
const loc=new URL(location.href).searchParams.get('lang');
if(loc==='es'||loc==='en')language.value=loc;
apply();
