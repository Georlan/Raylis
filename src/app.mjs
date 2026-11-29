import {CATEGORIES,PAGE_SIZE,cleanProducts,selectProducts,categoryCounts,paginate,createDemoProducts,sanitizeImageSrc} from "./catalog.mjs";
import {CONTACT, productInquiryLink} from "./contacts.mjs";
// Iconografia funcional: não simula fotografias de produtos.
const icons = {
  chas:'<path d="M4 10h14v4a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6zM18 11h2a2 2 0 0 1 0 4h-2M8 7c-2-2 2-3 0-5M13 7c-2-2 2-3 0-5"/>',
  suplementos:'<path d="M8 3h8v4H8zM9 7v2l-3 3v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8l-3-3V7M6 14h12M10 17h4"/>',
  vitaminas:'<path d="M8 4a5 5 0 0 1 7 0l5 5a5 5 0 0 1-7 7l-5-5a5 5 0 0 1 0-7zM10 13l7-7M4 15h4M6 13v4"/>',
  alimentos:'<path d="M3 13h18a9 9 0 0 1-18 0zM8 10c-2-3 2-6 4-7 1 4 0 6-4 7zM15 10c0-3 3-4 5-4 0 3-2 5-5 4z"/>',
  cuidados:'<path d="M8 3h8M12 3v5M8 8h8l2 4v8H6v-8zM9 14h6M12 12v4"/>',
  outros:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'
};
function categoryIcon(id){
  return '<svg class="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[id]||icons.outros)+'</svg>';
}

const $ = id => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const demoMode = params.get("demo") === "1";
const categoryIds = new Set(CATEGORIES.map(item=>item.id));
const validAvailability = new Set(["all","available","inquiry"]);
const validSorts = new Set(["relevance","name-asc","name-desc","photos"]);
const state = {
  q:params.get("q") || "",
  category:categoryIds.has(params.get("categoria"))?params.get("categoria"):"",
  brand:params.get("marca") || "",
  family:params.get("tipo") || "",
  photos:params.get("fotos")==="1",
  availability:validAvailability.has(params.get("status"))?params.get("status"):"all",
  sort:validSorts.has(params.get("ordem"))?params.get("ordem"):"relevance",
  shown:PAGE_SIZE
};
let catalogItems = [];
let loadError = false;
let searchTimer;
const escapeHtml = value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const categoryName = id => CATEGORIES.find(cat=>cat.id===id)?.name || "Outros";
// Presentation only: retain original name and SKU for lookup and WhatsApp.
function displayName(item){
  const name=String(item.name||"");
  if(name!==name.toLocaleUpperCase("pt-BR"))return name;
  const keep=new Set(["WHEY","BCAA","HMB","DHA","EPA","MCT","Q10","SKU","UHT","CBD","D3","B12","B6","B2","B1","PC","CX","SC","FD","RN","KE","PF","INT","ORG","S","C"]);
  const small=new Set(["de","da","do","das","dos","e","com","sem","em","para","a","ao"]);
  let out=name.split(/(\s+|[/.()])/).map((word,i)=>{
    if(!word||/^\s+$|^[/.()]$/.test(word)||keep.has(word)||/\d/.test(word))return word;
    const low=word.toLocaleLowerCase("pt-BR");
    return i>0&&small.has(low)?low:low.charAt(0).toLocaleUpperCase("pt-BR")+low.slice(1);
  }).join("");
  if(item.brand){
    const pos=out.toLocaleLowerCase("pt-BR").indexOf(item.brand.toLocaleLowerCase("pt-BR"));
    if(pos>=0)out=out.slice(0,pos)+item.brand+out.slice(pos+item.brand.length);
  }
  return out;
}
const statusName = status => ({"available":"Disponível","inquiry":"Sob consulta","unavailable":"Indisponível"})[status] || "A confirmar";
function setupContactLinks(){
  document.querySelectorAll('[data-contact="whatsapp"]').forEach(link=>link.href=CONTACT.whatsappUrl);
  document.querySelectorAll('[data-contact="instagram"]').forEach(link=>link.href=CONTACT.instagramUrl);
}

