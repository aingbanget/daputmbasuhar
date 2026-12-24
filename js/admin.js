const loginSection = document.getElementById('login-section');
const dashboardSection = document.getElementById('dashboard-section');
const btnLogout = document.getElementById('btn-logout');

const productsBody = document.getElementById('admin-products-body');
const ordersBody = document.getElementById('admin-orders-body');
const productForm = document.getElementById('product-form');

let adminProducts = [];
let adminOrders = [];

// 1. Cek sesi login saat halaman dibuka
async function checkAuth() {
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    loginSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    btnLogout.style.display = 'inline-block';
    loadAdminProducts();
    loadAdminOrders();
  } else {
    loginSection.style.display = 'block';
    dashboardSection.style.display = 'none';
    btnLogout.style.display = 'none';
  }
}

// 2. Proses Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('btn-login');

  btn.disabled = true;
  btn.textContent = 'Memeriksa...';

  const { error } = await db.auth.signInWithPassword({ email, password });
  btn.disabled = false;
  btn.textContent = 'Masuk';

  if (error) {
    showToast('Login gagal: ' + error.message, 'error');
    return;
  }

  showToast('Berhasil masuk!');
  checkAuth();
});

// 3. Logout
async function handleLogout() {
  await db.auth.signOut();
  showToast('Berhasil keluar');
  checkAuth();
}

// 4. Pindah Tab
function switchTab(tab) {
  document.getElementById('tab-products').classList.toggle('active', tab === 'products');
  document.getElementById('tab-orders').classList.toggle('active', tab === 'orders');
  document.getElementById('panel-products').style.display = tab === 'products' ? 'block' : 'none';
  document.getElementById('panel-orders').style.display = tab === 'orders' ? 'block' : 'none';
}

