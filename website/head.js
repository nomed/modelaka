// Inlined, blocking, in the <head> of every page, so it needs no separate asset.
// 1. Neutral-root redirect: only the neutral English directory entry (not index.html)
//    applies a saved/browser preference, before English content paints; explicit locale
//    URLs always win, history traversal never redirects, query and fragment are kept.
// 2. Page behaviour through document-level listeners, attached before the body is parsed:
//    the language switcher (click or middle-click) saves the choice and
//    keeps the query and fragment, and the mobile menu
//    toggles, closes on Escape and resets on viewport change. The `js` class that collapses
//    the mobile menu is set in the same script as these handlers, so one cannot load
//    without the other.
(()=>{const html=document.documentElement,key='modelaka.website.locale';html.classList.add('js');
 let saved;try{saved=localStorage.getItem(key);}catch{}
 const navigation=performance.getEntriesByType?.('navigation')?.[0];
 const neutral=location.protocol!=='file:'&&location.pathname.endsWith('/')&&html.dataset.home==='true'&&navigation?.type!=='back_forward';
 if(neutral&&(saved==='it'||(!saved&&navigator.language.toLowerCase().startsWith('it')))){location.replace(html.dataset.itHome+location.search+location.hash);return;}
 const nav=()=>document.getElementById('product-nav'),toggle=()=>document.getElementById('menu-toggle');
 const setOpen=open=>{const n=nav(),t=toggle();if(!n||!t)return;n.classList.toggle('open',open);t.setAttribute('aria-expanded',String(open));};
 const remember=event=>{const link=event.target?.closest?.('a[data-locale]');if(!link)return;link.search=location.search;link.hash=location.hash;try{localStorage.setItem(key,link.dataset.locale);}catch{}};
 document.addEventListener('click',event=>{remember(event);if(event.target?.closest?.('#menu-toggle'))setOpen(!nav()?.classList.contains('open'));});
 document.addEventListener('auxclick',event=>{if(event.button===1)remember(event);});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav()?.classList.contains('open')){setOpen(false);toggle().focus();}});
 const small=matchMedia('(max-width:680px)'),reset=()=>setOpen(false);
 if(small.addEventListener)small.addEventListener('change',reset);else small.addListener?.(reset);
})();
