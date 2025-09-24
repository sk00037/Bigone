// --- Demo product data (load from localStorage if available) ---
let products = JSON.parse(localStorage.getItem('admin_products'));
if (!products) {
  products = [
    {id:1,name:'Luxary pillow',category:'electronics',price:130,image:'pillow/luxary pillow.jpg'},
    {id:2,name:'Ceelo pillow',category:'electronics',price:80,image:'pillow/ceelo.jpg'},
    {id:3,name:"17x27 Without dory",category:'fashion',price:140,image:'pillow/17-27 without dory.jpg'},
    {id:4,name:'Bigone pillow',category:'home',price:120,image:'pillow/bigone.png'},
    {id:5,name:'Sartan Boyster pillow',category:'fashion',price:160,image:'pillow/boyster pillow.jpg'},
    {id:6,name:'Sartan Cusions pillow',category:'electronics',price:300,image:'pillow/cusions.jpg'},
    {id:7,name:'Dori pillow',category:'home',price:160,image:'pillow/dori pillow.jpg'},
    {id:8,name:'Ortho pillow',category:'home',price:250,image:'pillow/ortho pillow.jpg'},
    {id:9,name:'Signature luxury pillow',category:'home',price:120,image:'pillow/signature luxury pillow.jpg'},
    {id:10,name:'Signature valvate',category:'home',price:225,image:'pillow/signature valvet.jpg'},
    {id:11,name:'The bigone',category:'home',price:115,image:'pillow/The bigone.jpg'},
    {id:12,name:'Cream Valvet pillow',category:'home',price:180,image:'pillow/valvet co.jpg'},
    {id:13,name:'Pink valvet pillow',category:'home',price:180,image:'pillow/valvet.jpg'},
    {id:14,name:'Rotto cusions pillow',category:'electronics',price:250,image:'pillow/cusions.jpg'},
    {id:15,name:'Rotto boyster pillow',category:'electronics',price:120,image:'pillow/boyster pillow.jpg'},
  ];
}

// --- Cart state ---
let cart = {}; // {productId: qty}

// --- Elements ---
const productsEl = document.getElementById('products');
const cartBtn = document.getElementById('cartBtn');
const cartSidebar = document.getElementById('cartSidebar');
const cartItemsEl = document.getElementById('cartItems');
const cartCountEl = document.getElementById('cartCount');
const itemsTotalEl = document.getElementById('itemsTotal');
const finalTotalEl = document.getElementById('finalTotal');
const deliveryEl = document.getElementById('delivery');
const closeCart = document.getElementById('closeCart');
const openCheckout = document.getElementById('openCheckout');
const modalBackdrop = document.getElementById('modalBackdrop');
const checkoutForm = document.getElementById('checkoutForm');
const cancelCheckout = document.getElementById('cancelCheckout');

const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const sortBy = document.getElementById('sortBy');
const clearFilters = document.getElementById('clearFilters');

// --- Product Modal Elements ---
const modal = document.getElementById("productModal");
const modalImg = document.getElementById("modalImage");
const modalName = document.getElementById("modalName");
const modalDesc = document.getElementById("modalDescription");
const modalPrice = document.getElementById("modalPrice");
const modalAdd = document.getElementById("modalAddToCart");
const closeBtn = document.querySelector("#closeProductModal");

let currentProduct = null;

// --- Helpers ---
const money = v => '₹' + Number(v).toLocaleString('en-IN');

function saveCart(){ localStorage.setItem('miniflip_cart', JSON.stringify(cart)); }
function loadCart(){ try{cart = JSON.parse(localStorage.getItem('miniflip_cart')) || {}; }catch(e){cart={}}; }
function getCartCount(){ return Object.values(cart).reduce((s,q)=>s+q,0); }
function calcTotals(){
  let itemsTotal = 0;
  for(const [pid,qty] of Object.entries(cart)){
    const p = products.find(x=>x.id==pid);
    if(p) itemsTotal += p.price * qty;
  }
  const delivery = itemsTotal===0?0:(itemsTotal>4999?0:99);
  return {itemsTotal,delivery,total:itemsTotal+delivery};
}

// --- Render products ---
function renderProducts(){
  const q = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;

  let list = products.filter(p=> (cat==='all' || p.category===cat));
  if(q) list = list.filter(p=>p.name.toLowerCase().includes(q));

  const s = sortBy.value;
  if(s==='price-asc') list.sort((a,b)=>a.price-b.price);
  if(s==='price-desc') list.sort((a,b)=>b.price-a.price);

  if(list.length===0){
    productsEl.innerHTML = '<div class="empty">No products found</div>';
    return;
  }

  productsEl.innerHTML = list.map(p=>`
    <article class="card" data-id="${p.id}">
      <img src="${p.image}" alt="${p.name}" />
      <h3>${p.name}</h3>
      <div class="price-row">
        <div class="price">${money(p.price)}</div>
        <button class="add-btn" data-id="${p.id}">Add</button>
        <button class="view-btn" data-id="${p.id}">View</button>
      </div>
    </article>
  `).join('');

  // Attach events
  document.querySelectorAll('.add-btn').forEach(btn=>{
    btn.addEventListener('click',()=>addToCart(btn.dataset.id));
  });
  document.querySelectorAll('.view-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const product = products.find(p=>p.id==btn.dataset.id);
      openModal(product);
    });
  });
}

