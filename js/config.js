// Ganti dengan URL dan ANON KEY dari project Supabase kamu
// (Project Settings -> API)
const SUPABASE_URL = 'https://xstjcovwviguwobibzvq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_EpU_adnwF72YSNzI9jH4Dw_VPWecT5Q';

// Inisialisasi client Supabase (menggunakan CDN di HTML)
const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Pengaturan default toko (nomor WA pakai awalan 62 tanpa tanda +)
const STORE_CONFIG = {
  name: 'dapurmbasuhar',
  waNumber: '6285156116154', 
  qrisImage: 'assets/qris.jpg'
};

// Helper: Format angka ke Rupiah
function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(angka);
}

// Helper: Notifikasi Toast melayang
function showToast(pesan, tipe = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${tipe}`;
  toast.textContent = pesan;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('show');
  }, 10);

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// Helper: Ambil & simpan keranjang dari localStorage
function getCart() {
  return JSON.parse(localStorage.getItem('keranjang_toko')) || [];
}

function saveCart(cart) {
  localStorage.setItem('keranjang_toko', JSON.stringify(cart));
  updateCartBadge();
}

// Helper: Update angka badge keranjang di header
function updateCartBadge() {
  const badges = document.querySelectorAll('.cart-badge');
  const cart = getCart();
  const totalItem = cart.reduce((sum, item) => sum + item.qty, 0);

  badges.forEach(badge => {
    badge.textContent = totalItem;
    badge.style.display = totalItem > 0 ? 'flex' : 'none';
  });
}

// Jalankan update badge otomatis saat halaman dimuat
document.addEventListener('DOMContentLoaded', updateCartBadge);
