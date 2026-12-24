const itemsContainer = document.getElementById('cart-items-container');
const summaryQty = document.getElementById('summary-qty');
const summarySubtotal = document.getElementById('summary-subtotal');
const btnCheckout = document.getElementById('btn-to-checkout');

function renderCart() {
  const cart = getCart();

  if (cart.length === 0) {
    itemsContainer.innerHTML = `
      <div class="empty-state">
        <p style="margin-bottom:14px;">Keranjang kamu masih kosong.</p>
        <a href="index.html" class="btn btn-primary" style="display:inline-block; width:auto; padding:10px 20px; text-decoration:none;">
          Jelajahi Katalog
        </a>
      </div>
    `;
    summaryQty.textContent = '0';
    summarySubtotal.textContent = formatRupiah(0);
    btnCheckout.style.pointerEvents = 'none';
    btnCheckout.style.opacity = '0.5';
    return;
  }

  btnCheckout.style.pointerEvents = 'auto';
  btnCheckout.style.opacity = '1';

  itemsContainer.innerHTML = cart.map((item, idx) => {
    const imgUrl = item.image_url || 'https://placehold.co/200x200?text=Produk';
    return `
      <div class="cart-item">
        <img src="${imgUrl}" alt="${item.name}" class="cart-thumb">
        <div class="cart-info">
          <div class="cart-title">${item.name}</div>
          <div class="cart-price">${formatRupiah(item.price)}</div>
          <div class="qty-controls">
            <button class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
            <button class="btn-remove" onclick="removeItem(${idx})">Hapus</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  summaryQty.textContent = totalQty;
  summarySubtotal.textContent = formatRupiah(subtotal);
}

function changeQty(index, delta) {
  const cart = getCart();
  const item = cart[index];
  if (!item) return;

  const nextQty = item.qty + delta;
  if (nextQty <= 0) {
    cart.splice(index, 1);
  } else if (item.max_stock && nextQty > item.max_stock) {
    showToast(`Maksimal stok ${item.max_stock}`, 'error');
    return;
  } else {
    item.qty = nextQty;
  }

  saveCart(cart);
  renderCart();
}

function removeItem(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
  renderCart();
  showToast('Item dihapus dari keranjang');
}

function clearCart() {
  saveCart([]);
  renderCart();
  showToast('Keranjang dikosongkan');
}

document.addEventListener('DOMContentLoaded', renderCart);