
// FashionHub SaaS - Core Services v2.0
// Professional Architecture with Supabase + LocalStorage Fallback
// ============================================

const SUPABASE_URL = 'https://xsciuxqxvgikhoiqcrly.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzY2l1eHF4dmdpa2hvaXFjcmx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0MzYxNDYsImV4cCI6MjA5ODAxMjE0Nn0.uLR9xcGHL7xAK_H1GmDfN9MqW86klhyNWXdnyxI8BiU';

let supabaseClient = null;

try {
    if (typeof window !== 'undefined' && typeof window.supabase !== 'undefined') {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
        });
        console.log('✅ Supabase client initialized');
    } else if (typeof supabase !== 'undefined') {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
        });
        console.log('✅ Supabase client initialized');
    }
} catch (e) {
    console.warn('⚠️ Supabase not available, using LocalStorage fallback', e);
}

// ============================================
// LocalStorage Database (Fallback)
// ============================================
const DB = {
    KEYS: {
        USERS: 'fh_users', SESSION: 'fh_session', STORES: 'fh_stores',
        PRODUCTS: 'fh_products', ORDERS: 'fh_orders', CART: 'fh_cart',
        SUBSCRIPTIONS: 'fh_subscriptions', REVIEWS: 'fh_reviews',
        SETTINGS: 'fh_settings', CATEGORIES: 'fh_categories',
        NOTIFICATIONS: 'fh_notifications', ANALYTICS: 'fh_analytics'
    },

    get(key) { 
        try { 
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null; 
        } catch { 
            return null; 
        } 
    },
    set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
    remove(key) { localStorage.removeItem(key); },

    getUsers() { return this.get(this.KEYS.USERS) || []; },
    setUsers(users) { this.set(this.KEYS.USERS, users); },
    getUserByEmail(email) { return this.getUsers().find(u => u.email === email); },
    getUserById(id) { return this.getUsers().find(u => u.id === id); },

    getSession() { return this.get(this.KEYS.SESSION); },
    setSession(user) { this.set(this.KEYS.SESSION, user); },
    clearSession() { this.remove(this.KEYS.SESSION); },

    getStores() { return this.get(this.KEYS.STORES) || []; },
    setStores(stores) { this.set(this.KEYS.STORES, stores); },
    getStoreById(id) { return this.getStores().find(s => s.id === id); },
    getStoresByOwner(ownerId) { return this.getStores().filter(s => s.owner_id === ownerId); },

    getProducts() { return this.get(this.KEYS.PRODUCTS) || []; },
    setProducts(products) { this.set(this.KEYS.PRODUCTS, products); },
    getProductsByStore(storeId) { return this.getProducts().filter(p => p.store_id === storeId); },
    getProductById(id) { return this.getProducts().find(p => p.id === id); },

    getOrders() { return this.get(this.KEYS.ORDERS) || []; },
    setOrders(orders) { this.set(this.KEYS.ORDERS, orders); },
    getOrdersByCustomer(customerId) { return this.getOrders().filter(o => o.customer_id === customerId); },
    getOrdersByStore(storeId) { return this.getOrders().filter(o => o.store_id === storeId); },

    getCart() { return this.get(this.KEYS.CART) || []; },
    setCart(cart) { this.set(this.KEYS.CART, cart); },

    getSubscriptions() { return this.get(this.KEYS.SUBSCRIPTIONS) || {}; },
    setSubscriptions(subs) { this.set(this.KEYS.SUBSCRIPTIONS, subs); },
    getSubscription(storeId) { return this.getSubscriptions()[storeId]; },

    getReviews() { return this.get(this.KEYS.REVIEWS) || []; },
    setReviews(reviews) { this.set(this.KEYS.REVIEWS, reviews); },
    getReviewsByStore(storeId) { return this.getReviews().filter(r => r.store_id === storeId); },

    getNotifications() { return this.get(this.KEYS.NOTIFICATIONS) || []; },
    setNotifications(notifs) { this.set(this.KEYS.NOTIFICATIONS, notifs); },

    getCategories() {
        return this.get(this.KEYS.CATEGORIES) || [
            { id: 'men', name: 'رجالي', icon: '👔' },
            { id: 'women', name: 'نسائي', icon: '👗' },
            { id: 'kids', name: 'أطفال', icon: '🧒' },
            { id: 'shoes', name: 'أحذية', icon: '👟' },
            { id: 'accessories', name: 'إكسسوارات', icon: '👜' },
            { id: 'sport', name: 'رياضة', icon: '⚽' },
            { id: 'electronics', name: 'إلكترونيات', icon: '📱' },
            { id: 'home', name: 'منزل', icon: '🏠' }
        ];
    }
};

// ============================================
// Sync Supabase session with LocalStorage cache
// ============================================
if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((event, session) => {
        console.log('🔐 Auth state changed:', event);
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            if (session?.user) {
                const user = {
                    id: session.user.id,
                    email: session.user.email,
                    name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email.split('@')[0],
                    role: session.user.user_metadata?.role || 'customer',
                    created_at: session.user.created_at
                };
                DB.setSession(user);
            }
        } else if (event === 'SIGNED_OUT') {
            DB.clearSession();
        }
    });
}

