
const $=s=>document.querySelector(s);
const KEY='stockease-demo-v1', PER=8, PAL=['#1F4D3A','#2E7D5B','#6FAF8E','#B9D9C6','#C9A227','#7A8B82'];
const ROUTES=['overview','products','categories','movements','suppliers'];
const NAV=[['overview','Overview','home'],['products','Products','box'],['categories','Categories','tag'],['movements','Stock movements','arrows'],['suppliers','Suppliers','truck']];
const STL={in:'In stock',low:'Low stock',out:'Out of stock'};
const TL={in:'Stock in',out:'Stock out',adjust:'Adjustment'};
const TC={in:'s-in',out:'s-out',adjust:'s-low'};
const IC={home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',box:'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',tag:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',arrows:'M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0 3 3m-3-3-3 3',truck:'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',plus:'M12 5v14M5 12h14',sun:'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',moon:'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',trash:'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',download:'M12 3v12m0 0-4-4m4 4 4-4M4 21h16',alert:'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',archive:'M21 8v13H3V8M1 3h22v5H1zM10 12h4',sidebar:'M3 4h18v16H3zM9 4v16',check:'M5 12.5 10 17 19 7',x:'M18 6 6 18M6 6l12 12'};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n||0);
const nf=n=>new Intl.NumberFormat('en-IN').format(n||0);
const uid=()=>Math.random().toString(36).slice(2,10);
const today=()=>new Date().toISOString();
const fdate=iso=>new Date(iso).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const ic=(n,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const B=(a,l,i,c='',id='')=>`<button class="btn ${c}" data-act="${a}"${id?` data-id="${id}"`:''}>${i?ic(i,16):''}${l}</button>`;
const hd=(t,s,a='')=>`<div class="hd"><div><h1>${t}</h1><p class="sub">${s}</p></div><div class="acts">${a}</div></div>`;
const empty=(t,s,a='')=>`<div class="empty"><div class="ei">${ic('box',20)}</div><b>${t}</b><p class="sub">${s}</p>${a}</div>`;
const banner=()=>db.demo?`<div class="banner">${ic('alert',16)}<span>Demo workspace. Sample data is saved in this browser only.</span>${B('reset-demo','Reset demo data','','ghost sm')}</div>`:'';

function seed(){
 const R=[
 ['Wireless Mouse M240','ELC-1001','Electronics','Nova Traders',640,999,48,10],
 ['USB-C Cable 1m','ELC-1002','Electronics','Nova Traders',120,249,12,15],
 ['Bluetooth Earbuds Lite','ELC-1003','Electronics','Circuit Hub',1450,2199,0,5],
 ['Desk Lamp LED','ELC-1004','Electronics','Circuit Hub',780,1299,22,8],
 ['Power Bank 10000mAh','ELC-1005','Electronics','Circuit Hub',890,1499,9,10],
 ['A4 Copier Paper (500)','STN-2001','Stationery','PaperWorks Co.',260,365,140,40],
 ['Gel Pens Pack of 10','STN-2002','Stationery','PaperWorks Co.',95,180,64,20],
 ['Spiral Notebook A5','STN-2003','Stationery','PaperWorks Co.',38,75,210,50],
 ['Sticky Notes Assorted','STN-2004','Stationery','Office Mart',45,89,5,12],
 ['Stapler Heavy Duty','STN-2005','Stationery','Office Mart',320,549,17,6],
 ['Steel Water Bottle 1L','KIT-3001','Kitchen','HomeNest Supplies',340,595,36,10],
 ['Non-stick Pan 24cm','KIT-3002','Kitchen','HomeNest Supplies',710,1199,11,5],
 ['Stainless Steel Spoon Set','KIT-3003','Kitchen','Steelcraft Ltd.',180,349,58,15],
 ['Glass Storage Jar 500ml','KIT-3004','Kitchen','Steelcraft Ltd.',95,199,0,12],
 ['Basmati Rice 5kg','GRC-4001','Grocery','Annapurna Foods',420,575,85,25],
 ['Toor Dal 1kg','GRC-4002','Grocery','Annapurna Foods',135,189,31,30],
 ['Assam Tea 500g','GRC-4003','Grocery','Chai Works',260,379,44,20],
 ['Cold Pressed Coconut Oil 1L','GRC-4004','Grocery','Chai Works',310,449,19,15],
 ['Roasted Cashews 250g','GRC-4005','Grocery','Annapurna Foods',385,520,27,10],
 ['Herbal Shampoo 340ml','PCR-5001','Personal Care','Glow & Co.',210,349,73,20],
 ['Neem Face Wash 100ml','PCR-5002','Personal Care','Glow & Co.',85,159,8,15],
 ['Hand Sanitizer 500ml','PCR-5003','Personal Care','Office Mart',140,249,52,25],
 ['Microfibre Towel Set','PCR-5004','Personal Care','HomeNest Supplies',290,499,14,8]];
 const sups={},cats={},suppliers=[],categories=[];
 const sid=n=>{if(!sups[n]){const s={id:uid(),name:n,contact:'',email:'',phone:'',address:''};suppliers.push(s);sups[n]=s.id;}return sups[n];};
 const cid=n=>{if(!cats[n]){const c={id:uid(),name:n};categories.push(c);cats[n]=c.id;}return cats[n];};
 const products=R.map(([name,sku,c,s,cost,price,qty,reorder],i)=>({id:uid(),name,sku,desc:'',categoryId:cid(c),supplierId:sid(s),cost,price,qty,reorder,img:'',archived:false,created:new Date(Date.now()-(40-i)*864e5).toISOString(),updated:today()}));
 const moves=[...Array(40)].map((_,i)=>{const p=products[(i*7)%products.length],type=i%3?'in':'out',q=(i%5+1)*2,prev=p.qty,next=type==='in'?prev+q:Math.max(0,prev-q);return{id:uid(),productId:p.id,type,qty:q,prev,next,reason:type==='in'?'Supplier delivery':'Customer order',at:new Date(Date.now()-i*36e5*6).toISOString()};});
 return{demo:true,workspace:'StockEase Demo',suppliers,categories,products,moves};
}

let db = null; // set by startDemo() or startLive()
const save=()=>{if(!db||!db.demo)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch{toast('Browser storage is full. Use smaller product images.','err')}};

let ui={route:'overview',view:'table',q:'',cat:'',stock:'',mtype:'',sort:'name',dir:1,page:1,side:(()=>{try{return localStorage.getItem('stockease-side')!=='0';}catch{return true;}})(),theme:(()=>{try{return localStorage.getItem('stockease-theme')}catch{}})()||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')};
let pimg='';

const cat=id=>db.categories.find(c=>c.id===id)?.name||'Uncategorised';
const sup=id=>db.suppliers.find(s=>s.id===id)?.name||'—';
const pname=id=>db.products.find(p=>p.id===id)?.name||'Deleted product';
const live=()=>db.products.filter(p=>!p.archived);
const val=p=>p.qty*p.cost;
const st=p=>p.qty<=0?'out':p.qty<=p.reorder?'low':'in';
const pill=p=>p.archived?`<span class="pill s-arch">Archived</span>`:`<span class="pill s-${st(p)}">${STL[st(p)]}</span>`;
const thumb=p=>p.img?`<img class="thumb" src="${p.img}" alt="">`:`<span class="thumb" aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`;
const sg=m=>m.type==='in'?'+':m.type==='out'?'−':(m.next>=m.prev?'+':'−');
const RA=p=>`<button class="ib" data-act="move" data-id="${p.id}" aria-label="Record stock for ${esc(p.name)}" title="Record stock">${ic('arrows',16)}</button><button class="ib" data-act="edit" data-id="${p.id}" aria-label="Edit ${esc(p.name)}" title="Edit">${ic('edit',16)}</button><button class="ib" data-act="archive" data-id="${p.id}" aria-label="${p.archived?'Restore':'Archive'} ${esc(p.name)}" title="${p.archived?'Restore':'Archive'}">${ic('archive',16)}</button><button class="ib" data-act="delete-product" data-id="${p.id}" aria-label="Delete ${esc(p.name)}" title="Delete">${ic('trash',16)}</button>`;
const IB=(k,id,n)=>`<button class="ib" data-act="edit-${k}" data-id="${id}" aria-label="Edit ${esc(n)}" title="Edit">${ic('edit',16)}</button><button class="ib" data-act="del-${k}" data-id="${id}" aria-label="Delete ${esc(n)}" title="Delete">${ic('trash',16)}</button>`;

function toast(m,t='ok'){const el=document.createElement('div');el.className='toast '+t;el.setAttribute('role','status');el.innerHTML=ic(t==='err'?'alert':'check',18)+`<span>${esc(m)}</span>`;$('#toasts').append(el);setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),260);},3000);}

