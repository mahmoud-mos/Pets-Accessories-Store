const AppState = {
  user: null,
  products: [],
  customizableProducts: [],
  petTypeId: '',
  optionCatalog: null,
  studio: null,
  currentStudioProduct: null,
  design: {
    size: '',
    color: '#0EA5A4',
    pattern: 'solid',
    material: 'standard',
    stickers: ['paw'],
    text: 'Milo',
    font: 'Sans'
  },
  authMode: 'login'
};

async function api(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3200);
}

function showView(name) {
  document.querySelectorAll('.view-section').forEach((s) => s.classList.remove('active'));
  document.getElementById(`view-${name}`).classList.add('active');
  document.querySelectorAll('#mainNav .nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === name);
  });

  if (name === 'customizer') initCustomizerView();
  if (name === 'cart') loadCart();
  if (name === 'orders') loadMyOrders();
  if (name === 'support') loadMyRequests();
  if (name === 'admin') loadAdminDashboard();
}

// --- AUTH & RBAC ---
async function checkSession() {
  const { user } = await api('/api/auth/me');
  AppState.user = user;
  renderAuthArea();
  if (user) {
    loadCartBadge();
    document.getElementById('checkoutAddress').value = user.deliveryAddress || '';
  }
}

function renderAuthArea() {
  const area = document.getElementById('authArea');
  const adminBtn = document.getElementById('adminNavBtn');
  if (AppState.user) {
    adminBtn.style.display = AppState.user.role === 'ADMIN' ? 'inline-block' : 'none';
    area.innerHTML = `
      <span class="muted" style="margin-right:8px;">Hi, <strong>${AppState.user.name}</strong> (${AppState.user.role})</span>
      <button class="btn btn-secondary btn-sm" onclick="logout()">Logout</button>
    `;
  } else {
    adminBtn.style.display = 'none';
    area.innerHTML = `<button class="btn btn-sm" onclick="openAuthModal()">Login / Register</button>`;
  }
}

function openAuthModal() { document.getElementById('authModal').classList.add('open'); }
function closeAuthModal() { document.getElementById('authModal').classList.remove('open'); }

function toggleAuthMode() {
  AppState.authMode = AppState.authMode === 'login' ? 'register' : 'login';
  const isReg = AppState.authMode === 'register';
  document.getElementById('authTitle').textContent = isReg ? 'Create Customer Account' : 'Login';
  document.getElementById('regOnlyFields').style.display = isReg ? 'flex' : 'none';
  document.getElementById('authToggleBtn').textContent = isReg ? 'Already have an account? Login' : 'Need an account? Register';
}

async function submitAuth() {
  try {
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;
    let res;
    if (AppState.authMode === 'register') {
      res = await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('authName').value,
          phone: document.getElementById('authPhone').value,
          deliveryAddress: document.getElementById('authAddress').value,
          email,
          password
        })
      });
    } else {
      res = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    }
    AppState.user = res.user;
    closeAuthModal();
    renderAuthArea();
    loadCartBadge();
    toast(`Welcome, ${res.user.name}!`);
  } catch (err) {
    toast(err.message);
  }
}

async function logout() {
  await api('/api/auth/logout', { method: 'POST' });
  AppState.user = null;
  renderAuthArea();
  document.getElementById('cartBadge').textContent = '0';
  showView('store');
  toast('Logged out.');
}

// --- STOREFRONT & CATALOG ---
async function loadCatalogMeta() {
  const { categories } = await api('/api/catalog/meta');
  const sel = document.getElementById('categorySelect');
  sel.innerHTML = '<option value="">All Categories</option>' +
    categories.map((c) => `<option value="${c.categoryId}">${c.name}</option>`).join('');
}