// ============================================
// UI Helpers - Enhanced
// ============================================
const UI = {
    toast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toastContainer') || (() => {
            const div = document.createElement('div');
            div.id = 'toastContainer';
            div.className = 'toast-container';
            document.body.appendChild(div);
            return div;
        })();
        
        const icons = {
            success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️'
        };
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<span style="font-size:1.2rem">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
        
        // RTL support for toast positioning
        const isRTL = document.documentElement.dir === 'rtl';
        container.style[isRTL ? 'right' : 'left'] = '24px';
        container.style[isRTL ? 'left' : 'right'] = 'auto';
        
        container.appendChild(toast);
        
        // Auto remove
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = isRTL ? 'translateX(100%)' : 'translateX(-100%)';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    confirm(message, callback, title = 'تأكيد') {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay active';
        overlay.innerHTML = `
            <div class="modal" style="max-width:420px">
                <div class="modal-header">
                    <span class="modal-title">${title}</span>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    <p style="font-size:1.05rem;line-height:1.6">${message}</p>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button class="btn btn-danger" id="confirmYes">نعم، تأكيد</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        
        const yesBtn = document.getElementById('confirmYes');
        yesBtn.addEventListener('click', () => {
            overlay.remove();
            if (callback) callback();
        });
        
        // Close on overlay click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });
    },

    modal(title, html, options = {}) {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay active';
        overlay.innerHTML = `
            <div class="modal" style="${options.maxWidth ? 'max-width:' + options.maxWidth : ''}">
                <div class="modal-header">
                    <span class="modal-title">${title}</span>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">✕</button>
                </div>
                <div class="modal-body">
                    ${html}
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        
        // Close on overlay click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.remove();
        });
        
        return overlay;
    },

    loading(btn, state) {
        if (!btn) return;
        if (state) {
            btn._originalHTML = btn.innerHTML;
            btn.innerHTML = '<span class="loading-spinner" style="width:18px;height:18px;border-width:2px;display:inline-block;vertical-align:middle;margin-left:8px"></span> جاري...';
            btn.disabled = true;
            btn.style.opacity = '0.8';
        } else {
            btn.innerHTML = btn._originalHTML || btn.innerHTML;
            btn.disabled = false;
            btn.style.opacity = '1';
        }
    },

    formatPrice(amount) {
        return CurrencyService.format(amount);
    },

    formatDate(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        // If less than 24 hours, show relative time
        if (diff < 86400000) {
            const hours = Math.floor(diff / 3600000);
            if (hours < 1) return 'منذ دقيقة';
            return `منذ ${hours} ساعة`;
        }
        
        return date.toLocaleDateString('ar-EG', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    },

    // Skeleton loading
    skeleton(count = 3, type = 'card') {
        let html = '';
        for (let i = 0; i < count; i++) {
            if (type === 'card') {
                html += `<div class="skeleton-card"><div class="skeleton-img"></div><div class="skeleton-text"></div><div class="skeleton-text short"></div></div>`;
            } else if (type === 'table') {
                html += `<tr><td><div class="skeleton-text" style="width:80%"></div></td><td><div class="skeleton-text" style="width:60%"></div></td><td><div class="skeleton-text" style="width:40%"></div></td></tr>`;
            }
        }
        return html;
    },

    // Intersection Observer for animations
    observeAnimations() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
    }
};

// ============================================
// Navigation - Enhanced
// ============================================
const Navigation = {
    renderNavbar() {
        const navbar = document.getElementById('navbar');
        if (!navbar) return;
        
        const user = AuthService.getCurrentUser();
        const cartCount = CartService.getCount();
        const isLoggedIn = !!user;
        const isAdmin = user?.role === 'admin';
        const isOwner = user?.role === 'store_owner';
        const lang = LanguageService.current;

        const t = (key) => LanguageService.t(key);

        navbar.innerHTML = `
            <div class="navbar-inner">
                <a href="index.html" class="logo-text" style="font-size:1.5rem">Fashion<span>Hub</span></a>
                
                <div class="nav-links">
                    <a href="index.html" class="nav-link ${window.location.pathname.includes('index') ? 'active' : ''}">🏠 ${t('home')}</a>
                    ${isLoggedIn ? `<a href="index.html#stores" class="nav-link">🏪 ${t('stores')}</a>` : ''}
                    ${isLoggedIn ? `<a href="orders.html" class="nav-link ${window.location.pathname.includes('orders') ? 'active' : ''}">📦 ${t('orders')}</a>` : ''}
                    ${isOwner ? `<a href="owner.html" class="nav-link ${window.location.pathname.includes('owner') ? 'active' : ''}">📊 ${t('dashboard')}</a>` : ''}
                    ${isAdmin ? `<a href="admin.html" class="nav-link ${window.location.pathname.includes('admin') ? 'active' : ''}">🛡️ ${t('admin')}</a>` : ''}
                </div>
                
                <div class="nav-actions">
                    <a href="cart.html" class="nav-link cart-link" style="position:relative">
                        🛒 ${t('cart')}
                        ${cartCount > 0 ? `<span class="cart-badge">${cartCount > 99 ? '99+' : cartCount}</span>` : ''}
                    </a>
                    
                    <div class="nav-dropdown">
                        <button class="btn btn-ghost btn-sm" onclick="toggleLang()">
                            ${lang === 'ar' ? '🇺🇸 EN' : '🇸🇦 AR'}
                        </button>
                    </div>
                    
                    ${isLoggedIn ? `
                        <div class="user-menu">
                            <button class="btn btn-ghost btn-sm user-toggle" onclick="toggleUserMenu()">
                                <span>👤 ${user.name || user.email}</span>
                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                            </button>
                            <div class="user-dropdown hidden" id="userDropdown">
                                <a href="${isOwner ? 'owner.html' : 'orders.html'}" class="dropdown-item">${isOwner ? '📊 لوحة التحكم' : '📦 طلباتي'}</a>
                                <div class="dropdown-divider"></div>
                                <button class="dropdown-item danger" onclick="AuthService.logout(); window.location.href='index.html'">🚪 ${t('logout')}</button>
                            </div>
                        </div>
                    ` : `
                        <a href="login.html" class="btn btn-primary btn-sm">${t('login')}</a>
                        <a href="login.html?tab=register" class="btn btn-outline btn-sm">${t('register')}</a>
                    `}
                </div>
                
                <button class="mobile-menu-btn" onclick="toggleMobileMenu()">
                    <span></span><span></span><span></span>
                </button>
            </div>
            
            <div class="mobile-menu hidden" id="mobileMenu">
                <a href="index.html" class="mobile-link">🏠 ${t('home')}</a>
                ${isLoggedIn ? `<a href="orders.html" class="mobile-link">📦 ${t('orders')}</a>` : ''}
                ${isOwner ? `<a href="owner.html" class="mobile-link">📊 ${t('dashboard')}</a>` : ''}
                ${isAdmin ? `<a href="admin.html" class="mobile-link">🛡️ ${t('admin')}</a>` : ''}
                <a href="cart.html" class="mobile-link">🛒 ${t('cart')} ${cartCount > 0 ? `(${cartCount})` : ''}</a>
                ${isLoggedIn ? `
                    <div class="mobile-divider"></div>
                    <button class="mobile-link danger" onclick="AuthService.logout(); window.location.href='index.html'">🚪 ${t('logout')}</button>
                ` : `
                    <div class="mobile-divider"></div>
                    <a href="login.html" class="mobile-link">${t('login')}</a>
                    <a href="login.html?tab=register" class="mobile-link">${t('register')}</a>
                `}
            </div>
        `;
        
        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            const userMenu = document.querySelector('.user-menu');
            const dropdown = document.getElementById('userDropdown');
            if (userMenu && dropdown && !userMenu.contains(e.target)) {
                dropdown.classList.add('hidden');
            }
        });
    },

    updateNavbar() {
        this.renderNavbar();
    }
};