function ask(msg,label='Delete'){return new Promise(res=>{const d=$('#confirm');$('#cmsg').textContent=msg;$('#cok').textContent=label;d.onclose=()=>res(d.returnValue==='ok');d.showModal();});}

function form(o){
 const d=$('#fd'),F=o.fields;
 d.className='dlg'+(F.length>3?' wide':'');
 d.innerHTML=`<form id="ff" novalidate><h2>${o.title}</h2><div class="fg">${F.map(f=>`<label class="${f.full?'full':''}"><span>${f.label}</span>${
  f.type==='select'?`<select name="${f.k}">${f.options.map(x=>`<option value="${esc(x.v)}"${x.v===(f.value??'')?' selected':''}>${esc(x.l)}</option>`).join('')}</select>`
  :f.type==='textarea'?`<textarea name="${f.k}" rows="3">${esc(f.value)}</textarea>`
  :`<input name="${f.k}" type="${f.type||'text'}" value="${esc(f.value)}"${f.step?` step="${f.step}"`:''}${f.min!=null?` min="${f.min}"`:''} autocomplete="off">`}
  <small class="err" data-err="${f.k}" role="alert"></small></label>`).join('')}${o.extra||''}</div>
  <menu><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn" id="fsubmit" type="submit">${o.save}</button></menu></form>`;
 d.showModal();
 const fm=$('#ff');
 const setErr=(k,m)=>{const x=fm.querySelector(`[data-err="${k}"]`),inp=fm.querySelector(`[name="${k}"]`);if(x)x.textContent=m;if(inp){if(m){inp.setAttribute('aria-invalid','true');inp.setAttribute('aria-describedby','e-'+k);if(x)x.id='e-'+k;}else{inp.removeAttribute('aria-invalid');inp.removeAttribute('aria-describedby');}}};
 fm.onsubmit=async e=>{
  e.preventDefault();
  fm.querySelectorAll('[data-err]').forEach(x=>x.textContent='');
  fm.querySelectorAll('[aria-invalid]').forEach(i=>i.removeAttribute('aria-invalid'));
  const data={};let bad=false;
  for(const f of F){
   const v=fm.querySelector(`[name="${f.k}"]`).value.trim();
   if(f.req&&!v){setErr(f.k,'This field is required');bad=true;continue;}
   if(f.type==='number'){if(v===''||isNaN(+v)||+v<(f.min??0)){setErr(f.k,'Enter a number, 0 or more');bad=true;continue;}data[f.k]=+v;}
   else data[f.k]=v;
  }
  if(bad){fm.querySelector('[aria-invalid=true]')?.focus();return;}
  const btn=$('#fsubmit'),label=btn.textContent;
  btn.disabled=true;btn.textContent='Saving…';
  try{ await o.submit(data); d.close(); }
  catch(err){ if(err.field) setErr(err.field,err.message); else toast(err.message,'err'); fm.querySelector('[aria-invalid=true]')?.focus(); }
  finally{ btn.disabled=false; btn.textContent=label; }
 };
}
function openProduct(id){
 const p=db.products.find(x=>x.id===id);
 pimg=p?.img||'';
 form({title:p?'Edit product':'New product',save:p?'Save changes':'Add product',fields:[
  {k:'name',label:'Product name',req:true,value:p?.name||''},
  {k:'sku',label:'SKU',req:true,value:p?.sku||''},
  {k:'categoryId',label:'Category',type:'select',value:p?.categoryId||'',options:[{v:'',l:'Uncategorised'},...db.categories.map(c=>({v:c.id,l:c.name}))]},
  {k:'supplierId',label:'Supplier',type:'select',value:p?.supplierId||'',options:[{v:'',l:'No supplier'},...db.suppliers.map(s=>({v:s.id,l:s.name}))]},
  {k:'cost',label:'Purchase cost (₹)',type:'number',min:0,step:'0.01',value:p?.cost??0,req:true},
  {k:'price',label:'Selling price (₹)',type:'number',min:0,step:'0.01',value:p?.price??0,req:true},
  {k:'qty',label:'Quantity on hand',type:'number',min:0,step:1,value:p?.qty??0,req:true},
  {k:'reorder',label:'Reorder threshold',type:'number',min:0,step:1,value:p?.reorder??5,req:true},
  {k:'desc',label:'Description',type:'textarea',full:true,value:p?.desc||''}],
  extra:`<div class="drop full" id="drop" tabindex="0" role="button" aria-label="Upload product image: click or drop a file"><div class="pv" id="pv">${pimg?`<img src="${pimg}" alt="">`:ic('box',22)}</div><div><b>Product image</b><div class="sm">Drop a PNG or JPG here, or click to choose. Max 300 KB.</div></div></div><input id="pfile" type="file" accept="image/*" hidden>`,
  submit:async d=>{
   const sku=d.sku.toUpperCase();
   if(!/^[A-Z0-9-]{3,20}$/.test(sku)) fail('sku','Use 3 to 20 letters, numbers or dashes');
   if(db.products.some(x=>x.sku===sku&&x.id!==p?.id)) fail('sku','This SKU is already used by another product');
   if(!Number.isInteger(d.qty)) fail('qty','Quantity must be a whole number');
   if(!Number.isInteger(d.reorder)) fail('reorder','Threshold must be a whole number');
   const rec={name:d.name,sku,categoryId:d.categoryId,supplierId:d.supplierId,cost:d.cost,price:d.price,qty:d.qty,reorder:d.reorder,desc:d.desc,img:pimg};
   await commit(()=>repo.saveProduct(rec,p),p?'Product updated':'Product added');
  }});
 wireDrop();
}

