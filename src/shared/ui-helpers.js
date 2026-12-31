'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const el=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const paths={
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9h2m8 0h2M6 13h2m8 0h2',
 grid:'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11m6-11v11',
 people:'M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2m6-10a3.5 3.5 0 1 1 .1 0M16 4a3.5 3.5 0 0 1 0 6m1 4q5 1 5 6',
 cap:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7',
 clock:'M12 3a9 9 0 1 1-.01 0M12 7v5l3 2',
 bag:'M3 6h16v14H3zM3 6l14-3v3m4 5h-7v5h7zm-4 2.5h.2',
 doc:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h6',
 settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
 plus:'M12 5v14M5 12h14',close:'M5 5l14 14M5 19L19 5',folder:'M2 6h8l2 2h10l-2 12H3zM3 11h18',
 save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
 down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',up:'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
 print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1',
 search:'M10 3a7 7 0 1 1-.01 0M15 15l6 6',check:'M4 12l5 5L20 6',
 chart:'M4 20V4m0 16h17M8 15l4-5 3 2 6-7M17 5h4v4',
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5',
 undo:'M9 5L3 11l6 6M3 11h11q6 0 6 8',redo:'M15 5l6 6-6 6m6-6H10q-6 0-6 8',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3',paste:'M8 5H5v16h14V5h-3M8 3h8v4H8zM9 12h6m-6 4h4',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 5v6m4-6v6',help:'M12 3a9 9 0 1 1-.01 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2m0 3h.01',
 menu:'M3 5h18M3 12h18M3 19h18',arrow:'M5 12h14m-6-6 6 6-6 6',star:'M12 3l3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1z'
};
function icon(k){return k?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>':''}
function btn(a,t='',i='',cl='',hint=''){return '<button type="button" class="'+cl+'" data-act="'+esc(a)+'" '+(hint?'title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':'')+'>'+icon(i)+esc(t)+'</button>'}
const opt=(obj,v)=>Object.entries(obj).map(([k,t])=>'<option value="'+esc(k)+'" '+(k===String(v)?'selected':'')+'>'+esc(t)+'</option>').join('');
const sum=a=>a.reduce((s,n)=>s+(Number(n)||0),0), range=n=>Array.from({length:n},(_,i)=>i);
