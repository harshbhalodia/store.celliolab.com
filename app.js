'use strict';
const params=new URLSearchParams(location.search);
const groups=['All','Filaments','Engineering','Bundles','Boards','Motors','Sensors','Cables','Accessories','Kits','Parts','Equipment'];
let division=Object.hasOwn(divisions,params.get('division'))?params.get('division'):'';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let unit=read('cellio-unit','CAD');
if(!Object.keys(site.rates).includes(unit))unit='CAD';
let group='All', q=$('#q'),filter=$('#colour'),sort=$('#sort'),grid=$('#grid'),modal=$('#modal'),body=$('#contents');
const key='cellio-quote-2',cost=v=>money(v,unit);
const qty=n=>Math.min(9999,Math.max(1,Math.floor(+n)||1));
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let basket=read(key,[]),notes='';
if(!Array.isArray(basket))basket=[];
basket=basket.filter(x=>x&&item(x.id)&&Number.isInteger(x.n)&&x.n>0&&x.n<=9999&&typeof x.detail==='string'&&(!item(x.id).colours||item(x.id).colours.includes(x.c)));
function sync(){save(key,basket);$('#count').textContent=basket.reduce((t,x)=>t+x.n,0)}
sync();
$('#groups').innerHTML=groups.map(g=>'<button data-group="'+g+'">'+g+'</button>').join('');
$('#divisions').innerHTML=Object.entries({'':'All divisions',...divisions}).map(([id,name])=>'<button data-division="'+id+'">'+name+'</button>').join('');
$$('[data-division]').forEach(b=>b.onclick=()=>{division=b.dataset.division;draw()});
filter.innerHTML+=colours.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('');
$('#currency').value=unit;
function draw(){
 const term=q.value.trim().toLowerCase(),tone=filter.value;
 $$('#groups button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===group));
 const variants=p=>p.colours||(p.id==='bundle'?item('pla').colours:[]);
 $$('[data-division]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.division===division));
 const data=products.filter(p=>(!division||p.div.includes(division))&&(group==='All'||group===p.family||(group==='Filaments'&&p.colours)||(group==='Engineering'&&['cf','tpu'].includes(p.id)))&&
 (tone===''||variants(p).includes(+tone))&&
 term.split(/\s+/).every(w=>[p.name,p.family,p.use,p.tag,spec(p),p.colours?'filaments':'',...(p.options||[]),...variants(p).map(i=>colours[i][0])].join(' ').toLowerCase().includes(w)));
 if(sort.value==='az')data.sort((a,b)=>a.name.localeCompare(b.name));
 if(['asc','desc'].includes(sort.value))data.sort((a,b)=>!a.price||!b.price?!a.price-!b.price:(a.price-b.price)*(sort.value==='asc'?1:-1));
 $('#results').textContent=data.length+' product'+(data.length===1?'':'s')+' · '+unit+' estimates · Before tax & delivery';
 $('#reset').hidden=!(term||tone||sort.value||group!=='All'||division);
 grid.innerHTML=data.map(p=>card(p,true,tone!==''?+tone:p.colours?.find(i=>colours[i][0].toLowerCase().split(' ').some(w=>term.includes(w))),unit)).join('')||'<p class="empty">No matching products. Try another search or clear the filters.</p>';
}
function selectGroup(g,scroll=true){
 group=g;q.value=filter.value=sort.value='';draw();
 if(scroll)$('#catalogue').scrollIntoView();
}
$$('[data-group]').forEach(b=>b.onclick=()=>selectGroup(b.dataset.group));
$('#reset').onclick=()=>{division='';selectGroup('All',false)};
$('#lookup').onclick=()=>{$('#catalogue').scrollIntoView();q.focus({preventScroll:true})};
q.oninput=sort.onchange=filter.onchange=draw;
$('#currency').onchange=e=>{unit=e.target.value;save('cellio-unit',unit);draw()};
const counter=(n,label)=>`<div class="quantity"><button type="button" aria-label="Decrease ${label}" data-step="-1">${icon('minus')}</button><input aria-label="${label}" type="number" min="1" max="9999" step="1" value="${n}" required><button type="button" aria-label="Increase ${label}" data-step="1">${icon('plus')}</button></div>`;
function steps(root,onchange){
 const input=$('input',root);
 $$('[data-step]',root).forEach(b=>b.onclick=()=>{input.value=qty(+input.value+Number(b.dataset.step));onchange(+input.value)});
 input.onchange=()=>{input.value=qty(input.value);onchange(+input.value)};
}
function showDialog(html,cart=false){
 modal.classList.toggle('cart',cart);body.innerHTML=html;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 $('.close').focus({preventScroll:true});
}
$('.close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
function openProduct(p,c,n=1,plan=''){
 if(p.colours&&!p.colours.includes(c))c=p.colours[0];
 const bundle=p.id==='bundle',set=[0,1,2,3,5];
 let variant='',image='';
 if(bundle){
  image='<div class="pack">'+set.map(i=>'<img src="assets/reel-'+i+'.webp" alt="">').join('')+'</div>';
  variant='<div class="pick">'+set.map((v,j)=>'<label>#'+(j+1)+'<select aria-label="Spool '+(j+1)+'">'+item('pla').colours.map(i=>'<option value="'+i+'" '+(i===v?'selected':'')+'>'+colours[i][0]+'</option>').join('')+'</select></label>').join('')+'</div>';
 }else{
  image='<img src="'+pic(p,c)+'" alt="'+p.name+'">';
  if(p.colours)variant='Colour · <b id="colourName">'+colours[c][0]+'</b><div class="swatches">'+p.colours.map(i=>swatch(i,c)).join('')+'</div>';
  else if(p.options)variant='<label>'+({plate:'Plate size',hotend:'Nozzle diameter',dryer:'Destination'})[p.id]+'<select>'+p.options.map(v=>'<option>'+v+'</option>').join('')+'</select></label>';
 }
 showDialog(`<div class="product"><div class="visual ${p.colours?'spool':''}">${image}</div>
 <div class="info"><div class="label">${p.tag}</div><h2 id="dialog-title">${p.name}</h2><div class="muted">${spec(p)}</div>
 <p>${p.use}</p><div class="variant">${variant}</div>
 ${plan?'<b>'+plan+' estimate · '+n+' spools</b>':''}
 <div class="price"><span id="amount"></span> <span>${p.price?unit+' estimate':''}</span></div>
 <div class="buy">${counter(n,bundle?'Number of packs':'Quantity')}<button class="btn fire" id="add">Add to quote ${icon('plus')}</button></div>
 <div class="small" id="each"></div><p class="small">${p.check}</p><div class="muted">Illustrative image · Price and availability to be confirmed.</div></div></div>`);
 $$('.variant .swatch').forEach(b=>b.onclick=()=>{
  c=+b.dataset.colour;$('#colourName').textContent=colours[c][0];$('.visual img').src=pic(p,c);
  $$('.variant .swatch').forEach(x=>x.setAttribute('aria-pressed',b===x));
 });
 if(bundle)$$('.variant select').forEach((s,i)=>s.onchange=()=>{set[i]=+s.value;$$('.pack img')[i].src='assets/reel-'+set[i]+'.webp'});
 function refresh(v){
  n=v;$('#amount').textContent=p.price?cost(n*p.price):'Price on request';$('#amount').style='font-size:24px;font-weight:bold';
  $('#each').textContent=!p.price?'':cost(p.price)+' per '+(bundle?'pack · '+(n*5)+' kg total':p.colours?'spool':'unit');
 }
 steps($('.quantity'),refresh);refresh(n);
 $('#add').onclick=()=>{
  const detail=(bundle?set.map(i=>colours[i][0]).join(' / '):p.colours?colours[c][0]:$('.variant select')?.value??'Specification to confirm')+(plan?' · '+plan:'');
  const match=basket.find(x=>x.id===p.id&&x.detail===detail);
  if(match&&match.n+n<=9999)match.n+=n;else basket.push({id:p.id,c:p.colours?c:null,n,detail});
  sync();cart();
 };
}
const total=()=>basket.reduce((t,x)=>t+x.n*(item(x.id).price||0),0);
const line=x=>item(x.id).price?cost(x.n*item(x.id).price):'Price on request';
function summary(){
 return ['Hello Cellio Lab,','','Please quote the following items and confirm availability, compatibility, tax, shipping and lead time.','',
 ...basket.map(x=>x.n+' × '+item(x.id).name+' ('+spec(item(x.id))+') — '+x.detail+' — '+line(x)),
 '','Catalogue estimate in '+unit+' before tax and shipping: '+cost(total()),'','Project details',notes||'[Add printer model, delivery location, timing and any purchasing requirements.]','','Thank you.'].join('\n');
}
function totals(){
 $('#sum').textContent=cost(total())+' '+unit+(basket.some(x=>!item(x.id).price)?' + quoted items':'');
 const link=$('#send');link.href=contact('Cellio Lab | Quote request',summary());
 link.hidden=link.href.length>1900;link.style.display=link.hidden?'none':'flex';
 $('#hint').textContent=(link.hidden?'Long list — download and attach it in an email to ':'Send from your own email app to ')+site.email+'. No orders or payments are processed here.';
}
function cart(){
 if(!basket.length){
  showDialog('<h2 id="dialog-title">Your quote list</h2><p>Add a product or build a five-spool pack to get started.</p><button class="btn fire" id="browse">Browse the catalogue</button>',true);
  $('#browse').onclick=()=>{modal.close();selectGroup('All')};return;
 }
 showDialog(`<h2 id="dialog-title">Your quote list</h2><p>Saved in this browser when storage is available.</p>
 ${basket.map((x,i)=>`<div class="lineitem"><img src="${x.id==='bundle'?'assets/spectrum.webp':pic(item(x.id),x.c)}" alt=""><div>
 <div class="row"><b>${item(x.id).name}</b><strong>${line(x)}</strong></div>
 <div class="muted">${escapeHTML(x.detail)}</div>
 <div class="row">${counter(x.n,'Quantity for '+item(x.id).name)}<button class="remove">Remove</button></div></div></div>`).join('')}
 <div class="row totals">Estimate <strong id="sum"></strong></div>
 <label>Project details (optional)<textarea id="notes" rows="3" maxlength="1200" placeholder="Printer model, delivery city, deadline, repeat supply or school PO requirements"></textarea></label>
 <p class="small">Shipping and taxes are extra. ${unit==='CAD'?'':'Currency conversions are illustrative. '}<span id="hint"></span></p>
 <div class="actions"><a class="btn fire" id="send">Open email draft ${icon('mail')}</a><button class="btn line" id="download">Download list</button></div>
 <button class="text" id="more">${icon('back')} Continue browsing</button>`,true);
 $$('.lineitem').forEach((el,i)=>{
  steps($('.quantity',el),n=>{basket[i].n=n;$('strong',el).textContent=line(basket[i]);sync();totals()});
  $('.remove',el).onclick=()=>{basket.splice(i,1);sync();cart()};
 });
 $('#more').onclick=()=>modal.close();
 $('#notes').value=notes;$('#notes').oninput=e=>{notes=e.target.value;totals()};
 $('#download').onclick=()=>{
  const a=document.createElement('a');a.download='Cellio-quote-request.txt';
  a.href=URL.createObjectURL(new Blob(['To: '+site.email+'\n\n'+summary()],{type:'text/plain;charset=utf-8'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 };
 totals();
}
$('#bag').onclick=cart;$$('[data-pack]').forEach(b=>b.onclick=()=>openProduct(item('bundle')));
bindCards(grid,openProduct);
const first=params.get('group'),initial=item(params.get('product'));
if(groups.includes(first))selectGroup(first);else draw();
if(initial)openProduct(initial,params.has('colour')?+params.get('colour'):undefined,qty(params.get('qty')),params.get('plan')==='farm'?'Print farm':params.get('plan')==='class'?'School':'');