function selectPetType(petId, btn) {
  AppState.petTypeId = petId;
  document.querySelectorAll('.pet-pill').forEach((p) => p.classList.remove('active'));
  btn.classList.add('active');
  loadProducts();
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (AppState.petTypeId) params.set('petTypeId', AppState.petTypeId);
  const cat = document.getElementById('categorySelect').value;
  if (cat) params.set('categoryId', cat);
  const search = document.getElementById('searchInput').value;
  if (search) params.set('search', search);
  const minP = document.getElementById('minPriceInput').value;
  if (minP) params.set('minPrice', minP);
  const maxP = document.getElementById('maxPriceInput').value;
  if (maxP) params.set('maxPrice', maxP);
  if (document.getElementById('customOnlyCheck').checked) params.set('customizableOnly', 'true');

  const { products } = await api(`/api/catalog/products?${params.toString()}`);
  AppState.products = products;
  renderProducts(products);
}

function renderProducts(products) {
  const grid = document.getElementById('productGrid');
  if (!products.length) {
    grid.innerHTML = `<div class="card">No products match your search or filter.</div>`;
    return;
  }
  grid.innerHTML = products.map((p) => `
    <div class="card">
      <div class="product-emoji">${p.imageEmoji}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <span class="tag">${p.petTypeName} • ${p.categoryName}</span>
        ${p.isCustomizable ? '<span class="tag custom">3D Customizable</span>' : ''}
        ${p.stock <= 0 ? '<span class="tag out">Out of Stock</span>' : ''}
      </div>
      <strong>${p.name}</strong>
      <p class="muted" style="flex:1;">${p.description}</p>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="price">$${p.price.toFixed(2)}</span>
        <span class="muted">Stock: ${p.stock}</span>
      </div>
      <div style="display:flex;gap:6px;margin-top:4px;">
        <button class="btn btn-secondary btn-sm" style="flex:1;" onclick="openPDP(${p.productId})">Details</button>
        ${p.isCustomizable
          ? `<button class="btn btn-accent btn-sm" style="flex:1;" onclick="launchCustomizerFor(${p.productId})">Customize 3D</button>`
          : `<button class="btn btn-sm" style="flex:1;" ${p.stock <= 0 ? 'disabled' : ''} onclick="quickAddRetail(${p.productId})">Add to Cart</button>`
        }
      </div>
    </div>
  `).join('');
}

