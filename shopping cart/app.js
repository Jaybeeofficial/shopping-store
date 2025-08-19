/* ===== Navbar: mobile menu ===== */
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => navLinks.classList.toggle('show'));
}

/* ===== Cart State ===== */
let cart = JSON.parse(localStorage.getItem('cart') || '[]');

const cartIcon = document.getElementById('cartIcon');
const cartCount = document.getElementById('cartCount');
const cartDrawer = document.getElementById('cartDrawer');
const cartOverlay = document.getElementById('cartOverlay');
const closeCart = document.getElementById('closeCart');
const cartItems = document.getElementById('cartItems');
const cartTotalEl = document.getElementById('cartTotal');

function money(n){ return `$${Number(n).toFixed(2)}`; }
function saveCart(){ localStorage.setItem('cart', JSON.stringify(cart)); updateCartCount(); }
function updateCartCount(){
  if (!cartCount) return;
  const totalQty = cart.reduce((s,i)=>s + i.qty, 0);
  cartCount.textContent = totalQty;
}
updateCartCount();

/* ===== Offcanvas open/close ===== */
function openCart(){ if(cartDrawer && cartOverlay){ cartDrawer.classList.add('show'); cartOverlay.classList.add('show'); renderCart(); } }
function closeCartFn(){ if(cartDrawer && cartOverlay){ cartDrawer.classList.remove('show'); cartOverlay.classList.remove('show'); } }
if (cartIcon) cartIcon.addEventListener('click', openCart);
if (closeCart) closeCart.addEventListener('click', closeCartFn);
if (cartOverlay) cartOverlay.addEventListener('click', closeCartFn);

/* ===== Render Cart ===== */
function renderCart(){
  if (!cartItems || !cartTotalEl) return;
  cartItems.innerHTML = '';
  if (cart.length === 0) {
    cartItems.innerHTML = '<p class="empty-msg">Your cart is empty.</p>';
    cartTotalEl.textContent = money(0);
    return;
  }
  let total = 0;
  cart.forEach((item, idx) => {
    total += item.price * item.qty;
    const line = document.createElement('div');
    line.className = 'cart-line';
    line.innerHTML = `
      <img class="cart-thumb" src="${item.img}" alt="${item.name}">
      <div>
        <div class="line-title">${item.name}</div>
        <div class="qty-controls">
          <button class="qty-btn" data-action="dec" data-index="${idx}">−</button>
          <span>${item.qty}</span>
          <button class="qty-btn" data-action="inc" data-index="${idx}">+</button>
          <button class="remove-btn" data-action="rem" data-index="${idx}">Remove</button>
        </div>
      </div>
      <div class="line-price">${money(item.price * item.qty)}</div>
    `;
    cartItems.appendChild(line);
  });
  cartTotalEl.textContent = money(total);
}

/* Qty buttons (event delegation) */
if (cartItems) {
  cartItems.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const index = Number(btn.dataset.index);
    const action = btn.dataset.action;
    if (Number.isNaN(index) || !action) return;

    if (action === 'inc') cart[index].qty++;
    if (action === 'dec') { cart[index].qty--; if (cart[index].qty <= 0) cart.splice(index,1); }
    if (action === 'rem') cart.splice(index,1);

    saveCart();
    renderCart();
  });
}

/* ===== Add to Cart (buttons on pages) ===== */
function attachAddToCartButtons(){
  document.querySelectorAll('.add-to-cart').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const id   = btn.dataset.id;
      const name = btn.dataset.name;
      const price= Number(btn.dataset.price);
      const img  = btn.dataset.img;
      const existing = cart.find(i=>i.id===id);
      if (existing) existing.qty++;
      else cart.push({id,name,price,img,qty:1});
      saveCart();
      // brief feedback
      btn.textContent = 'Added ✓';
      setTimeout(()=>{ btn.textContent = 'Add to Cart'; }, 900);
    });
  });
}
attachAddToCartButtons();

/* ===== Checkout: Stripe Elements (client-side demo) ===== */
// Replace with your Stripe publishable key (pk_test_...)
const CHECKOUT_FORM = document.getElementById('checkout-form');
if (CHECKOUT_FORM && window.Stripe) {
  const stripe = Stripe('pk_test_replace_with_yours');
  const elements = stripe.elements();
  const card = elements.create('card', {
    style: {
      base: { color:'#ffffff', '::placeholder':{color:'#8b8b8f'} },
      invalid: { color:'#ff4d6d' }
    }
  });
  card.mount('#card-element');

  // Summary render
  const sumItems = document.getElementById('summaryItems');
  const sumSub = document.getElementById('summarySubtotal');
  const sumShip = document.getElementById('summaryShipping');
  const sumTotal = document.getElementById('summaryTotal');
  if (sumItems && sumSub && sumShip && sumTotal) {
    sumItems.innerHTML = '';
    let subtotal = 0;
    if (cart.length === 0) {
      sumItems.innerHTML = '<p class="empty-msg">Your cart is empty.</p>';
    } else {
      cart.forEach(i=>{
        subtotal += i.price * i.qty;
        const row = document.createElement('div');
        row.className = 'summary-row';
        row.innerHTML = `<span>${i.name} × ${i.qty}</span><span>${money(i.price*i.qty)}</span>`;
        sumItems.appendChild(row);
      });
    }
    sumSub.textContent = money(subtotal);
    const shipping = 10;
    sumShip.textContent = money(shipping);
    sumTotal.textContent = money(subtotal + shipping);
  }

  CHECKOUT_FORM.addEventListener('submit', async (e)=>{
    e.preventDefault();
    // Demo: create a PaymentMethod (you’ll confirm on your backend)
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card,
      billing_details: {
        name: CHECKOUT_FORM.name.value,
        email: CHECKOUT_FORM.email.value,
        address: { line1: CHECKOUT_FORM.address.value }
      }
    });
    const errorBox = document.getElementById('card-errors');
    if (error) {
      errorBox.textContent = error.message;
      return;
    }
    errorBox.textContent = '';
    alert('Payment method created: ' + paymentMethod.id + '\nSend this to your server to complete payment.');
    // On success you can clear cart and redirect
    // localStorage.removeItem('cart'); window.location.href = 'index.html';
  });
}

/* ===== Category Filter ===== */
(function initCategoryFilter(){
  const chips = document.querySelectorAll('.chip');
  const cards = () => Array.from(document.querySelectorAll('.product-card[data-category]'));

  if (!chips.length) return;

  function applyFilter(value){
    cards().forEach(card=>{
      const cat = card.dataset.category;
      const show = (value === 'all') || (cat === value);
      card.style.display = show ? '' : 'none';
    });
  }

  chips.forEach(chip=>{
    chip.addEventListener('click', ()=>{
      chips.forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      applyFilter(chip.dataset.filter || 'all');
    });
  });
})();

// Example cart object