// Global toggle functions
window.toggleUserMenu = function() {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.classList.toggle('hidden');
};

window.toggleMobileMenu = function() {
    const menu = document.getElementById('mobileMenu');
    const btn = document.querySelector('.mobile-menu-btn');
    if (menu) {
        menu.classList.toggle('hidden');
        btn?.classList.toggle('active');
    }
};

window.toggleLang = function() {
    const newLang = LanguageService.current === 'ar' ? 'en' : 'ar';
    LanguageService.setLang(newLang);
    window.location.reload();
};

// ============================================
// Auth Service - Enhanced
// ============================================
const AuthService = {
    async init() {
        if (supabaseClient) {
            try {
                const { data: { session } } = await supabaseClient.auth.getSession();
                if (session?.user) {
                    const user = {
                        id: session.user.id,
                        email: session.user.email,
                        name: session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email.split('@')[0],
                        role: session.user.user_metadata?.role || 'customer',
                        created_at: session.user.created_at
                    };
                    DB.setSession(user);
                    console.log('✅ Session synced from Supabase');
                } else {
                    // Only clear if it's a Supabase session (not local)
                    const cached = DB.getSession();
                    if (cached && !cached.id?.startsWith('usr_')) {
                        DB.clearSession();
                    }
                }
            } catch (e) {
                console.warn('⚠️ Supabase session sync failed:', e.message);
            }
        }
    },

    async register(email, password, name, role = 'customer') {
        if (supabaseClient) {
            try {
                const { data, error } = await supabaseClient.auth.signUp({
                    email,
                    password,
                    options: { data: { full_name: name, role } }
                });
                if (error) throw error;
                
                const user = {
                    id: data.user.id,
                    email: data.user.email,
                    name: name || data.user.user_metadata?.full_name || email.split('@')[0],
                    role: role,
                    created_at: data.user.created_at
                };
                DB.setSession(user);
                return user;
            } catch (e) {
                console.warn('⚠️ Supabase register failed, using fallback:', e.message);
            }
        }
        
        // Fallback LocalStorage
        const users = DB.getUsers();
        if (users.find(u => u.email === email)) throw new Error('البريد الإلكتروني مستخدم بالفعل');
        const user = {
            id: 'usr_' + Date.now(),
            email,
            password,
            name: name || email.split('@')[0],
            role,
            created_at: new Date().toISOString()
        };
        users.push(user);
        DB.setUsers(users);
        DB.setSession(user);
        return user;
    },

    async login(email, password) {
        if (supabaseClient) {
            try {
                const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
                if (error) throw error;
                
                const user = {
                    id: data.user.id,
                    email: data.user.email,
                    name: data.user.user_metadata?.full_name || data.user.user_metadata?.name || data.user.email.split('@')[0],
                    role: data.user.user_metadata?.role || 'customer',
                    created_at: data.user.created_at
                };
                DB.setSession(user);
                return user;
            } catch (e) {
                console.warn('⚠️ Supabase login failed, trying fallback:', e.message);
            }
        }
        
        // Fallback LocalStorage
        const user = DB.getUsers().find(u => u.email === email && u.password === password);
        if (!user) throw new Error('بيانات الدخول غير صحيحة');
        DB.setSession(user);
        return user;
    },

    async logout() {
        if (supabaseClient) {
            try { await supabaseClient.auth.signOut(); } catch (e) {}
        }
        DB.clearSession();
    },

    getCurrentUser() { return DB.getSession(); },
    isLoggedIn() { return !!this.getCurrentUser(); },
    hasRole(role) { const u = this.getCurrentUser(); return u && u.role === role; },
    isAdmin() { return this.hasRole('admin'); },
    isStoreOwner() { return this.hasRole('store_owner'); },
    isCustomer() { return this.hasRole('customer'); },

    getAllUsers() { return DB.getUsers(); },

    deleteUser(userId) {
        let users = DB.getUsers().filter(u => u.id !== userId);
        DB.setUsers(users);
    },

    updateUser(userId, data) {
        const users = DB.getUsers();
        const idx = users.findIndex(u => u.id === userId);
        if (idx === -1) throw new Error('المستخدم غير موجود');
        users[idx] = { ...users[idx], ...data };
        DB.setUsers(users);
        return users[idx];
    }
};

// ============================================
// Store Service - Fixed & Enhanced
// ============================================
const StoreService = {
    async create(storeData) {
        const user = AuthService.getCurrentUser();
        if (!user) throw new Error('يجب تسجيل الدخول أولاً');
        
        // Use passed owner_id (for admin) or current user
        const ownerId = storeData.owner_id || user.id;
        const planId = storeData.plan_id || 'free';
        
        const store = { 
            id: 'str_' + Date.now(),
            ...storeData, 
            owner_id: ownerId,
            status: storeData.status || 'active',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        const stores = DB.getStores();
        stores.push(store);
        DB.setStores(stores);
        
        const subs = DB.getSubscriptions();
        subs[store.id] = { 
            plan_id: planId,
            start_date: new Date().toISOString(), 
            end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), 
            status: 'active' 
        };
        DB.setSubscriptions(subs);
        return store;
    },

    async getAll() { return DB.getStores(); },
    async getById(id) { return DB.getStoreById(id); },
    async getByOwner(ownerId) { return DB.getStoresByOwner(ownerId); },

    async update(id, updates) {
        const stores = DB.getStores();
        const idx = stores.findIndex(s => s.id === id);
        if (idx === -1) throw new Error('المتجر غير موجود');
        stores[idx] = { ...stores[idx], ...updates, updated_at: new Date().toISOString() };
        DB.setStores(stores);
        return stores[idx];
    },

    async delete(id) {
        let stores = DB.getStores().filter(s => s.id !== id);
        DB.setStores(stores);
        let products = DB.getProducts().filter(p => p.store_id !== id);
        DB.setProducts(products);
        const subs = DB.getSubscriptions();
        delete subs[id];
        DB.setSubscriptions(subs);
    },

    getCategories() { return DB.getCategories(); },
    
    async getStoreRating(storeId) {
        const reviews = DB.getReviewsByStore(storeId);
        if (reviews.length === 0) return { average: 0, count: 0 };
        const avg = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length;
        return { average: Math.round(avg * 10) / 10, count: reviews.length };
    }
};