function syncUrl(){
  const url=new URL(window.location.href);
  const fields={q:state.q,categoria:state.category,marca:state.brand,tipo:state.family,fotos:state.photos?"1":"",status:state.availability==="all"?"":state.availability,ordem:state.sort==="relevance"?"":state.sort};
  Object.entries(fields).forEach(([key,value])=>value?url.searchParams.set(key,value):url.searchParams.delete(key));
  window.history.replaceState(null,"",url.pathname+url.search+url.hash);
}
function setState(patch){
  Object.assign(state,patch,{shown:PAGE_SIZE});
  render();
  syncUrl();
}
function clearFilters(){setState({q:"",category:"",brand:"",family:"",photos:false,availability:"all",sort:"relevance"});}

function renderTiles(){
  const counts=categoryCounts(catalogItems);
  $("category-tiles").innerHTML=CATEGORIES.map(cat=>`
    <button class="category-tile ${state.category===cat.id?"active":""}" type="button" data-tile="${cat.id}" aria-label="Explorar ${escapeHtml(cat.name)}" aria-pressed="${state.category===cat.id}">
      <span class="tile-visual">${categoryIcon(cat.id)}</span>
      <span class="tile-name">${escapeHtml(cat.name)}${catalogItems.length?'<small>'+counts[cat.id]+' itens</small>':""}</span><span class="tile-arrow" aria-hidden="true">›</span>
    </button>`).join("");
}
function renderQuickCategories(){
  const cats=[{id:"",name:"Todos"},...CATEGORIES];
  $("quick-categories").innerHTML=cats.map(cat=>`
    <button class="quick-category ${state.category===cat.id?"active":""}" type="button" data-quick-category="${cat.id}" aria-pressed="${state.category===cat.id}">${escapeHtml(cat.name)}</button>
  `).join("");
}
function renderBrands(){
  const brands=[...new Set(catalogItems.map(item=>item.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  if(state.brand && !brands.includes(state.brand)) state.brand="";
  $("brand-select").innerHTML='<option value="">Todas as marcas</option>'+brands.map(brand=>`<option value="${escapeHtml(brand)}">${escapeHtml(brand)}</option>`).join("");
  $("brand-select").value=state.brand;
  $("brand-select").disabled=brands.length===0;
}
function renderCategories(){
  const counts=categoryCounts(catalogItems,state);
  const all=[{id:"",name:"Todas as categorias",count:counts.all},...CATEGORIES.map(c=>({...c,count:counts[c.id]}))];
  $("filter-categories").innerHTML=all.map(item=>`
    <button class="filter-cat ${state.category===item.id?"active":""}" data-category="${escapeHtml(item.id)}" type="button" aria-pressed="${state.category===item.id}">
      <span>${escapeHtml(item.name)}</span><span>${item.count}</span>
    </button>`).join("");
}
function renderActiveFilters(){
  const tags=[];
  if(state.q) tags.push({field:"q",label:`Busca: ${state.q}`});
  if(state.category) tags.push({field:"category",label:categoryName(state.category)});
  if(state.family) tags.push({field:"family",label:state.family});
  if(state.photos) tags.push({field:"photos",label:"Com foto"});
  if(state.brand) tags.push({field:"brand",label:state.brand});
  if(state.availability!=="all") tags.push({field:"availability",label:statusName(state.availability)});
  $("active-filters").innerHTML=tags.map(tag=>`<button class="filter-chip" type="button" data-remove="${tag.field}" aria-label="Remover filtro ${escapeHtml(tag.label)}">${escapeHtml(tag.label)} ×</button>`).join("");
}
function renderCard(item){
  const image=sanitizeImageSrc(item.imageUrl);
  return `<article class="product-card ${image?"has-photo":"no-photo"}" data-product-id="${escapeHtml(item.id)}">
    <div class="product-visual">
      ${item.demo?'<span class="product-tag">EXEMPLO FICTÍCIO</span>':""}
      ${image?`<img class="product-image" loading="lazy" src="${escapeHtml(image)}" data-category-id="${escapeHtml(item.categoryId)}" alt="${escapeHtml(item.name)}" />`:`<span class="product-placeholder">${categoryIcon(item.categoryId)}<span>Sem foto</span></span>`}
    </div>
    <div class="product-card-body">
      <span class="product-category">${escapeHtml(item.brand||categoryName(item.categoryId))}</span>
      <h3 class="product-name">${escapeHtml(displayName(item))}</h3>
      <p class="product-meta">${item.demo?"Apenas demonstração":escapeHtml(statusName(item.status))}${!image&&!item.demo?" · Sem foto":""}</p>
      <button class="product-view" type="button" data-product-id="${escapeHtml(item.id)}">Ver detalhes <svg class="action-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
    </div>
  </article>`;
}
function renderFamilies(){
  const options=[...new Set(catalogItems.filter(i=>!state.category||i.categoryId===state.category).flatMap(i=>(i.tags||[]).slice(0,1)))].filter(Boolean).sort((a,b)=>a.localeCompare(b,"pt-BR"));
  if(state.family&&!options.includes(state.family))state.family="";
  $("family-select").innerHTML='<option value="">Todos os tipos</option>'+options.map(f=>`<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join("");
  $("family-select").value=state.family;
}
function renderDiscovery(){
  const terms=["Creatina","Chá","Castanhas","Granola"];
  $("search-shortcuts").innerHTML=terms.filter(q=>selectProducts(catalogItems,{q}).length).map(q=>`<button type="button" data-search-term="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join("");
  const photos=catalogItems.filter(i=>sanitizeImageSrc(i.imageUrl));
  const picks=[];
  for(const brand of ["Papapá","Liane","Bendu","Fitzei","Okoshi"]){
    const item=photos.find(i=>i.brand===brand);
    if(item)picks.push(item);
  }
  for(const item of photos)if(picks.length<5&&!picks.includes(item))picks.push(item);
  $("featured").hidden=demoMode||!picks.length;
  $("featured-products").innerHTML=picks.map(item=>`<button class="featured-item" type="button" data-product-id="${escapeHtml(item.id)}"><img loading="lazy" src="${escapeHtml(item.imageUrl)}" alt="" width="200" height="200"/><span class="featured-brand">${escapeHtml(item.brand||categoryName(item.categoryId))}</span><span class="featured-name">${escapeHtml(displayName(item))}</span></button>`).join("");
}
function render(){
  if($("search-input").value.trim()!==state.q) $("search-input").value=state.q;
  $("search-clear").hidden=!state.q;
  $("sort-select").value=state.sort;
  $("brand-select").value=state.brand;
  document.querySelectorAll('input[name="availability"]').forEach(input=>input.checked=input.value===state.availability);
  renderFamilies();
  $("photo-only").checked=state.photos;
  $("featured").hidden=demoMode||!$("featured-products").children.length||!!(state.q||state.category||state.brand||state.family||state.photos);
  renderCategories();
  renderQuickCategories();
  renderTiles();
  renderActiveFilters();
  const filterCount=Number(!!state.category)+Number(!!state.brand)+Number(state.availability!=="all")+Number(!!state.family)+Number(state.photos);
  $("filter-badge").textContent=filterCount;
  $("filter-badge").hidden=filterCount===0;
  const items=selectProducts(catalogItems,state);
  const {visible,total,hasMore}=paginate(items,state.shown);
  $("product-grid").innerHTML=visible.map(renderCard).join("");
  $("product-grid").setAttribute("aria-busy","false");
  $("results-count").textContent=loadError?"Não foi possível carregar os produtos.":(!catalogItems.length?"Catálogo em preparação":`${total.toLocaleString("pt-BR")} ${total===1?"produto encontrado":"produtos encontrados"}`);
  $("search-summary").hidden=!state.q;
  $("search-summary").textContent=loadError?"Catálogo temporariamente indisponível":!catalogItems.length?"Catálogo em preparação. Consulte a loja.":total===1?"1 produto encontrado":total.toLocaleString("pt-BR")+" produtos encontrados";
  const empty=total===0;
  $("empty-state").hidden=!empty;
  if(empty){
    const noCatalog=!catalogItems.length;
    $("empty-eyebrow").textContent=loadError?"FALHA NO CARREGAMENTO":noCatalog?"EM PREPARAÇÃO":"NENHUM RESULTADO";
    $("empty-title").textContent=loadError?"Não conseguimos carregar os itens.":noCatalog?"Catálogo em preparação":"Não encontramos esse produto.";
    $("empty-description").textContent=loadError?"Tente atualizar a página. Se o problema continuar, o catálogo pode estar temporariamente indisponível.":noCatalog?"Ainda estamos cadastrando os produtos. Fale com a loja para consultar o que procura.":"Tente usar outro termo de busca ou remova alguns filtros para ver mais opções.";
    $("empty-action").hidden=noCatalog||loadError;
  }
  const contact=$("empty-contact-link");
  contact.href=state.q&&!demoMode?CONTACT.whatsappUrl+"?text="+encodeURIComponent("Olá! Gostaria de consultar: "+state.q):CONTACT.whatsappUrl;
  $("load-area").hidden=empty;
  if(!empty){
    $("load-progress").textContent=`Mostrando ${visible.length.toLocaleString("pt-BR")} de ${total.toLocaleString("pt-BR")} produtos`;
    $("progress-fill").style.width=`${Math.round(visible.length/total*100)}%`;
    $("load-more").hidden=!hasMore;
  }
}
function openProduct(id){
  const item=catalogItems.find(product=>product.id===id);
  if(!item)return;
  const image=sanitizeImageSrc(item.imageUrl);
  const inquiryUrl=productInquiryLink(item);
  $("dialog-content").innerHTML=`
    <div class="dialog-visual">${image?`<img class="product-image" src="${escapeHtml(image)}" data-category-id="${escapeHtml(item.categoryId)}" alt="${escapeHtml(item.name)}"/>`:`<span class="product-placeholder">${categoryIcon(item.categoryId)}<span>Sem foto disponível</span></span>`}</div>
    <div class="dialog-body">
      <p class="eyebrow">${escapeHtml(categoryName(item.categoryId))}</p>
      <h2 id="dialog-title">${escapeHtml(displayName(item))}</h2>
      <p>${escapeHtml(item.shortDescription || "Descrição detalhada em atualização.")}</p>
      <div class="detail-list">
        <div class="detail-row"><span>Marca</span><strong>${escapeHtml(item.brand||"A confirmar")}</strong></div>
        <div class="detail-row"><span>Disponibilidade</span><strong>${escapeHtml(item.demo?"Não comercializado":statusName(item.status))}</strong></div>
        ${item.sku?`<div class="detail-row"><span>Referência</span><strong>${escapeHtml(item.sku)}</strong></div>`:""}
      </div>
      <div class="dialog-disclaimer">${item.demo?"Este item é fictício e existe apenas para demonstrar a navegação do catálogo.":"Preços, disponibilidade e informações devem ser confirmados diretamente com a loja."}</div>
      ${inquiryUrl?`<a class="button button-primary dialog-inquiry" href="${escapeHtml(inquiryUrl)}" target="_blank" rel="noopener noreferrer">Consultar este produto pelo WhatsApp <span aria-hidden="true">↗</span></a>`:""}
    </div>`;
  const dialog=$("product-dialog");
  const img=dialog.querySelector("img.product-image");
  if(img)img.addEventListener("error",()=>{const fallback=document.createElement("span");fallback.className="product-placeholder";fallback.innerHTML=categoryIcon(item.categoryId)+"<span>Sem foto disponível</span>";img.replaceWith(fallback);},{once:true});
  dialog.showModal();
}
function openFilters(){
  $("filters-panel").classList.add("is-open");
  $("filter-toggle").setAttribute("aria-expanded","true");
  $("filters-backdrop").hidden=false;
  document.body.classList.add("no-scroll");
  $("filter-close").focus();
}
function closeFilters(){
  const wasOpen=$("filters-panel").classList.contains("is-open");
  $("filters-panel").classList.remove("is-open");
  $("filter-toggle").setAttribute("aria-expanded","false");
  $("filters-backdrop").hidden=true;
  document.body.classList.remove("no-scroll");
  if(wasOpen) $("filter-toggle").focus({preventScroll:true});
}
function prefersReducedMotion(){return window.matchMedia("(prefers-reduced-motion: reduce)").matches;}
function scrollCategories(direction){
  const rail=$("category-tiles");
  rail.scrollBy({left:direction*(rail.clientWidth*.72),behavior:prefersReducedMotion()?"auto":"smooth"});
}
function setupSectionNavigation(){
  const header=document.querySelector(".site-header");
  const ids=["inicio","categorias","catalogo","contato"];
  const dock=[...document.querySelectorAll("[data-nav-section]")];
  const headerLinks=[...document.querySelectorAll("[data-header-section]")];
  const update=()=>{
    header.classList.toggle("is-scrolled",window.scrollY>20);
    const threshold=window.scrollY+window.innerHeight*.42;
    let active="inicio";
    for(const id of ids){
      const section=$(id);
      if(section && section.getBoundingClientRect().top+window.scrollY<=threshold)active=id;
    }
    for(const item of dock){
      const selected=item.dataset.navSection===active;
      item.classList.toggle("is-active",selected);
      if(selected)item.setAttribute("aria-current","location");
      else item.removeAttribute("aria-current");
    }
    for(const link of headerLinks){
      if(link.dataset.headerSection===active)link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
  };
  window.addEventListener("scroll",update,{passive:true});
  window.addEventListener("resize",update,{passive:true});
  update();
}
function setupEvents(){
  $("search-form").addEventListener("submit",event=>{event.preventDefault();clearTimeout(searchTimer);setState({q:$("search-input").value.trim()});$("search-input").blur();$("catalogo").scrollIntoView({behavior:prefersReducedMotion()?"auto":"smooth"});});
  $("search-input").addEventListener("input",event=>{
    const value=event.target.value;
    $("search-clear").hidden=!value;
    clearTimeout(searchTimer);
    searchTimer=setTimeout(()=>setState({q:value.trim()}),180);
  });
  $("search-clear").addEventListener("click",()=>{clearTimeout(searchTimer);setState({q:""});$("search-input").focus();});
  $("sort-select").addEventListener("change",event=>setState({sort:event.target.value}));
  $("brand-select").addEventListener("change",event=>setState({brand:event.target.value}));
  $("family-select").addEventListener("change",event=>setState({family:event.target.value}));
  $("photo-only").addEventListener("change",event=>setState({photos:event.target.checked}));
  $("search-shortcuts").addEventListener("click",event=>{const button=event.target.closest("[data-search-term]");if(button){setState({q:button.dataset.searchTerm,category:"",brand:"",family:"",photos:false,availability:"all"});$("catalogo").scrollIntoView({behavior:prefersReducedMotion()?"auto":"smooth"});}});
  $("featured-products").addEventListener("click",event=>{const button=event.target.closest("[data-product-id]");if(button)openProduct(button.dataset.productId);});
  document.querySelectorAll('input[name="availability"]').forEach(input=>input.addEventListener("change",event=>setState({availability:event.target.value})));
  $("filter-categories").addEventListener("click",event=>{const button=event.target.closest("[data-category]");if(button){const id=button.dataset.category;setState({category:id,family:""});[...$("filter-categories").querySelectorAll("[data-category]")].find(el=>el.dataset.category===id)?.focus();}});
  $("category-tiles").addEventListener("click",event=>{const tile=event.target.closest("[data-tile]");if(!tile)return;setState({category:tile.dataset.tile,family:"",q:"",brand:"",photos:false,availability:"all"});$("catalogo").scrollIntoView({behavior:prefersReducedMotion()?"auto":"smooth"});});
  $("quick-categories").addEventListener("click",event=>{const button=event.target.closest("[data-quick-category]");if(button){const id=button.dataset.quickCategory;setState({category:id,family:""});[...$("quick-categories").querySelectorAll("[data-quick-category]")].find(el=>el.dataset.quickCategory===id)?.focus();}});
  $("category-prev").addEventListener("click",()=>scrollCategories(-1));
  $("category-next").addEventListener("click",()=>scrollCategories(1));
  $("header-search").addEventListener("click",()=>{
    $("search-input").focus();
  });
  $("filter-apply").addEventListener("click",()=>{closeFilters();$("filter-toggle").focus();});
  $("active-filters").addEventListener("click",event=>{const chip=event.target.closest("[data-remove]");if(!chip)return;const key=chip.dataset.remove;setState({[key]:key==="availability"?"all":key==="photos"?false:""});});
  $("reset-filters").addEventListener("click",clearFilters);
  $("empty-action").addEventListener("click",clearFilters);
  $("load-more").addEventListener("click",()=>{state.shown+=PAGE_SIZE;render();});
  $("product-grid").addEventListener("click",event=>{const button=event.target.closest("[data-product-id]");if(button)openProduct(button.dataset.productId);});
  $("product-grid").addEventListener("error",event=>{const img=event.target;if(img.matches("img.product-image")){const placeholder=document.createElement("span");placeholder.className="product-placeholder";placeholder.innerHTML=categoryIcon(img.dataset.categoryId)+"<span>Sem foto disponível</span>";img.replaceWith(placeholder);}},true);
  $("filter-toggle").addEventListener("click",openFilters);
  $("filter-close").addEventListener("click",()=>{closeFilters();$("filter-toggle").focus();});
  $("filters-backdrop").addEventListener("click",closeFilters);
  $("dialog-close").addEventListener("click",()=>$("product-dialog").close());
  $("product-dialog").addEventListener("click",event=>{if(event.target===$("product-dialog"))$("product-dialog").close();});
  setupSectionNavigation();
  document.addEventListener("keydown",event=>{
    const panel=$("filters-panel");
    if(!panel.classList.contains("is-open"))return;
    if(event.key==="Escape"){event.preventDefault();closeFilters();}
    if(event.key==="Tab"){
      const focusable=[...panel.querySelectorAll('button:not([disabled]),select:not([disabled]),input:not([disabled])')];
      const first=focusable[0], last=focusable.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
  const menu=$("menu-toggle"), mobile=$("mobile-nav");
  menu.addEventListener("click",()=>{const next=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(next));menu.setAttribute("aria-label",next?"Fechar menu":"Abrir menu");mobile.hidden=!next;});
  mobile.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{mobile.hidden=true;menu.setAttribute("aria-expanded","false");menu.setAttribute("aria-label","Abrir menu");}));
}
async function init(){
  $("year").textContent=new Date().getFullYear();
  setupContactLinks();
  $("mobile-nav").hidden=true;
  setupEvents();
  if(demoMode){
    $("demo-notice").hidden=false;
    catalogItems=createDemoProducts(520);
  } else {
    try {
      const response=await fetch("./data/products.json",{cache:"no-cache"});
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      catalogItems=cleanProducts(await response.json());
    } catch(error){loadError=true;console.error("Falha ao carregar catálogo:",error);}
  }
  renderBrands();
  renderDiscovery();
  $("availability-group").hidden=!demoMode&&catalogItems.length>0&&catalogItems.every(i=>i.status==="inquiry");
  if($("availability-group").hidden)state.availability="all";
  render();
}
init();