function wireDrop(){
 const dz=$('#drop');if(!dz)return;const fi=$('#pfile');
 const read=f=>{
  if(!f||!f.type.startsWith('image/'))return toast('Choose an image file','err');
  if(f.size>3e5)return toast('Image must be under 300 KB','err');
  const r=new FileReader();r.onload=()=>{pimg=r.result;$('#pv').innerHTML=`<img src="${pimg}" alt="">`;};r.readAsDataURL(f);
 };
 dz.onclick=()=>fi.click();
 dz.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fi.click();}};
 fi.onchange=()=>read(fi.files[0]);
 dz.ondragover=e=>{e.preventDefault();dz.classList.add('on');};
 dz.ondragleave=()=>dz.classList.remove('on');
 dz.ondrop=e=>{e.preventDefault();dz.classList.remove('on');read(e.dataTransfer.files[0]);};
}

function openMove(pid){
 const opts=live().map(p=>({v:p.id,l:`${p.name} (${nf(p.qty)} in stock)`}));
 if(!opts.length)return toast('Add a product first','err');
 form({title:'Record stock movement',save:'Record',fields:[
  {k:'productId',label:'Product',type:'select',value:pid||opts[0].v,options:opts,full:true},
  {k:'type',label:'Type',type:'select',value:'in',options:[{v:'in',l:'Stock in'},{v:'out',l:'Stock out'},{v:'adjust',l:'Adjustment (set counted quantity)'}]},
  {k:'qty',label:'Quantity',type:'number',min:0,step:1,value:1,req:true},
  {k:'reason',label:'Reason',req:true,full:true,value:''}],
  submit:async d=>{
   const p=db.products.find(x=>x.id===d.productId);
   if(!p) fail('productId','Choose a product');
   if(!Number.isInteger(d.qty)) fail('qty','Whole numbers only');
   if(d.type!=='adjust'&&d.qty<1) fail('qty','Enter at least 1');
   await commit(()=>repo.recordMovement(p.id,d.type,d.qty,d.reason),null);
   const now=db.products.find(x=>x.id===p.id);
   toast(`${p.name} now at ${nf(now?now.qty:0)} units`);
  }});
}
async function archive(id){
 const p=db.products.find(x=>x.id===id);
 try{ await commit(()=>repo.setArchived(id,!p.archived), p.archived?'Product restored':'Product archived'); }
 catch(e){ toast(friendlyError(e),'err'); }
}
async function delProd(id){
 const p=db.products.find(x=>x.id===id);
 if(!await ask(`Delete “${p.name}”? This cannot be undone.`))return;
 try{ await commit(()=>repo.deleteProduct(id),'Product deleted'); }
 catch(e){ toast(friendlyError(e),'err'); }
}
function catForm(c){
 form({title:c?'Rename category':'New category',save:c?'Save':'Create category',fields:[{k:'name',label:'Category name',req:true,value:c?.name||''}],
  submit:async d=>{
   if(db.categories.some(x=>x.id!==c?.id&&x.name.toLowerCase()===d.name.toLowerCase())) fail('name','A category with this name already exists');
   await commit(()=>repo.saveCategory(d.name,c),c?'Category renamed':'Category created');
  }});
}
async function delCat(id){
 const c=db.categories.find(x=>x.id===id),n=db.products.filter(p=>p.categoryId===id).length;
 if(n)return toast(`Move or delete the ${n} product${n>1?'s':''} in “${c.name}” first`,'err');
 if(!await ask(`Delete category “${c.name}”?`))return;
 try{ await commit(()=>repo.deleteCategory(id),'Category deleted'); }
 catch(e){ toast(friendlyError(e),'err'); }
}
function supForm(s){
 form({title:s?'Edit supplier':'New supplier',save:s?'Save':'Add supplier',fields:[
  {k:'name',label:'Supplier name',req:true,value:s?.name||''},
  {k:'contact',label:'Contact person',value:s?.contact||''},
  {k:'email',label:'Email',type:'email',value:s?.email||''},
  {k:'phone',label:'Phone',value:s?.phone||''},
  {k:'address',label:'Address',full:true,value:s?.address||''}],
  submit:async d=>{
   if(d.email&&!/^\S+@\S+\.\S+$/.test(d.email)) fail('email','Enter a valid email');
   if(db.suppliers.some(x=>x.id!==s?.id&&x.name.toLowerCase()===d.name.toLowerCase())) fail('name','A supplier with this name already exists');
   await commit(()=>repo.saveSupplier(d,s),s?'Supplier updated':'Supplier added');
  }});
}
async function delSup(id){
 const s=db.suppliers.find(x=>x.id===id),n=db.products.filter(p=>p.supplierId===id).length;
 if(n)return toast(`${n} product${n>1?'s use':' uses'} “${s.name}”. Reassign ${n>1?'them':'it'} first.`,'err');
 if(!await ask(`Delete supplier “${s.name}”?`))return;
 try{ await commit(()=>repo.deleteSupplier(id),'Supplier deleted'); }
 catch(e){ toast(friendlyError(e),'err'); }
}
async function resetDemo(){if(!await ask('Reset demo data? Your edits in this browser will be replaced with the sample workspace.','Reset'))return;db=seed();save();render();toast('Demo data reset');}