async function openPDP(productId) {
  const { product: p } = await api(`/api/catalog/products/${productId}`);
  const modal = document.getElementById('pdpContent');
  modal.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
      <h3>${p.imageEmoji} ${p.name}</h3>
      <button class="btn btn-secondary btn-sm" onclick="document.getElementById('pdpModal').classList.remove('open')">✕</button>
    </div>
    <p>${p.description}</p>
    <p class="muted" style="margin-top:8px;"><strong>Materials / Ingredients:</strong> ${p.materials}</p>
    <p class="muted"><strong>Available Sizes:</strong> ${p.availableSizes}</p>
    <p class="muted"><strong>Live Inventory:</strong> ${p.stock > 0 ? `${p.stock} in stock` : 'Out of Stock'}</p>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1rem;">
      <span class="price">$${p.price.toFixed(2)}</span>
      ${p.isCustomizable
        ? `<button class="btn btn-accent" onclick="document.getElementById('pdpModal').classList.remove('open');launchCustomizerFor(${p.productId})">Open in 3D Studio</button>`
        : `<button class="btn" ${p.stock <= 0 ? 'disabled' : ''} onclick="quickAddRetail(${p.productId});document.getElementById('pdpModal').classList.remove('open')">Add to Cart</button>`
      }
    </div>
  `;
  document.getElementById('pdpModal').classList.add('open');
}

async function quickAddRetail(productId) {
  if (!AppState.user) return openAuthModal();
  try {
    await api('/api/cart', { method: 'POST', body: JSON.stringify({ productId, quantity: 1 }) });
    loadCartBadge();
    toast('Added to cart!');
  } catch (err) {
    toast(err.message);
  }
}

// --- 3D CUSTOMIZER ---
async function launchCustomizerFor(productId) {
  showView('customizer');
  await initCustomizerView(productId);
}

async function initCustomizerView(preselectId = null) {
  if (!AppState.optionCatalog) {
    const { catalog } = await api('/api/customizer/options');
    AppState.optionCatalog = catalog;
    renderCustomizationSwatches();
  }
  if (!AppState.customizableProducts.length) {
    const { products } = await api('/api/catalog/products?customizableOnly=true');
    AppState.customizableProducts = products;
    const sel = document.getElementById('studioProductSelect');
    sel.innerHTML = products.map((p) => `<option value="${p.productId}">${p.imageEmoji} ${p.name} ($${p.price})</option>`).join('');
  }
  if (!AppState.studio) {
    AppState.studio = new PetCustomizer3D('threeContainer');
    // Restore local auto-saved draft if present
    const draft = localStorage.getItem('petstore_3d_draft');
    if (draft) {
      try { AppState.design = { ...AppState.design, ...JSON.parse(draft) }; } catch {}
    }
    // Auto-save every 30 seconds (SRS Sec 5.2)
    setInterval(() => {
      localStorage.setItem('petstore_3d_draft', JSON.stringify(AppState.design));
    }, 30000);
  }

  const targetId = preselectId || AppState.currentStudioProduct?.productId || AppState.customizableProducts[0]?.productId;
  if (targetId) {
    document.getElementById('studioProductSelect').value = targetId;
    await selectStudioProduct(targetId);
  }
  if (AppState.user) loadSavedDesigns();
}

async function selectStudioProduct(productId) {
  const prod = AppState.customizableProducts.find((p) => String(p.productId) === String(productId));
  if (!prod) return;
  AppState.currentStudioProduct = prod;
  document.getElementById('studioProductTitle').textContent = `${prod.imageEmoji} ${prod.name}`;

  const sizes = prod.availableSizes.split(',').map((s) => s.trim());
  const sizeSel = document.getElementById('customSizeSelect');
  sizeSel.innerHTML = sizes.map((s) => `<option value="${s}">${s}</option>`).join('');
  AppState.design.size = sizes[0];

  document.getElementById('customTextInput').value = AppState.design.text || '';
  document.getElementById('customFontSelect').value = AppState.design.font || 'Sans';

  AppState.studio.update({ ...AppState.design, shape: prod.baseShape || 'bowl' });
  await refreshDynamicPrice();
}

function renderCustomizationSwatches() {
  const cat = AppState.optionCatalog;
  document.getElementById('colorSwatches').innerHTML = cat.colors.map((c) => `
    <div class="swatch ${AppState.design.color === c.hex ? 'selected' : ''}" onclick="pickOption('color','${c.hex}',this)">
      <div class="color-dot" style="background:${c.hex};"></div>
      ${c.label}<br/><span class="muted">${c.extraPrice ? `+$${c.extraPrice}` : 'Free'}</span>
    </div>
  `).join('');

  document.getElementById('patternSwatches').innerHTML = cat.patterns.map((p) => `
    <div class="swatch ${AppState.design.pattern === p.id ? 'selected' : ''}" onclick="pickOption('pattern','${p.id}',this)">
      ${p.label} <span class="muted">${p.extraPrice ? `(+$${p.extraPrice})` : '(Free)'}</span>
    </div>
  `).join('');

  document.getElementById('materialSwatches').innerHTML = cat.materials.map((m) => `
    <div class="swatch ${AppState.design.material === m.id ? 'selected' : ''}" onclick="pickOption('material','${m.id}',this)">
      ${m.label}<br/><span class="muted">${m.extraPrice ? `+$${m.extraPrice}` : 'Included'}</span>
    </div>
  `).join('');

  document.getElementById('stickerSwatches').innerHTML = cat.stickers.map((s) => `
    <div class="swatch ${AppState.design.stickers.includes(s.id) ? 'selected' : ''}" onclick="toggleSticker('${s.id}',this)">
      <div style="font-size:1.4rem;">${s.icon}</div>
      ${s.label}<br/><span class="muted">+$${s.extraPrice}</span>
    </div>
  `).join('');
}

function pickOption(key, val, el) {
  AppState.design[key] = val;
  el.parentElement.querySelectorAll('.swatch').forEach((s) => s.classList.remove('selected'));
  el.classList.add('selected');
  updateDesignState();
}

function toggleSticker(id, el) {
  const idx = AppState.design.stickers.indexOf(id);
  if (idx >= 0) AppState.design.stickers.splice(idx, 1);
  else AppState.design.stickers.push(id);
  el.classList.toggle('selected');
  updateDesignState();
}

function switchStudioTab(tab, btn) {
  document.querySelectorAll('.studio-tab-panel').forEach((p) => (p.style.display = 'none'));
  document.getElementById(`studioTab-${tab}`).style.display = 'block';
  btn.parentElement.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
}

async function updateDesignState() {
  AppState.design.size = document.getElementById('customSizeSelect').value;
  AppState.design.text = document.getElementById('customTextInput').value;
  AppState.design.font = document.getElementById('customFontSelect').value;
  if (AppState.studio) AppState.studio.update(AppState.design);
  await refreshDynamicPrice();
}

async function refreshDynamicPrice() {
  if (!AppState.currentStudioProduct) return;
  try {
    const res = await api('/api/customizer/price', {
      method: 'POST',
      body: JSON.stringify({
        productId: AppState.currentStudioProduct.productId,
        selectedOptions: AppState.design
      })
    });
    document.getElementById('studioDynamicPrice').textContent = `$${res.calculatedPrice.toFixed(2)}`;
  } catch (err) {
    toast(err.message);
  }
}

async function saveCurrentDesign() {
  if (!AppState.user) return openAuthModal();
  try {
    const snapshotBase64 = AppState.studio.captureSnapshot();
    await api('/api/customizer/designs', {
      method: 'POST',
      body: JSON.stringify({
        productId: AppState.currentStudioProduct.productId,
        designName: `${AppState.design.text || 'Custom'} ${AppState.currentStudioProduct.baseShape}`,
        selectedOptions: AppState.design,
        snapshotBase64
      })
    });
    toast('Design saved to your profile!');
    loadSavedDesigns();
  } catch (err) {
    toast(err.message);
  }
}

async function loadSavedDesigns() {
  const { designs } = await api('/api/customizer/designs');
  const box = document.getElementById('savedDesignsList');
  if (!designs.length) { box.textContent = 'No saved designs yet.'; return; }
  box.innerHTML = designs.map((d) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid var(--border);">
      <span>${d.designName} (${d.productName})</span>
      <button class="btn btn-secondary btn-sm" onclick='applySavedDesign(${d.productId}, ${d.selectedOptions})'>Load</button>
    </div>
  `).join('');
}