// ============================================
// Product Service - Enhanced
// ============================================
const ProductService = {
    async create(productData) {
        const product = { 
            id: 'prd_' + Date.now(), 
            ...productData, 
            created_at: new Date().toISOString(), 
            status: 'active',
            views: 0,
            sales: 0
        };
        const products = DB.getProducts();
        products.push(product);
        DB.setProducts(products);
        return product;
    },

    async getAll() { return DB.getProducts(); },
    async getByStore(storeId) { return DB.getProductsByStore(storeId); },
    async getById(id) { return DB.getProductById(id); },

    async update(id, updates) {
        const products = DB.getProducts();
        const idx = products.findIndex(p => p.id === id);
        if (idx === -1) throw new Error('المنتج غير موجود');
        products[idx] = { ...products[idx], ...updates, updated_at: new Date().toISOString() };
        DB.setProducts(products);
        return products[idx];
    },

    async delete(id) {
        let products = DB.getProducts().filter(p => p.id !== id);
        DB.setProducts(products);
    },
    
    async incrementViews(id) {
        const product = DB.getProductById(id);
        if (product) {
            product.views = (product.views || 0) + 1;
            await this.update(id, { views: product.views });
        }
    }
};

// ============================================
// Order Service - Enhanced
// ============================================
const OrderService = {
    async create(orderData) {
        const order = { 
            id: 'ord_' + Date.now(), 
            ...orderData, 
            status: 'pending', 
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        const orders = DB.getOrders();
        orders.push(order);
        DB.setOrders(orders);
        
        // Update product sales
        if (order.items) {
            for (const item of order.items) {
                const product = DB.getProductById(item.id);
                if (product) {
                    product.sales = (product.sales || 0) + item.quantity;
                    await ProductService.update(item.id, { sales: product.sales });
                }
            }
        }
        
        return order;
    },

    async getAll() { return DB.getOrders(); },
    async getByCustomer(customerId) { return DB.getOrdersByCustomer(customerId); },
    async getByStore(storeId) { return DB.getOrdersByStore(storeId); },

    async updateStatus(orderId, status) {
        const orders = DB.getOrders();
        const order = orders.find(o => o.id === orderId);
        if (!order) throw new Error('الطلب غير موجود');
        order.status = status;
        order.updated_at = new Date().toISOString();
        DB.setOrders(orders);
        return order;
    },
    
    async getStoreRevenue(storeId) {
        const orders = DB.getOrdersByStore(storeId).filter(o => o.status !== 'cancelled');
        return orders.reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);
    }
};

// ============================================
// Cart Service - Enhanced
// ============================================
const CartService = {
    getItems() { return DB.getCart(); },

    addItem(product, quantity = 1) {
        const cart = DB.getCart();
        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({ 
                id: product.id, 
                name: product.name, 
                price: product.price, 
                image: product.image_url || product.image, 
                quantity, 
                store_id: product.store_id,
                stock: product.stock
            });
        }
        DB.setCart(cart);
        return cart;
    },

    removeItem(productId) {
        let cart = DB.getCart().filter(item => item.id !== productId);
        DB.setCart(cart);
        return cart;
    },

    updateQuantity(productId, quantity) {
        const cart = DB.getCart();
        const item = cart.find(i => i.id === productId);
        if (item) {
            if (quantity <= 0) return this.removeItem(productId);
            item.quantity = Math.min(quantity, item.stock || 999);
        }
        DB.setCart(cart);
        return cart;
    },

    clear() { DB.setCart([]); },
    getCount() { return DB.getCart().reduce((sum, item) => sum + item.quantity, 0); },
    getTotal() { return DB.getCart().reduce((sum, item) => sum + (item.price * item.quantity), 0); },
    
    getStores() {
        const cart = DB.getCart();
        return [...new Set(cart.map(item => item.store_id))];
    }
};

// ============================================
// Subscription Service - Enhanced
// ============================================
const SubscriptionService = {
    PLANS: {
        free: { name: 'مجاني', maxProducts: 10, maxOrders: 50, price: 0, features: ['10 منتجات', '50 طلب/شهر', 'دعم أساسي'] },
        pro: { name: 'احترافي', maxProducts: 100, maxOrders: 500, price: 29, features: ['100 منتج', '500 طلب/شهر', 'دعم أولوية', 'تقارير أساسية'] },
        premium: { name: 'بريميوم', maxProducts: 999999, maxOrders: 999999, price: 99, features: ['منتجات غير محدودة', 'طلبات غير محدودة', 'دعم 24/7', 'تقارير متقدمة', 'API access'] }
    },

    getPlan(planId) { return this.PLANS[planId] || this.PLANS.free; },
    getStoreSubscription(storeId) { return DB.getSubscription(storeId); },

    canAddProduct(storeId) {
        const sub = DB.getSubscription(storeId) || { plan_id: 'free' };
        const plan = this.getPlan(sub.plan_id);
        return DB.getProductsByStore(storeId).length < plan.maxProducts;
    },

    canCreateOrder(storeId) {
        const sub = DB.getSubscription(storeId) || { plan_id: 'free' };
        const plan = this.getPlan(sub.plan_id);
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const orderCount = DB.getOrdersByStore(storeId).filter(o => new Date(o.created_at) >= monthStart).length;
        return orderCount < plan.maxOrders;
    },
    
    upgrade(storeId, planId) {
        const subs = DB.getSubscriptions();
        subs[storeId] = { 
            ...subs[storeId], 
            plan_id: planId,
            start_date: new Date().toISOString(),
            end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'active'
        };
        DB.setSubscriptions(subs);
        return subs[storeId];
    }
};