function openDetail(id){
 const p=db.products.find(x=>x.id===id);if(!p)return;
 const H=db.moves.filter(m=>m.productId===id).slice(0,6);
 const d=$('#det');d.className='dlg wide';
 d.innerHTML=`<div class="dh">${thumb(p)}<div style="min-width:0"><h2>${esc(p.name)}</h2><div class="muted sm">${esc(p.sku)} · ${esc(cat(p.categoryId))} · ${esc(sup(p.supplierId))}</div></div>${pill(p)}</div><div class="dstats">${[['In stock',nf(p.qty)+' units'],['Reorder at',nf(p.reorder)],['Stock value',inr(val(p))],['Purchase cost',inr(p.cost)],['Selling price',inr(p.price)],['Last updated',fdate(p.updated)]].map(([k,v])=>`<div><span class="muted sm">${k}</span><b>${v}</b></div>`).join('')}</div>${p.desc?`<p class="sub" style="margin:0 0 16px">${esc(p.desc)}</p>`:''}<h3>Recent movements</h3>${H.length?H.map(m=>`<div class="li"><div><span class="pill ${TC[m.type]}">${TL[m.type]}</span> <span class="muted sm">${esc(m.reason)}</span></div><span class="num">${sg(m)}${nf(m.qty)}</span></div>`).join(''):'<p class="muted sm">No movements recorded for this product yet.</p>'}<menu><button class="btn ghost" type="button" data-close-det>Close</button><button class="btn ghost" type="button" data-act="move" data-id="${p.id}">Record stock</button><button class="btn" type="button" data-act="edit" data-id="${p.id}">Edit product</button></menu>`;
 d.showModal();
}
function exportCSV(name,text){
 const d=$('#ex');d.className='dlg';
 const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv'}));
 d.innerHTML=`<form method="dialog"><h2>Export ready</h2><p class="muted sm">Download the CSV, or copy the text below.</p><textarea readonly rows="9" id="cvt" style="width:100%;font-size:12.5px">${esc(text)}</textarea><menu><button class="btn ghost" value="close">Close</button><button class="btn ghost" id="cpy" type="button">Copy</button><a class="btn" href="${url}" download="${name}">${ic('download',16)}Download</a></menu></form>`;
 d.showModal();
 $('#cpy').onclick=async()=>{try{await navigator.clipboard.writeText(text);toast('CSV copied');}catch{$('#cvt').select();toast('Press Ctrl+C to copy','err');}};
}
const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
const toCSV=(h,rows)=>[h,...rows].map(r=>r.map(cell).join(',')).join('\n');
const productsCSV=()=>toCSV(['SKU','Name','Category','Supplier','Quantity','Purchase cost (INR)','Selling price (INR)','Stock value (INR)','Status','Reorder threshold','Last updated'],productList().map(p=>[p.sku,p.name,cat(p.categoryId),sup(p.supplierId),p.qty,p.cost,p.price,val(p),p.archived?'Archived':STL[st(p)],p.reorder,fdate(p.updated)]));
const movesList=()=>db.moves.filter(m=>!ui.mtype||m.type===ui.mtype);
const movesCSV=()=>toCSV(['Date','Product','Type','Quantity','Previous stock','Updated stock','Reason'],movesList().map(m=>[fdate(m.at),pname(m.productId),TL[m.type],m.qty,m.prev,m.next,m.reason]));