// 5. CRUD PRODUK
async function loadAdminProducts() {
  const { data, error } = await db
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    showToast('Gagal memuat produk', 'error');
    return;
  }

  adminProducts = data || [];
  if (adminProducts.length === 0) {
    productsBody.innerHTML = '<tr><td colspan="5">Belum ada produk.</td></tr>';
    return;
  }

  productsBody.innerHTML = adminProducts.map(p => `
    <tr>
      <td><img src="${p.image_url || 'https://placehold.co/100x100?text=No'}" class="thumb-sm" alt=""></td>
      <td>
        <strong>${p.name}</strong><br>
        <small style="color:var(--text-muted);">${p.category}</small>
      </td>
      <td>${formatRupiah(p.price)}</td>
      <td>${p.stock}</td>
      <td>
        <div class="action-btns">
          <button class="btn btn-outline btn-sm" onclick="editProduct('${p.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p.id}')">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function uploadImageToStorage(file) {
  const ext = file.name.split('.').pop();
  const fileName = `prod-${Date.now()}.${ext}`;
  const { error } = await db.storage.from('produk-images').upload(fileName, file);
  if (error) throw error;

  const { data } = db.storage.from('produk-images').getPublicUrl(fileName);
  return data.publicUrl;
}

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('btn-save-product');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const id = document.getElementById('prod-id').value;
  let imageUrl = document.getElementById('prod-existing-img').value;
  const fileInput = document.getElementById('prod-image');

  try {
    if (fileInput.files.length > 0) {
      imageUrl = await uploadImageToStorage(fileInput.files[0]);
    }

    const payload = {
      name: document.getElementById('prod-name').value.trim(),
      category: document.getElementById('prod-category').value.trim(),
      price: parseInt(document.getElementById('prod-price').value, 10),
      stock: parseInt(document.getElementById('prod-stock').value, 10),
      description: document.getElementById('prod-desc').value.trim(),
      image_url: imageUrl,
      is_active: true
    };

    const { error } = id
      ? await db.from('products').update(payload).eq('id', id)
      : await db.from('products').insert([payload]);

    if (error) throw error;

    showToast(id ? 'Produk diperbarui!' : 'Produk ditambahkan!');
    resetProductForm();
    loadAdminProducts();
  } catch (err) {
    console.error(err);
    showToast('Gagal menyimpan produk: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Simpan Produk';
  }
});

function editProduct(id) {
  const p = adminProducts.find(item => item.id === id);
  if (!p) return;

  document.getElementById('prod-id').value = p.id;
  document.getElementById('prod-existing-img').value = p.image_url || '';
  document.getElementById('prod-name').value = p.name;
  document.getElementById('prod-category').value = p.category;
  document.getElementById('prod-price').value = p.price;
  document.getElementById('prod-stock').value = p.stock;
  document.getElementById('prod-desc').value = p.description || '';

  document.getElementById('form-product-title').textContent = 'Edit Produk';
  document.getElementById('btn-cancel-edit').style.display = 'inline-block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetProductForm() {
  productForm.reset();
  document.getElementById('prod-id').value = '';
  document.getElementById('prod-existing-img').value = '';
  document.getElementById('form-product-title').textContent = 'Tambah Produk Baru';
  document.getElementById('btn-cancel-edit').style.display = 'none';
}

async function deleteProduct(id) {
  if (!confirm('Hapus produk ini?')) return;
  const { error } = await db.from('products').delete().eq('id', id);
  if (error) {
    showToast('Gagal menghapus produk', 'error');
    return;
  }
  showToast('Produk dihapus');
  loadAdminProducts();
}

// 6. KELOLA PESANAN
async function loadAdminOrders() {
  const { data, error } = await db
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    showToast('Gagal memuat pesanan', 'error');
    return;
  }

  adminOrders = data || [];
  if (adminOrders.length === 0) {
    ordersBody.innerHTML = '<tr><td colspan="6">Belum ada pesanan masuk.</td></tr>';
    return;
  }

  ordersBody.innerHTML = adminOrders.map(o => {
    const tgl = new Date(o.created_at).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
    const itemsText = (o.items || []).map(i => `${i.name} (${i.qty}×)`).join('<br>');

    return `
      <tr>
        <td>
          <strong>${o.order_code}</strong><br>
          <small style="color:var(--text-muted);">${tgl}</small>
        </td>
        <td>
          <strong>${o.customer_name}</strong><br>
          <small>${o.customer_wa}</small><br>
          <small style="color:var(--text-muted);">${o.shipping_address}</small>
        </td>
        <td>${itemsText}</td>
        <td><strong>${formatRupiah(o.total_price)}</strong></td>
        <td>
          <select class="form-control" style="padding:6px; font-size:0.82rem;" onchange="updateOrderStatus('${o.id}', this.value)">
            <option value="Menunggu Konfirmasi" ${o.status === 'Menunggu Konfirmasi' ? 'selected' : ''}>Menunggu Konfirmasi</option>
            <option value="Diproses" ${o.status === 'Diproses' ? 'selected' : ''}>Diproses</option>
            <option value="Dikirim" ${o.status === 'Dikirim' ? 'selected' : ''}>Dikirim</option>
            <option value="Selesai" ${o.status === 'Selesai' ? 'selected' : ''}>Selesai</option>
          </select>
        </td>
        <td>
          <div class="action-btns">
            <a href="https://wa.me/${o.customer_wa}" target="_blank" class="btn btn-wa btn-sm">WA</a>
            <button class="btn btn-outline btn-sm" onclick="printReceipt('${o.id}')">Cetak</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function updateOrderStatus(orderId, newStatus) {
  const { error } = await db
    .from('orders')
    .update({ status: newStatus })
    .eq('id', orderId);

  if (error) {
    showToast('Gagal mengubah status', 'error');
    return;
  }
  showToast(`Status diubah ke: ${newStatus}`);
}

// 7. Cetak Nota / Label Pengiriman
function printReceipt(orderId) {
  const o = adminOrders.find(item => item.id === orderId);
  if (!o) return;

  const printArea = document.getElementById('print-area');
  const itemsRows = (o.items || [])
    .map(i => `<tr><td>${i.name}</td><td>${i.qty}</td><td>${formatRupiah(i.price * i.qty)}</td></tr>`)
    .join('');

  printArea.innerHTML = `
    <div style="font-family:sans-serif; max-width:480px; margin:0 auto; border:1px solid #ccc; padding:20px;">
      <h2 style="margin-bottom:4px;">${STORE_CONFIG.name}</h2>
      <p style="font-size:12px; color:#555; margin-bottom:12px;">Nota Pesanan & Label Pengiriman</p>
      <p><strong>Kode:</strong> ${o.order_code}<br>
         <strong>Penerima:</strong> ${o.customer_name} (${o.customer_wa})<br>
         <strong>Alamat:</strong> ${o.shipping_address}</p>
      <table style="width:100%; border-collapse:collapse; margin:14px 0;">
        <thead>
          <tr style="border-bottom:1px solid #000;">
            <th style="text-align:left; padding:6px 0;">Barang</th>
            <th style="text-align:left; padding:6px 0;">Qty</th>
            <th style="text-align:right; padding:6px 0;">Subtotal</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <h3 style="text-align:right;">Total: ${formatRupiah(o.total_price)}</h3>
      <p style="font-size:12px; text-align:center; margin-top:16px;">Status: ${o.status} | Pembayaran: ${o.payment_method}</p>
    </div>
  `;

  printArea.style.display = 'block';
  window.print();
  printArea.style.display = 'none';
}

document.addEventListener('DOMContentLoaded', checkAuth);