// --- Cart UI ---
function renderCart(){
  const keys = Object.keys(cart);
  cartItemsEl.innerHTML = keys.length===0?'<div class="empty">Your cart is empty</div>':'';
  for(const pid of keys){
    const p = products.find(x=>x.id==pid);
    if(!p) continue;
    const qty = cart[pid];
    const item = document.createElement('div');
    item.className = 'cart-item';
    item.innerHTML = `
      <img src="${p.image}" alt="${p.name}" />
      <div class="meta">
        <div style="font-weight:600">${p.name}</div>
        <div class="small">${money(p.price)} each</div>
        <div class="qty-controls">
          <button data-action="dec" data-id="${pid}">-</button>
          <div style="min-width:28px;text-align:center">${qty}</div>
          <button data-action="inc" data-id="${pid}">+</button>
          <button data-action="remove" data-id="${pid}" style="margin-left:8px;border:0;background:transparent;color:#ef4444;cursor:pointer">Remove</button>
        </div>
      </div>
    `;
    cartItemsEl.appendChild(item);
  }

  cartItemsEl.querySelectorAll('[data-action]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if(action==='inc') changeQty(id,1);
      if(action==='dec') changeQty(id,-1);
      if(action==='remove') removeFromCart(id);
    });
  });

  const totals = calcTotals();
  itemsTotalEl.textContent = money(totals.itemsTotal);
  deliveryEl.textContent = money(totals.delivery);
  finalTotalEl.textContent = money(totals.total);

  cartCountEl.textContent = getCartCount();
  saveCart();
}

// --- Cart operations ---
function addToCart(pid){
  pid = String(pid);
  cart[pid] = (cart[pid]||0) + 1;
  renderCart();
  openCart();
}
function changeQty(pid,delta){
  pid = String(pid);
  if(!cart[pid]) return;
  cart[pid] += delta;
  if(cart[pid] <= 0) delete cart[pid];
  renderCart();
}
function removeFromCart(pid){
  pid = String(pid);
  delete cart[pid];
  renderCart();
}

// --- UI toggles ---
function openCart(){cartSidebar.classList.add('open');cartSidebar.setAttribute('aria-hidden','false');}
function closeCartFn(){cartSidebar.classList.remove('open');cartSidebar.setAttribute('aria-hidden','true');}

cartBtn.addEventListener('click', openCart);
closeCart.addEventListener('click', closeCartFn);

// --- Checkout flow ---
openCheckout.addEventListener('click', ()=>{
  const totals = calcTotals();
  if(totals.itemsTotal === 0){alert('Your cart is empty');return}
  modalBackdrop.classList.add('open');
  modalBackdrop.setAttribute('aria-hidden','false');
});
cancelCheckout.addEventListener('click', ()=>{modalBackdrop.classList.remove('open');modalBackdrop.setAttribute('aria-hidden','true');});

checkoutForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();
  if(!name||!phone||!address){alert('Please fill all fields');return}

  const totals = calcTotals();
  const order = { id:'ORD'+Date.now(), items:{...cart}, totals, customer:{name,phone,address} };
  console.log('Order (demo):',order);
  localStorage.removeItem('miniflip_cart');
  cart = {};
  renderCart();
  modalBackdrop.classList.remove('open');
  alert('Order placed! Order ID: '+order.id+' (demo only)');
  closeCartFn();
});

// --- Modal functions ---
function openModal(product) {
  currentProduct = product;
  modalImg.src = product.image;
  modalName.textContent = product.name;
  modalDesc.textContent = product.description || "No description available.";
  modalPrice.textContent = money(product.price);
  modal.style.display = "block";
}
closeBtn.onclick = () => (modal.style.display = "none");
window.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
modalAdd.onclick = () => { addToCart(currentProduct.id); modal.style.display = "none"; };

// --- Filters handlers ---
searchInput.addEventListener('input',()=>renderProducts());
categoryFilter.addEventListener('change',()=>renderProducts());
sortBy.addEventListener('change',()=>renderProducts());
clearFilters.addEventListener('click',()=>{
  searchInput.value='';
  categoryFilter.value='all';
  sortBy.value='default';
  renderProducts();
});

// --- Init ---
loadCart();
renderProducts();
renderCart();