function productList(){
 let L=db.products.filter(p=>ui.stock==='archived'?p.archived:!p.archived);
 const q=ui.q.trim().toLowerCase();
 if(q)L=L.filter(p=>p.name.toLowerCase().includes(q)||p.sku.toLowerCase().includes(q));
 if(ui.cat)L=L.filter(p=>p.categoryId===ui.cat);
 if(ui.stock&&ui.stock!=='archived')L=L.filter(p=>st(p)===ui.stock);
 const k={name:p=>p.name.toLowerCase(),qty:p=>p.qty,price:p=>p.price}[ui.sort];
 return L.sort((a,b)=>{const x=k(a),y=k(b);return(x>y?1:x<y?-1:0)*ui.dir;});
}

function drawList(){
 const el=$('#plist');if(!el)return;
 if(ui.route==='movements')return drawMoves(el);
 const L=productList(),pages=Math.max(1,Math.ceil(L.length/PER));
 ui.page=Math.min(Math.max(1,ui.page),pages);
 const S=L.slice((ui.page-1)*PER,ui.page*PER);
 const th=(k,l,c='')=>`<th class="${c}"><button class="sortb" data-act="sort" data-s="${k}" aria-sort="${ui.sort===k?(ui.dir>0?'ascending':'descending'):'none'}">${l}${ui.sort===k?(ui.dir>0?' ↑':' ↓'):''}</button></th>`;
 const head=`<thead><tr>${th('name','Product')}<th>Category</th><th class="opt">Supplier</th>${th('qty','Qty','num')}<th class="num opt">Cost</th>${th('price','Price','num')}<th class="num">Value</th><th>Status</th><th></th></tr></thead>`;
 const row=p=>`<tr><td><div class="prod">${thumb(p)}<div><button class="linkb" data-act="detail" data-id="${p.id}"><b>${esc(p.name)}</b></button><div class="muted sm">${esc(p.sku)}</div></div></div></td><td>${esc(cat(p.categoryId))}</td><td class="opt">${esc(sup(p.supplierId))}</td><td class="num">${nf(p.qty)}</td><td class="num opt">${inr(p.cost)}</td><td class="num">${inr(p.price)}</td><td class="num">${inr(val(p))}</td><td>${pill(p)}</td><td><div class="acts-c">${RA(p)}</div></td></tr>`;
 const card=p=>`<article class="card pc">${thumb(p)}<div><button class="linkb" data-act="detail" data-id="${p.id}"><b>${esc(p.name)}</b></button><div class="muted sm">${esc(p.sku)} · ${esc(cat(p.categoryId))}</div></div><div class="pm"><span>${nf(p.qty)} units</span>${pill(p)}</div><div class="pm muted sm"><span>${inr(p.price)}</span><span>Value ${inr(val(p))}</span></div><div class="acts-c">${RA(p)}</div></article>`;
 let html;
 if(!L.length)html=db.products.length?empty('No products match these filters','Try a different search or clear the filters.',B('clear','Clear filters','','ghost')):empty('No products yet','Add your first product to start tracking stock.',B('new-product','Add product','plus'));
 else if(ui.view==='grid')html=`<div class="cards">${S.map(card).join('')}</div>`;
 else html=`<div class="card tw"><table class="tbl">${head}<tbody>${S.map(row).join('')}</tbody></table></div>`;
 el.innerHTML=`<p class="muted sm count">${nf(L.length)} ${L.length===1?'product':'products'}</p>${html}${L.length>PER?`<div class="pg"><button class="btn ghost sm" data-act="page" data-d="-1" ${ui.page<=1?'disabled':''}>Previous</button><span class="muted sm">Page ${ui.page} of ${pages}</span><button class="btn ghost sm" data-act="page" data-d="1" ${ui.page>=pages?'disabled':''}>Next</button></div>`:''}`;
}

function drawMoves(el){
 const M=movesList();
 el.innerHTML=`<p class="muted sm count">${nf(M.length)} ${M.length===1?'transaction':'transactions'}, newest first${M.length>60?' · showing the latest 60':''}</p>`+(M.length?`<div class="card tw"><table class="tbl"><thead><tr><th>Date</th><th>Product</th><th>Type</th><th class="num">Qty</th><th class="num opt">Stock before → after</th><th class="opt">Reason</th></tr></thead><tbody>${M.slice(0,60).map(m=>`<tr><td class="muted sm">${fdate(m.at)}</td><td><b>${esc(pname(m.productId))}</b></td><td><span class="pill ${TC[m.type]}">${TL[m.type]}</span></td><td class="num">${sg(m)}${nf(m.qty)}</td><td class="num opt">${nf(m.prev)} → ${nf(m.next)}</td><td class="opt">${esc(m.reason)}</td></tr>`).join('')}</tbody></table></div>`:empty('No transactions yet','Record stock in, stock out or an adjustment to start the history.',B('new-move','Record movement','plus')));
}