async function applySavedDesign(productId, opts) {
  AppState.design = { ...AppState.design, ...opts };
  document.getElementById('studioProductSelect').value = productId;
  await selectStudioProduct(productId);
  renderCustomizationSwatches();
  toast('Saved design loaded!');
}

async function addCustomItemToCart() {
  if (!AppState.user) return openAuthModal();
  try {
    const previewImage = AppState.studio.captureSnapshot();
    await api('/api/cart', {
      method: 'POST',
      body: JSON.stringify({
        productId: AppState.currentStudioProduct.productId,
        quantity: 1,
        selectedOptions: AppState.design,
        previewImage
      })
    });
    loadCartBadge();
    toast('Customized item added to mixed cart!');
  } catch (err) {
    toast(err.message);
  }
}

// --- MIXED CART & CHECKOUT ---
async function loadCartBadge() {
  if (!AppState.user) return;
  const { items } = await api('/api/cart');
  document.getElementById('cartBadge').textContent = items.reduce((s, i) => s + i.quantity, 0);
}

async function loadCart() {
  const box = document.getElementById('cartItemsList');
  if (!AppState.user) { box.textContent = 'Please log in to view your cart.'; return; }
  const { items, total } = await api('/api/cart');
  document.getElementById('cartTotalDisplay').textContent = `$${total.toFixed(2)}`;
  document.getElementById('cartBadge').textContent = items.reduce((s, i) => s + i.quantity, 0);

  if (!items.length) { box.textContent = 'Your cart is empty.'; return; }
  box.innerHTML = items.map((i) => `
    <div style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
      ${i.previewImage
        ? `<img src="${i.previewImage}" style="width:64px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--border);" />`
        : `<div style="font-size:2rem;width:64px;text-align:center;">${i.imageEmoji}</div>`
      }
      <div style="flex:1;">
        <strong>${i.name}</strong> ${i.isCustomizable ? '<span class="tag custom">Custom → Manufacturing</span>' : '<span class="tag">Retail → Warehouse</span>'}
        <div class="muted" style="font-size:0.8rem;">
          $${i.unitPrice.toFixed(2)} × ${i.quantity} = <strong>$${i.subtotal.toFixed(2)}</strong>
          ${i.isCustomizable ? `<br/>Color: ${i.selectedOptions.color}, Pattern: ${i.selectedOptions.pattern}, Text: "${i.selectedOptions.text || 'None'}"` : ''}
        </div>
      </div>
      <div style="display:flex;gap:4px;align-items:center;">
        <button class="btn btn-secondary btn-sm" onclick="changeCartQty(${i.cartItemId}, ${i.quantity - 1})">-</button>
        <span>${i.quantity}</span>
        <button class="btn btn-secondary btn-sm" onclick="changeCartQty(${i.cartItemId}, ${i.quantity + 1})">+</button>
        <button class="btn btn-danger btn-sm" onclick="removeCartItem(${i.cartItemId})">✕</button>
      </div>
    </div>
  `).join('');
}

