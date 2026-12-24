const checkoutItemsEl = document.getElementById('checkout-items');
const checkoutTotalEl = document.getElementById('checkout-total');
const checkoutForm = document.getElementById('checkout-form');
const paymentPanel = document.getElementById('payment-panel');
const btnSubmit = document.getElementById('btn-submit-order');

let lastTotal = 0;

function renderCheckoutSummary() {
  const cart = getCart();
  if (cart.length === 0 && paymentPanel.style.display === 'none') {
    showToast('Keranjang kosong, kembali ke katalog', 'error');
    setTimeout(() => (window.location.href = 'index.html'), 1000);
    return;
  }

  checkoutItemsEl.innerHTML = cart.map(item => `
    <div class="summary-row">
      <span>${item.name} × ${item.qty}</span>
      <strong>${formatRupiah(item.price * item.qty)}</strong>
    </div>
  `).join('');

  lastTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  checkoutTotalEl.textContent = formatRupiah(lastTotal);
}

function generateOrderCode() {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${ymd}-${rand}`;
}

function normalizeWaNumber(raw) {
  let cleaned = raw.replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = '62' + cleaned.slice(1);
  return cleaned;
}

checkoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const cart = getCart();
  if (cart.length === 0) return;

  const customerName = document.getElementById('customer-name').value.trim();
  const customerWa = normalizeWaNumber(document.getElementById('customer-wa').value.trim());
  const shippingAddress = document.getElementById('shipping-address').value.trim();
  const notes = document.getElementById('order-notes').value.trim();
  const orderCode = generateOrderCode();
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  btnSubmit.disabled = true;
  btnSubmit.textContent = 'Menyimpan pesanan...';

  try {
    const { error } = await db.from('orders').insert([{
      order_code: orderCode,
      customer_name: customerName,
      customer_wa: customerWa,
      shipping_address: `${shippingAddress}${notes ? ` (Catatan: ${notes})` : ''}`,
      items: cart,
      total_price: totalPrice,
      payment_method: 'QRIS',
      status: 'Menunggu Konfirmasi'
    }]);

    if (error) throw error;

    // Tampilkan QRIS & tombol WhatsApp
    document.getElementById('display-order-code').textContent = orderCode;
    document.getElementById('display-total-text').textContent = formatRupiah(totalPrice);
    document.getElementById('qris-image').src = STORE_CONFIG.qrisImage;

    const itemLines = cart
      .map(i => `- ${i.name} (${i.qty}x) = ${formatRupiah(i.price * i.qty)}`)
      .join('%0A');

    const waText =
      `Halo *${STORE_CONFIG.name}*, saya ingin konfirmasi pesanan:%0A` +
      `Kode: *${orderCode}*%0A` +
      `Nama: ${encodeURIComponent(customerName)}%0A` +
      `Alamat: ${encodeURIComponent(shippingAddress)}%0A` +
      `Item:%0A${itemLines}%0A` +
      `Total: *${encodeURIComponent(formatRupiah(totalPrice))}*%0A` +
      `Metode: QRIS`;

    document.getElementById('wa-confirm-link').href =
      `https://wa.me/${STORE_CONFIG.waNumber}?text=${waText}`;

    checkoutForm.style.display = 'none';
    paymentPanel.style.display = 'block';
    lastTotal = totalPrice;

    // Kosongkan keranjang setelah order sukses tercatat
    saveCart([]);
    showToast('Pesanan berhasil dibuat!');
  } catch (err) {
    console.error('Gagal menyimpan pesanan:', err);
    showToast('Gagal membuat pesanan. Cek koneksi Supabase.', 'error');
    btnSubmit.disabled = false;
    btnSubmit.textContent = 'Buat Pesanan & Tampilkan QRIS';
  }
});

function copyNominal() {
  navigator.clipboard.writeText(String(lastTotal))
    .then(() => showToast(`Nominal ${lastTotal} disalin`))
    .catch(() => showToast('Gagal menyalin nominal', 'error'));
}

document.addEventListener('DOMContentLoaded', renderCheckoutSummary);