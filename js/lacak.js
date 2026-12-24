const trackForm = document.getElementById('track-form');
const trackResult = document.getElementById('track-result');
const btnTrack = document.getElementById('btn-track');

function getStatusClass(status) {
  switch (status) {
    case 'Diproses': return 'status-diproses';
    case 'Dikirim': return 'status-dikirim';
    case 'Selesai': return 'status-selesai';
    default: return 'status-menunggu';
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}

trackForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const orderCode = document.getElementById('track-code').value.trim();
  const customerWa = document.getElementById('track-wa').value.trim();

  btnTrack.disabled = true;
  btnTrack.textContent = 'Mencari pesanan...';
  trackResult.style.display = 'none';

  try {
    const { data, error } = await db.rpc('get_order_tracking', {
      p_order_code: orderCode,
      p_customer_wa: customerWa
    });

    if (error) throw error;

    const order = Array.isArray(data) ? data[0] : data;

    if (!order) {
      trackResult.innerHTML = `
        <div class="empty-state" style="padding:16px 0;">
          Pesanan tidak ditemukan. Periksa kembali kode invoice dan nomor WhatsApp.
        </div>
      `;
      trackResult.style.display = 'block';
      return;
    }

    const tgl = new Date(order.created_at).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const itemsHtml = (order.items || [])
      .map(item => `
        <div class="track-item-row">
          <span>${escapeHtml(item.name)} × ${Number(item.qty) || 1}</span>
          <strong>${formatRupiah((Number(item.price) || 0) * (Number(item.qty) || 1))}</strong>
        </div>
      `)
      .join('');

    trackResult.innerHTML = `
      <div class="track-meta">
        <div>
          <div class="order-code-badge">${escapeHtml(order.order_code)}</div>
          <div style="font-size:0.85rem; color:var(--text-muted);">Dibuat: ${tgl}</div>
        </div>
        <span class="badge-status ${getStatusClass(order.status)}">${escapeHtml(order.status)}</span>
      </div>

      <p style="font-size:0.92rem; margin-bottom:8px;">
        Pembeli: <strong>${escapeHtml(order.customer_name)}</strong> · Metode: <strong>${escapeHtml(order.payment_method)}</strong>
      </p>

      <div class="track-items">
        ${itemsHtml}
        <div class="summary-total" style="margin-bottom:0; padding-top:8px;">
          <span>Total</span>
          <span>${formatRupiah(order.total_price)}</span>
        </div>
      </div>
    `;
    trackResult.style.display = 'block';
  } catch (err) {
    console.error('Gagal melacak pesanan:', err);
    showToast('Gagal mengecek status pesanan', 'error');
  } finally {
    btnTrack.disabled = false;
    btnTrack.textContent = 'Cek Status Pesanan';
  }
});