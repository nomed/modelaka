// Locale paths are usable without JavaScript; preference only improves root entry.
(()=>{const html=document.documentElement;const key='modelaka.website.locale';
 let saved;try{saved=localStorage.getItem(key);}catch{}
 for(const a of document.querySelectorAll('[data-locale]'))a.addEventListener('click',()=>{try{localStorage.setItem(key,a.dataset.locale);}catch{}});
 if(html.dataset.home==='true'&&(saved==='it'||(!saved&&navigator.language.toLowerCase().startsWith('it')))){
   location.replace(html.dataset.itHome);return;
 }
 try{localStorage.setItem(key,html.lang);}catch{}
})();