async function changeCartQty(id, qty) {
  try { await api(`/api/cart/${id}`, { method: 'PUT', body: JSON.stringify({ quantity: qty }) }); loadCart(); }
  catch (err) { toast(err.message); }
}

async function removeCartItem(id) {
  await api(`/api/cart/${id}`, { method: 'DELETE' });
  loadCart();
}

function togglePaymentTokenBox() {
  const m = document.getElementById('checkoutMethod').value;
  document.getElementById('paymentTokenBox').style.display = m === 'COD' ? 'none' : 'block';
}

async function submitCheckout() {
  if (!AppState.user) return openAuthModal();
  const fb = document.getElementById('checkoutFeedback');
  try {
    const res = await api('/api/orders/checkout', {
      method: 'POST',
      body: JSON.stringify({
        deliveryAddress: document.getElementById('checkoutAddress').value,
        paymentMethod: document.getElementById('checkoutMethod').value,
        paymentToken: document.getElementById('checkoutToken').value,
        simulateFailure: document.getElementById('simulateFailCheck').checked
      })
    });
    fb.style.color = 'var(--success)';
    fb.textContent = `Order #${res.order.orderId} Confirmed! Tracking: ${res.order.trackingCode}. Split: ${res.order.fulfillmentSplit.warehouseItems} Warehouse / ${res.order.fulfillmentSplit.manufacturingItems} Manufacturing.`;
    loadCart();
    toast('Order placed successfully!');
  } catch (err) {
    fb.style.color = 'var(--danger)';
    fb.textContent = err.message;
    toast(err.message);
  }
}

// --- ORDERS & SUPPORT ---
async function loadMyOrders() {
  const box = document.getElementById('myOrdersList');
  if (!AppState.user) { box.textContent = 'Please log in to view your orders.'; return; }
  const { orders } = await api('/api/orders/my');
  if (!orders.length) { box.textContent = 'No orders placed yet.'; return; }
  box.innerHTML = orders.map((o) => `
    <div class="card" style="margin-bottom:1rem;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <strong>Order #${o.orderId} • <span class="tag">${o.status}</span></strong>
        <span class="price">$${Number(o.totalPrice).toFixed(2)}</span>
      </div>
      <div class="muted">Payment: ${o.paymentMethod} (${o.paymentStatus}) • Tracking: ${o.trackingCode} • Address: ${o.deliveryAddress}</div>
      <div class="muted">Fulfillment Split: ${o.fulfillmentSplit.warehouseItems || 0} Warehouse, ${o.fulfillmentSplit.manufacturingItems || 0} Manufacturing</div>
      <div>${o.items.map((i) => `<div class="muted">• ${i.imageEmoji} ${i.name} × ${i.quantity} ($${i.unitPrice}) [${i.fulfillmentQueue}]</div>`).join('')}</div>
      ${['PENDING_PAYMENT', 'CONFIRMED'].includes(o.status)
        ? `<button class="btn btn-danger btn-sm" style="width:fit-content;" onclick="cancelOrder(${o.orderId})">Cancel Order & Restore Stock</button>`
        : ''
      }
    </div>
  `).join('');
}