// ============================================
// Shipping Service
// ============================================
const ShippingService = {
    RATES: { base: 2.0, per_km: 0.05, max_free_distance: 10, express_multiplier: 1.8 },

    haversine(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2)**2 + Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) * Math.sin(dLon/2)**2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    },

    calculate(storeLat, storeLng, userLat, userLng, method = 'standard') {
        if (!storeLat || !storeLng || !userLat || !userLng) return { cost: 0, distance: 0, method };
        const dist = this.haversine(storeLat, storeLng, userLat, userLng);
        let cost = dist > this.RATES.max_free_distance ? this.RATES.base + (dist - this.RATES.max_free_distance) * this.RATES.per_km : 0;
        if (method === 'express') cost *= this.RATES.express_multiplier;
        if (method === 'pickup') cost = 0;
        return { cost: Math.round(cost * 100) / 100, distance: Math.round(dist * 100) / 100, method };
    },

    getMethods() {
        return [
            { id: 'standard', name: 'شحن عادي', icon: '📦', desc: '3-5 أيام عمل', price: 0 },
            { id: 'express', name: 'شحن سريع', icon: '🚀', desc: '1-2 يوم عمل', price: 5 },
            { id: 'pickup', name: 'استلام من المتجر', icon: '🏪', desc: 'مجاني', price: 0 }
        ];
    }
};

// ============================================
// Payment Service
// ============================================
const PaymentService = {
    GATEWAYS: {
        credit_card: { name: 'بطاقة ائتمان', icon: '💳' },
        paypal: { name: 'PayPal', icon: '🅿️' },
        cod: { name: 'الدفع عند الاستلام', icon: '💵' },
        bank: { name: 'تحويل بنكي', icon: '🏦' }
    },

    async process(gatewayId, amount) {
        return new Promise(resolve => {
            setTimeout(() => resolve({
                success: true, transactionId: 'TXN_' + Date.now(),
                gateway: gatewayId, amount, timestamp: new Date().toISOString()
            }), 800);
        });
    },

    getGateways() { return Object.entries(this.GATEWAYS).map(([id, g]) => ({ id, ...g })); }
};