function donut(parts,T){
 let off=0;const C=2*Math.PI*52;
 const segs=parts.map(p=>{const len=p.v/T*C;const s=`<circle r="52" cx="70" cy="70" fill="none" stroke="${p.c}" stroke-width="18" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" class="seg" data-tip="${esc(p.l)} · ${inr(p.v)} · ${Math.round(p.v/T*100)}%"></circle>`;off+=len;return s;}).join('');
 return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="Stock value by category"><g transform="rotate(-90 70 70)">${segs}</g></svg>`;
}

function overviewView(){
 const L=live(),units=L.reduce((a,p)=>a+p.qty,0),value=L.reduce((a,p)=>a+val(p),0);
 const low=L.filter(p=>st(p)==='low'),out=L.filter(p=>st(p)==='out');
 const M=[['Products',L.length,'n'],['Units in stock',units,'n'],['Inventory value',value,'inr'],['Low stock',low.length,'n'],['Out of stock',out.length,'n'],['Suppliers',db.suppliers.length,'n']];
 const agg=db.categories.map((c,i)=>{const G=L.filter(p=>p.categoryId===c.id);return{l:c.name,c:PAL[i%PAL.length],v:G.reduce((a,p)=>a+val(p),0),u:G.reduce((a,p)=>a+p.qty,0)};});
 const tv=agg.reduce((a,c)=>a+c.v,0),withV=agg.filter(c=>c.v>0);
 const donutH=tv?`<div class="dwrap"><div class="dpos">${donut(withV,tv)}<div class="dc"><b>${inr(tv)}</b><span>Total value</span></div></div><div class="leg">${withV.map(c=>`<div><span class="dot" style="background:${c.c}"></span>${esc(c.l)}<span class="muted sm" style="margin-left:auto">${Math.round(c.v/tv*100)}%</span></div>`).join('')}</div></div>`:empty('No stock value yet','Add products with a cost and quantity to see the split.');
 const mu=Math.max(1,...agg.map(c=>c.u));
 const barsH=agg.map(c=>`<div class="bar-row" data-tip="${esc(c.l)} · ${nf(c.u)} units"><span>${esc(c.l)}</span><div class="track"><i style="width:${c.u/mu*100}%;background:${c.c}"></i></div><b class="num">${nf(c.u)}</b></div>`).join('')||empty('No categories yet','Create categories to compare stock.');
 const D=[...Array(7)].map((_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);const a=d.getTime(),b=a+864e5,ms=db.moves.filter(m=>{const t=Date.parse(m.at);return t>=a&&t<b;});return{l:d.toLocaleDateString('en-IN',{weekday:'short'}),i:ms.filter(m=>m.type==='in').reduce((x,m)=>x+m.qty,0),o:ms.filter(m=>m.type==='out').reduce((x,m)=>x+m.qty,0)};});
 const mx=Math.max(1,...D.flatMap(d=>[d.i,d.o]));
 const cols=`<div class="cols">${D.map(d=>`<div class="col" data-tip="${d.l} · In ${nf(d.i)} · Out ${nf(d.o)}"><i style="height:${d.i/mx*100}%;background:var(--brand-2)"></i><i style="height:${d.o/mx*100}%;background:var(--amber)"></i></div>`).join('')}</div><div class="xl">${D.map(d=>`<span>${d.l}</span>`).join('')}</div>`;
 const alerts=[...low,...out].sort((a,b)=>a.qty-b.qty).slice(0,6).map(p=>`<div class="li"><div><b>${esc(p.name)}</b><div class="muted sm">${nf(p.qty)} left · reorder at ${nf(p.reorder)}</div></div>${B('move','Record stock','','ghost sm',p.id)}</div>`).join('')||empty('All stocked up','No products are low or out of stock.');
 const recent=db.moves.slice(0,6).map(m=>`<div class="li"><div><b>${esc(pname(m.productId))}</b><div class="muted sm">${fdate(m.at)}</div></div><span class="num">${sg(m)}${nf(m.qty)}</span></div>`).join('')||empty('No transactions yet','Stock movements will appear here.');
 const top=[...L].sort((a,b)=>val(b)-val(a)).slice(0,5).map(p=>`<div class="li"><div><b>${esc(p.name)}</b><div class="muted sm">${esc(cat(p.categoryId))}</div></div><span class="num">${inr(val(p))}</span></div>`).join('')||empty('No products yet','Add products to rank them by value.');
 const added=[...L].sort((a,b)=>Date.parse(b.created)-Date.parse(a.created)).slice(0,4).map(p=>`<div class="li"><div><b>${esc(p.name)}</b><div class="muted sm">${esc(p.sku)}</div></div><span class="muted sm">${new Date(p.created).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span></div>`).join('')||empty('Nothing added yet','New products will show here.');
 return hd('Overview',`${esc(db.workspace)} · ${L.length} active products`,B('new-move','Record movement','arrows','ghost')+B('new-product','Add product','plus'))
  +banner()
  +`<div class="grid6">${M.map(([k,v,f])=>`<div class="card metric"><div class="k">${k}</div><div class="v" data-count="${v}" data-fmt="${f}">${f==='inr'?inr(v):nf(v)}</div></div>`).join('')}</div>`
  +`<div class="row2"><section class="card"><h3>Stock value by category</h3>${donutH}</section><section class="card"><h3>Units by category</h3>${barsH}</section></div>`
  +`<div class="row3"><section class="card"><h3>Stock movement · last 7 days</h3><p class="muted sm" style="margin:0 0 10px"><span class="dot" style="background:var(--brand-2)"></span> Stock in · <span class="dot" style="background:var(--amber)"></span> Stock out</p>${cols}</section><section class="card"><h3>Low-stock alerts</h3>${alerts}</section><section class="card"><h3>Recent transactions</h3>${recent}</section></div>`
  +`<div class="row2"><section class="card"><h3>Most valuable products</h3>${top}</section><section class="card"><h3>Recently added</h3>${added}</section></div>`;
}

function productsView(){
 return hd('Products','Track stock levels, prices and reorder points.',B('export-products','Export CSV','download','ghost')+B('new-product','Add product','plus'))+banner()
 +`<div class="tb"><div class="search">${ic('search',16)}<input type="search" placeholder="Search name or SKU" value="${esc(ui.q)}" data-input="q" aria-label="Search products"></div>
 <select data-input="cat" aria-label="Filter by category"><option value="">All categories</option>${db.categories.map(c=>`<option value="${c.id}"${ui.cat===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</select>
 <select data-input="stock" aria-label="Filter by status">${[['','All statuses'],['in','In stock'],['low','Low stock'],['out','Out of stock'],['archived','Archived']].map(([v,l])=>`<option value="${v}"${ui.stock===v?' selected':''}>${l}</option>`).join('')}</select>
 <div class="seg"><button data-act="view" data-v="table" aria-pressed="${ui.view==='table'}" aria-label="Table view" title="Table view">${ic('list',16)}</button><button data-act="view" data-v="grid" aria-pressed="${ui.view==='grid'}" aria-label="Grid view" title="Grid view">${ic('grid',16)}</button></div></div><div id="plist"></div>`;
}

function movesView(){
 return hd('Stock movements','Every stock in, stock out and adjustment, with the count before and after.',B('export-moves','Export CSV','download','ghost')+B('new-move','Record movement','plus'))+banner()
 +`<div class="tb"><select data-input="mtype" aria-label="Filter by type"><option value="">All types</option>${Object.entries(TL).map(([v,l])=>`<option value="${v}"${ui.mtype===v?' selected':''}>${l}</option>`).join('')}</select></div><div id="plist"></div>`;
}

function categoriesView(){
 const rows=db.categories.map(c=>{const L=db.products.filter(p=>p.categoryId===c.id&&!p.archived);return `<tr><td><b>${esc(c.name)}</b></td><td class="num">${nf(L.length)}</td><td class="num">${nf(L.reduce((a,p)=>a+p.qty,0))}</td><td class="num">${inr(L.reduce((a,p)=>a+val(p),0))}</td><td><div class="acts-c">${IB('cat',c.id,c.name)}</div></td></tr>`;}).join('');
 return hd('Categories','Group products and see what each group is worth.',B('add-cat','New category','plus'))
 +(db.categories.length?`<div class="card tw"><table class="tbl"><thead><tr><th>Category</th><th class="num">Products</th><th class="num">Units</th><th class="num">Stock value</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="card">${empty('No categories yet','Create a category, then assign products to it.',B('add-cat','New category','plus'))}</div>`);
}

function suppliersView(){
 const rows=db.suppliers.map(s=>{const n=db.products.filter(p=>p.supplierId===s.id&&!p.archived).length;return `<tr><td><b>${esc(s.name)}</b><div class="muted sm">${esc(s.address||'')}</div></td><td>${esc(s.contact||'—')}</td><td class="opt">${esc(s.email||'—')}</td><td class="opt">${esc(s.phone||'—')}</td><td class="num">${nf(n)}</td><td><div class="acts-c">${IB('sup',s.id,s.name)}</div></td></tr>`;}).join('');
 return hd('Suppliers','Keep contact details for every product source.',B('add-sup','New supplier','plus'))
 +(db.suppliers.length?`<div class="card tw"><table class="tbl"><thead><tr><th>Supplier</th><th>Contact</th><th class="opt">Email</th><th class="opt">Phone</th><th class="num">Products</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:`<div class="card">${empty('No suppliers yet','Add a supplier so products can be linked to them.',B('add-sup','New supplier','plus'))}</div>`);
}

const VIEWS={overview:overviewView,products:productsView,categories:categoriesView,movements:movesView,suppliers:suppliersView};
function render(){
 if(!db)return;
 const dark=ui.theme==='dark';
 document.documentElement.dataset.theme=ui.theme;
 document.body.classList.toggle('collapsed',!ui.side);
 $('#nav').innerHTML=NAV.map(([r,l,i])=>`<a class="nv" href="#${r}" data-route="${r}" aria-current="${ui.route===r?'page':'false'}" title="${l}" aria-label="${l}">${ic(i)}<span class="lbl">${l}</span></a>`).join('');
 $('#sf').innerHTML=Auth.footerHtml()+`<button class="nv" data-act="theme" title="Switch theme">${ic(dark?'sun':'moon')}<span class="lbl">${dark?'Light mode':'Dark mode'}</span></button><button class="nv" data-act="toggle-side" aria-expanded="${ui.side}" title="Collapse sidebar">${ic('sidebar')}<span class="lbl">Collapse</span></button>`;
 $('#main').innerHTML=`<div class="page">${VIEWS[ui.route]()}</div>`;
 if(ui.route==='products'||ui.route==='movements')drawList();
 if(ui.route==='overview')counts();
}
function counts(){
 document.querySelectorAll('[data-count]').forEach(el=>{
  if(reduce)return;
  const t=+el.dataset.count,f=el.dataset.fmt==='inr'?inr:nf,s=performance.now();
  el.textContent=f(0);
  const tick=n=>{const k=Math.min(1,(n-s)/700),e=1-Math.pow(1-k,3);el.textContent=f(Math.round(t*e));if(k<1)requestAnimationFrame(tick);};
  requestAnimationFrame(tick);
 });
}

function goto(r,q){
 try{if(location.hash!=='#'+r)history.pushState(null,'','#'+r);}catch{}
 ui.route=r;ui.page=1;
 if(q!==undefined){ui.q=q;ui.cat='';ui.stock='';}
 render();
}
const ROUTE=h=>{const r=h.replace('#','');return ROUTES.includes(r)?r:'overview';};

const PALI=(r,l,hint,q='')=>`<button class="pal-i" data-act="pal" data-r="${r}" data-q="${esc(q)}"><span>${esc(l)}</span><span class="muted sm">${esc(hint)}</span></button>`;
function palList(q){
 q=q.trim().toLowerCase();
 const pages=NAV.filter(([,l])=>!q||l.toLowerCase().includes(q)).map(([r,l])=>PALI(r,l,'Go to page'));
 const prods=live().filter(p=>!q||p.name.toLowerCase().includes(q)||p.sku.toLowerCase().includes(q)).slice(0,6).map(p=>PALI('products',p.name,p.sku,p.name));
 $('#plst').innerHTML=[...pages,...prods].join('')||'<p class="muted sm" style="padding:10px">No matches</p>';
}
function openPal(){const d=$('#cmd');$('#cin').value='';palList('');d.showModal();$('#cin').focus();}

const A={
 'toggle-side':()=>{ui.side=!ui.side;try{localStorage.setItem('stockease-side',ui.side?'1':'0');}catch{}render();},
 theme:()=>{ui.theme=ui.theme==='dark'?'light':'dark';try{localStorage.setItem('stockease-theme',ui.theme);}catch{}render();},
 'new-product':()=>openProduct(),
 detail:el=>openDetail(el.dataset.id),
 edit:el=>openProduct(el.dataset.id),
 move:el=>openMove(el.dataset.id),
 'new-move':()=>openMove(),
 archive:el=>archive(el.dataset.id),
 'delete-product':el=>delProd(el.dataset.id),
 'export-products':()=>exportCSV('stockease-products.csv',productsCSV()),
 'export-moves':()=>exportCSV('stockease-movements.csv',movesCSV()),
 view:el=>{ui.view=el.dataset.v;render();},
 sort:el=>{const s=el.dataset.s;ui.dir=ui.sort===s?-ui.dir:1;ui.sort=s;drawList();},
 page:el=>{ui.page+=+el.dataset.d;drawList();},
 clear:()=>{ui.q='';ui.cat='';ui.stock='';render();},
 'add-cat':()=>catForm(),
 'edit-cat':el=>catForm(db.categories.find(c=>c.id===el.dataset.id)),
 'del-cat':el=>delCat(el.dataset.id),
 'add-sup':()=>supForm(),
 'edit-sup':el=>supForm(db.suppliers.find(s=>s.id===el.dataset.id)),
 'del-sup':el=>delSup(el.dataset.id),
 'reset-demo':()=>resetDemo(),
 pal:el=>{$('#cmd').close();goto(el.dataset.r,el.dataset.q||undefined);}
};

document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act],[data-route]');
 if(e.target.closest('[data-close]'))$('#fd').close();
 if(e.target.closest('[data-close-det]'))$('#det').close();
 if(!el)return;
 if(el.closest('#det')&&el.dataset.act!=='detail')$('#det').close();
 if(el.dataset.route){e.preventDefault();return goto(el.dataset.route);}
 const fn=A[el.dataset.act];if(fn)fn(el);
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='cin'){palList(t.value);return;}
 const k=t.dataset.input;if(!k)return;
 ui[k]=t.value;ui.page=1;drawList();
});
document.addEventListener('change',e=>{
 const t=e.target,k=t.dataset.input;if(!k||t.id==='cin')return;
 ui[k]=t.value;ui.page=1;drawList();
});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPal();}
});
$('#cin').addEventListener('keydown',e=>{
 if(e.key==='ArrowDown'){e.preventDefault();$('.pal-i')?.focus();}
 if(e.key==='Enter'){e.preventDefault();$('.pal-i')?.click();}
});
$('#plst').addEventListener('keydown',e=>{
 const its=[...document.querySelectorAll('.pal-i')],i=its.indexOf(document.activeElement);
 if(e.key==='ArrowDown'){e.preventDefault();its[Math.min(i+1,its.length-1)]?.focus();}
 if(e.key==='ArrowUp'){e.preventDefault();i<=0?$('#cin').focus():its[i-1].focus();}
});
window.addEventListener('hashchange',()=>{ui.route=ROUTE(location.hash);render();});
const tip=document.createElement('div');tip.id='tip';document.body.append(tip);
document.addEventListener('pointerover',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.classList.remove('on');return;}tip.textContent=t.dataset.tip;tip.classList.add('on');});
document.addEventListener('pointermove',e=>{if(!tip.classList.contains('on'))return;tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=(e.clientY+16)+'px';});



/* ---------------- Start-up, modes and shared write path ---------------- */
let liveStarted = false;
function showLoading(on){ const el=$('#loading'); if(el) el.hidden=!on; }

// Every write goes through here. Demo writes are saved locally;
// live writes are followed by a fresh read so the screen matches the database.
async function commit(op, okMsg){
 await op();
 if(!db.demo) db = await repo.load();
 save(); render();
 if(okMsg) toast(okMsg,'ok');
}

async function startDemo(){
 repo = LocalRepo;
 Auth.hideGate();
 let saved=null;
 try{ saved=JSON.parse(localStorage.getItem(KEY)); }catch(e){}
 db = (saved && saved.demo && Array.isArray(saved.products)) ? saved : seed();
 db.demo = true;
 ui.route = ROUTE(location.hash);
 render();
}

async function startLive(){
 if(liveStarted) return;
 liveStarted = true;
 Auth.hideGate(); showLoading(true);
 try{
  if(!LiveRepo.client) LiveRepo.connect();
  repo = LiveRepo;
  db = await LiveRepo.load();
 }catch(e){
  liveStarted = false; repo = null; db = null;
  showLoading(false);
  Auth.showGate(friendlyError(e));
  return;
 }
 showLoading(false);
 ui.route = ROUTE(location.hash);
 render();
}

async function boot(){
 let session = null;
 try{ session = await Auth.init(); }
 catch(e){ Auth.showGate(friendlyError(e)); return; }
 if(session && !Auth.inRecovery()) return startLive();
 if(!Auth.inRecovery()) Auth.showGate(Auth.configured() ? '' : 'Accounts are not set up yet. Add your Supabase details to js/config.js (see README). The demo works without setup.');
}

boot();
