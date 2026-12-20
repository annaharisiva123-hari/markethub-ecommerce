let currentUser = JSON.parse(localStorage.getItem('markethub_user')) || null;
let isRegisterMode = false;

document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
    loadProducts();
});

function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3000);
}

function showSection(name) {
    ['store', 'buyerOrders', 'vendor', 'admin'].forEach(s => {
        document.getElementById(s + 'Section').classList.add('hidden');
    });
    document.getElementById(name + 'Section').classList.remove('hidden');

    if (name === 'store') loadProducts();
    if (name === 'buyerOrders') loadBuyerOrders();
    if (name === 'vendor') { loadVendorProducts(); loadVendorOrders(); }
    if (name === 'admin') { loadAdminStats(); loadAdminUsers(); }
}

function updateAuthUI() {
    const authArea = document.getElementById('authArea');
    const buyerBtn = document.getElementById('buyerOrdersBtn');
    const vendorBtn = document.getElementById('vendorBtn');
    const adminBtn = document.getElementById('adminBtn');

    buyerBtn.classList.add('hidden');
    vendorBtn.classList.add('hidden');
    adminBtn.classList.add('hidden');

    if (currentUser) {
        authArea.innerHTML = `
            <span style="margin-right:12px;color:#94a3b8">${currentUser.name} (${currentUser.role})</span>
            <button class="btn btn-danger btn-sm" onclick="logout()">Logout</button>
        `;
        if (currentUser.role === 'USER') buyerBtn.classList.remove('hidden');
        if (currentUser.role === 'VENDOR') vendorBtn.classList.remove('hidden');
        if (currentUser.role === 'ADMIN') adminBtn.classList.remove('hidden');
    } else {
        authArea.innerHTML = `<button class="btn btn-primary" onclick="openAuthModal()">Sign In / Register</button>`;
    }
}

async function quickLogin(email, password) {
    const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
        currentUser = data;
        localStorage.setItem('markethub_user', JSON.stringify(data));
        updateAuthUI();
        showToast(`Logged in as ${data.name}`);
        if (data.role === 'VENDOR') showSection('vendor');
        else if (data.role === 'ADMIN') showSection('admin');
        else showSection('store');
    } else {
        showToast(data.error || 'Login failed');
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('markethub_user');
    updateAuthUI();
    showSection('store');
    showToast('Logged out');
}

function openAuthModal() { document.getElementById('authModal').classList.remove('hidden'); }
function closeAuthModal() { document.getElementById('authModal').classList.add('hidden'); }

function toggleAuthMode() {
    isRegisterMode = !isRegisterMode;
    document.getElementById('authTitle').textContent = isRegisterMode ? 'Create Account' : 'Sign In';
    document.getElementById('authSubmitBtn').textContent = isRegisterMode ? 'Register' : 'Sign In';
    document.getElementById('toggleAuthText').textContent = isRegisterMode ? 'Already have an account? Sign In' : 'New here? Create an account';
    document.getElementById('authName').classList.toggle('hidden', !isRegisterMode);
    document.getElementById('authRole').classList.toggle('hidden', !isRegisterMode);
}

async function handleAuth(e) {
    e.preventDefault();
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;

    if (isRegisterMode) {
        const name = document.getElementById('authName').value;
        const role = document.getElementById('authRole').value;
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();
        if (res.ok) {
            currentUser = data;
            localStorage.setItem('markethub_user', JSON.stringify(data));
            updateAuthUI();
            closeAuthModal();
            showToast('Account created!');
        } else {
            showToast(data.error || 'Registration failed');
        }
    } else {
        await quickLogin(email, password);
        closeAuthModal();
    }
}

async function loadProducts() {
    const search = document.getElementById('searchInput').value;
    const category = document.getElementById('categoryFilter').value;
    const res = await fetch(`/api/products?category=${encodeURIComponent(category)}&search=${encodeURIComponent(search)}`);
    const products = await res.json();

    const grid = document.getElementById('productGrid');
    grid.innerHTML = products.map(p => `
        <div class="product-card">
            <img src="${p.imageUrl || 'https://via.placeholder.com/400x250?text=Product'}" alt="${p.name}">
            <div class="product-body">
                <div class="product-meta">
                    <span>${p.category}</span>
                    <span>By ${p.vendorName || 'Vendor'}</span>
                </div>
                <h3>${p.name}</h3>
                <p style="font-size:0.85rem;color:#94a3b8;flex:1">${p.description || ''}</p>
                <div class="product-meta">
                    <span class="price">$${p.price.toFixed(2)}</span>
                    <span>Stock: ${p.stock}</span>
                </div>
                <button class="btn btn-primary full-width" onclick="buyProduct(${p.id})" ${p.stock <= 0 ? 'disabled' : ''}>
                    ${p.stock > 0 ? 'Buy Now' : 'Out of Stock'}
                </button>
            </div>
        </div>
    `).join('');
}

async function buyProduct(productId) {
    if (!currentUser) { openAuthModal(); return showToast('Please sign in to purchase'); }
    const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, productId, quantity: 1 })
    });
    const data = await res.json();
    if (res.ok) {
        showToast('Order placed successfully!');
        loadProducts();
    } else {
        showToast(data.error || 'Order failed');
    }
}

