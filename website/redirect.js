// Inlined, blocking, in the <head> of the neutral English home only, so an Italian
// preference redirects before English content paints. Explicit locale URLs always win:
// only the neutral directory entry (not index.html) applies a saved/browser preference,
// and a history traversal never redirects. Query string and fragment are preserved.
(()=>{const html=document.documentElement;html.classList.add('js');
 let saved;try{saved=localStorage.getItem('modelaka.website.locale');}catch{}
 const navigation=performance.getEntriesByType?.('navigation')?.[0];
 const neutral=location.protocol!=='file:'&&location.pathname.endsWith('/')&&html.dataset.home==='true'&&navigation?.type!=='back_forward';
 if(neutral&&(saved==='it'||(!saved&&navigator.language.toLowerCase().startsWith('it'))))location.replace(html.dataset.itHome+location.search+location.hash);
})();
