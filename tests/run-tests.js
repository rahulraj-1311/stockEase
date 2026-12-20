(async()=>{
const fs=require('fs');const {JSDOM,VirtualConsole}=require('jsdom');
const path=require('path');const ROOT=path.join(__dirname,'..');
// Inline the project's own CSS and JS (jsdom does not load external files).
// Supabase's CDN library is removed: the demo must work without it.
function buildHtml(){
 let h=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
 h=h.replace(/<link rel="stylesheet" href="css\/styles.css">/,()=>`<style>${fs.readFileSync(path.join(ROOT,'css/styles.css'),'utf8')}</style>`);
 h=h.replace(/<script src="https:\/\/[^"]+"><\/script>\n?/g,'');
 h=h.replace(/<script src="(js\/[^"]+)"><\/script>/g,(_,p)=>`<script>${fs.readFileSync(path.join(ROOT,p),'utf8')}</script>`);
 return h;
}
const html=buildHtml();
const startDemo=(win)=>win.document.querySelector('[data-act="start-demo"]').dispatchEvent(new win.MouseEvent('click',{bubbles:true}));
const KEY='stockease-demo-v1';const errors=[];
function boot(raw){
 const vc=new VirtualConsole();
 vc.on('jsdomError',e=>errors.push(String(e.message||e)));
 vc.on('error',e=>errors.push(String(e)));
 return new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://stockease.test/',virtualConsole:vc,beforeParse(w){
  w.matchMedia=q=>({matches:q.includes('reduce'),addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}});
  const D=w.HTMLDialogElement||w.HTMLElement;
  D.prototype.showModal=function(){this.setAttribute('open','');};
  D.prototype.close=function(rv){if(rv!==undefined)this.returnValue=rv;this.removeAttribute('open');if(typeof this.onclose==='function')this.onclose();};
  w.URL.createObjectURL=()=>'blob:x';
  if(raw)w.localStorage.setItem(KEY,raw);
 }});
}
let d,w,doc;
const Q=(s,r)=>(r||doc).querySelector(s),QA=(s)=>[...doc.querySelectorAll(s)];
const clk=el=>{if(!el)throw new Error('missing element');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
const ev=(el,type,v)=>{el.value=v;el.dispatchEvent(new w.Event(type,{bubbles:true}));};
const wait=()=>new Promise(r=>setTimeout(r,30));
const getDb=()=>w.eval('db');
const fmt=n=>new Intl.NumberFormat('en-IN').format(n);
const inr=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
const results=[];let pass=0,fail=0;
const ok=(n,c,x='')=>{c?pass++:fail++;results.push(`${c?'PASS':'FAIL'}  ${n}${c?'':'  -> '+x}`);};
const fillForm=v=>{const fm=Q('#ff');for(const[k,val]of Object.entries(v))fm.querySelector(`[name="${k}"]`).value=val;};
const submitForm=async()=>{Q('#ff').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait();};
const isOpen=id=>Q('#'+id).hasAttribute('open');
const nav=r=>clk(Q(`#nav [data-route="${r}"]`));
const toasts=()=>QA('.toast').map(t=>t.textContent).join(' | ');
const pid=sku=>getDb().products.find(p=>p.sku===sku);
const liveDb=()=>getDb().products.filter(p=>!p.archived);

async function main(){
 d=boot(null);w=d.window;doc=w.document;await wait();
 ok('sign-in gate is shown on first visit',!Q('#gate').hidden&&!!Q('#gate input[name="email"]'));
 ok('demo option is available without an account',!!Q('[data-act="start-demo"]'));
 ok('Supabase not configured: app still starts in demo',!w.eval('Auth.configured()'));
 startDemo(w);await wait();
 ok('demo hides the gate and loads sample data',Q('#gate').hidden&&getDb().demo===true&&getDb().products.length===23);
 ok('demo uses the local repository only',w.eval('repo.name')==='demo'&&w.eval('LiveRepo.client')===null);
 ok('boots with no runtime errors',errors.length===0,errors.join(' | '));
 const L=liveDb();
 const units=L.reduce((a,p)=>a+p.qty,0),value=L.reduce((a,p)=>a+p.qty*p.cost,0);
 const low=L.filter(p=>p.qty>0&&p.qty<=p.reorder).length,out=L.filter(p=>p.qty<=0).length;
 const mv=QA('.metric .v').map(e=>e.textContent);
 ok('overview: product count',mv[0]===fmt(L.length),mv[0]);
 ok('overview: units in stock',mv[1]===fmt(units),mv[1]);
 ok('overview: valuation = sum(qty x cost)',mv[2]===inr(value),mv[2]+' vs '+inr(value));
 ok('overview: low-stock count',mv[3]===fmt(low),mv[3]);
 ok('overview: out-of-stock count',mv[4]===fmt(out),mv[4]);
 ok('overview: supplier count',mv[5]===fmt(getDb().suppliers.length),mv[5]);

 clk(Q('[data-act="toggle-side"]'));ok('sidebar collapses',doc.body.classList.contains('collapsed'));
 clk(Q('[data-act="toggle-side"]'));ok('sidebar expands',!doc.body.classList.contains('collapsed'));

 // Product CRUD
 nav('products');await wait();
 clk(Q('[data-act="new-product"]'));ok('add-product dialog opens',isOpen('fd'));
 fillForm({name:'Test Lamp',sku:'tst-9001',cost:'100',price:'150',qty:'5',reorder:'2'});await submitForm();
 ok('create product: SKU stored upper-case',!!pid('TST-9001'));
 ok('create product: count 22 -> 23',getDb().products.length===24);
 ok('create product: dialog closes on success',!isOpen('fd'));
 ok('create product: persisted to localStorage',JSON.parse(w.localStorage.getItem(KEY)||'{"products":[]}').products.some(p=>p.sku==='TST-9001'));
 const T=pid('TST-9001');ev(Q('[data-input="q"]'),'input','TST-9001');

 clk(Q('[data-act="new-product"]'));
 fillForm({name:'Dup',sku:'ELC-1001',cost:'1',price:'2',qty:'1',reorder:'1'});await submitForm();
 ok('duplicate SKU rejected with message',/already/.test(Q('[data-err="sku"]').textContent),Q('[data-err="sku"]').textContent);
 ok('duplicate SKU flagged aria-invalid',Q('#ff [name="sku"]').getAttribute('aria-invalid')==='true');
 ok('duplicate SKU not saved',getDb().products.length===24);
 fillForm({sku:'ELC-1099',qty:'-1'});await submitForm();
 ok('negative quantity rejected',/Enter a number/.test(Q('[data-err="qty"]').textContent));
 ok('aria-invalid cleared after SKU fixed',Q('#ff [name="sku"]').getAttribute('aria-invalid')===null);
 fillForm({qty:'1',name:'   '});await submitForm();
 ok('blank name rejected as required',/required/.test(Q('[data-err="name"]').textContent));
 clk(Q('#fd [data-close]'));ok('dialog cancel closes without saving',!isOpen('fd')&&getDb().products.length===24);

 clk(Q(`[data-act="edit"][data-id="${T.id}"]`));
 fillForm({price:'199'});await submitForm();
 ok('edit product updates price',pid('TST-9001').price===199);

 clk(Q(`[data-act="detail"][data-id="${T.id}"]`));
 ok('detail panel opens with product name',isOpen('det')&&Q('#det h2').textContent==='Test Lamp');
 clk(Q('#det [data-close-det]'));ok('detail panel closes',!isOpen('det'));

 // Stock movements
 nav('movements');await wait();clk(Q('[data-act="new-move"]'));
 fillForm({productId:T.id,type:'in',qty:'3',reason:'Restock'});await submitForm();
 ok('stock in: 5 -> 8',pid('TST-9001').qty===8,pid('TST-9001').qty);
 clk(Q('[data-act="new-move"]'));
 fillForm({productId:T.id,type:'out',qty:'999',reason:'Sale'});await submitForm();
 ok('stock out beyond stock rejected',/Only/.test(Q('[data-err="qty"]').textContent));
 ok('quantity unchanged after rejected out',pid('TST-9001').qty===8);
 clk(Q('#fd [data-close]'));
 clk(Q('[data-act="new-move"]'));
 fillForm({productId:T.id,type:'out',qty:'8',reason:'Sale'});await submitForm();
 ok('stock out to zero',pid('TST-9001').qty===0);
 clk(Q('[data-act="new-move"]'));
 fillForm({productId:T.id,type:'out',qty:'1',reason:'Sale'});await submitForm();
 ok('negative stock prevented',/Only/.test(Q('[data-err="qty"]').textContent));
 clk(Q('#fd [data-close]'));
 clk(Q('[data-act="new-move"]'));
 fillForm({productId:T.id,type:'adjust',qty:'12',reason:'Cycle count'});await submitForm();
 ok('adjustment sets counted quantity',pid('TST-9001').qty===12);
 const mm=getDb().moves[0];
 ok('movement logs type, previous and updated quantity',mm.type==='adjust'&&mm.prev===0&&mm.next===12,JSON.stringify(mm));
 ok('movement history lists new transaction',getDb().moves.length===44);

 // Archive
 nav('products');await wait();ev(Q('[data-input="q"]'),'input','TST-9001');clk(Q(`[data-act="archive"][data-id="${T.id}"]`));
 ok('archive hides product from active list',pid('TST-9001').archived===true);
 ev(Q('[data-input="stock"]'),'change','archived');clk(Q(`[data-act="archive"][data-id="${T.id}"]`));
 ok('restore returns product to active list',pid('TST-9001').archived===false);

 // Categories
 nav('categories');await wait();
 clk(Q('[data-act="add-cat"]'));
 fillForm({name:'electronics'});await submitForm();
 ok('duplicate category (case-insensitive) rejected',/already exists/.test(Q('[data-err="name"]').textContent));
 clk(Q('#fd [data-close]'));
 clk(Q('[data-act="add-cat"]'));
 fillForm({name:'Office Supplies'});await submitForm();
 ok('category created',getDb().categories.some(c=>c.name==='Office Supplies'));
 const elec=getDb().categories.find(c=>c.name==='Electronics');
 clk(Q(`[data-act="del-cat"][data-id="${elec.id}"]`));await wait();
 ok('category with products cannot be deleted',getDb().categories.some(c=>c.id===elec.id)&&/Move or delete/.test(toasts()),toasts());
 const off=getDb().categories.find(c=>c.name==='Office Supplies');
 clk(Q(`[data-act="del-cat"][data-id="${off.id}"]`));await wait();
 ok('delete asks for confirmation',isOpen('confirm'));
 Q('#confirm').returnValue='ok';Q('#confirm').close();await wait();
 ok('empty category deleted after confirm',!getDb().categories.some(c=>c.id===off.id));

 // Suppliers
 nav('suppliers');await wait();
 clk(Q('[data-act="add-sup"]'));
 fillForm({name:'Test Vendor',email:'bad'});await submitForm();
 ok('invalid supplier email rejected',/valid email/.test(Q('[data-err="email"]').textContent));
 fillForm({email:'v@test.in'});await submitForm();
 ok('supplier created',getDb().suppliers.some(s=>s.name==='Test Vendor'));
 const nova=getDb().suppliers.find(s=>s.name==='Nova Traders');
 clk(Q(`[data-act="del-sup"][data-id="${nova.id}"]`));await wait();
 ok('supplier with products cannot be deleted',getDb().suppliers.some(s=>s.id===nova.id));
 const tv=getDb().suppliers.find(s=>s.name==='Test Vendor');
 clk(Q(`[data-act="del-sup"][data-id="${tv.id}"]`));await wait();
 Q('#confirm').returnValue='ok';Q('#confirm').close();await wait();
 ok('unused supplier deleted after confirm',!getDb().suppliers.some(s=>s.id===tv.id));

 // Search, filter, sort, views, pagination
 nav('products');await wait();
 ev(Q('[data-input="stock"]'),'change','');ev(Q('[data-input="q"]'),'input','mouse');
 ok('search by name',QA('#plist tbody tr').length===1,QA('#plist tbody tr').length);
 ev(Q('[data-input="q"]'),'input','pcr-5');
 ok('search by SKU prefix',QA('#plist tbody tr').length===4,QA('#plist tbody tr').length);
 ev(Q('[data-input="q"]'),'input','');
 const outN=liveDb().filter(p=>p.qty<=0).length;
 ev(Q('[data-input="stock"]'),'change','out');
 ok('status filter: out of stock',QA('#plist tbody tr').length===Math.min(8,outN),QA('#plist tbody tr').length+' vs '+outN);
 ev(Q('[data-input="stock"]'),'change','');
 const elecN=liveDb().filter(p=>p.categoryId===elec.id).length;
 ev(Q('[data-input="cat"]'),'change',elec.id);
 ok('category filter',QA('#plist tbody tr').length===Math.min(8,elecN),QA('#plist tbody tr').length+' vs '+elecN);
 ev(Q('[data-input="cat"]'),'change','');
 clk(Q('[data-act="sort"][data-s="price"]'));
 ok('sort by price ascending',Q('[data-act="sort"][data-s="price"]').getAttribute('aria-sort')==='ascending');
 clk(Q('[data-act="sort"][data-s="price"]'));
 ok('sort toggles to descending',Q('[data-act="sort"][data-s="price"]').getAttribute('aria-sort')==='descending');
 clk(Q('[data-act="view"][data-v="grid"]'));
 ok('grid view renders cards',QA('.cards article').length===8,QA('.cards article').length);
 clk(Q('[data-act="view"][data-v="table"]'));
 const live=liveDb().length,pages=Math.ceil(live/8);
 ok('pagination shows page 1 of N',Q('.pg')&&Q('.pg').textContent.includes(`Page 1 of ${pages}`),Q('.pg')?.textContent);
 clk(Q('[data-act="page"][data-d="1"]'));
 ok('pagination next page',Q('.pg').textContent.includes('Page 2 of'));

 // Command palette
 doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}));
 ok('Ctrl+K opens command palette',isOpen('cmd'));
 ev(Q('#cin'),'input','categ');
 ok('palette filters pages',QA('#plst .pal-i').length===1,QA('#plst .pal-i').length);
 clk(Q('#plst .pal-i'));
 ok('palette navigates to page',Q('#main h1').textContent==='Categories');

 // CSV export
 nav('products');await wait();
 clk(Q('[data-act="new-product"]'));
 fillForm({name:'Pens, blue',sku:'CSV-1',cost:'10',price:'20',qty:'3',reorder:'1'});await submitForm();
 clk(Q('[data-act="new-product"]'));
 fillForm({name:'=HYPERLINK("http://x")',sku:'CSV-2',cost:'1',price:'2',qty:'1',reorder:'0'});await submitForm();
 clk(Q('[data-act="export-products"]'));
 const txt=Q('#cvt').value;
 ok('CSV has header row',txt.startsWith('SKU,Name'));
 ok('CSV quotes fields containing commas',txt.includes('"Pens, blue"'));
 ok('CSV neutralises formula injection',txt.includes("'=HYPERLINK")&&!/(^|,)=HYPERLINK/m.test(txt));
 clk(Q('#ex [value="close"]'));

 // Theme
 const before=doc.documentElement.dataset.theme;
 clk(Q('[data-act="theme"]'));
 ok('theme toggles',doc.documentElement.dataset.theme!==before);
 ok('theme choice saved',w.localStorage.getItem('stockease-theme')===doc.documentElement.dataset.theme);
 clk(Q('[data-act="theme"]'));

 // Overview recomputed after all edits
 nav('overview');await wait();
 const L2=liveDb();const v2=L2.reduce((a,p)=>a+p.qty*p.cost,0);
 ok('overview valuation matches recomputed value after edits',QA('.metric .v')[2].textContent===inr(v2),QA('.metric .v')[2].textContent+' vs '+inr(v2));

 // Persistence across reload
 const raw=w.localStorage.getItem(KEY);
 const d2=boot(raw);await wait();startDemo(d2.window);await wait();
 const db2=d2.window.eval('db');
 ok('data persists across reload',db2.products.length===26&&db2.products.some(p=>p.sku==='CSV-2')&&db2.moves.length===46,db2.products.length+' products');

 const real=errors.filter(e=>!/requestSubmit/.test(e));ok('no runtime errors during session (ignoring jsdom requestSubmit gap)',real.length===0,real.join(' | '));
 console.log(results.join('\n'));
 console.log(`\n${pass} passed, ${fail} failed`);
}
main().catch(e=>{console.error('HARNESS ERROR',e);process.exit(1);});
})();
