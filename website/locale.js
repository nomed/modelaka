// The saved language changes only when the reader picks one in the language switcher;
// visiting an explicit locale URL never overwrites it. The neutral-home redirect lives in
// redirect.js, inlined in that page's <head>.
(()=>{const key='modelaka.website.locale';
 for(const link of document.querySelectorAll('a[data-locale]'))link.addEventListener('click',()=>{try{localStorage.setItem(key,link.dataset.locale);}catch{}});
 const toggle=document.getElementById('menu-toggle'),nav=document.getElementById('product-nav');
 if(!toggle||!nav)return;
 // Collapsed on small screens from first paint by CSS (html.js); this only toggles state.
 const setOpen=open=>{nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));};
 toggle.addEventListener('click',()=>setOpen(!nav.classList.contains('open')));
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('open')){setOpen(false);toggle.focus();}});
 const small=matchMedia('(max-width:680px)'),reset=()=>setOpen(false);
 if(small.addEventListener)small.addEventListener('change',reset);else small.addListener?.(reset);
})();
