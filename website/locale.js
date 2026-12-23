// Explicit locale URLs always win. Only the neutral directory entry (not index.html)
// may apply a saved/browser preference; a history traversal must not redirect.
(()=>{const html=document.documentElement;const key='modelaka.website.locale';
 let saved;try{saved=localStorage.getItem(key);}catch{}
 const navigation=performance.getEntriesByType?.('navigation')?.[0];
 const neutral=location.protocol!=='file:'&&location.pathname.endsWith('/')&&html.dataset.home==='true'&&navigation?.type!=='back_forward';
 if(neutral&&(saved==='it'||(!saved&&navigator.language.toLowerCase().startsWith('it')))){
   location.replace(html.dataset.itHome);return;
 }
 try{localStorage.setItem(key,html.lang);}catch{}
 const toggle=document.getElementById('menu-toggle'),nav=document.getElementById('product-nav');
 if(!toggle||!nav)return;
 const small=matchMedia('(max-width:680px)');
 const setOpen=open=>{nav.hidden=!open;toggle.setAttribute('aria-expanded',String(open));};
 const sync=()=>{toggle.hidden=!small.matches;toggle.parentElement?.classList.toggle('active',small.matches);setOpen(!small.matches);};
 toggle.addEventListener('click',()=>setOpen(nav.hidden));
 if(small.addEventListener)small.addEventListener('change',sync);else small.addListener?.(sync);
 sync();
})();