// ============================================
// Currency Service - Enhanced
// ============================================
const CurrencyService = {
    CURRENCIES: {
        USD: { symbol: '$', rate: 1, name: 'دولار أمريكي', nameEn: 'US Dollar' },
        EUR: { symbol: '€', rate: 0.92, name: 'يورو', nameEn: 'Euro' },
        SYP: { symbol: 'ل.س', rate: 13000, name: 'ليرة سورية', nameEn: 'Syrian Pound' },
        SAR: { symbol: 'ر.س', rate: 3.75, name: 'ريال سعودي', nameEn: 'Saudi Riyal' },
        AED: { symbol: 'د.إ', rate: 3.67, name: 'درهم إماراتي', nameEn: 'UAE Dirham' },
        JPY: { symbol: '¥', rate: 149.5, name: 'ين ياباني', nameEn: 'Japanese Yen' }
    },

    getUserCurrency() { return localStorage.getItem('fh_currency') || 'USD'; },

    setCurrency(code) {
        if (this.CURRENCIES[code]) {
            localStorage.setItem('fh_currency', code);
            return true;
        }
        return false;
    },

    convert(amount, from = 'USD', to = null) {
        to = to || this.getUserCurrency();
        const fromRate = this.CURRENCIES[from]?.rate || 1;
        const toRate = this.CURRENCIES[to]?.rate || 1;
        return (amount / fromRate) * toRate;
    },

    format(amount, currencyCode = null) {
        const code = currencyCode || this.getUserCurrency();
        const curr = this.CURRENCIES[code];
        if (!curr) return `$${amount.toFixed(2)}`;
        const converted = this.convert(amount);
        const locale = LanguageService.current === 'ar' ? 'ar-SA' : 'en-US';
        return `${curr.symbol}${converted.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    },
    
    getAll() { return Object.entries(this.CURRENCIES).map(([code, data]) => ({ code, ...data })); }
};

// ============================================
// Language Service - Enhanced
// ============================================
const LanguageService = {
    current: localStorage.getItem('fh_lang') || 'ar',

    TEXTS: {
        ar: {
            welcome: 'مرحباً بك في FashionHub', explore: 'استكشف المتاجر', stores: 'المتاجر',
            products: 'المنتجات', cart: 'السلة', orders: 'الطلبات', login: 'تسجيل الدخول',
            register: 'إنشاء حساب', logout: 'تسجيل الخروج', dashboard: 'لوحة التحكم',
            admin: 'لوحة الإدارة', add_product: 'إضافة منتج', save: 'حفظ', cancel: 'إلغاء',
            delete: 'حذف', edit: 'تعديل', search: 'بحث', filter: 'تصفية', price: 'السعر',
            stock: 'المخزون', quantity: 'الكمية', total: 'المجموع', checkout: 'إتمام الشراء',
            empty_cart: 'السلة فارغة', no_orders: 'لا توجد طلبات', no_products: 'لا توجد منتجات',
            no_stores: 'لا توجد متاجر', shipping: 'الشحن', payment: 'الدفع', status: 'الحالة',
            pending: 'قيد الانتظار', processing: 'قيد المعالجة', shipped: 'تم الشحن',
            delivered: 'تم التسليم', cancelled: 'ملغي', free: 'مجاني', pro: 'احترافي',
            premium: 'بريميوم', subscription: 'الاشتراك', upgrade: 'ترقية', profile: 'الملف الشخصي',
            settings: 'الإعدادات', language: 'اللغة', currency: 'العملة', close: 'إغلاق',
            confirm: 'تأكيد', success: 'تم بنجاح', error: 'حدث خطأ', warning: 'تحذير',
            loading: 'جاري التحميل...', visit_store: 'زيارة المتجر', add_to_cart: 'أضف إلى السلة',
            remove: 'إزالة', update: 'تحديث', order_details: 'تفاصيل الطلب', customer: 'العميل',
            date: 'التاريخ', actions: 'إجراءات', name: 'الاسم', email: 'البريد الإلكتروني',
            password: 'كلمة المرور', store_name: 'اسم المتجر', description: 'الوصف',
            country: 'الدولة', city: 'المدينة', category: 'الفئة', image: 'الصورة',
            all: 'الكل', active: 'نشط', back: 'رجوع', home: 'الرئيسية', my_store: 'متجري',
            my_orders: 'طلباتي', my_account: 'حسابي', admin_panel: 'لوحة المشرف',
            create_store: 'إنشاء متجر', manage_products: 'إدارة المنتجات',
            manage_orders: 'إدارة الطلبات', analytics: 'التحليلات', revenue: 'الإيرادات',
            orders_count: 'عدد الطلبات', products_count: 'عدد المنتجات', customers_count: 'عدد العملاء',
            this_month: 'هذا الشهر', today: 'اليوم', welcome_back: 'أهلاً بعودتك',
            new_store: 'متجر جديد', store_created: 'تم إنشاء المتجر بنجاح',
            product_added: 'تم إضافة المنتج بنجاح', product_updated: 'تم تحديث المنتج بنجاح',
            product_deleted: 'تم حذف المنتج بنجاح', order_created: 'تم إنشاء الطلب بنجاح',
            order_updated: 'تم تحديث حالة الطلب', item_added_to_cart: 'تم إضافة المنتج إلى السلة',
            item_removed_from_cart: 'تم إزالة المنتج من السلة', cart_cleared: 'تم إفراغ السلة',
            please_login: 'الرجاء تسجيل الدخول أولاً', fill_required: 'الرجاء ملء جميع الحقول المطلوبة',
            invalid_email: 'بريد إلكتروني غير صالح', password_short: 'كلمة المرور قصيرة جداً',
            passwords_match: 'كلمات المرور غير متطابقة', store_exists: 'اسم المتجر مستخدم بالفعل',
            email_exists: 'البريد الإلكتروني مستخدم بالفعل', unauthorized: 'غير مصرح',
            not_found: 'غير موجود', confirm_delete: 'هل أنت متأكد من الحذف؟',
            yes: 'نعم', no: 'لا', ok: 'حسناً', get_started: 'ابدأ الآن',
            learn_more: 'اعرف المزيد', features: 'المميزات', pricing: 'الأسعار',
            about: 'عن المنصة', support: 'الدعم الفني', terms: 'الشروط والأحكام',
            privacy: 'سياسة الخصوصية', contact: 'اتصل بنا', quick_links: 'روابط سريعة',
            follow_us: 'تابعنا', copyright: 'جميع الحقوق محفوظة',
            sort_by: 'ترتيب حسب', newest: 'الأحدث', price_low: 'السعر: من الأقل',
            price_high: 'السعر: من الأعلى', by_name: 'الاسم', results: 'نتائج',
            showing: 'عرض', of: 'من', per_page: 'لكل صفحة', next: 'التالي', previous: 'السابق',
            order_number: 'رقم الطلب', order_date: 'تاريخ الطلب', order_status: 'حالة الطلب',
            customer_info: 'معلومات العميل', shipping_address: 'عنوان الشحن',
            payment_method: 'طريقة الدفع', subtotal: 'المجموع الفرعي', shipping_cost: 'تكلفة الشحن',
            grand_total: 'الإجمالي', place_order: 'إتمام الطلب', continue_shopping: 'مواصلة التسوق',
            empty_results: 'لا توجد نتائج', try_again: 'حاول مرة أخرى', search_placeholder: 'ابحث عن منتج أو متجر...',
            filter_by: 'تصفية حسب', clear_filters: 'مسح التصفية', apply: 'تطبيق',
            min_price: 'أقل سعر', max_price: 'أعلى سعر', rating: 'التقييم',
            reviews: 'التقييمات', write_review: 'كتابة تقييم', submit_review: 'إرسال التقييم',
            your_rating: 'تقييمك', your_review: 'تقييمك', review_placeholder: 'شاركنا رأيك في هذا المنتج...',
            thank_you: 'شكراً لك', review_submitted: 'تم إرسال التقييم بنجاح',
            no_reviews: 'لا توجد تقييمات', be_first: 'كن أول من يقيّم',
            related_products: 'منتجات ذات صلة', you_may_like: 'قد يعجبك أيضاً',
            recently_viewed: 'شاهدت مؤخراً', popular: 'الأكثر مبيعاً', new_arrivals: 'وصل حديثاً',
            sale: 'تخفيض', out_of_stock: 'نفذت الكمية', in_stock: 'متوفر',
            add_to_wishlist: 'أضف للمفضلة', remove_from_wishlist: 'إزالة من المفضلة',
            wishlist: 'المفضلة', my_wishlist: 'مفضلتي', empty_wishlist: 'المفضلة فارغة',
            notifications: 'الإشعارات', mark_read: 'تحديد كمقروء', mark_all_read: 'تحديد الكل كمقروء',
            no_notifications: 'لا توجد إشعارات', view_all: 'عرض الكل', new_order: 'طلب جديد',
            order_shipped: 'تم شحن الطلب', order_delivered: 'تم تسليم الطلب',
            welcome_message: 'مرحباً بك في FashionHub - منصتك الشاملة للتجارة الإلكترونية',
            start_journey: 'ابدأ رحلتك التجارية اليوم', explore_stores: 'استكشف المتاجر',
            create_your_store: 'أنشئ متجرك', join_community: 'انضم لمجتمعنا',
            trusted_sellers: 'بائعون موثوقون', secure_payments: 'مدفوعات آمنة',
            fast_shipping: 'شحن سريع', support_24_7: 'دعم على مدار الساعة',
            easy_management: 'إدارة سهلة', grow_business: 'نمو أعمالك',
            stats_stores: 'متجر نشط', stats_products: 'منتج متاح', stats_users: 'عميل سعيد',
            stats_orders: 'طلب مكتمل', hero_title: 'منصتك الشاملة للأزياء',
            hero_subtitle: 'أنشئ متجرك الإلكتروني في دقائق وابدأ البيع اليوم',
            cta_seller: 'ابدأ كبائع', cta_buyer: 'تسوق الآن',
            plans_title: 'اختر خطتك', plans_subtitle: 'خطط مرنة تناسب جميع الأحجام',
            free_plan: 'مجاني', pro_plan: 'احترافي', premium_plan: 'بريميوم',
            monthly: 'شهرياً', yearly: 'سنوياً', save: 'وفر',
            features_included: 'المميزات المتضمنة', get_started_now: 'ابدأ الآن',
            contact_us: 'تواصل معنا', faq: 'الأسئلة الشائعة',
            how_it_works: 'كيف تعمل المنصة', step1: 'أنشئ حسابك',
            step2: 'أنشئ متجرك', step3: 'أضف منتجاتك', step4: 'ابدأ البيع',
            step1_desc: 'سجّل دخولك في دقائق', step2_desc: 'خصّص متجرك بسهولة',
            step3_desc: 'أضف منتجاتك بخطوات بسيطة', step4_desc: 'استلم طلباتك ووسّع أعمالك'
        },
        en: {
            welcome: 'Welcome to FashionHub', explore: 'Explore Stores', stores: 'Stores',
            products: 'Products', cart: 'Cart', orders: 'Orders', login: 'Login',
            register: 'Register', logout: 'Logout', dashboard: 'Dashboard',
            admin: 'Admin Panel', add_product: 'Add Product', save: 'Save', cancel: 'Cancel',
            delete: 'Delete', edit: 'Edit', search: 'Search', filter: 'Filter', price: 'Price',
            stock: 'Stock', quantity: 'Quantity', total: 'Total', checkout: 'Checkout',
            empty_cart: 'Cart is empty', no_orders: 'No orders', no_products: 'No products',
            no_stores: 'No stores', shipping: 'Shipping', payment: 'Payment', status: 'Status',
            pending: 'Pending', processing: 'Processing', shipped: 'Shipped',
            delivered: 'Delivered', cancelled: 'Cancelled', free: 'Free', pro: 'Pro',
            premium: 'Premium', subscription: 'Subscription', upgrade: 'Upgrade', profile: 'Profile',
            settings: 'Settings', language: 'Language', currency: 'Currency', close: 'Close',
            confirm: 'Confirm', success: 'Success', error: 'Error', warning: 'Warning',
            loading: 'Loading...', visit_store: 'Visit Store', add_to_cart: 'Add to Cart',
            remove: 'Remove', update: 'Update', order_details: 'Order Details', customer: 'Customer',
            date: 'Date', actions: 'Actions', name: 'Name', email: 'Email',
            password: 'Password', store_name: 'Store Name', description: 'Description',
            country: 'Country', city: 'City', category: 'Category', image: 'Image',
            all: 'All', active: 'Active', back: 'Back', home: 'Home', my_store: 'My Store',
            my_orders: 'My Orders', my_account: 'My Account', admin_panel: 'Admin Panel',
            create_store: 'Create Store', manage_products: 'Manage Products',
            manage_orders: 'Manage Orders', analytics: 'Analytics', revenue: 'Revenue',
            orders_count: 'Orders Count', products_count: 'Products Count', customers_count: 'Customers Count',
            this_month: 'This Month', today: 'Today', welcome_back: 'Welcome Back',
            new_store: 'New Store', store_created: 'Store created successfully',
            product_added: 'Product added successfully', product_updated: 'Product updated successfully',
            product_deleted: 'Product deleted successfully', order_created: 'Order created successfully',
            order_updated: 'Order status updated', item_added_to_cart: 'Item added to cart',
            item_removed_from_cart: 'Item removed from cart', cart_cleared: 'Cart cleared',
            please_login: 'Please login first', fill_required: 'Please fill all required fields',
            invalid_email: 'Invalid email', password_short: 'Password too short',
            passwords_match: 'Passwords do not match', store_exists: 'Store name already exists',
            email_exists: 'Email already exists', unauthorized: 'Unauthorized',
            not_found: 'Not found', confirm_delete: 'Are you sure you want to delete?',
            yes: 'Yes', no: 'No', ok: 'OK', get_started: 'Get Started',
            learn_more: 'Learn More', features: 'Features', pricing: 'Pricing',
            about: 'About', support: 'Support', terms: 'Terms',
            privacy: 'Privacy', contact: 'Contact Us', quick_links: 'Quick Links',
            follow_us: 'Follow Us', copyright: 'All rights reserved',
            sort_by: 'Sort by', newest: 'Newest', price_low: 'Price: Low to High',
            price_high: 'Price: High to Low', by_name: 'Name', results: 'Results',
            showing: 'Showing', of: 'of', per_page: 'per page', next: 'Next', previous: 'Previous',
            order_number: 'Order Number', order_date: 'Order Date', order_status: 'Order Status',
            customer_info: 'Customer Info', shipping_address: 'Shipping Address',
            payment_method: 'Payment Method', subtotal: 'Subtotal', shipping_cost: 'Shipping Cost',
            grand_total: 'Grand Total', place_order: 'Place Order', continue_shopping: 'Continue Shopping',
            empty_results: 'No results found', try_again: 'Try again', search_placeholder: 'Search for products or stores...',
            filter_by: 'Filter by', clear_filters: 'Clear filters', apply: 'Apply',
            min_price: 'Min Price', max_price: 'Max Price', rating: 'Rating',
            reviews: 'Reviews', write_review: 'Write a Review', submit_review: 'Submit Review',
            your_rating: 'Your Rating', your_review: 'Your Review', review_placeholder: 'Share your thoughts about this product...',
            thank_you: 'Thank you', review_submitted: 'Review submitted successfully',
            no_reviews: 'No reviews yet', be_first: 'Be the first to review',
            related_products: 'Related Products', you_may_like: 'You may also like',
            recently_viewed: 'Recently Viewed', popular: 'Popular', new_arrivals: 'New Arrivals',
            sale: 'Sale', out_of_stock: 'Out of Stock', in_stock: 'In Stock',
            add_to_wishlist: 'Add to Wishlist', remove_from_wishlist: 'Remove from Wishlist',
            wishlist: 'Wishlist', my_wishlist: 'My Wishlist', empty_wishlist: 'Wishlist is empty',
            notifications: 'Notifications', mark_read: 'Mark as read', mark_all_read: 'Mark all as read',
            no_notifications: 'No notifications', view_all: 'View all', new_order: 'New Order',
            order_shipped: 'Order Shipped', order_delivered: 'Order Delivered',
            welcome_message: 'Welcome to FashionHub - Your complete e-commerce platform',
            start_journey: 'Start your business journey today', explore_stores: 'Explore Stores',
            create_your_store: 'Create Your Store', join_community: 'Join Our Community',
            trusted_sellers: 'Trusted Sellers', secure_payments: 'Secure Payments',
            fast_shipping: 'Fast Shipping', support_24_7: '24/7 Support',
            easy_management: 'Easy Management', grow_business: 'Grow Your Business',
            stats_stores: 'Active Stores', stats_products: 'Available Products', stats_users: 'Happy Customers',
            stats_orders: 'Completed Orders', hero_title: 'Your Complete Fashion Platform',
            hero_subtitle: 'Create your online store in minutes and start selling today',
            cta_seller: 'Start as Seller', cta_buyer: 'Shop Now',
            plans_title: 'Choose Your Plan', plans_subtitle: 'Flexible plans for all sizes',
            free_plan: 'Free', pro_plan: 'Pro', premium_plan: 'Premium',
            monthly: 'Monthly', yearly: 'Yearly', save: 'Save',
            features_included: 'Features Included', get_started_now: 'Get Started Now',
            contact_us: 'Contact Us', faq: 'FAQ',
            how_it_works: 'How It Works', step1: 'Create Account',
            step2: 'Create Store', step3: 'Add Products', step4: 'Start Selling',
            step1_desc: 'Sign up in minutes', step2_desc: 'Customize your store easily',
            step3_desc: 'Add products in simple steps', step4_desc: 'Receive orders and grow'
        }
    },

    t(key) { return this.TEXTS[this.current]?.[key] || key; },
    
    setLang(lang) {
        if (this.TEXTS[lang]) {
            this.current = lang;
            localStorage.setItem('fh_lang', lang);
            document.documentElement.lang = lang;
            document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
            return true;
        }
        return false;
    },
    
    init() {
        document.documentElement.lang = this.current;
        document.documentElement.dir = this.current === 'ar' ? 'rtl' : 'ltr';
    }
};

// Initialize language on load
LanguageService.init();

// ============================================
// Review Service - New
// ============================================
const ReviewService = {
    async create(reviewData) {
        const review = {
            id: 'rev_' + Date.now(),
            ...reviewData,
            created_at: new Date().toISOString()
        };
        const reviews = DB.getReviews();
        reviews.push(review);
        DB.setReviews(reviews);
        
        // Update store rating
        const storeReviews = DB.getReviewsByStore(reviewData.store_id);
        const avg = storeReviews.reduce((sum, r) => sum + (r.rating || 0), 0) / storeReviews.length;
        const store = DB.getStoreById(reviewData.store_id);
        if (store) {
            store.average_rating = Math.round(avg * 10) / 10;
            store.total_ratings = storeReviews.length;
            await StoreService.update(store.id, { 
                average_rating: store.average_rating, 
                total_ratings: store.total_ratings 
            });
        }
        
        return review;
    },
    
    async getByStore(storeId) { return DB.getReviewsByStore(storeId); },
    async getByProduct(productId) { return DB.getReviews().filter(r => r.product_id === productId); }
};

// ============================================
// Notification Service - New
// ============================================
const NotificationService = {
    async create(notification) {
        const notifs = DB.getNotifications();
        notifs.unshift({
            id: 'not_' + Date.now(),
            ...notification,
            read: false,
            created_at: new Date().toISOString()
        });
        DB.setNotifications(notifs.slice(0, 50)); // Keep last 50
        return notifs[0];
    },
    
    getUnreadCount(userId) {
        return DB.getNotifications().filter(n => n.user_id === userId && !n.read).length;
    },
    
    markAsRead(notifId) {
        const notifs = DB.getNotifications();
        const idx = notifs.findIndex(n => n.id === notifId);
        if (idx !== -1) {
            notifs[idx].read = true;
            DB.setNotifications(notifs);
        }
    },
    
    markAllAsRead(userId) {
        const notifs = DB.getNotifications();
        notifs.forEach(n => { if (n.user_id === userId) n.read = true; });
        DB.setNotifications(notifs);
    }
};

// ============================================
// Analytics Service - New
// ============================================
const AnalyticsService = {
    record(event, data) {
        const analytics = DB.get(DB.KEYS.ANALYTICS) || [];
        analytics.push({ event, data, timestamp: new Date().toISOString() });
        DB.set(DB.KEYS.ANALYTICS, analytics.slice(-1000));
    },
    
    getStoreStats(storeId) {
        const products = DB.getProductsByStore(storeId);
        const orders = DB.getOrdersByStore(storeId);
        const revenue = orders.filter(o => o.status !== 'cancelled').reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);
        const customers = [...new Set(orders.map(o => o.customer_id))].length;
        
        return {
            products: products.length,
            orders: orders.length,
            revenue,
            customers,
            views: products.reduce((sum, p) => sum + (p.views || 0), 0),
            sales: products.reduce((sum, p) => sum + (p.sales || 0), 0)
        };
    }
};

// ============================================
// Auto-create admin on first load
// ============================================
(function initAdmin() {
    const users = DB.getUsers();
    if (!users.find(u => u.role === 'admin')) {
        const adminUser = {
            id: 'usr_admin_' + Date.now(),
            email: 'admin@fashionhub.com',
            password: 'admin123',
            name: 'المشرف',
            role: 'admin',
            created_at: new Date().toISOString()
        };
        users.push(adminUser);
        DB.setUsers(users);
        console.log('✅ Admin account auto-created: admin@fashionhub.com / admin123');
    }
})();