async function cancelOrder(orderId) {
  try {
    await api(`/api/orders/${orderId}/cancel`, { method: 'POST' });
    toast(`Order #${orderId} cancelled and inventory restored.`);
    loadMyOrders();
    loadProducts();
  } catch (err) {
    toast(err.message);
  }
}

async function submitSupportRequest() {
  if (!AppState.user) return openAuthModal();
  try {
    await api('/api/requests', {
      method: 'POST',
      body: JSON.stringify({
        orderId: document.getElementById('reqOrderId').value || null,
        subject: document.getElementById('reqSubject').value,
        message: document.getElementById('reqMessage').value
      })
    });
    document.getElementById('reqSubject').value = '';
    document.getElementById('reqMessage').value = '';
    toast('Support request submitted!');
    loadMyRequests();
  } catch (err) {
    toast(err.message);
  }
}

async function loadMyRequests() {
  const box = document.getElementById('myRequestsList');
  if (!AppState.user) { box.textContent = 'Please log in to view your requests.'; return; }
  const { requests } = await api('/api/requests/my');
  if (!requests.length) { box.textContent = 'No support requests submitted.'; return; }
  box.innerHTML = requests.map((r) => `
    <div style="padding:8px 0;border-bottom:1px solid var(--border);">
      <strong>${r.subject}</strong> <span class="tag">${r.status}</span>
      <p class="muted">${r.message}</p>
      ${r.adminReply ? `<p style="color:var(--primary-dark);font-size:0.85rem;"><strong>Admin Reply:</strong> ${r.adminReply}</p>` : ''}
    </div>
  `).join('');
}

// --- ADMIN DASHBOARD ---
function switchAdminTab(tab, btn) {
  document.querySelectorAll('.admin-tab-panel').forEach((p) => (p.style.display = 'none'));
  document.getElementById(`adminTab-${tab}`).style.display = 'block';
  btn.parentElement.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  if (tab === 'orders') loadAdminOrders();
  if (tab === 'requests') loadAdminRequests();
  if (tab === 'users') loadAdminUsers();
  if (tab === 'reports') loadAdminReport('sales');
}