async function loadBuyerOrders() {
    if (!currentUser) return;
    const res = await fetch(`/api/orders/user/${currentUser.id}`);
    const orders = await res.json();
    document.getElementById('buyerOrdersList').innerHTML = `
        <table>
            <thead><tr><th>Order ID</th><th>Product</th><th>Qty</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
                ${orders.map(o => `
                    <tr>
                        <td>#${o.id}</td>
                        <td>${o.productName}</td>
                        <td>${o.quantity}</td>
                        <td>$${o.totalPrice.toFixed(2)}</td>
                        <td><span class="badge badge-${o.status.toLowerCase()}">${o.status}</span></td>
                    </tr>
                `).join('') || '<tr><td colspan="5">No orders yet.</td></tr>'}
            </tbody>
        </table>
    `;
}

function toggleProductForm() {
    document.getElementById('productFormCard').classList.toggle('hidden');
}

async function addProduct(e) {
    e.preventDefault();
    const payload = {
        name: document.getElementById('pName').value,
        price: parseFloat(document.getElementById('pPrice').value),
        stock: parseInt(document.getElementById('pStock').value),
        category: document.getElementById('pCategory').value,
        imageUrl: document.getElementById('pImage').value,
        description: document.getElementById('pDesc').value,
        vendorId: currentUser.id
    };
    const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
        showToast('Product published!');
        e.target.reset();
        toggleProductForm();
        loadVendorProducts();
    } else {
        showToast(data.error || 'Failed to add product');
    }
}

async function loadVendorProducts() {
    const res = await fetch(`/api/products/vendor/${currentUser.id}`);
    const products = await res.json();
    document.getElementById('vendorProductsList').innerHTML = `
        <table>
            <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
            <tbody>
                ${products.map(p => `
                    <tr>
                        <td>${p.name}</td>
                        <td>${p.category}</td>
                        <td>$${p.price.toFixed(2)}</td>
                        <td>${p.stock}</td>
                        <td><button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})">Delete</button></td>
                    </tr>
                `).join('') || '<tr><td colspan="5">No products listed yet.</td></tr>'}
            </tbody>
        </table>
    `;
}

async function deleteProduct(id) {
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted');
    loadVendorProducts();
}

async function loadVendorOrders() {
    const res = await fetch(`/api/orders/vendor/${currentUser.id}`);
    const orders = await res.json();
    document.getElementById('vendorOrdersList').innerHTML = `
        <table>
            <thead><tr><th>Order</th><th>Buyer</th><th>Product</th><th>Total</th><th>Status</th><th>Update</th></tr></thead>
            <tbody>
                ${orders.map(o => `
                    <tr>
                        <td>#${o.id}</td>
                        <td>${o.userName}</td>
                        <td>${o.productName} (x${o.quantity})</td>
                        <td>$${o.totalPrice.toFixed(2)}</td>
                        <td><span class="badge badge-${o.status.toLowerCase()}">${o.status}</span></td>
                        <td>
                            <button class="btn btn-primary btn-sm" onclick="updateOrderStatus(${o.id}, 'SHIPPED')">Ship</button>
                            <button class="btn btn-success btn-sm" onclick="updateOrderStatus(${o.id}, 'DELIVERED')">Deliver</button>
                        </td>
                    </tr>
                `).join('') || '<tr><td colspan="6">No incoming orders yet.</td></tr>'}
            </tbody>
        </table>
    `;
}

async function updateOrderStatus(orderId, status) {
    await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
    });
    showToast(`Order #${orderId} marked ${status}`);
    loadVendorOrders();
}

async function loadAdminStats() {
    const res = await fetch('/api/admin/stats');
    const s = await res.json();
    document.getElementById('adminStats').innerHTML = `
        <div class="stat-card"><h4>Total Buyers</h4><div class="value">${s.totalUsers}</div></div>
        <div class="stat-card"><h4>Total Vendors</h4><div class="value">${s.totalVendors}</div></div>
        <div class="stat-card"><h4>Total Products</h4><div class="value">${s.totalProducts}</div></div>
        <div class="stat-card"><h4>Total Orders</h4><div class="value">${s.totalOrders}</div></div>
        <div class="stat-card"><h4>Platform Revenue</h4><div class="value">$${s.totalRevenue.toFixed(2)}</div></div>
    `;
}

async function loadAdminUsers() {
    const res = await fetch('/api/admin/users');
    const users = await res.json();
    document.getElementById('adminUsersList').innerHTML = `
        <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
                ${users.map(u => `
                    <tr>
                        <td>${u.name}</td>
                        <td>${u.email}</td>
                        <td>${u.role}</td>
                        <td><span class="badge ${u.approved ? 'badge-approved' : 'badge-pending'}">${u.approved ? 'Approved' : 'Pending'}</span></td>
                        <td>
                            ${u.role === 'VENDOR' && !u.approved ? `<button class="btn btn-success btn-sm" onclick="approveVendor(${u.id}, true)">Approve</button>` : ''}
                            ${u.role !== 'ADMIN' ? `<button class="btn btn-danger btn-sm" onclick="deleteUser(${u.id})">Remove</button>` : ''}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

async function approveVendor(id, approved) {
    await fetch(`/api/admin/vendors/${id}/approve?approved=${approved}`, { method: 'PUT' });
    showToast('Vendor approved!');
    loadAdminUsers();
}

async function deleteUser(id) {
    await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
    showToast('User removed');
    loadAdminUsers();
    loadAdminStats();
}
