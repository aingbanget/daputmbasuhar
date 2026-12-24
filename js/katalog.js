let allProducts = [];
let activeCategory = 'Semua';

const productGrid = document.getElementById('product-grid');
const categoryList = document.getElementById('category-list');
const searchInput = document.getElementById('search-input');

// 1. Ambil produk dari Supabase
async function loadProducts() {
  try {
    const { data, error } = await db
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    allProducts = data || [];
    renderCategories();
    renderProducts();
  } catch (err) {
    console.error('Gagal memuat produk:', err);
    productGrid.innerHTML = `
      <div class="empty-state">
        <p>Gagal memuat katalog. Pastikan koneksi Supabase di <code>js/config.js</code> sudah benar.</p>
      </div>
    `;
  }
}

// 2. Buat tombol filter kategori otomatis dari data produk
function renderCategories() {
  const uniqueCats = ['Semua', ...new Set(allProducts.map(p => p.category))];
  
  categoryList.innerHTML = uniqueCats.map(cat => `
    <button 
      class="cat-btn ${cat === activeCategory ? 'active' : ''}" 
      onclick="setCategory('${cat.replace(/'/g, "\\'")}')"
    >
      ${cat}
    </button>
  `).join('');
}

function setCategory(cat) {
  activeCategory = cat;
  renderCategories();
  renderProducts();
}

// 3. Render kartu produk sesuai filter & pencarian
function renderProducts() {
  const keyword = searchInput.value.toLowerCase().trim();

  const filtered = allProducts.filter(p => {
    const matchCat = activeCategory === 'Semua' || p.category === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(keyword) || 
                        (p.description && p.description.toLowerCase().includes(keyword));
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    productGrid.innerHTML = `
      <div class="empty-state">
        <p>Tidak ada produk yang ditemukan.</p>
      </div>
    `;
    return;
  }

  productGrid.innerHTML = filtered.map(p => {
    const habis = p.stock <= 0;
    const imgUrl = p.image_url || 'https://placehold.co/400x400?text=No+Image';

    return `
      <article class="product-card">
        <div class="product-img-wrap">
          <img src="${imgUrl}" alt="${p.name}" class="product-img" loading="lazy">
          ${habis ? '<span class="badge-habis">Habis</span>' : ''}
        </div>
        <div class="product-body">
          <span class="product-cat">${p.category}</span>
          <h3 class="product-title">${p.name}</h3>
          <div class="product-price">${formatRupiah(p.price)}</div>
          <div class="product-stock">Stok: ${p.stock}</div>
          <button 
            class="btn btn-primary" 
            onclick="addToCart('${p.id}')"
            ${habis ? 'disabled' : ''}
          >
            ${habis ? 'Stok Habis' : '+ Keranjang'}
          </button>
        </div>
      </article>
    `;
  }).join('');
}

// 4. Tambah produk ke keranjang (localStorage)
function addToCart(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  const cart = getCart();
  const existing = cart.find(item => item.id === productId);

  if (existing) {
    if (existing.qty >= product.stock) {
      showToast(`Maksimal stok tersedia hanya ${product.stock}`, 'error');
      return;
    }
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image_url: product.image_url,
      max_stock: product.stock,
      qty: 1
    });
  }

  saveCart(cart);
  showToast(`"${product.name}" masuk keranjang`);
}

// Listener input pencarian
searchInput.addEventListener('input', renderProducts);

// Mulai muat data
document.addEventListener('DOMContentLoaded', loadProducts);