async function loadAdminDashboard() {
  if (!AppState.user || AppState.user.role !== 'ADMIN') return;
  const { products } = await api('/api/catalog/products');
  document.getElementById('adminProductsTable').innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Name</th><th>Pet / Cat</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
      <tbody>
        ${products.map((p) => `
          <tr>
            <td>${p.productId}</td>
            <td>${p.imageEmoji} ${p.name}</td>
            <td>${p.petTypeName} / ${p.categoryName}</td>
            <td>$${p.price.toFixed(2)}</td>
            <td>${p.stock}</td>
            <td><button class="btn btn-danger btn-sm" onclick="adminDeleteProduct(${p.productId})">Delete</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function adminAddProduct() {
  try {
    await api('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        name: document.getElementById('admProdName').value,
        price: Number(document.getElementById('admProdPrice').value),
        stock: Number(document.getElementById('admProdStock').value),
        petTypeId: Number(document.getElementById('admProdPet').value),
        categoryId: Number(document.getElementById('admProdCat').value),
        isCustomizable: document.getElementById('admProdCustom').value === '1',
        description: document.getElementById('admProdDesc').value
      })
    });
    toast('Product added!');
    loadAdminDashboard();
    loadProducts();
  } catch (err) { toast(err.message); }
}

async function adminDeleteProduct(id) {
  await api(`/api/admin/products/${id}`, { method: 'DELETE' });
  toast('Product deleted.');
  loadAdminDashboard();
  loadProducts();
}

async function loadAdminOrders() {
  const { orders } = await api('/api/admin/orders');
  const statuses = ['PENDING_PAYMENT', 'CONFIRMED', 'IN_PRODUCTION', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
  document.getElementById('adminTab-orders').innerHTML = `
    <table>
      <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Split</th><th>Status</th></tr></thead>
      <tbody>
        ${orders.map((o) => `
          <tr>
            <td>#${o.orderId}</td>
            <td>${o.customerName}</td>
            <td>$${Number(o.totalPrice).toFixed(2)}</td>
            <td>W:${o.fulfillmentSplit.warehouseItems || 0} / M:${o.fulfillmentSplit.manufacturingItems || 0}</td>
            <td>
              <select onchange="adminUpdateOrderStatus(${o.orderId}, this.value)">
                ${statuses.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function adminUpdateOrderStatus(orderId, status) {
  await api(`/api/admin/orders/${orderId}/status`, { method: 'PUT', body: JSON.stringify({ status }) });
  toast(`Order #${orderId} updated to ${status}`);
}

async function loadAdminRequests() {
  const { requests } = await api('/api/admin/requests');
  document.getElementById('adminTab-requests').innerHTML = requests.map((r) => `
    <div class="card" style="margin-bottom:0.75rem;">
      <strong>#${r.requestId} ${r.subject} (${r.status})</strong>
      <div class="muted">From: ${r.customerName} (${r.customerEmail})</div>
      <p>${r.message}</p>
      <div style="display:flex;gap:8px;">
        <input id="reply-${r.requestId}" value="${r.adminReply || ''}" placeholder="Enter resolution reply..." />
        <button class="btn btn-sm" onclick="adminResolveRequest(${r.requestId})">Resolve</button>
      </div>
    </div>
  `).join('') || '<div class="card">No customer requests.</div>';
}

async function adminResolveRequest(id) {
  const reply = document.getElementById(`reply-${id}`).value;
  await api(`/api/admin/requests/${id}/resolve`, { method: 'PUT', body: JSON.stringify({ reply }) });
  toast('Request resolved!');
  loadAdminRequests();
}

async function loadAdminUsers() {
  const { users } = await api('/api/admin/users');
  document.getElementById('adminTab-users').innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Phone</th></tr></thead>
      <tbody>
        ${users.map((u) => `<tr><td>${u.userId}</td><td>${u.name}</td><td>${u.email}</td><td><span class="tag">${u.role}</span></td><td>${u.phone}</td></tr>`).join('')}
      </tbody>
    </table>
  `;
}

async function loadAdminReport(type) {
  const data = await api(`/api/admin/reports?type=${type}`);
  const out = document.getElementById('adminReportOutput');
  if (type === 'stock') {
    out.innerHTML = `
      <table>
        <thead><tr><th>ID</th><th>Product</th><th>Pet / Category</th><th>Price</th><th>Stock</th></tr></thead>
        <tbody>${data.records.map((r) => `<tr><td>${r.productId}</td><td>${r.name}</td><td>${r.petType} / ${r.category}</td><td>$${r.price}</td><td><strong>${r.stock}</strong></td></tr>`).join('')}</tbody>
      </table>
    `;
  } else {
    out.innerHTML = `
      <div class="card" style="margin-bottom:0.75rem;">
        <strong>Total Active Orders:</strong> ${data.totalOrders} &nbsp;|&nbsp; <strong>Total Revenue:</strong> $${data.totalRevenue.toFixed(2)}
      </div>
      <table>
        <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead>
        <tbody>${data.orders.map((o) => `<tr><td>#${o.orderId}</td><td>${o.customerName}</td><td>${o.orderDate}</td><td>${o.status}</td><td>${o.paymentMethod}</td><td>$${Number(o.totalPrice).toFixed(2)}</td></tr>`).join('')}</tbody>
      </table>
    `;
  }
}

// Bootstrap
(async function init() {
  await checkSession();
  await loadCatalogMeta();
  await loadProducts();
})();
