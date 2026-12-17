
    function publicSnapshot(state) {
      return {
        products:state.products.map(product=>({...product,variants:product.variants.map(({costPrice,...variant})=>variant)})),
        promos:state.promos.map(p=>({...p,ownerName:p.promoType==='shop'?p.ownerName:'Đối tác'})),paymentSettings:{},addresses:state.addresses.map(a=>({...a,address:'Đăng nhập để xem địa chỉ',phone:''})),
        members:state.members.filter(member=>member.role!=='Khách hàng').map(({password,passwordHash,...member})=>({...member,email:'',phone:'',name:String(member.role).includes('Owner')?'Chủ sở hữu':member.role})),
        usdRate:state.usdRate,lastRateUpdate:state.lastRateUpdate,lastSyncedAt:state.lastSyncedAt,
        orders:[],messages:[],cart:[],codeAuditLog:[]
      };
    }
    async function serverRequest(path, options={}) {
      const response=await fetch(path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...options.headers}});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'Không thể kết nối máy chủ.');
      return data;
    }
    async function restoreServerSession() {
      try {const result=await serverRequest('/api/auth/session');currentUser=result.user;}catch(_){currentUser=null;}
      await pullSharedCloudState(false);
    }
    function openPasswordChangeModal() {
      document.getElementById('modalTitle').textContent='Đổi mật khẩu quản trị';
      document.getElementById('modalBody').innerHTML=`<form onsubmit="submitPasswordChange(event)" class="space-y-4">
        <input id="oldAdminPassword" type="password" autocomplete="current-password" required placeholder="Mật khẩu hiện tại" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-4 py-3 text-sm text-white" />
        <input id="newAdminPassword" type="password" autocomplete="new-password" minlength="12" required placeholder="Mật khẩu mới (ít nhất 12 ký tự)" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-4 py-3 text-sm text-white" />
        <input id="confirmAdminPassword" type="password" autocomplete="new-password" minlength="12" required placeholder="Nhập lại mật khẩu mới" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-4 py-3 text-sm text-white" />
        <button type="submit" class="w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white hover:bg-orange-600">Lưu mật khẩu mới</button></form>`;
      openModalBackdrop();
    }
    async function submitPasswordChange(event) {
      event.preventDefault();
      const password=document.getElementById('newAdminPassword').value;
      if(password!==document.getElementById('confirmAdminPassword').value){showToastMsg('Mật khẩu xác nhận không khớp.','error');return;}
      try {await serverRequest('/api/auth/password',{method:'POST',body:JSON.stringify({currentPassword:document.getElementById('oldAdminPassword').value,password})});
        await pullSharedCloudState(false);openAdminDashboard('products');showToastMsg('Đã đổi mật khẩu. Các phiên đăng nhập cũ đã hết hiệu lực.','success');
      }catch(error){showToastMsg(error.message,'error');}
    }

    // =========================================================================
    // 1. CẤU HÌNH HỆ THỐNG, ĐỒNG BỘ CLOUD CHUNG & DỮ LIỆU KHỞI TẠO
    // =========================================================================
    const STORAGE_KEY = 'PLATINUM_PUBLIC_CACHE_V2';
    const OFFLINE_BACKUP_KEY = 'PLATINUM_CART_V2';
    const ONLINE_STORE_CHANNEL = 'platinumsupplements_asia_official_v1';
    let adminCodeAuditLog = [];

    function recordAdminCodeChange(section, action, detail) {
      const actor =
        typeof currentUser !== 'undefined' && currentUser
          ? currentUser.email
          : OWNER_CONFIG.email;
      adminCodeAuditLog.unshift({
        id: 'CHG-' + Date.now().toString().slice(-6),
        time: new Date().toLocaleTimeString('vi-VN'),
        actor,
        section,
        action,
        detail
      });
      if (adminCodeAuditLog.length > 40) adminCodeAuditLog.length = 40;
    }

    function getCloudChannelId() { return 'store'; }

    function setCloudChannelId(newId) {
      pullSharedCloudState(true);
      showToastMsg('Đã tải dữ liệu mới nhất.', 'success');
    }

    const OWNER_CONFIG = {
      emails: [],
      email: 'Liên hệ qua biểu mẫu',
      password: '',
      primaryEmail: 'Liên hệ qua biểu mẫu',
      hiddenCcEmail: 'Liên hệ qua biểu mẫu',
      phone: 'Liên hệ qua biểu mẫu',
      domain: 'Platinumsupplements.asia',
      paypalId: 'Liên hệ qua biểu mẫu',
      paypalHandle: 'Liên hệ qua biểu mẫu'
    };

    function isOwnerEmail(email) {
      return typeof appState !== 'undefined' && appState.members.some(m => m.email === email && String(m.role).includes('Owner'));
    }

    const VIETNAM_REGIONS = [
      'Hà Nội',
      'TP. Hồ Chí Minh',
      'Hải Phòng',
      'Đà Nẵng',
      'Cần Thơ',
      'Huế',
      'An Khê',
      'Ayun Pa',
      'Bà Rịa',
      'Bạc Liêu',
      'Bảo Lộc',
      'Bắc Giang',
      'Bắc Kạn',
      'Bắc Ninh',
      'Bến Cát',
      'Bến Tre',
      'Biên Hòa',
      'Bỉm Sơn',
      'Buôn Ma Thuột',
      'Cà Mau',
      'Cam Ranh',
      'Cao Bằng',
      'Cao Lãnh',
      'Cẩm Phả',
      'Châu Đốc',
      'Chí Linh',
      'Dĩ An',
      'Duy Tiên',
      'Đà Lạt',
      'Điện Biên Phủ',
      'Đông Hà',
      'Đông Hòa',
      'Đồng Hới',
      'Đông Triều',
      'Đồng Xoài',
      'Gia Nghĩa',
      'Gò Công',
      'Hà Giang',
      'Hạ Long',
      'Hà Tiên',
      'Hà Tĩnh',
      'Hải Dương',
      'Hòa Bình',
      'Hoa Lư',
      'Hội An',
      'Hồng Lĩnh',
      'Hồng Ngự',
      'Hưng Yên',
      'Kon Tum',
      'Kỳ Anh',
      'Lai Châu',
      'Lạng Sơn',
      'Lào Cai',
      'Long Khánh',
      'Long Xuyên',
      'Móng Cái',
      'Mỹ Tho',
      'Nam Định',
      'Ngã Bảy',
      'Nghi Sơn',
      'Nha Trang',
      'Ninh Hòa',
      'Phan Rang – Tháp Chàm',
      'Phan Thiết',
      'Phổ Yên',
      'Phú Mỹ',
      'Phú Quốc',
      'Phủ Lý',
      'Phúc Yên',
      'Pleiku',
      'Quảng Ngãi',
      'Quy Nhơn',
      'Rạch Giá',
      'Sa Đéc',
      'Sầm Sơn',
      'Sóc Trăng',
      'Sông Công',
      'Sơn La',
      'Tam Điệp',
      'Tam Kỳ',
      'Tân An',
      'Tân Uyên',
      'Tây Ninh',
      'Thái Bình',
      'Thái Nguyên',
      'Thanh Hóa',
      'Thuận An',
      'Thủ Dầu Một',
      'Thủ Đức',
      'Trà Vinh',
      'Tuy Hòa',
      'Tuyên Quang',
      'Từ Sơn',
      'Uông Bí',
      'Vị Thanh',
      'Việt Trì',
      'Vinh',
      'Vĩnh Long',
      'Vĩnh Yên',
      'Vũng Tàu',
      'Yên Bái'
    ];

    const MEMBER_RANKS = [
      {
        name: 'Platinum Titan',
        minPoints: 900,
        badgeColor: 'border-amber-400/50 bg-amber-500/15 text-amber-300',
        icon: 'crown'
      },
      {
        name: 'Iron Vanguard',
        minPoints: 700,
        badgeColor: 'border-orange-400/50 bg-orange-500/15 text-orange-300',
        icon: 'flame'
      },
      {
        name: 'Core Striker',
        minPoints: 450,
        badgeColor: 'border-sky-400/50 bg-sky-500/15 text-sky-300',
        icon: 'zap'
      },
      {
        name: 'Rookie Lifter',
        minPoints: 0,
        badgeColor: 'border-zinc-600 bg-zinc-800 text-zinc-300',
        icon: 'award'
      }
    ];

    function getStandardProductsCatalog() {
      return [
        {
          id: 'prod-bcaa',
          name: 'BCAA Amino Energy',
          brand: 'EHPLABS',
          category: 'BCAA',
          rating: 4.7,
          badge: '',
          image: 'https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?auto=format&fit=crop&w=800&q=80',
          images: ['https://images.unsplash.com/photo-1579722821273-0f6c7d44362f?auto=format&fit=crop&w=800&q=80'],
          flavors: [{ id: 'flv-bcaa-fruit', name: 'Fruit Punch', image: '' }],
          description: 'Hỗ trợ phục hồi cơ bắp và tỉnh táo khi tập luyện cường độ cao.',
          variants: [
            { id: 'v-bcaa-30', size: '30 Servings (375g)', costPrice: 720000, sellingPrice: 890000, image: '', flavorPrices: {}, flavorImages: {} },
            { id: 'v-bcaa-60', size: '60 Servings (750g)', costPrice: 1220000, sellingPrice: 1490000, image: '', flavorPrices: {}, flavorImages: {} }
          ]
        },
        {
          id: 'prod-isolate',
          name: 'Whey Isolate Hydra 6',
          brand: 'MUSCLETECH',
          category: 'Whey Protein',
          rating: 4.8,
          badge: '',
          image: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&w=800&q=80',
          images: ['https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&w=800&q=80'],
          flavors: [{ id: 'flv-iso-choco', name: 'Chocolate', image: '' }],
          description: 'Whey Isolate tinh khiết hấp thu nhanh, ít béo và ít lactose.',
          variants: [
            { id: 'v-iso-4', size: '4 lbs (1.8kg)', costPrice: 1180000, sellingPrice: 1450000, image: '', flavorPrices: {}, flavorImages: {} },
            { id: 'v-iso-8', size: '8 lbs (3.6kg)', costPrice: 2210000, sellingPrice: 2690000, image: '', flavorPrices: {}, flavorImages: {} }
          ]
        },
        {
          id: 'prod-gold',
          name: 'Whey Protein Gold Standard 100%',
          brand: 'OPTIMUM NUTRITION',
          category: 'Whey Protein',
          rating: 4.9,
          badge: '-15%',
          image: 'https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=800&q=80',
          images: ['https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=800&q=80'],
          flavors: [{ id: 'flv-gold-double', name: 'Double Rich Chocolate', image: '' }],
          description: 'Dòng Whey Protein nổi tiếng toàn cầu giúp phát triển và duy trì cơ nạc.',
          variants: [
            { id: 'v-gold-2', size: '2 lbs (907g)', costPrice: 690000, sellingPrice: 850000, image: '', flavorPrices: {}, flavorImages: {} },
            { id: 'v-gold-5', size: '5 lbs (2.27kg)', costPrice: 1380000, sellingPrice: 1690000, image: '', flavorPrices: {}, flavorImages: {} }
          ]
        }
      ];
    }

    function createDefaultState() { return loadEmbeddedOfficialState(); }

    function loadEmbeddedOfficialState() {
      try {
        const el = document.getElementById('PLATINUM_OFFICIAL_EMBEDDED_STATE');
        if (!el) return null;
        const parsed = JSON.parse((el.textContent || '').trim());
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
          return parsed;
        }
      } catch (_) {}
      return null;
    }

    function writeOfficialStateIntoCode(nextState = appState) {
      const element = document.getElementById('PLATINUM_OFFICIAL_EMBEDDED_STATE');
      if (element) element.textContent = JSON.stringify(publicSnapshot(nextState)).replace(/</g, '\u003c');
    }

    function commitChangesPermanentlyToCode() {
      appState.lastSyncedAt = new Date().toISOString();
      recordAdminCodeChange('Mã nguồn chính thức', 'Xuất bản Code', 'Ghi đè toàn bộ cấu hình 1–6 vào #PLATINUM_OFFICIAL_EMBEDDED_STATE');
      writeOfficialStateIntoCode(appState);
      persistStateSafely(appState);
      syncStateOnline(appState, true);
      if (typeof currentUser !== 'undefined' && currentUser && activeAdminTab === 'code') {
        openAdminDashboard('code');
      }
      showToastMsg('Đã ghi chính thức thay đổi Admin vào mã nguồn & đồng bộ Cloud chung!', 'success');
    }

    function saveStateToIndexedDB(serialized) {
      try {
        if (!window.indexedDB) return;
        const req = indexedDB.open('PlatinumSupplementsIDB', 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('store')) {
            db.createObjectStore('store');
          }
        };
        req.onsuccess = (e) => {
          try {
            const db = e.target.result;
            const tx = db.transaction('store', 'readwrite');
            tx.objectStore('store').put(serialized, STORAGE_KEY);
          } catch (_) {}
        };
      } catch (_) {}
    }

    function persistStateSafely(nextState) {
      const serialized = JSON.stringify(nextState);
      saveStateToIndexedDB(serialized);
      try {
        localStorage.removeItem(OFFLINE_BACKUP_KEY);
        localStorage.removeItem('PLATINUM_PERMANENT_CODE_STATE_V1');
      } catch (_) {}

      try {
        localStorage.setItem(STORAGE_KEY, serialized);
      } catch (_) {
        try {
          const compactClone = {
            ...nextState,
            products: (nextState.products || []).map((p) => {
              const trimDataUrl = (u) =>
                typeof u === 'string' && u.startsWith('data:image/') && u.length > 60000
                  ? 'https://placehold.co/600x450/18181b/f97316?text=' + encodeURIComponent(p.name || 'Platinum')
                  : u;
              return {
                ...p,
                image: trimDataUrl(p.image),
                images: (p.images || []).slice(0, 3).map(trimDataUrl),
                flavors: (p.flavors || []).map((f) => ({ ...f, image: trimDataUrl(f.image) })),
                variants: (p.variants || []).map((v) => ({
                  ...v,
                  image: trimDataUrl(v.image),
                  flavorImages: {}
                }))
              };
            })
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(compactClone));
        } catch (innerErr) {
          console.warn('Bộ nhớ localStorage đầy, dữ liệu đã được lưu an toàn vào IndexedDB và mã nguồn HTML.', innerErr);
        }
      }
    }

    function commitChangesPermanentlyToCode() {
      appState.lastSyncedAt = new Date().toISOString();
      recordAdminCodeChange('Mã nguồn chính thức', 'Xuất bản Code', 'Ghi đè toàn bộ cấu hình 1–6 vào #PLATINUM_OFFICIAL_EMBEDDED_STATE');
      writeOfficialStateIntoCode(appState);
      try {
        const serialized = JSON.stringify(appState);
        localStorage.setItem(STORAGE_KEY, serialized);
        localStorage.setItem(OFFLINE_BACKUP_KEY, serialized);
      } catch (_) {}
      syncStateOnline(appState, true);
      if (typeof currentUser !== 'undefined' && currentUser && activeAdminTab === 'code') {
        openAdminDashboard('code');
      }
      showToastMsg('Đã ghi chính thức thay đổi Admin vào mã nguồn & đồng bộ Cloud chung!', 'success');
    }

    function buildUpdatedSourceHtml() {
      writeOfficialStateIntoCode(appState);
      const clone = document.documentElement.cloneNode(true);
      const modalBackdrop = clone.querySelector('#modalBackdrop');
      if (modalBackdrop) {
        modalBackdrop.classList.add('hidden');
        modalBackdrop.classList.remove('flex');
      }
      const modalBody = clone.querySelector('#modalBody');
      if (modalBody) modalBody.innerHTML = '';
      const toastContainer = clone.querySelector('#toastContainer');
      if (toastContainer) toastContainer.innerHTML = '';
      return '<!DOCTYPE html>\n' + clone.outerHTML;
    }

    function downloadUpdatedOfficialHtml() {
      const fullHtml = buildUpdatedSourceHtml();
      const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'platinum_supplements_github_ready.html';
      a.click();
      URL.revokeObjectURL(url);
      showToastMsg('Đã xuất file HTML chính thức chứa toàn bộ thay đổi Admin (1-6) trong mã nguồn!', 'success');
    }

    function copyUpdatedOfficialHtml() {
      const fullHtml = buildUpdatedSourceHtml();
      const ta = document.createElement('textarea');
      ta.value = fullHtml;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToastMsg('Đã sao chép toàn bộ mã nguồn HTML đã ghi nhận thay đổi Admin (1-6)!', 'success');
      } catch (_) {
        showToastMsg('Không thể sao chép tự động, vui lòng dùng nút Tải file HTML.', 'error');
      }
      ta.remove();
    }

    function loadState() {
      const state = loadEmbeddedOfficialState();
      try { state.cart = JSON.parse(localStorage.getItem(OFFLINE_BACKUP_KEY) || '[]'); } catch (_) { state.cart = []; }
      return state;
    }

    function saveState(nextState = appState, pushCloud = true) {
      writeOfficialStateIntoCode(nextState);
      try { localStorage.setItem(OFFLINE_BACKUP_KEY, JSON.stringify(nextState.cart || [])); } catch (_) {}
      if (pushCloud) syncStateOnline(nextState, false);
    }

    function broadcastOfficialState() {}

    function buildSharedCloudSnapshot(nextState = appState) { return publicSnapshot(nextState); }

    async function pushSharedCloudState() { return; }

    async function pullSharedCloudState(showNotify = false) {
      try {
        const result = await serverRequest('/api/store');
        appState = { ...result.state, cart: appState.cart || [] };
        writeOfficialStateIntoCode(appState); renderAll();
        if (showNotify) showToastMsg('Đã tải dữ liệu mới nhất.', 'success');
      } catch (error) { if (showNotify) showToastMsg(error.message, 'error'); }
    }

    async function syncStateOnline(nextState = appState, isAdminAction = false) {
      writeOfficialStateIntoCode(nextState);
      try { await pushSharedCloudState(nextState, isAdminAction); } catch (_) {}
    }

    window.addEventListener('storage', (event) => {
      if ((event.key === STORAGE_KEY || event.key === OFFLINE_BACKUP_KEY) && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (parsed && Array.isArray(parsed.products)) {
            appState = { ...createDefaultState(), ...parsed };
            writeOfficialStateIntoCode(appState);
            renderAll();
          }
        } catch (_) {}
      }
    });

    window.addEventListener('online', () => {
      pullSharedCloudState(false);
    });

    let currentUser = null;
    let appState = loadState();
    let selectedCategory = 'Tất cả';
    let activeAdminTab = 'products';
    let rateSecondsLeft = 60;
    let chatHistory = [
      {
        from: 'bot',
        text: 'Xin chào! Tôi là trợ lý ảo của <strong>Platinum Supplements</strong> (Platinumsupplements.asia). Bạn cần tư vấn Whey, Mass, BCAA, giao nhanh 4h hay thanh toán PayPal / QR ngân hàng?'
      }
    ];

    // =========================================================================
    // 2. TIỆN ÍCH ĐỊNH DẠNG TIỀN TỆ & TỶ GIÁ USD TỰ ĐỘNG MỖI 60 GIÂY
    // =========================================================================
    function formatVND(amount) {
      return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
    }

    function formatUSDFromVND(vndAmount) {
      const rate = Number(appState.usdRate || 25450);
      const usd = Number(vndAmount || 0) / rate;
      return '$' + usd.toFixed(2);
    }

    function getMemberRank(points = 0) {
      for (const r of MEMBER_RANKS) {
        if (points >= r.minPoints) return r;
      }
      return MEMBER_RANKS[MEMBER_RANKS.length - 1];
    }

    async function refreshExchangeRate(showToast = false) {
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (res.ok) {
          const data = await res.json();
          if (data && data.rates && data.rates.VND) {
            appState.usdRate = Math.round(data.rates.VND);
            appState.lastRateUpdate = new Date().toLocaleTimeString('vi-VN');
            rateSecondsLeft = 60;
            saveState(appState, false);
            updateRateDisplay();
            if (showToast) {
              showToastMsg(`Đã cập nhật tỷ giá PayPal/USD: 1 USD = ${formatVND(appState.usdRate)}`, 'success');
            }
            return;
          }
        }
      } catch (_) {}

      const delta = Math.floor(Math.random() * 31) - 15;
      const base = appState.usdRate || 25450;
      appState.usdRate = Math.max(24500, Math.min(26800, base + delta));
      appState.lastRateUpdate = new Date().toLocaleTimeString('vi-VN');
      rateSecondsLeft = 60;
      saveState(appState, false);
      updateRateDisplay();
      if (showToast) {
        showToastMsg(`Đã làm mới tỷ giá USD: ${formatVND(appState.usdRate)} / 1 USD`, 'info');
      }
    }

    function updateRateDisplay() {
      const rateEl = document.getElementById('liveRateText');
      const cdEl = document.getElementById('rateCountdownBadge');
      if (rateEl) rateEl.textContent = formatVND(appState.usdRate);
      if (cdEl) cdEl.textContent = `${rateSecondsLeft}s`;
    }

    setInterval(() => {
      rateSecondsLeft -= 1;
      if (rateSecondsLeft <= 0) {
        refreshExchangeRate(false);
        pullSharedCloudState(false);
      } else {
        updateRateDisplay();
      }
    }, 1000);

    // =========================================================================
    // 3. HIỂN THỊ GIAO DIỆN CHÍNH & ĐA HÌNH ẢNH / HƯƠNG VỊ / KÍCH CỠ
    // =========================================================================
    function renderAll() {
      renderHeaderAuth();
      renderHeroPromo();
      renderCategoryFilters();
      renderProducts();
      renderPublicPromos();
      renderPublicMembers();
      renderPublicAddresses();
      renderFooterContact();
      updateCartBadge();
      updateRateDisplay();
      renderChatbotMessages();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function renderHeaderAuth() {
      const badge = document.getElementById('authHeaderBadge');
      const loginLabel = document.getElementById('loginBtnLabel');
      const headerRegisterBtn = document.getElementById('headerRegisterBtn');

      if (!currentUser) {
        badge.classList.add('hidden');
        badge.innerHTML = '';
        loginLabel.textContent = 'Đăng nhập';
        if (headerRegisterBtn) {
          headerRegisterBtn.classList.remove('hidden');
          headerRegisterBtn.classList.add('sm:flex');
        }
        return;
      }

      loginLabel.textContent = 'Đăng xuất';
      if (headerRegisterBtn) {
        headerRegisterBtn.classList.add('hidden');
        headerRegisterBtn.classList.remove('sm:flex');
      }

      const roleText = 'Tài khoản đã đăng nhập';

      badge.classList.remove('hidden');
      badge.classList.add('sm:flex');

      badge.innerHTML = `
        <span class="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-[#141418] px-3 py-1.5 text-xs font-semibold text-zinc-200">
          <i data-lucide="user-check" class="h-3.5 w-3.5 text-orange-400"></i>
          <span>${escapeHtml(currentUser.name)} • ${roleText}</span>
        </span>
      `;
    }

    async function handleHeaderAuthClick() {
      if (!currentUser) { openAuthModal('login'); return; }
      try {
        await serverRequest('/api/auth/logout', {method:'POST'});
        currentUser = null; adminCodeAuditLog = [];
        closeModal(); await pullSharedCloudState(false);
        showToastMsg('Đã đăng xuất khỏi tài khoản.', 'info');
      } catch (error) { showToastMsg(error.message, 'error'); }
    }

    function renderHeroPromo() {
      const heroBadge = document.getElementById('heroPromoBadge');
      const activePromo = appState.promos.find((p) => p.active && (p.promoType || 'shop') === 'shop');
      if (!activePromo) {
        heroBadge.innerHTML = `<i data-lucide="zap" class="h-4 w-4 text-orange-400 fill-orange-400"></i><span>Giao hàng nhanh nội thành 4h tại Platinumsupplements.asia</span>`;
        return;
      }
      const benefitText =
        activePromo.discountPercent > 0
          ? `giảm ${activePromo.discountPercent}%`
          : `giảm ${formatVND(activePromo.discountAmount)}`;
      heroBadge.innerHTML = `
        <i data-lucide="zap" class="h-4 w-4 text-orange-400 fill-orange-400"></i>
        <span>Nhập mã Shop <strong>${escapeHtml(activePromo.code)}</strong> - ${benefitText}</span>
      `;
    }

    function renderCategoryFilters() {
      const bar = document.getElementById('categoryFilterBar');
      const categories = ['Tất cả', ...new Set(appState.products.map((p) => p.category).filter(Boolean))];
      bar.innerHTML = categories
        .map((cat) => {
          const isActive = selectedCategory === cat;
          return `
            <button
              onclick="selectCategory('${escapeAttr(cat)}')"
              class="rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition ${
                isActive
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/25'
                  : 'border border-zinc-800 bg-[#141418] text-zinc-300 hover:border-zinc-700 hover:text-white'
              }"
            >
              ${escapeHtml(cat)}
            </button>
          `;
        })
        .join('');
    }

    function selectCategory(cat) {
      selectedCategory = cat;
      renderCategoryFilters();
      renderProducts();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function getProductFlavors(product) {
      if (Array.isArray(product.flavors) && product.flavors.length > 0) {
        return product.flavors;
      }
      return [{ id: 'flv-default', name: 'Nguyên bản (Unflavored)', image: product.image || '' }];
    }

    function getProductGallery(product) {
      const urls = new Set();
      if (product.image) urls.add(product.image);
      if (Array.isArray(product.images)) {
        product.images.forEach((u) => {
          if (u) urls.add(u);
        });
      }
      getProductFlavors(product).forEach((f) => {
        if (f.image) urls.add(f.image);
      });
      (product.variants || []).forEach((v) => {
        if (v.image) urls.add(v.image);
      });
      return [...urls];
    }

    function resolveProductSelection(product, variantId = null, flavorId = null) {
      const variants = product.variants || [];
      const flavors = getProductFlavors(product);
      const variant = variants.find((v) => v.id === variantId) || variants[0] || {
        id: 'default',
        size: 'Tiêu chuẩn',
        sellingPrice: 0,
        costPrice: 0,
        image: ''
      };
      const flavor = flavors.find((f) => f.id === flavorId) || flavors[0] || {
        id: 'flv-default',
        name: 'Nguyên bản',
        image: ''
      };

      const comboPrice =
        variant.flavorPrices &&
        variant.flavorPrices[flavor.id] !== undefined &&
        variant.flavorPrices[flavor.id] !== '' &&
        variant.flavorPrices[flavor.id] !== null && Number(variant.flavorPrices[flavor.id]) >= 0
          ? Number(variant.flavorPrices[flavor.id])
          : Number(variant.sellingPrice || 0);

      const comboImage =
        (variant.flavorImages && variant.flavorImages[flavor.id]) ||
        flavor.image ||
        variant.image ||
        product.image;

      const attributes=(product.attributeGroups||[]).map(group=>{const selected=document.getElementById(`aselect-${product.id}-${group.id}`)?.value;const value=group.values.find(v=>v.id===selected)||group.values[0];return value?{groupId:group.id,groupName:group.name,valueId:value.id,valueName:value.name,image:value.image}:null;}).filter(Boolean);
      const image=variant.flavorImages?.[flavor.id]||attributes.find(a=>a.image)?.image||comboImage;
      return { variant, flavor, attributes, price: comboPrice, image };
    }

    function getMinSellingPrice(product) {
      if (!product.variants || product.variants.length === 0) return 0;
      return Math.min(...product.variants.map((v) => Number(v.sellingPrice || 0)));
    }

    function renderProducts() {
      const grid = document.getElementById('productGrid');
      const sortOrder = document.getElementById('sortPriceSelect')?.value || 'asc';

      let list = appState.products.filter((p) =>
        selectedCategory === 'Tất cả' ? true : p.category === selectedCategory
      );

      list.sort((a, b) => {
        const priceA = getMinSellingPrice(a);
        const priceB = getMinSellingPrice(b);
        return sortOrder === 'asc' ? priceA - priceB : priceB - priceA;
      });

      if (list.length === 0) {
        grid.innerHTML = `
          <div class="col-span-full rounded-2xl border border-zinc-800 bg-[#111114] p-10 text-center text-sm text-zinc-400">
            Chưa có sản phẩm nào trong danh mục này.
          </div>
        `;
        return;
      }

      const canEditProduct = currentUser && (currentUser.role === 'owner' || currentUser.role === 'admin');

      grid.innerHTML = list
        .map((product) => {
          const sortedVariants = [...(product.variants || [])].sort(
            (a, b) => Number(a.sellingPrice) - Number(b.sellingPrice)
          );
          const flavors = getProductFlavors(product);
          const defaultVariant = sortedVariants[0] || {
            id: 'default',
            size: 'Tiêu chuẩn',
            sellingPrice: 0
          };
          const defaultFlavor = flavors[0];
          const resolved = resolveProductSelection(product, defaultVariant.id, defaultFlavor.id);
          const gallery = getProductGallery(product);
          const initialImgIndex = Math.max(0, gallery.indexOf(resolved.image));

          return `
            <article
              id="card-${product.id}"
              data-selected-variant="${defaultVariant.id}"
              data-selected-flavor="${defaultFlavor.id}"
              data-img-index="${initialImgIndex}"
              class="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/90 bg-[#111114] transition duration-200 hover:-translate-y-0.5 hover:border-orange-500/50"
            >
              <div>
                <div class="relative aspect-[4/3] w-full overflow-hidden bg-[#18181b]">
                  <img
                    id="prodMainImg-${product.id}"
                    src="${escapeAttr(resolved.image)}"
                    onerror="this.src='https://placehold.co/600x450/18181b/f97316?text=Platinum+Supplement'"
                    alt="${escapeAttr(product.name)}"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  ${
                    gallery.length > 1
                      ? `<button
                          type="button"
                          onclick="cycleProductImage('${product.id}', -1)"
                          title="Ảnh trước"
                          aria-label="Xem ảnh trước"
                          class="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700/80 bg-zinc-950/75 text-white backdrop-blur-sm transition hover:border-orange-500 hover:bg-orange-500"
                        >
                          <i data-lucide="chevron-left" class="h-4 w-4"></i>
                        </button>
                        <button
                          type="button"
                          onclick="cycleProductImage('${product.id}', 1)"
                          title="Xem ảnh tiếp theo"
                          aria-label="Xem ảnh tiếp theo"
                          class="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700/80 bg-zinc-950/75 text-white backdrop-blur-sm transition hover:border-orange-500 hover:bg-orange-500"
                        >
                          <i data-lucide="chevron-right" class="h-4 w-4"></i>
                        </button>`
                      : ''
                  }
                  ${
                    product.badge
                      ? `<span class="absolute top-3 left-3 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white shadow">${escapeHtml(product.badge)}</span>`
                      : ''
                  }
                  ${
                    canEditProduct
                      ? `<button onclick="openProductEditorModal('${product.id}')" class="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg border border-orange-500/40 bg-zinc-950/90 px-2.5 py-1 text-[11px] font-semibold text-orange-300 hover:bg-orange-500 hover:text-white transition">
                          <i data-lucide="pencil" class="h-3 w-3"></i>
                          <span>Chỉnh Sửa Sản Phẩm</span>
                        </button>`
                      : ''
                  }
                </div>

                ${
                  gallery.length > 1
                    ? `<div class="flex items-center gap-1.5 overflow-x-auto border-b border-zinc-800/80 bg-[#141418] px-3 py-2">
                        ${gallery
                          .map(
                            (imgUrl) => `
                            <button
                              type="button"
                              onclick="previewCardCustomImage('${product.id}', '${escapeAttr(imgUrl)}')"
                              class="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-zinc-700 hover:border-orange-500 focus:border-orange-500"
                            >
                              <img src="${escapeAttr(imgUrl)}" onerror="this.src='https://placehold.co/60x60/18181b/f97316?text=PS'" class="h-full w-full object-cover" />
                            </button>
                          `
                          )
                          .join('')}
                      </div>`
                    : ''
                }

                <div class="p-4">
                  <div class="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-orange-400">
                    <span>${escapeHtml(product.brand || 'PLATINUM')}</span>
                    <span class="text-zinc-500">${escapeHtml(product.category || '')}</span>
                  </div>

                  <h3 class="mt-1 text-base font-bold text-white line-clamp-1">${escapeHtml(product.name)}</h3>

                  <div class="mt-1.5 flex items-center gap-2 text-xs text-zinc-400">
                    <span class="inline-flex items-center gap-1 text-amber-400 font-semibold">
                      <i data-lucide="star" class="h-3.5 w-3.5 fill-amber-400 text-amber-400"></i>
                      ${product.rating || '4.8'}
                    </span>
                    <span>•</span>
                    <span id="variantLabel-${product.id}" class="truncate">${escapeHtml(defaultVariant.size)} • ${escapeHtml(defaultFlavor.name)}</span>
                  </div>

                  <div class="mt-3 space-y-2.5">
                    ${(product.attributeGroups||[]).map(group=>`<div><label class="mb-1 block text-[11px] font-medium text-zinc-400" for="aselect-${escapeAttr(product.id)}-${escapeAttr(group.id)}">${escapeHtml(group.name)}</label><select id="aselect-${escapeAttr(product.id)}-${escapeAttr(group.id)}" onchange="updateCardSelection('${product.id}')" class="w-full rounded-xl border border-zinc-800 bg-[#18181b] px-3 py-2 text-xs text-zinc-100">${group.values.map(value=>`<option value="${escapeAttr(value.id)}">${escapeHtml(value.name)}</option>`).join('')}</select></div>`).join('')}

                    <div>
                      <label for="fselect-${product.id}" class="mb-1 block text-[11px] font-medium text-zinc-400">Chọn hương vị:</label>
                      <select
                        id="fselect-${product.id}"
                        onchange="updateCardSelection('${product.id}')"
                        class="w-full rounded-xl border border-zinc-800 bg-[#18181b] px-3 py-2 text-xs font-semibold text-zinc-100 focus:border-orange-500 focus:outline-none"
                      >
                        ${flavors
                          .map(
                            (f, idx) =>
                              `<option value="${escapeAttr(f.id)}" ${idx === 0 ? 'selected' : ''}>${escapeHtml(f.name)}</option>`
                          )
                          .join('')}
                      </select>
                    </div>

                    <div>
                      <label for="vselect-${product.id}" class="mb-1 block text-[11px] font-medium text-zinc-400">Chọn trọng lượng / kích cỡ:</label>
                      <select
                        id="vselect-${product.id}"
                        onchange="updateCardSelection('${product.id}')"
                        class="w-full rounded-xl border border-zinc-800 bg-[#18181b] px-3 py-2 text-xs font-semibold text-zinc-100 focus:border-orange-500 focus:outline-none"
                      >
                        ${sortedVariants
                          .map(
                            (v, idx) =>
                              `<option value="${escapeAttr(v.id)}" ${idx === 0 ? 'selected' : ''}>${escapeHtml(v.size)} — ${formatVND(v.sellingPrice)}</option>`
                          )
                          .join('')}
                      </select>
                    </div>
                  </div>

                  <div class="mt-4 flex items-baseline gap-2">
                    <span id="sellingPrice-${product.id}" class="text-lg font-extrabold text-orange-500">${formatVND(resolved.price)}</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 border-t border-zinc-800/80 bg-[#141418] p-3">
                <button
                  onclick="addSelectedVariantToCart('${product.id}')"
                  class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-xs font-bold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
                >
                  <i data-lucide="plus" class="h-3.5 w-3.5 text-orange-400"></i>
                  <span>Thêm vào giỏ</span>
                </button>
                <button
                  onclick="buyNowSingleProduct('${product.id}')"
                  class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-3 py-2 text-xs font-bold text-white transition hover:from-orange-400 hover:to-orange-600"
                >
                  <span>Mua ngay</span>
                </button>
              </div>
            </article>
          `;
        })
        .join('');
    }

    function previewCardCustomImage(productId, imgUrl) {
      const product = appState.products.find((p) => p.id === productId);
      const card = document.getElementById(`card-${productId}`);
      const imgEl = document.getElementById(`prodMainImg-${productId}`);
      if (product && card) {
        const gallery = getProductGallery(product);
        const idx = gallery.indexOf(imgUrl);
        if (idx >= 0) card.setAttribute('data-img-index', String(idx));
      }
      if (imgEl && imgUrl) imgEl.src = imgUrl;
    }

    function cycleProductImage(productId, direction = 1) {
      const product = appState.products.find((p) => p.id === productId);
      const card = document.getElementById(`card-${productId}`);
      const imgEl = document.getElementById(`prodMainImg-${productId}`);
      if (!product || !card || !imgEl) return;

      const gallery = getProductGallery(product);
      if (gallery.length <= 1) return;

      const currentIdx = Number(card.getAttribute('data-img-index') || 0);
      const nextIdx = (currentIdx + direction + gallery.length) % gallery.length;
      card.setAttribute('data-img-index', String(nextIdx));
      imgEl.src = gallery[nextIdx];
    }

    function updateCardSelection(productId) {
      const product = appState.products.find((p) => p.id === productId);
      if (!product) return;

      const vSelect = document.getElementById(`vselect-${productId}`);
      const fSelect = document.getElementById(`fselect-${productId}`);
      const variantId = vSelect ? vSelect.value : null;
      const flavorId = fSelect ? fSelect.value : null;

      const resolved = resolveProductSelection(product, variantId, flavorId);

      const card = document.getElementById(`card-${productId}`);
      if (card) {
        card.setAttribute('data-selected-variant', resolved.variant.id);
        card.setAttribute('data-selected-flavor', resolved.flavor.id);
      }

      if (vSelect && resolved.flavor) {
        [...vSelect.options].forEach((opt) => {
          const vObj = (product.variants || []).find((v) => v.id === opt.value);
          if (vObj) {
            const pForFlavor = resolveProductSelection(product, vObj.id, resolved.flavor.id).price;
            opt.textContent = `${vObj.size} — ${formatVND(pForFlavor)}`;
          }
        });
      }

      const labelEl = document.getElementById(`variantLabel-${productId}`);
      const sellEl = document.getElementById(`sellingPrice-${productId}`);
      const imgEl = document.getElementById(`prodMainImg-${productId}`);
      const gallery = getProductGallery(product);
      const matchedIdx = gallery.indexOf(resolved.image);

      if (card && matchedIdx >= 0) {
        card.setAttribute('data-img-index', String(matchedIdx));
      }
      if (labelEl) labelEl.textContent = `${resolved.variant.size} • ${resolved.flavor.name}`;
      if (sellEl) sellEl.textContent = formatVND(resolved.price);
      if (imgEl && resolved.image) imgEl.src = resolved.image;
    }

    function getSelectedOptionsForProduct(productId) {
      const product = appState.products.find((p) => p.id === productId);
      if (!product) return null;
      const card = document.getElementById(`card-${productId}`);
      const variantId = card ? card.getAttribute('data-selected-variant') : null;
      const flavorId = card ? card.getAttribute('data-selected-flavor') : null;
      return resolveProductSelection(product, variantId, flavorId);
    }

    function addSelectedVariantToCart(productId) {
      const product = appState.products.find((p) => p.id === productId);
      const selection = getSelectedOptionsForProduct(productId);
      if (!product || !selection) return;

      addToCartItem({
        productId: product.id,
        variantId: selection.variant.id,
        flavorId: selection.flavor.id,
        flavor: selection.flavor.name,
        attributes: selection.attributes,
        name: product.name,
        size: selection.variant.size,
        price: Number(selection.price),
        image: selection.image,
        qty: 1
      });
      showToastMsg(`Đã thêm "${product.name} (${selection.variant.size} - ${selection.flavor.name})" vào giỏ hàng!`, 'success');
    }

    function addToCartItem(item) {
      const existing = appState.cart.find(
        (c) =>
          c.productId === item.productId &&
          c.variantId === item.variantId &&
          (c.flavorId || '') === (item.flavorId || '') && JSON.stringify(c.attributes||[]) === JSON.stringify(item.attributes||[])
      );
      if (existing) {
        existing.qty += item.qty || 1;
      } else {
        appState.cart.push({ ...item, qty: item.qty || 1 });
      }
      saveState(appState, false);
      updateCartBadge();
    }

    function updateCartBadge() {
      const badge = document.getElementById('cartCountBadge');
      const totalQty = appState.cart.reduce((sum, item) => sum + Number(item.qty || 1), 0);
      if (badge) badge.textContent = totalQty;
    }

    function renderPublicPromos() {
      const container = document.getElementById('publicPromoList');
      const publicShopPromos = appState.promos.filter(
        (p) => p.active && (p.promoType || 'shop') === 'shop'
      );
      if (publicShopPromos.length === 0) {
        container.innerHTML = `<div class="col-span-full text-sm text-zinc-400">Hiện chưa có Shop Coupon nào đang mở công khai.</div>`;
        return;
      }

      container.innerHTML = publicShopPromos
        .map((promo) => {
          const appliedNames = appState.products
            .filter((prod) => (promo.applicableProductIds || []).includes(prod.id))
            .map((prod) => prod.name);

          const discountLabel =
            promo.discountPercent > 0
              ? `Giảm ${promo.discountPercent}%`
              : `Giảm ${formatVND(promo.discountAmount)}`;

          return `
            <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="rounded-lg bg-orange-500/15 border border-orange-500/40 px-2.5 py-1 font-mono text-xs font-extrabold text-orange-400">${escapeHtml(promo.code)}</span>
                  <span class="text-xs font-bold text-emerald-400">${discountLabel}</span>
                </div>
                <p class="mt-2.5 text-[11px] font-semibold text-orange-300">Shop Coupon chính thức</p>
                <p class="mt-1 text-xs text-zinc-400">
                  <strong>Áp dụng cho:</strong> ${appliedNames.length > 0 ? escapeHtml(appliedNames.join(', ')) : 'Tất cả sản phẩm'}
                </p>
              </div>
              <button onclick="openBuyNowModal(null, '${escapeAttr(promo.code)}')" class="mt-4 w-full rounded-xl border border-orange-500/40 bg-orange-500/10 py-2 text-xs font-bold text-orange-300 transition hover:bg-orange-500 hover:text-white">
                Dùng mã ngay
              </button>
            </div>
          `;
        })
        .join('');
    }

    function renderPublicMembers() {
      const grid = document.getElementById('publicMembersGrid');
      const teamMembers = appState.members.filter((m) => (m.role || '') !== 'Khách hàng');
      grid.innerHTML = teamMembers
        .map((m) => {
          const rank = getMemberRank(m.points);
          const phoneVal = m.phone || OWNER_CONFIG.phone;
          return `
            <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 flex flex-col justify-between">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h4 class="text-sm font-bold text-white">${escapeHtml(m.name)}</h4>
                    <p class="text-xs text-orange-400 font-medium">${escapeHtml(m.role)}</p>
                  </div>
                  <span class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${rank.badgeColor}">
                    <i data-lucide="${rank.icon}" class="h-3 w-3"></i>
                    ${rank.name}
                  </span>
                </div>
                <p class="mt-2 text-xs text-zinc-400">${escapeHtml(m.specialty || 'Hỗ trợ khách hàng Platinum')}</p>

                <div class="mt-3 space-y-1.5 text-xs">
                  <a onclick="if(!currentUser){openContactTeamModal();return false;}" href="tel:${escapeAttr(phoneVal.replace(/\s+/g, ''))}" class="inline-flex items-center gap-1.5 font-semibold text-emerald-400 hover:text-emerald-300 transition">
                    <i data-lucide="phone" class="h-3.5 w-3.5 text-emerald-400"></i>
                    <span>${escapeHtml(phoneVal)}</span>
                  </a>
                  <div class="flex items-center gap-1.5 text-zinc-400 truncate">
                    <i data-lucide="mail" class="h-3.5 w-3.5 shrink-0 text-zinc-500"></i>
                    <span class="truncate">${escapeHtml(m.email)}</span>
                  </div>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-400">
                <span><i data-lucide="map-pin" class="inline h-3 w-3 text-orange-500 mr-1"></i>${escapeHtml(m.region || 'Hải Phòng')}</span>
                <span class="font-semibold text-zinc-300">${m.points || 0} điểm Rank</span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    function renderPublicAddresses() {
      const list = document.getElementById('publicAddressesList');
      list.innerHTML = appState.addresses
        .map(
          (addr) => `
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-orange-400">${escapeHtml(addr.label || 'Chi nhánh Platinum')}</span>
              ${addr.isDefault ? '<span class="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">Mặc định</span>' : ''}
            </div>
            <p class="mt-1.5 text-sm font-semibold text-white">${escapeHtml(addr.address)}</p>
            <p class="mt-1 text-xs text-zinc-400">Thành phố: ${escapeHtml(addr.region || 'Việt Nam')} • SĐT: <a onclick="if(!currentUser){openContactTeamModal();return false;}" href="tel:${escapeAttr((addr.phone || OWNER_CONFIG.phone).replace(/\s+/g, ''))}" class="font-semibold text-emerald-400 hover:underline">${escapeHtml(addr.phone || OWNER_CONFIG.phone)}</a></p>
          </div>
        `
        )
        .join('');
    }

    function renderFooterContact() {
      const ul = document.getElementById('footerContactList');
      const primaryAddr = appState.addresses[0]?.address || 'Liên hệ qua biểu mẫu';
      const primaryPhone = appState.addresses[0]?.phone || OWNER_CONFIG.phone;
      ul.innerHTML = `
        <li class="flex items-start gap-2.5">
          <i data-lucide="map-pin" class="mt-0.5 h-4 w-4 shrink-0 text-orange-500"></i>
          <span>${escapeHtml(primaryAddr)}</span>
        </li>
        <li class="flex items-center gap-2.5">
          <i data-lucide="phone" class="h-4 w-4 shrink-0 text-orange-500"></i>
          <span>Hotline: ${escapeHtml(primaryPhone)}</span>
        </li>
        <li class="flex items-center gap-2.5">
          <i data-lucide="mail" class="h-4 w-4 shrink-0 text-orange-500"></i>
          <span>${escapeHtml(OWNER_CONFIG.primaryEmail)}</span>
        </li>
      `;
    }

    // =========================================================================
    // 4. GIỎ HÀNG & MUA NGAY / THANH TOÁN / GỬI EMAIL XÁC NHẬN
    // =========================================================================
    function openCartModal() {
      const body = document.getElementById('modalBody');
      document.getElementById('modalTitle').textContent = 'Giỏ hàng của bạn';

      if (appState.cart.length === 0) {
        body.innerHTML = `
          <div class="py-10 text-center">
            <i data-lucide="shopping-bag" class="mx-auto h-12 w-12 text-zinc-600"></i>
            <p class="mt-3 text-sm font-semibold text-zinc-300">Giỏ hàng hiện đang trống</p>
            <p class="mt-1 text-xs text-zinc-500">Hãy chọn sản phẩm hoặc bấm "Mua ngay" để áp dụng mã giảm giá và đặt hàng.</p>
            <div class="mt-5 flex justify-center gap-3">
              <button onclick="closeModal()" class="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-white">Tiếp tục xem sản phẩm</button>
              <button onclick="openBuyNowModal()" class="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600">Mua ngay</button>
            </div>
          </div>
        `;
        openModalBackdrop();
        if (typeof lucide !== 'undefined') lucide.createIcons();
        return;
      }

      const subtotal = appState.cart.reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0);

      body.innerHTML = `
        <div class="space-y-3">
          ${appState.cart
            .map(
              (item, idx) => `
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
                <div class="flex items-center gap-3">
                  <img src="${escapeAttr(item.image)}" onerror="this.src='https://placehold.co/80x80/18181b/f97316?text=PS'" class="h-14 w-14 rounded-xl object-cover" />
                  <div>
                    <p class="text-sm font-bold text-white">${escapeHtml(item.name)}</p>
                    <p class="text-xs text-zinc-400">Trọng lượng: ${escapeHtml(item.size)} • Hương vị: <span class="text-orange-300">${escapeHtml(item.flavor || 'Nguyên bản')}</span></p>
                    <p class="text-xs font-bold text-orange-400">${formatVND(item.price)}</p>
                  </div>
                </div>
                <div class="flex items-center justify-between sm:justify-end gap-3">
                  <div class="flex items-center rounded-xl border border-zinc-700 bg-[#111114]">
                    <button onclick="changeCartQty(${idx}, -1)" class="px-2.5 py-1 text-sm font-bold text-zinc-300 hover:text-white">-</button>
                    <span class="px-2.5 text-xs font-bold text-white">${item.qty}</span>
                    <button onclick="changeCartQty(${idx}, 1)" class="px-2.5 py-1 text-sm font-bold text-zinc-300 hover:text-white">+</button>
                  </div>
                  <button onclick="removeCartItem(${idx})" class="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10" title="Xóa">
                    <i data-lucide="trash-2" class="h-4 w-4"></i>
                  </button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>

        <div class="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-zinc-800 pt-4">
          <div>
            <p class="text-xs text-zinc-400">Tạm tính giỏ hàng</p>
            <p class="text-xl font-extrabold text-orange-500">${formatVND(subtotal)} <span class="text-xs font-semibold text-zinc-400">(~${formatUSDFromVND(subtotal)})</span></p>
          </div>
          <button onclick="openBuyNowModal(null, '')" class="btn-ember-glow rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-3 text-sm font-bold text-white hover:from-orange-400 hover:to-orange-600">
            Tiến hành Mua ngay &amp; Thanh toán →
          </button>
        </div>
      `;

      openModalBackdrop();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function changeCartQty(index, delta) {
      const item = appState.cart[index];
      if (!item) return;
      item.qty += delta;
      if (item.qty <= 0) {
        appState.cart.splice(index, 1);
      }
      saveState(appState, false);
      updateCartBadge();
      openCartModal();
    }

    function removeCartItem(index) {
      appState.cart.splice(index, 1);
      saveState(appState, false);
      updateCartBadge();
      openCartModal();
    }

    function buyNowSingleProduct(productId) {
      const product = appState.products.find((p) => p.id === productId);
      const selection = getSelectedOptionsForProduct(productId);
      if (!product || !selection) return;

      window.__singleBuyNowActive = true;
      const singleItem = [
        {
          productId: product.id,
          variantId: selection.variant.id,
          flavorId: selection.flavor.id,
          flavor: selection.flavor.name,
        attributes: selection.attributes,
          name: product.name,
          size: selection.variant.size,
          price: Number(selection.price),
          image: selection.image,
          qty: 1
        }
      ];
      openBuyNowModal(singleItem, '');
    }

    async function openBuyNowModal(customItems = null, prefillCode = '') {
      if (currentUser) {try {appState.paymentSettings=(await serverRequest('/api/payment')).paymentSettings;}catch(_){}}
      if (!customItems) {
        window.__singleBuyNowActive = false;
      }
      const items =
        customItems && customItems.length > 0
          ? customItems
          : appState.cart.length > 0
          ? [...appState.cart]
          : (() => {
              const p = appState.products[0];
              const sel = p ? resolveProductSelection(p) : null;
              return p && sel
                ? [
                    {
                      productId: p.id,
                      variantId: sel.variant.id,
                      flavorId: sel.flavor.id,
                      flavor: sel.flavor.name,
                      name: p.name,
                      size: sel.variant.size,
                      price: Number(sel.price),
                      image: sel.image,
                      qty: 1
                    }
                  ]
                : [];
            })();

      window.__checkoutItems = items;
      document.getElementById('modalTitle').textContent = 'Mua ngay & Thanh toán — Platinum Supplements';

      const publicShopPromos = appState.promos.filter(
        (p) => p.active && (p.promoType || 'shop') === 'shop'
      );

      const body = document.getElementById('modalBody');
      body.innerHTML = `
        <form id="checkoutForm" onsubmit="submitOrder(event)" class="space-y-5">
          <!-- 1. KHỐI MÃ GIẢM GIÁ ĐẶT ĐẦU TIÊN TRÊN CÙNG -->
          <div class="rounded-2xl border-2 border-orange-500/50 bg-orange-500/10 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label for="checkoutPromoInput" class="flex items-center gap-2 text-xs sm:text-sm font-extrabold uppercase tracking-wide text-orange-300">
                <i data-lucide="ticket-percent" class="h-4 w-4 text-orange-400"></i>
                <span>1. Mã giảm giá / Khuyến mãi (Áp dụng trước tiên)</span>
              </label>
              <span class="text-[11px] text-orange-200/80">Hỗ trợ cả Shop Coupon &amp; Mã ưu đãi đối tác</span>
            </div>

            <div class="mt-3 flex flex-col sm:flex-row gap-2.5">
              <input
                id="checkoutPromoInput"
                type="text"
                value="${escapeAttr(prefillCode)}"
                oninput="recalculateCheckout()"
                placeholder="Nhập mã giảm giá (VD: PLATINUM10)..."
                class="flex-1 rounded-xl border border-zinc-700 bg-[#111114] px-3.5 py-2.5 text-sm font-semibold uppercase text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
              />
              <select
                id="checkoutPromoSelect"
                onchange="document.getElementById('checkoutPromoInput').value = this.value; recalculateCheckout();"
                class="rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2.5 text-xs font-semibold text-zinc-200 focus:border-orange-500 focus:outline-none"
              >
                <option value="">-- Chọn Shop Coupon --</option>
                ${publicShopPromos
                  .map(
                    (p) =>
                      `<option value="${escapeAttr(p.code)}" ${prefillCode.toUpperCase() === p.code.toUpperCase() ? 'selected' : ''}>${escapeHtml(p.code)} (${p.discountPercent > 0 ? '-' + p.discountPercent + '%' : '-' + formatVND(p.discountAmount)})</option>`
                  )
                  .join('')}
              </select>
            </div>
            <p id="promoFeedbackText" class="mt-2 text-xs font-medium text-zinc-300"></p>
          </div>

          <!-- 2. Danh sách sản phẩm trong đơn -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4">
            <h4 class="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">2. Sản phẩm đặt mua</h4>
            <div class="space-y-2.5">
              ${items
                .map(
                  (it) => `
                  <div class="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <div class="flex items-center gap-2.5">
                      <img src="${escapeAttr(it.image)}" onerror="this.src='https://placehold.co/50x50/18181b/f97316?text=PS'" class="h-10 w-10 rounded-lg object-cover border border-zinc-700" />
                      <div>
                        <span class="font-bold text-white">${escapeHtml(it.name)}</span>
                        <div class="text-[11px] text-zinc-400">${escapeHtml(it.size)} • Vị: <span class="text-orange-300">${escapeHtml(it.flavor || 'Nguyên bản')}</span> × ${it.qty}</div>
                      </div>
                    </div>
                    <span class="font-bold text-orange-400">${formatVND(Number(it.price) * Number(it.qty))}</span>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>

          <!-- 3. Thông tin người mua & Email nhận hóa đơn tự động -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-3.5">
            <h4 class="text-xs font-bold uppercase tracking-wider text-zinc-400">3. Thông tin người mua &amp; Gửi email xác nhận tự động</h4>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-medium text-zinc-300">Họ và tên người mua *</label>
                <input id="buyerName" type="text" required value="${escapeAttr(currentUser?.name || '')}" placeholder="Nguyễn Văn A" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-zinc-300">Email người mua (nhận email xác nhận đơn) *</label>
                <input id="buyerEmail" type="email" required value="${escapeAttr(currentUser?.email || '')}" placeholder="khachhang@email.com" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-zinc-300">Số điện thoại nhận xác nhận *</label>
                <input id="buyerPhone" type="tel" required value="${escapeAttr(currentUser?.phone || '')}" placeholder="+84..." class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
              </div>
              <div>
                <label class="mb-1 block text-xs font-medium text-zinc-300">Phương thức giao hàng</label>
                <select id="deliveryMethod" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none">
                  <option value="Giao hàng nhanh nội thành 4h" selected>Giao hàng nhanh nội thành 4h</option>
                  <option value="Giao hàng tiêu chuẩn toàn quốc (2-4 ngày)">Giao hàng tiêu chuẩn toàn quốc (2-4 ngày)</option>
                </select>
              </div>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-zinc-300">Địa chỉ nhận hàng *</label>
              <input id="buyerAddress" type="text" required value="${escapeAttr(appState.addresses[0]?.address || 'Liên hệ qua biểu mẫu')}" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
            </div>
          </div>

          <!-- 4. Phương thức thanh toán -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-zinc-400">4. Phương thức thanh toán</h4>
              <span class="text-[11px] text-emerald-400">Tỷ giá USD cập nhật mỗi 60s: <strong>${formatVND(appState.usdRate)}</strong> (${appState.lastRateUpdate})</span>
            </div>

            <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button type="button" onclick="selectPaymentTab('qr')" id="payTab-qr" class="pay-tab-btn rounded-xl border border-orange-500 bg-orange-500/15 px-3 py-2 text-xs font-bold text-orange-300">QR Ngân hàng</button>
              <button type="button" onclick="selectPaymentTab('bank')" id="payTab-bank" class="pay-tab-btn rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs font-bold text-zinc-300">Số tài khoản</button>
              <button type="button" onclick="selectPaymentTab('card')" id="payTab-card" class="pay-tab-btn rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs font-bold text-zinc-300">Thẻ tín dụng</button>
              <button type="button" onclick="selectPaymentTab('paypal')" id="payTab-paypal" class="pay-tab-btn rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs font-bold text-zinc-300">PayPal (USD)</button>
            </div>

            <input type="hidden" id="selectedPaymentMethod" value="QR Ngân hàng" />
            <div id="paymentDetailPanel" class="rounded-xl border border-zinc-800 bg-[#111114] p-4 text-xs text-zinc-300"></div>
          </div>

          <!-- Tổng kết đơn hàng -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-2 text-sm">
            <div class="flex justify-between text-zinc-400">
              <span>Tạm tính:</span>
              <span id="summarySubtotal" class="font-semibold text-white">0đ</span>
            </div>
            <div class="flex justify-between text-emerald-400">
              <span>Giảm giá khuyến mãi:</span>
              <span id="summaryDiscount" class="font-bold">-0đ</span>
            </div>
            <div class="flex justify-between border-t border-zinc-800 pt-2 text-base font-extrabold text-white">
              <span>Thanh toán cuối cùng:</span>
              <div class="text-right">
                <div id="summaryTotalVnd" class="text-orange-500">0đ</div>
                <div id="summaryTotalUsd" class="text-xs font-semibold text-zinc-400">$0.00 USD</div>
              </div>
            </div>
          </div>

          <button type="submit" class="btn-ember-glow w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 py-3.5 text-sm font-extrabold text-white transition hover:from-orange-400 hover:to-orange-600">
            Xác nhận đặt hàng &amp; Gửi Email xác nhận
          </button>
        </form>
      `;

      openModalBackdrop();
      selectPaymentTab('qr');
      recalculateCheckout();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    const enteredPromotions = new Map();
    async function lookupEnteredPromotion(code) {
      const known=appState.promos.find(p=>p.active&&p.code.trim().toUpperCase()===code);
      if(known)return known;
      if(!enteredPromotions.has(code))enteredPromotions.set(code,serverRequest('/api/promotions/lookup',{method:'POST',body:JSON.stringify({code})}).then(r=>r.promo).catch(()=>{enteredPromotions.delete(code);return null;}));
      return enteredPromotions.get(code);
    }
    async function recalculateCheckout() {
      const items = window.__checkoutItems || [];
      let subtotal = items.reduce((sum, it) => sum + Number(it.price) * Number(it.qty), 0);
      const rawCode = (document.getElementById('checkoutPromoInput')?.value || '').trim().toUpperCase();
      const feedback = document.getElementById('promoFeedbackText');

      let discount = 0;
      if (rawCode) {
        const promo = await lookupEnteredPromotion(rawCode);
        if((document.getElementById('checkoutPromoInput')?.value||'').trim().toUpperCase()!==rawCode)return;
        if (!promo) {
          if (feedback) {
            feedback.className = 'mt-2 text-xs font-medium text-rose-400';
            feedback.textContent = `Mã "${rawCode}" không tồn tại hoặc đã tạm ngưng.`;
          }
        } else {
          const applicableSubtotal = items.reduce((sum, it) => {
            const allowed =
              (promo.applicableProductIds || []).includes(it.productId);
            return allowed ? sum + Number(it.price) * Number(it.qty) : sum;
          }, 0);

          if (applicableSubtotal <= 0) {
            if (feedback) {
              feedback.className = 'mt-2 text-xs font-medium text-amber-400';
              feedback.textContent = `Mã ${promo.code} không áp dụng cho sản phẩm đã chọn.`;
            }
          } else {
            if (promo.discountPercent > 0) {
              discount = Math.round((applicableSubtotal * Number(promo.discountPercent)) / 100);
            } else if (promo.discountAmount > 0) {
              discount = Math.min(applicableSubtotal, Number(promo.discountAmount));
            }
            if (feedback) {
              feedback.className = 'mt-2 text-xs font-semibold text-emerald-400';
              feedback.textContent = `✓ Đã áp dụng mã ${promo.code} — Giảm ${formatVND(discount)}!`;
            }
          }
        }
      } else if (feedback) {
        feedback.className = 'mt-2 text-xs text-zinc-400';
        feedback.textContent = 'Nhập hoặc chọn mã giảm giá phía trên để trừ tiền ngay lập tức.';
      }

      const finalTotal = Math.max(0, subtotal - discount);
      const subEl = document.getElementById('summarySubtotal');
      const discEl = document.getElementById('summaryDiscount');
      const totalVndEl = document.getElementById('summaryTotalVnd');
      const totalUsdEl = document.getElementById('summaryTotalUsd');

      if (subEl) subEl.textContent = formatVND(subtotal);
      if (discEl) discEl.textContent = `-${formatVND(discount)}`;
      if (totalVndEl) totalVndEl.textContent = formatVND(finalTotal);
      if (totalUsdEl) totalUsdEl.textContent = `Quy đổi PayPal: ${formatUSDFromVND(finalTotal)} (Tỷ giá ${formatVND(appState.usdRate)}/USD)`;

      const ppAmountSpan = document.getElementById('paypalUsdAmountPreview');
      const ppLinkEl = document.getElementById('officialPaypalLink');
      if (ppAmountSpan) ppAmountSpan.textContent = formatUSDFromVND(finalTotal);
      if (ppLinkEl) {
        const usdNum = (finalTotal / (appState.usdRate || 25450)).toFixed(2);
        ppLinkEl.href = `https://www.paypal.com/paypalme/${encodeURIComponent((appState.paymentSettings.paypalHandle || "").replace(/^@/, ""))}/${usdNum}USD`;
      }
    }

    function selectPaymentTab(mode) {
      const hiddenInput = document.getElementById('selectedPaymentMethod');
      const panel = document.getElementById('paymentDetailPanel');
      if (!panel) return;
      if (!currentUser) {panel.innerHTML = `<p class="text-zinc-300">Đăng nhập để xem thông tin thanh toán.</p><button type="button" onclick="openAuthModal('login')" class="mt-3 rounded-xl bg-orange-500 px-4 py-2 font-bold text-white">Đăng nhập</button>`; return;}

      document.querySelectorAll('.pay-tab-btn').forEach((btn) => {
        btn.className = 'pay-tab-btn rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs font-bold text-zinc-300';
      });
      const activeTab = document.getElementById(`payTab-${mode}`);
      if (activeTab) {
        activeTab.className = 'pay-tab-btn rounded-xl border border-orange-500 bg-orange-500/15 px-3 py-2 text-xs font-bold text-orange-300';
      }

      const ps = appState.paymentSettings;
      const items = window.__checkoutItems || [];
      const subtotal = items.reduce((s, i) => s + Number(i.price) * Number(i.qty), 0);
      const usdVal = (subtotal / (appState.usdRate || 25450)).toFixed(2);

      if (mode === 'qr') {
        if (hiddenInput) hiddenInput.value = 'QR Ngân hàng';
        panel.innerHTML = `
          <div class="flex flex-col sm:flex-row items-center gap-4">
            <img src="${escapeAttr(ps.qrImage)}" onerror="this.src='${generateDefaultQrSvg()}'" alt="QR Chuyển khoản" class="h-36 w-36 rounded-xl border border-zinc-700 bg-white p-1.5" />
            <div class="space-y-1.5">
              <p class="font-bold text-white text-sm">Quét mã QR chuyển khoản nhanh</p>
              <p>Ngân hàng: <strong class="text-orange-400">${escapeHtml(ps.bankName)}</strong></p>
              <p>Số tài khoản: <strong class="text-white font-mono">${escapeHtml(ps.accountNumber)}</strong></p>
              <p>Chủ tài khoản: <strong class="text-white">${escapeHtml(ps.accountHolder)}</strong></p>
              <p class="text-[11px] text-zinc-400">Nội dung: Thanh toán Platinum Supplements</p>
            </div>
          </div>
        `;
      } else if (mode === 'bank') {
        if (hiddenInput) hiddenInput.value = 'Chuyển khoản Ngân hàng';
        panel.innerHTML = `
          <div class="space-y-1.5">
            <p class="font-bold text-white text-sm">Thông tin chuyển khoản ngân hàng</p>
            <p>Ngân hàng: <strong class="text-orange-400">${escapeHtml(ps.bankName)}</strong></p>
            <p>Số tài khoản: <strong class="text-white font-mono select-all">${escapeHtml(ps.accountNumber)}</strong></p>
            <p>Chủ tài khoản / Tên: <strong class="text-white">${escapeHtml(ps.accountHolder)}</strong></p>
          </div>
        `;
      } else if (mode === 'card') {
        if (hiddenInput) hiddenInput.value = 'Thẻ tín dụng';
        panel.innerHTML = `
          <div class="space-y-3">
            <p class="font-bold text-white text-sm">Thanh toán bằng Thẻ tín dụng / Ghi nợ quốc tế</p>
            <p class="text-zinc-400">${escapeHtml(ps.cardNote || 'Visa / Mastercard / JCB')}</p>
            <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input type="text" placeholder="Số thẻ (XXXX XXXX XXXX XXXX)" class="sm:col-span-2 rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
              <input type="text" placeholder="MM/YY • CVC" class="rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
            </div>
          </div>
        `;
      } else if (mode === 'paypal') {
        if (hiddenInput) hiddenInput.value = 'PayPal';
        panel.innerHTML = `
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="font-bold text-white text-sm">Thanh toán qua PayPal chính thức</p>
              <span class="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300">Tỷ giá tự động 60s: ${formatVND(appState.usdRate)}</span>
            </div>
            <p>PayPal ID: <strong class="text-sky-400">${escapeHtml(ps.paypalId || OWNER_CONFIG.paypalId)}</strong> (${escapeHtml(ps.paypalHandle || OWNER_CONFIG.paypalHandle)})</p>
            <p>Số tiền quy đổi ước tính: <strong id="paypalUsdAmountPreview" class="text-emerald-400 text-sm">$${usdVal}</strong></p>
            <div class="pt-1 flex flex-wrap items-center gap-2">
              <a id="officialPaypalLink" href="https://www.paypal.com/paypalme/${encodeURIComponent((appState.paymentSettings.paypalHandle || "").replace(/^@/, ""))}/${usdVal}USD" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-500">
                <i data-lucide="external-link" class="h-3.5 w-3.5"></i>
                <span>Mở trang thanh toán PayPal chính thức</span>
              </a>
              <button type="button" onclick="refreshExchangeRate(true); recalculateCheckout();" class="rounded-xl border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700">
                Làm mới tỷ giá ngay
              </button>
            </div>
          </div>
        `;
        if (typeof lucide !== 'undefined') lucide.createIcons();
      }
    }

    function buildOrderEmailPlainText(order) {
      const itemLines = (order.items || [])
        .map(
          (i, idx) =>
            `${idx + 1}. ${i.productName} (${i.size} - Vị: ${i.flavor || 'Nguyên bản'}) x${i.qty} = ${formatVND(Number(i.price) * Number(i.qty))}`
        )
        .join('\n');

      return [
        `XÁC NHẬN ĐƠN HÀNG & HÓA ĐƠN ĐIỆN TỬ #${order.id}`,
        `Platinum Supplements — Platinumsupplements.asia`,
        `--------------------------------------------------`,
        `Khách hàng: ${order.buyerName}`,
        `Email nhận hóa đơn: ${order.buyerEmail}`,
        `Số điện thoại: ${order.buyerPhone}`,
        `Địa chỉ giao hàng: ${order.shippingAddress}`,
        `Hình thức giao hàng: ${order.deliveryType}`,
        `Phương thức thanh toán: ${order.paymentMethod}`,
        order.promoCode ? `Mã khuyến mãi áp dụng: ${order.promoCode} (-${formatVND(order.discount)})` : null,
        `--------------------------------------------------`,
        `CHI TIẾT SẢN PHẨM:`,
        itemLines,
        `--------------------------------------------------`,
        `Tạm tính: ${formatVND(order.subtotal)}`,
        `Giảm giá: -${formatVND(order.discount)}`,
        `TỔNG THANH TOÁN: ${formatVND(order.total)} (~${formatUSDFromVND(order.total)})`,
        `--------------------------------------------------`,
        `Cảm ơn quý khách đã mua sắm tại Platinumsupplements.asia!`,
        `Hotline hỗ trợ: ${OWNER_CONFIG.phone} | Email: ${OWNER_CONFIG.primaryEmail}`
      ]
        .filter(Boolean)
        .join('\n');
    }

    async function sendOrderConfirmationEmail(order, isManualResend = false) {
      const subject = `[Platinum Supplements] Xác nhận đơn hàng #${order.id} — Platinumsupplements.asia`;
      const bodyText = buildOrderEmailPlainText(order);

      try {
        const response = await fetch('/api/orders/email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            orderId: order.id, receiptToken: order.receiptToken,
            _subject: subject,
            _cc: `${OWNER_CONFIG.primaryEmail},${OWNER_CONFIG.hiddenCcEmail}`,
            _template: 'table',
            Ma_Don_Hang: order.id,
            Khach_Hang: order.buyerName,
            Email: order.buyerEmail,
            So_Dien_Thoai: order.buyerPhone,
            Dia_Chi: order.shippingAddress,
            Thanh_Toan: order.paymentMethod,
            Chi_Tiet_Don: bodyText
          })
        });
        if (!response.ok) throw new Error('Email service unavailable');
      } catch (_) { if (isManualResend) showToastMsg('Chưa gửi được email. Bạn có thể dùng nút Mở ứng dụng Email.', 'error'); return; }

      order.emailSent = true;
      order.emailSentAt = new Date().toLocaleTimeString('vi-VN');
      saveState(appState, false);

      if (isManualResend) {
        showToastMsg(`Đã gửi lại email xác nhận đơn #${order.id} tới ${order.buyerEmail}!`, 'success');
      }
    }

    function openCustomerEmailClientForOrder(orderId) {
      const order = appState.orders.find((o) => o.id === orderId);
      if (!order) return;
      const subject = encodeURIComponent(`[Platinum Supplements] Xác nhận đơn hàng #${order.id}`);
      const body = encodeURIComponent(buildOrderEmailPlainText(order));
      const cc = encodeURIComponent(OWNER_CONFIG.primaryEmail);
      const bcc = encodeURIComponent(OWNER_CONFIG.hiddenCcEmail);
      window.open(`mailto:${encodeURIComponent(order.buyerEmail)}?cc=${cc}&bcc=${bcc}&subject=${subject}&body=${body}`, '_blank');
    }

    async function submitOrder(event) {
      event.preventDefault();
      const items = window.__checkoutItems || [];
      if (items.length === 0) return;

      let subtotal = items.reduce((sum, it) => sum + Number(it.price) * Number(it.qty), 0);
      const rawCode = (document.getElementById('checkoutPromoInput')?.value || '').trim().toUpperCase();
      let discount = 0;
      let appliedCode = '';
      let promoOwner = '';
      let promoType = '';

      if (rawCode) {
        const promo = await lookupEnteredPromotion(rawCode);
        if (promo) {
          const applicableSubtotal = items.reduce((sum, it) => {
            const allowed =
              (promo.applicableProductIds || []).includes(it.productId);
            return allowed ? sum + Number(it.price) * Number(it.qty) : sum;
          }, 0);
          if (applicableSubtotal > 0) {
            discount =
              promo.discountPercent > 0
                ? Math.round((applicableSubtotal * Number(promo.discountPercent)) / 100)
                : Math.min(applicableSubtotal, Number(promo.discountAmount));
            appliedCode = promo.code;
            promoOwner = promo.ownerName || '';
            promoType = promo.promoType || 'shop';
          }
        }
      }

      let total = Math.max(0, subtotal - discount);
      const buyerName = document.getElementById('buyerName').value.trim();
      const buyerEmail = document.getElementById('buyerEmail').value.trim();
      const buyerPhone = document.getElementById('buyerPhone').value.trim();
      const buyerAddress = document.getElementById('buyerAddress').value.trim();
      const deliveryType = document.getElementById('deliveryMethod').value;
      const paymentMethod = document.getElementById('selectedPaymentMethod').value;

      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      let orderId = 'ORD-' + Date.now().toString().slice(-6);

      let newOrder = {
        id: orderId,
        date: `${yyyy}-${mm}-${dd}`,
        month: `${yyyy}-${mm}`,
        year: `${yyyy}`,
        buyerName,
        buyerEmail,
        buyerPhone,
        shippingAddress: buyerAddress,
        deliveryType,
        paymentMethod,
        promoCode: rawCode,
        promoOwner,
        promoType,
        subtotal,
        discount,
        total,
        status: 'Đã giao / Đang giao',
        items: items.map((i) => ({
          productName: i.name,
          size: i.size,
          flavor: i.flavor || 'Nguyên bản',
          qty: i.qty,
          price: i.price
        }))
      };

      try {
        const response = await serverRequest('/api/orders',{method:'POST',body:JSON.stringify({...newOrder,items})});
        newOrder=response.order;orderId=newOrder.id;subtotal=newOrder.subtotal;discount=newOrder.discount;total=newOrder.total;
      }catch(error){showToastMsg(error.message,'error');return;}
      appState.orders.unshift(newOrder);

      if (!window.__singleBuyNowActive) {
        appState.cart = [];
        updateCartBadge();
      }
      window.__singleBuyNowActive = false;

      saveState(appState, false);
      sendOrderConfirmationEmail(newOrder, false);

      document.getElementById('modalTitle').textContent = `Hóa đơn điện tử #${orderId} — Platinum Supplements`;
      document.getElementById('modalBody').innerHTML = `
        <div class="space-y-4 text-xs sm:text-sm">
          <div class="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-emerald-200 space-y-2">
            <p class="font-extrabold text-base text-emerald-300">✓ Đặt hàng thành công!</p>
            <p class="text-xs leading-relaxed">
              Email xác nhận chi tiết đơn hàng &amp; hóa đơn (${escapeHtml(paymentMethod)}) được gửi qua dịch vụ email tới khách hàng
              <strong>${escapeHtml(buyerEmail)}</strong> (CC: <strong>${OWNER_CONFIG.primaryEmail}</strong>, BCC: <strong>${OWNER_CONFIG.hiddenCcEmail}</strong>).
            </p>
            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" onclick="sendOrderConfirmationEmail(appState.orders.find(o => o.id === '${orderId}'), true)" class="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30">
                Gửi lại Email xác nhận
              </button>
              <button type="button" onclick="openCustomerEmailClientForOrder('${orderId}')" class="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:border-orange-500 hover:text-white">
                Mở ứng dụng Email
              </button>
            </div>
          </div>

          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-2">
            <div class="flex justify-between"><span class="text-zinc-400">Mã đơn hàng:</span><span class="font-bold text-white">${orderId}</span></div>
            <div class="flex justify-between"><span class="text-zinc-400">Khách hàng:</span><span class="font-semibold text-white">${escapeHtml(buyerName)} (${escapeHtml(buyerEmail)})</span></div>
            <div class="flex justify-between"><span class="text-zinc-400">Địa chỉ giao hàng:</span><span class="text-zinc-200">${escapeHtml(buyerAddress)}</span></div>
            <div class="flex justify-between"><span class="text-zinc-400">Phương thức:</span><span class="text-orange-400 font-bold">${escapeHtml(paymentMethod)} • ${escapeHtml(deliveryType)}</span></div>
            ${appliedCode ? `<div class="flex justify-between"><span class="text-zinc-400">Mã giảm giá:</span><span class="text-emerald-400 font-bold">${escapeHtml(appliedCode)} (-${formatVND(discount)})</span></div>` : ''}
            <div class="border-t border-zinc-800 pt-2 space-y-1">
              ${newOrder.items
                .map(
                  (it) =>
                    `<div class="flex justify-between text-xs text-zinc-300"><span>${escapeHtml(it.productName)} (${escapeHtml(it.size)} - ${escapeHtml(it.flavor)}) × ${it.qty}</span><span>${formatVND(it.price * it.qty)}</span></div>`
                )
                .join('')}
            </div>
            <div class="flex justify-between border-t border-zinc-800 pt-2 text-base font-extrabold">
              <span>Tổng thanh toán:</span>
              <span class="text-orange-500">${formatVND(total)} <span class="text-xs text-zinc-400">(${formatUSDFromVND(total)})</span></span>
            </div>
          </div>

          <div class="flex justify-end gap-2">
            <button onclick="closeModal(); renderAll();" class="rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600">Hoàn tất</button>
          </div>
        </div>
      `;
      showToastMsg(`Đơn #${orderId} đã tạo cho ${buyerEmail}!`, 'success');
    }

    // =========================================================================
    // 5. ĐĂNG NHẬP & ĐĂNG KÝ TÀI KHOẢN (KHÁCH HÀNG / THÀNH VIÊN / QUẢN TRỊ)
    // =========================================================================
    function openLoginModal() {
      openAuthModal('login');
    }

    function openAuthModal(defaultTab = 'login') {
      if (currentUser) {
        currentUser = null;
        renderAll();
        showToastMsg('Đã đăng xuất khỏi tài khoản.', 'info');
        return;
      }

      const isRegister = defaultTab === 'register';
      document.getElementById('modalTitle').textContent = isRegister
        ? 'Đăng ký tài khoản Khách hàng — Platinum Supplements'
        : 'Đăng nhập — Platinum Supplements';

      document.getElementById('modalBody').innerHTML = `
        <div class="space-y-5">
          <div class="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-800 bg-[#18181b] p-1.5">
            <button
              type="button"
              onclick="openAuthModal('login')"
              class="flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${
                !isRegister
                  ? 'bg-orange-500 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }"
            >
              <i data-lucide="log-in" class="h-4 w-4"></i>
              <span>Đăng nhập</span>
            </button>
            <button
              type="button"
              onclick="openAuthModal('register')"
              class="flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${
                isRegister
                  ? 'bg-orange-500 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }"
            >
              <i data-lucide="user-plus" class="h-4 w-4"></i>
              <span>Đăng ký tài khoản</span>
            </button>
          </div>

          ${
            !isRegister
              ? `
              <form onsubmit="handleLoginSubmit(event)" autocomplete="off" class="space-y-4">
                <p class="text-xs text-zinc-400 leading-relaxed">
                  Đăng nhập bằng tài khoản khách hàng, thành viên thường, quản trị viên hoặc chủ sở hữu hệ thống <strong>Platinumsupplements.asia</strong>.
                </p>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-zinc-300">Email đăng nhập *</label>
                  <input
                    id="loginEmailInput"
                    name="platinum_login_email"
                    type="email"
                    required
                    value=""
                    autocomplete="off"
                    placeholder="Nhập email của bạn"
                    class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label class="mb-1 block text-xs font-semibold text-zinc-300">Mật khẩu *</label>
                  <input
                    id="loginPasswordInput"
                    name="platinum_login_password"
                    type="password"
                    required
                    value=""
                    autocomplete="new-password"
                    placeholder="Nhập mật khẩu"
                    class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <button type="submit" class="btn-ember-glow w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 py-3 text-sm font-bold text-white hover:from-orange-400 hover:to-orange-600">
                  Đăng nhập ngay
                </button>

                <p class="text-center text-xs text-zinc-400">
                  Chưa có tài khoản?
                  <button type="button" onclick="openAuthModal('register')" class="font-bold text-orange-400 hover:underline">
                    Tạo tài khoản khách hàng tại đây
                  </button>
                </p>
              </form>
            `
              : `
              <form onsubmit="handleRegisterSubmit(event)" autocomplete="off" class="space-y-4">
                <p class="text-xs text-zinc-400 leading-relaxed">
                  Tạo tài khoản khách hàng <strong>Platinum Supplements</strong> để lưu thông tin giao hàng, nhận ưu đãi và theo dõi đơn đặt hàng nhanh chóng.
                </p>

                <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Họ và tên *</label>
                    <input
                      id="regFullName"
                      type="text"
                      required
                      value=""
                      placeholder="Nhập họ và tên của bạn"
                      class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Số điện thoại *</label>
                    <input
                      id="regPhone"
                      type="tel"
                      required
                      value=""
                      placeholder="Nhập số điện thoại (VD: 0904...)"
                      class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Email *</label>
                    <input
                      id="regEmail"
                      type="email"
                      required
                      value=""
                      autocomplete="off"
                      placeholder="Nhập địa chỉ email"
                      class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Thành phố / Khu vực (Tùy chọn)</label>
                    <select
                      id="regRegion"
                      class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                    >
                      ${VIETNAM_REGIONS.map(
                        (r) => `<option value="${escapeAttr(r)}" ${r === 'Hải Phòng' ? 'selected' : ''}>${escapeHtml(r)}</option>`
                      ).join('')}
                    </select>
                  </div>

                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Mật khẩu *</label>
                    <input
                      id="regPassword"
                      type="password"
                      required
                      minlength="6"
                      value=""
                      autocomplete="new-password"
                      placeholder="Tối thiểu 6 ký tự"
                      class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Xác nhận mật khẩu *</label>
                    <input
                      id="regConfirmPassword"
                      type="password"
                      required
                      minlength="6"
                      value=""
                      autocomplete="new-password"
                      placeholder="Nhập lại mật khẩu"
                      class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <button type="submit" class="btn-ember-glow w-full rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 py-3 text-sm font-bold text-white hover:from-orange-400 hover:to-orange-600">
                  Tạo tài khoản khách hàng
                </button>

                <p class="text-center text-xs text-zinc-400">
                  Đã có tài khoản?
                  <button type="button" onclick="openAuthModal('login')" class="font-bold text-orange-400 hover:underline">
                    Đăng nhập ngay
                  </button>
                </p>
              </form>
            `
          }
        </div>
      `;
      openModalBackdrop();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    async function handleRegisterSubmit(event) {
      event.preventDefault();
      const password = document.getElementById('regPassword').value;
      if (password !== document.getElementById('regConfirmPassword').value) {showToastMsg('Mật khẩu xác nhận không khớp.','error');return;}
      try {
        const result = await serverRequest('/api/auth/register', {method:'POST',body:JSON.stringify({
          name:document.getElementById('regFullName').value.trim(), phone:document.getElementById('regPhone').value.trim(),
          email:document.getElementById('regEmail').value.trim(), region:document.getElementById('regRegion').value,password
        })});
        currentUser=result.user;closeModal();await pullSharedCloudState(false);showToastMsg('Đăng ký thành công!','success');
      } catch (error) {showToastMsg(error.message,'error');}
    }

    async function handleLoginSubmit(event) {
      event.preventDefault();
      const email = document.getElementById('loginEmailInput').value.trim();
      const password = document.getElementById('loginPasswordInput').value;
      try {
        const result = await serverRequest('/api/auth/login', {method:'POST', body:JSON.stringify({email,password})});
        currentUser = result.user; closeModal(); await pullSharedCloudState(false);
        showToastMsg('Đăng nhập thành công!', 'success');
      } catch (error) { showToastMsg(error.message,'error'); }
    }

    function openAdminOrLogin() {
      if (!currentUser) {
        openLoginModal();
        return;
      }
      const canAccessAdmin =
        currentUser.role === 'owner' ||
        currentUser.role === 'admin' ||
        currentUser.role === 'staff';

      if (!canAccessAdmin) {
        showToastMsg('Tài khoản khách hàng không có quyền truy cập khu vực Quản trị.', 'error');
        return;
      }
      location.assign('/admin');
    }

    // =========================================================================
    // 6. BẢNG QUẢN TRỊ (6 TAB CHÍNH + HỘP THƯ + ĐỒNG BỘ CLOUD CHUNG)
    // =========================================================================
    function openAdminDashboard(tab = 'products') {
      location.assign('/admin');
      return;
      if (!currentUser) {
        openLoginModal();
        return;
      }
      const canAccessAdmin =
        currentUser.role === 'owner' ||
        currentUser.role === 'admin' ||
        currentUser.role === 'staff';
      if (!canAccessAdmin) {
        showToastMsg('Bạn không có quyền truy cập bảng Quản trị.', 'error');
        return;
      }

      activeAdminTab = tab;
      document.getElementById('modalTitle').textContent = `Bảng Quản trị — Platinum Supplements (${currentUser.name})`;

      const isOwner = currentUser.role === 'owner';
      const isAdminOrOwner = currentUser.role === 'owner' || currentUser.role === 'admin';
      const activeChannel = getCloudChannelId();

      const tabs = [
        { id: 'products', label: '1. Sản phẩm', icon: 'package' },
        { id: 'members', label: '2. Thành viên', icon: 'users' },
        { id: 'payment', label: '3. Thanh toán', icon: 'credit-card' },
        { id: 'addresses', label: '4. Địa chỉ', icon: 'map-pin' },
        { id: 'promos', label: '5. Khuyến mãi', icon: 'tag' },
        { id: 'orders', label: '6. Doanh Thu / Đơn Hàng', icon: 'bar-chart-3' },
        { id: 'code', label: '7. Mã Nguồn Chính Thức', icon: 'code-2' },
        { id: 'messages', label: 'Hộp thư / Hỗ trợ', icon: 'mail' }
      ];

      document.getElementById('modalBody').innerHTML = `
        <div class="space-y-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 mb-3 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-emerald-200">
              <span class="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span><strong>Cloud Dùng Chung (Kênh: <code class="text-orange-300">${escapeHtml(activeChannel)}</code>):</strong> Mọi thay đổi từ 1–6 tự động đẩy lên Cloud để người khác xem được như bạn.</span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="commitChangesPermanentlyToCode()" class="inline-flex items-center gap-1 rounded-xl border border-orange-500/50 bg-orange-500/20 px-3 py-1.5 text-[11px] font-bold text-orange-200 hover:bg-orange-500 hover:text-white">
                <i data-lucide="cloud-upload" class="h-3.5 w-3.5"></i>
                <span>Xuất bản lên Cloud &amp; Mã nguồn</span>
              </button>
              <button type="button" onclick="copyUpdatedOfficialHtml()" class="inline-flex items-center gap-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-zinc-200 hover:border-orange-500 hover:text-white">
                <i data-lucide="copy" class="h-3.5 w-3.5 text-orange-400"></i>
                <span>Sao chép mã nguồn</span>
              </button>
              <button type="button" onclick="downloadUpdatedOfficialHtml()" class="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500">
                <i data-lucide="download" class="h-3.5 w-3.5"></i>
                <span>Tải file HTML (Đã ghi 1–6)</span>
              </button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-2 text-[11px] text-zinc-300">
            <span>Mã kênh Cloud chung:</span>
            <input id="cloudChannelInput" type="text" value="${escapeAttr(activeChannel)}" class="rounded-lg border border-zinc-700 bg-[#111114] px-2.5 py-1 font-mono text-[11px] text-white focus:border-orange-500 focus:outline-none" />
            <button type="button" onclick="setCloudChannelId(document.getElementById('cloudChannelInput').value)" class="rounded-lg bg-zinc-800 px-2.5 py-1 font-bold text-orange-300 hover:bg-zinc-700">Áp dụng &amp; Tải từ Cloud</button>
          </div>
        </div>

        ${isOwner ? `<button type="button" onclick="openPasswordChangeModal()" class="mb-3 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500/20">Đổi mật khẩu</button>` : ''}
        <div class="flex flex-wrap gap-2 border-b border-zinc-800 pb-4">
          ${tabs
            .map((t) => {
              const active = activeAdminTab === t.id;
              return `
                <button
                  onclick="openAdminDashboard('${t.id}')"
                  class="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-orange-500 text-white shadow'
                      : 'border border-zinc-800 bg-[#18181b] text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }"
                >
                  <i data-lucide="${t.icon}" class="h-3.5 w-3.5"></i>
                  <span>${t.label}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        <div id="adminTabContent" class="mt-5"></div>
      `;

      openModalBackdrop();
      renderAdminTabContent(isOwner, isAdminOrOwner);
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function renderAdminTabContent(isOwner, isAdminOrOwner) {
      const container = document.getElementById('adminTabContent');
      if (!container) return;

      if (activeAdminTab === 'products') {
        if (!isAdminOrOwner) {
          container.innerHTML = `<div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Tài khoản Thành viên thường chỉ có quyền xem và trả lời tin nhắn/email khách hàng. Liên hệ Owner hoặc Quản trị viên để chỉnh sửa sản phẩm.</div>`;
          return;
        }
        container.innerHTML = `
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-xs text-zinc-400">Quản lý sản phẩm, nhiều hình ảnh, hương vị, kích cỡ, giá bán &amp; giá nhập vào (chỉ Admin thấy).</p>
              <div class="flex flex-wrap items-center gap-2">
                <button onclick="resetToStandardProducts()" class="rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2 text-xs font-bold text-zinc-200 hover:border-zinc-500 hover:text-white">
                  Khôi phục danh mục chuẩn
                </button>
                <button onclick="openProductEditorModal(null)" class="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600">
                  + Thêm sản phẩm mới
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              ${appState.products
                .map((p) => {
                  const minPrice = getMinSellingPrice(p);
                  const minCost =
                    p.variants && p.variants.length > 0
                      ? Math.min(...p.variants.map((v) => Number(v.costPrice || 0)))
                      : 0;
                  const flavorCount = getProductFlavors(p).length;
                  return `
                    <div class="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
                      <div class="flex items-center gap-3 min-w-0">
                        <img src="${escapeAttr(p.image)}" onerror="this.src='https://placehold.co/80x80/18181b/f97316?text=PS'" class="h-14 w-14 shrink-0 rounded-xl object-cover" />
                        <div class="min-w-0">
                          <p class="truncate text-sm font-bold text-white">${escapeHtml(p.name)}</p>
                          <p class="text-[11px] text-zinc-400">${escapeHtml(p.category)} • ${(p.variants || []).length} kích cỡ • ${flavorCount} hương vị</p>
                          <p class="text-xs font-bold text-orange-400">Bán từ ${formatVND(minPrice)} <span class="text-[11px] font-medium text-emerald-400">(Nhập: ${formatVND(minCost)})</span></p>
                        </div>
                      </div>
                      <div class="flex shrink-0 items-center gap-1.5">
                        <button onclick="openProductEditorModal('${p.id}')" class="rounded-lg border border-orange-500/40 bg-orange-500/10 px-2.5 py-1.5 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-white">
                          Chỉnh Sửa Sản Phẩm
                        </button>
                        <button onclick="deleteProduct('${p.id}')" class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-600 hover:text-white">
                          Xóa
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      } else if (activeAdminTab === 'members') {
        if (!isAdminOrOwner) {
          container.innerHTML = `<div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Chỉ Chủ sở hữu và Quản trị viên mới có quyền quản lý thành viên.</div>`;
          return;
        }
        container.innerHTML = `
          <div class="space-y-5">
            <form onsubmit="addNewMember(event)" class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-3">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-orange-400">Thêm thành viên / nhân sự mới</h4>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Tên thành viên *</label>
                  <input id="newMemberName" type="text" required placeholder="VD: Minh Đức" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Email *</label>
                  <input id="newMemberEmail" type="email" required placeholder="member@platinumsupplements.asia" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Số điện thoại *</label>
                  <input id="newMemberPhone" type="tel" required placeholder="+84090..." class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Phân quyền</label>
                  <select id="newMemberRole" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none">
                    <option value="Thành viên thường" selected>Thành viên thường (Được cấp quyền Quản trị hỗ trợ)</option>
                    <option value="Quản trị viên">Quản trị viên (Sửa mọi thứ trừ thanh toán)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Thành phố / Khu vực (Tùy chọn)</label>
                  <select id="newMemberRegion" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none">
                    <option value="">-- Không chọn --</option>
                    ${VIETNAM_REGIONS.map((r) => `<option value="${escapeAttr(r)}" ${r === 'Hải Phòng' ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Điểm Xếp hạng (Ranking)</label>
                  <input id="newMemberPoints" type="number" min="0" max="1200" value="500" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
              </div>
              <button type="submit" class="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600">+ Thêm thành viên</button>
            </form>

            <div class="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#18181b]">
              <table class="w-full text-left text-xs">
                <thead class="border-b border-zinc-800 bg-[#141418] text-zinc-400">
                  <tr>
                    <th class="p-3">Thành viên &amp; Liên hệ</th>
                    <th class="p-3">Vai trò</th>
                    <th class="p-3">Khu vực</th>
                    <th class="p-3">Xếp hạng</th>
                    <th class="p-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-800/80">
                  ${appState.members
                    .map((m) => {
                      const rank = getMemberRank(m.points || 0);
                      const isTargetOwner = isOwnerEmail(m.email);
                      return `
                        <tr>
                          <td class="p-3">
                            <div class="font-bold text-white">${escapeHtml(m.name)}</div>
                            <div class="text-[11px] text-zinc-400">${escapeHtml(m.email)}</div>
                            <div class="text-[11px] text-emerald-400">${escapeHtml(m.phone || OWNER_CONFIG.phone)}</div>
                          </td>
                          <td class="p-3 text-orange-300 font-semibold">${escapeHtml(m.role)}</td>
                          <td class="p-3 text-zinc-300">${escapeHtml(m.region || '—')}</td>
                          <td class="p-3">
                            <span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${rank.badgeColor}">
                              ${rank.name} (${m.points || 0})
                            </span>
                          </td>
                          <td class="p-3 text-right whitespace-nowrap space-x-1.5">
                            <button onclick="openEditMemberModal('${m.id}')" class="rounded-lg border border-orange-500/40 bg-orange-500/10 px-2.5 py-1 text-[11px] font-bold text-orange-300 hover:bg-orange-500 hover:text-white">
                              Sửa
                            </button>
                            ${
                              !isTargetOwner
                                ? `<button onclick="deleteMember('${m.id}')" class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-600 hover:text-white">Xóa</button>`
                                : ''
                            }
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (activeAdminTab === 'payment') {
        if (!isOwner) {
          container.innerHTML = `
            <div class="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-1.5">
              <p class="font-bold text-amber-300">Quyền chỉnh sửa Thông tin Thanh toán chỉ dành cho Chủ sở hữu (Owner)</p>
              <p>Ngân hàng hiện tại: <strong>${escapeHtml(appState.paymentSettings.bankName)}</strong> • STK: <strong>${escapeHtml(appState.paymentSettings.accountNumber)}</strong> • Chủ TK: <strong>${escapeHtml(appState.paymentSettings.accountHolder)}</strong></p>
              <p>PayPal: <strong>${escapeHtml(appState.paymentSettings.paypalId)}</strong> (${escapeHtml(appState.paymentSettings.paypalHandle)})</p>
            </div>
          `;
          return;
        }
        const ps = appState.paymentSettings;
        container.innerHTML = `
          <form onsubmit="savePaymentSettings(event)" class="space-y-4">
            <div class="rounded-2xl border border-orange-500/30 bg-orange-500/10 px-4 py-2.5 text-xs text-orange-200">
              <strong>Chế độ Chủ sở hữu (Admin):</strong> Chỉnh sửa QR code, Số tài khoản, Ngân hàng, Chủ tài khoản và PayPal.
            </div>
            <div class="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div class="md:col-span-4 rounded-2xl border border-zinc-800 bg-[#18181b] p-4 flex flex-col items-center justify-between gap-3">
                <img id="adminQrPreview" src="${escapeAttr(ps.qrImage)}" onerror="this.src='${generateDefaultQrSvg()}'" alt="QR Ngân hàng" class="h-40 w-40 rounded-xl border border-zinc-700 bg-white p-1.5 object-contain" />
                <div class="w-full space-y-2">
                  <label class="block text-[11px] font-semibold text-zinc-300">Tải ảnh QR code mới:</label>
                  <input type="file" accept="image/*" onchange="previewUploadedQr(event)" class="block w-full text-[11px] text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-orange-500 file:px-2.5 file:py-1 file:text-[11px] file:font-bold file:text-white" />
                  <button type="button" onclick="regenerateAutoQrPreview()" class="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-1.5 text-[11px] font-semibold text-zinc-300 hover:border-orange-500 hover:text-white">
                    Tạo lại QR tự động theo STK
                  </button>
                </div>
              </div>

              <div class="md:col-span-8 rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-3">
                <div>
                  <label class="mb-1 block text-xs font-semibold text-zinc-300">Ngân hàng (Bank)</label>
                  <input id="payBankName" type="text" required value="${escapeAttr(ps.bankName)}" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Số tài khoản (STK)</label>
                    <input id="payAccountNumber" type="text" required value="${escapeAttr(ps.accountNumber)}" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm font-mono text-white focus:border-orange-500 focus:outline-none" />
                  </div>
                  <div>
                    <label class="mb-1 block text-xs font-semibold text-zinc-300">Chủ tài khoản / Tên</label>
                    <input id="payAccountHolder" type="text" required value="${escapeAttr(ps.accountHolder)}" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm uppercase text-white focus:border-orange-500 focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-zinc-300">PayPal ID / Email nhận thanh toán</label>
                  <input id="payPaypalId" type="text" required value="${escapeAttr(ps.paypalId)}" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
                </div>
              </div>
            </div>

            <div class="flex justify-end">
              <button type="submit" class="btn-ember-glow rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600">
                Lưu thông tin thanh toán
              </button>
            </div>
          </form>
        `;
      } else if (activeAdminTab === 'addresses') {
        if (!isAdminOrOwner) {
          container.innerHTML = `<div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Chỉ Chủ sở hữu và Quản trị viên mới có quyền quản lý danh sách địa chỉ.</div>`;
          return;
        }
        container.innerHTML = `
          <div class="space-y-4">
            <form onsubmit="addNewAddress(event)" class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input id="newAddrLabel" type="text" required placeholder="Tên chi nhánh / Kho (VD: Kho 4h)" class="rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
              <input id="newAddrText" type="text" required placeholder="Địa chỉ chi tiết..." class="sm:col-span-2 rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
              <input id="newAddrPhone" type="tel" required placeholder="Số điện thoại (VD: Liên hệ qua biểu mẫu)" class="rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
              <button type="submit" class="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600">+ Thêm địa chỉ</button>
            </form>

            <div class="space-y-2.5">
              ${appState.addresses
                .map(
                  (a, idx) => `
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
                    <div>
                      <p class="text-xs font-bold text-orange-400">${escapeHtml(a.label)}</p>
                      <p class="text-sm font-semibold text-white">${escapeHtml(a.address)}</p>
                      <p class="mt-0.5 text-xs text-emerald-400 font-semibold">SĐT: ${escapeHtml(a.phone || OWNER_CONFIG.phone)}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <button onclick="openEditAddressModal('${a.id}')" class="rounded-lg border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-white">Sửa</button>
                      ${
                        idx > 0
                          ? `<button onclick="deleteAddress('${a.id}')" class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-600 hover:text-white">Xóa</button>`
                          : `<span class="text-[11px] text-zinc-500">Mặc định</span>`
                      }
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      } else if (activeAdminTab === 'promos') {
        if (!isAdminOrOwner) {
          container.innerHTML = `<div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Chỉ Chủ sở hữu và Quản trị viên mới có quyền quản lý mã khuyến mãi.</div>`;
          return;
        }
        const shopPromos = appState.promos.filter((p) => (p.promoType || 'shop') === 'shop');
        const sellerPromos = appState.promos.filter((p) => (p.promoType || 'shop') === 'seller');

        container.innerHTML = `
          <div class="space-y-5">
            <form onsubmit="addNewPromo(event)" class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-4">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-orange-400">Tạo mã giảm giá (Shop Coupon &amp; Member / Seller Coupon)</h4>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Loại Coupon</label>
                  <select id="promoTypeInput" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs font-semibold text-white focus:border-orange-500 focus:outline-none">
                    <option value="shop" selected>Shop Coupon (Công khai trên trang)</option>
                    <option value="seller">Member / Seller Coupon (Ẩn - Đối soát doanh số)</option>
                  </select>
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Mã giảm giá *</label>
                  <input id="promoCodeInput" type="text" required placeholder="VD: VIP20 hoặc HIEU10" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs uppercase text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">% Giảm giá</label>
                  <input id="promoPercentInput" type="number" min="0" max="90" value="10" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Giá trị giảm giá (VNĐ)</label>
                  <input id="promoAmountInput" type="number" min="0" step="1000" value="0" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
                <div>
                  <label class="mb-1 block text-[11px] text-zinc-400">Tên người sở hữu / Seller *</label>
                  <input id="promoOwnerInput" type="text" required placeholder="VD: Tân, Hiếu" class="w-full rounded-xl border border-zinc-700 bg-[#111114] px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none" />
                </div>
              </div>

              <div class="rounded-xl border border-zinc-800 bg-[#111114] p-3.5">
                <p class="text-xs font-bold text-orange-400 mb-2">Áp dụng cho sản phẩm (Tick chọn):</p>
                <div class="flex flex-wrap gap-4">
                  ${appState.products
                    .map(
                      (p) => `
                      <label class="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                        <input type="checkbox" name="promoProductTick" value="${p.id}" checked class="h-4 w-4 rounded border-zinc-600 accent-orange-500" />
                        <span>${escapeHtml(p.name)}</span>
                      </label>
                    `
                    )
                    .join('')}
                </div>
              </div>

              <button type="submit" class="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600">Lưu mã khuyến mãi</button>
            </form>

            <!-- DANH SÁCH 1: SHOP COUPON -->
            <div class="space-y-2.5">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-emerald-400">A. Shop Coupon (Hiển thị công khai trên website)</h4>
              ${
                shopPromos.length === 0
                  ? `<p class="text-xs text-zinc-500">Chưa có Shop Coupon nào.</p>`
                  : shopPromos.map((promo) => renderPromoAdminCard(promo)).join('')
              }
            </div>

            <!-- DANH SÁCH 2: MEMBER / SELLER COUPON (ẨN) -->
            <div class="space-y-2.5">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-amber-400">B. Member / Seller Coupon (Ẩn trên trang — Thống kê doanh số bán hàng)</h4>
              ${
                sellerPromos.length === 0
                  ? `<p class="text-xs text-zinc-500">Chưa có Member / Seller Coupon nào.</p>`
                  : sellerPromos.map((promo) => renderPromoAdminCard(promo)).join('')
              }
            </div>
          </div>
        `;
      } else if (activeAdminTab === 'orders') {
        if (!isAdminOrOwner) {
          container.innerHTML = `<div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Chỉ Chủ sở hữu và Quản trị viên mới có quyền xem báo cáo Doanh Thu / Đơn Hàng.</div>`;
          return;
        }
        const now = new Date();
        const curDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const curYear = `${now.getFullYear()}`;

        const validOrders = appState.orders.filter((o) => o.status !== 'Hoàn tiền');
        const totalDay = validOrders.filter((o) => o.date === curDay).reduce((s, o) => s + Number(o.total), 0);
        const totalMonth = validOrders.filter((o) => o.month === curMonth).reduce((s, o) => s + Number(o.total), 0);
        const totalYear = validOrders.filter((o) => o.year === curYear).reduce((s, o) => s + Number(o.total), 0);

        container.innerHTML = `
          <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3 flex-1">
                <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
                  <p class="text-[11px] text-zinc-400">Tổng doanh thu Ngày (${curDay})</p>
                  <p class="mt-1 text-base font-extrabold text-orange-400">${formatVND(totalDay)}</p>
                </div>
                <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
                  <p class="text-[11px] text-zinc-400">Tổng doanh thu Tháng (${curMonth})</p>
                  <p class="mt-1 text-base font-extrabold text-emerald-400">${formatVND(totalMonth)}</p>
                </div>
                <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
                  <p class="text-[11px] text-zinc-400">Tổng doanh thu Năm (${curYear})</p>
                  <p class="mt-1 text-base font-extrabold text-sky-400">${formatVND(totalYear)}</p>
                </div>
              </div>
              <button onclick="exportOrdersToExcelCsv()" class="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-500">
                <i data-lucide="file-spreadsheet" class="h-4 w-4"></i>
                <span>Xuất Excel (CSV)</span>
              </button>
            </div>

            <div class="overflow-x-auto rounded-2xl border border-zinc-800 bg-[#18181b]">
              <table class="w-full text-left text-xs">
                <thead class="border-b border-zinc-800 bg-[#141418] text-zinc-400">
                  <tr>
                    <th class="p-3">Mã đơn / Ngày</th>
                    <th class="p-3">Khách hàng &amp; Email</th>
                    <th class="p-3">Thanh toán &amp; Mã</th>
                    <th class="p-3">Tổng tiền</th>
                    <th class="p-3">Trạng thái đơn</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-800/80">
                  ${appState.orders
                    .map(
                      (o) => `
                      <tr>
                        <td class="p-3">
                          <div class="font-bold text-white">${escapeHtml(o.id)}</div>
                          <div class="text-[11px] text-zinc-400">${escapeHtml(o.date)}</div>
                        </td>
                        <td class="p-3">
                          <div class="font-semibold text-white">${escapeHtml(o.buyerName)}</div>
                          <div class="text-[11px] text-zinc-400">${escapeHtml(o.buyerEmail)}</div>
                        </td>
                        <td class="p-3 text-zinc-300">
                          <div>${escapeHtml(o.paymentMethod)}</div>
                          ${o.promoCode ? `<div class="text-[11px] text-emerald-400 font-semibold">Mã: ${escapeHtml(o.promoCode)}</div>` : ''}
                        </td>
                        <td class="p-3 font-bold text-orange-400">${formatVND(o.total)}</td>
                        <td class="p-3">
                          <select onchange="updateOrderStatus('${o.id}', this.value)" class="rounded-lg border border-zinc-700 bg-[#111114] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-orange-500 focus:outline-none">
                            <option value="Hoàn thành" ${o.status === 'Hoàn thành' ? 'selected' : ''}>Hoàn thành (Finish)</option>
                            <option value="Đã giao / Đang giao" ${o.status === 'Đã giao / Đang giao' ? 'selected' : ''}>Đã giao / Đang giao (Shipped)</option>
                            <option value="Trả hàng" ${o.status === 'Trả hàng' ? 'selected' : ''}>Trả hàng (Return)</option>
                            <option value="Hoàn tiền" ${o.status === 'Hoàn tiền' ? 'selected' : ''}>Hoàn tiền (Refund)</option>
                          </select>
                        </td>
                      </tr>
                    `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (activeAdminTab === 'messages') {
        container.innerHTML = `
          <div class="space-y-3">
            <h4 class="text-sm font-bold text-white">Tin nhắn &amp; Email khách hàng (Phản hồi bởi đội ngũ Platinum)</h4>
            ${appState.messages
              .map(
                (msg) => `
                <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-2.5">
                  <div class="flex justify-between text-xs">
                    <span class="font-bold text-orange-400">${escapeHtml(msg.senderName)} (${escapeHtml(msg.senderContact)})</span>
                    <span class="text-zinc-500">${escapeHtml(msg.time)}</span>
                  </div>
                  <p class="text-xs sm:text-sm text-white">${escapeHtml(msg.content)}</p>
                  ${
                    msg.reply
                      ? `<div class="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-200"><strong>Đã phản hồi:</strong> ${escapeHtml(msg.reply)}</div>`
                      : `
                        <form onsubmit="replyMessage(event, '${msg.id}')" class="flex gap-2 pt-1">
                          <input type="text" required placeholder="Nhập nội dung trả lời..." class="flex-1 rounded-xl border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none" />
                          <button type="submit" class="rounded-xl bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange-600">Gửi trả lời</button>
                        </form>
                      `
                  }
                </div>
              `
              )
              .join('')}
          </div>
        `;
      } else if (activeAdminTab === 'code') {
        if (!isAdminOrOwner) {
          container.innerHTML = `<div class="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">Chỉ Chủ sở hữu và Quản trị viên mới có quyền quản lý mã nguồn chính thức.</div>`;
          return;
        }
        writeOfficialStateIntoCode(appState);
        const embeddedRaw = (document.getElementById('PLATINUM_OFFICIAL_EMBEDDED_STATE')?.textContent || '').trim();
        container.innerHTML = `
          <div class="space-y-4">
            <div class="rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 class="text-sm font-extrabold text-orange-300">Quản lý &amp; Xuất bản Mã Nguồn Chính Thức (Official Code)</h4>
                  <p class="text-xs text-zinc-300 mt-0.5">Mọi chỉnh sửa của Admin ở các mục 1–6 đều được biên dịch trực tiếp thành khối JSON chính thức bên trong file HTML để quản lý phiên bản và triển khai.</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button type="button" onclick="commitChangesPermanentlyToCode()" class="rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-600">
                    Ghi &amp; Đồng bộ ngay
                  </button>
                  <button type="button" onclick="copyUpdatedOfficialHtml()" class="rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:border-orange-500 hover:text-white">
                    Sao chép toàn bộ HTML
                  </button>
                  <button type="button" onclick="downloadUpdatedOfficialHtml()" class="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500">
                    Tải file HTML chính thức
                  </button>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div class="lg:col-span-5 rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-2.5">
                <h5 class="text-xs font-extrabold uppercase tracking-wider text-emerald-400">Nhật ký thay đổi cấu hình Admin (Audit Log)</h5>
                <div class="max-h-72 overflow-y-auto space-y-2 pr-1">
                  ${
                    adminCodeAuditLog.length === 0
                      ? `<p class="text-xs text-zinc-500">Chưa có thao tác chỉnh sửa mới trong phiên này. Khi bạn thêm/sửa/xóa ở mục 1–6, lịch sử ghi mã nguồn sẽ hiện tại đây.</p>`
                      : adminCodeAuditLog
                          .map(
                            (log) => `
                            <div class="rounded-xl border border-zinc-800 bg-[#111114] p-2.5 text-xs">
                              <div class="flex items-center justify-between text-[11px]">
                                <span class="font-bold text-orange-400">${escapeHtml(log.section)} • ${escapeHtml(log.action)}</span>
                                <span class="text-zinc-500">${escapeHtml(log.time)}</span>
                              </div>
                              <p class="mt-1 text-zinc-200">${escapeHtml(log.detail)}</p>
                              <p class="mt-0.5 text-[10px] text-zinc-500">Bởi: ${escapeHtml(log.actor)}</p>
                            </div>
                          `
                          )
                          .join('')
                  }
                </div>
              </div>

              <div class="lg:col-span-7 rounded-2xl border border-zinc-800 bg-[#18181b] p-4 space-y-2">
                <div class="flex items-center justify-between">
                  <h5 class="text-xs font-extrabold uppercase tracking-wider text-sky-400">Khối Mã Nguồn Chính Thức (#PLATINUM_OFFICIAL_EMBEDDED_STATE)</h5>
                  <span class="text-[11px] text-zinc-400">Phiên bản: v${Number(appState.permanentCodeVersion || 1)}</span>
                </div>
                <textarea readonly rows="12" class="w-full rounded-xl border border-zinc-800 bg-[#09090b] p-3 font-mono text-[11px] text-emerald-300 focus:outline-none">${escapeHtml(embeddedRaw)}</textarea>
              </div>
            </div>
          </div>
        `;
      }
    }

    function renderPromoAdminCard(promo) {
      const benefit =
        promo.discountPercent > 0
          ? `Giảm ${promo.discountPercent}%`
          : `Giảm ${formatVND(promo.discountAmount)}`;
      const matchingOrders = appState.orders.filter(
        (o) => (o.promoCode || '').toUpperCase() === promo.code.toUpperCase() && o.status !== 'Hoàn tiền'
      );
      const tallyRevenue = matchingOrders.reduce((s, o) => s + Number(o.total || 0), 0);

      return `
        <div class="grid grid-cols-1 gap-3 md:grid-cols-2 rounded-2xl border border-zinc-800 bg-[#18181b] p-4">
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded bg-orange-500/20 px-2.5 py-0.5 font-mono text-xs font-extrabold text-orange-300">${escapeHtml(promo.code)}</span>
              <span class="text-xs font-bold text-emerald-400">${benefit}</span>
              <span class="rounded px-2 py-0.5 text-[10px] font-bold ${(promo.promoType || 'shop') === 'seller' ? 'bg-amber-500/15 text-amber-300' : 'bg-sky-500/15 text-sky-300'}">
                ${(promo.promoType || 'shop') === 'seller' ? 'Member / Seller (Ẩn)' : 'Shop Coupon'}
              </span>
            </div>
            <p class="text-xs text-white"><strong>Phụ trách / Seller:</strong> ${escapeHtml(promo.ownerName || 'Platinum')}</p>
            <p class="text-xs text-zinc-300"><strong>Đối soát doanh số:</strong> ${matchingOrders.length} đơn • <span class="font-bold text-emerald-400">${formatVND(tallyRevenue)}</span></p>
            <div class="pt-1 flex items-center gap-2">
              <button onclick="togglePromoActive('${promo.id}')" class="rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold ${promo.active ? 'text-emerald-400' : 'text-zinc-500'}">
                ${promo.active ? 'Đang kích hoạt' : 'Tạm tắt'}
              </button>
              <button onclick="deletePromo('${promo.id}')" class="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-600 hover:text-white">
                Xóa
              </button>
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-zinc-300 mb-1.5">Áp dụng cho:</p>
            <div class="space-y-1">
              ${appState.products
                .map((prod) => {
                  const checked = (promo.applicableProductIds || []).includes(prod.id);
                  return `
                    <label class="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                      <input type="checkbox" ${checked ? 'checked' : ''} onchange="togglePromoProduct('${promo.id}', '${prod.id}')" class="h-3.5 w-3.5 rounded accent-orange-500" />
                      <span>${escapeHtml(prod.name)}</span>
                    </label>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 7. CHỈNH SỬA SẢN PHẨM (ĐA HÌNH ẢNH, HƯƠNG VỊ, KÍCH CỠ, GIÁ NHẬP VÀO)
    // =========================================================================
    function openProductEditorModal(productId = null) {
      location.assign('/admin');
      return;
      const existing = productId ? appState.products.find((p) => p.id === productId) : null;
      const prod = existing || {
        id: 'prod-' + Date.now(),
        name: '',
        brand: 'PLATINUM',
        category: 'Whey Protein',
        rating: 4.9,
        badge: '',
        image: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&w=800&q=80',
        images: ['https://images.unsplash.com/photo-1593095948071-474c5cc2989d?auto=format&fit=crop&w=800&q=80'],
        flavors: [{ id: 'flv-' + Date.now(), name: 'Chocolate', image: '' }],
        description: 'Supplement chính hãng phân phối bởi Platinumsupplements.asia.',
        variants: [
          {
            id: 'v-' + Date.now(),
            size: '2 lbs (907g)',
            costPrice: 780000,
            sellingPrice: 950000,
            image: '',
            flavorPrices: {},
            flavorImages: {}
          }
        ]
      };

      window.__tempProductImages = getProductGallery(prod);
      if (window.__tempProductImages.length === 0 && prod.image) {
        window.__tempProductImages = [prod.image];
      }
      window.__tempFlavors = JSON.parse(JSON.stringify(getProductFlavors(prod)));
      window.__tempVariants = JSON.parse(JSON.stringify(prod.variants || []));

      document.getElementById('modalTitle').textContent = existing
        ? `Chỉnh Sửa Sản Phẩm — ${existing.name}`
        : 'Thêm sản phẩm mới — Platinum Supplements';

      document.getElementById('modalBody').innerHTML = `
        <form onsubmit="saveProductFromEditor(event, '${prod.id}', ${Boolean(existing)})" class="space-y-4">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Tên sản phẩm *</label>
              <input id="editProdName" type="text" required value="${escapeAttr(prod.name)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Danh mục</label>
              <select id="editProdCategory" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none">
                <option value="Whey Protein" ${prod.category === 'Whey Protein' ? 'selected' : ''}>Whey Protein</option>
                <option value="Tăng cân" ${prod.category === 'Tăng cân' ? 'selected' : ''}>Tăng cân</option>
                <option value="Creatine" ${prod.category === 'Creatine' ? 'selected' : ''}>Creatine</option>
                <option value="BCAA" ${prod.category === 'BCAA' ? 'selected' : ''}>BCAA</option>
                <option value="Pre-Workout" ${prod.category === 'Pre-Workout' ? 'selected' : ''}>Pre-Workout</option>
                <option value="Vitamin" ${prod.category === 'Vitamin' ? 'selected' : ''}>Vitamin</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Thương hiệu</label>
              <input id="editProdBrand" type="text" value="${escapeAttr(prod.brand || 'PLATINUM')}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Nhãn giảm giá (tùy chọn)</label>
              <input id="editProdBadge" type="text" value="${escapeAttr(prod.badge || '')}" placeholder="VD: -15%" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white focus:border-orange-500 focus:outline-none" />
            </div>
          </div>

          <!-- 1. THƯ VIỆN NHIỀU HÌNH ẢNH -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold text-orange-400">1. Thư viện hình ảnh sản phẩm (Tải nhiều ảnh hoặc dán URL)</span>
              <input type="file" accept="image/*" multiple onchange="handleMultiProductImagesUpload(event)" class="text-xs text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-orange-500 file:px-3 py-1 file:text-xs file:font-bold file:text-white" />
            </div>
            <div class="flex gap-2">
              <input id="newProdImageUrlInput" type="text" placeholder="Dán URL ảnh mới và bấm Thêm ảnh..." class="flex-1 rounded-xl border border-zinc-700 bg-[#111114] px-3 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none" />
              <button type="button" onclick="addProductImageUrlInEditor()" class="rounded-xl bg-zinc-800 px-3 py-1.5 text-xs font-bold text-orange-300 hover:bg-zinc-700">+ Thêm ảnh</button>
            </div>
            <div id="productImagesGalleryEditor" class="flex flex-wrap gap-2.5"></div>
          </div>

          <!-- 2. HƯƠNG VỊ & LIÊN KẾT ẢNH -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-orange-400">2. Hương vị sản phẩm &amp; Liên kết hình ảnh</span>
              <button type="button" onclick="addFlavorRowInEditor()" class="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-bold text-orange-300 hover:bg-zinc-700">+ Thêm hương vị</button>
            </div>
            <div id="flavorRowsContainer" class="space-y-2"></div>
          </div>

          <!-- 3. TRỌNG LƯỢNG / KÍCH CỠ, GIÁ BÁN, GIÁ NHẬP VÀO & LIÊN KẾT HƯƠNG VỊ -->
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5 space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-orange-400">3. Trọng lượng / Kích cỡ, Giá bán &amp; Giá nhập vào (Admin)</span>
              <button type="button" onclick="addVariantRowInEditor()" class="rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-bold text-orange-300 hover:bg-zinc-700">+ Thêm kích cỡ</button>
            </div>
            <div id="variantRowsContainer" class="space-y-2.5"></div>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-300">Hủy</button>
            <button type="submit" class="btn-ember-glow rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600">Lưu sản phẩm</button>
          </div>
        </form>
      `;

      openModalBackdrop();
      renderProductImagesGalleryEditor();
      renderFlavorRowsInEditor();
      renderVariantRowsInEditor();
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    function compressImageFileToDataUrl(file, maxDim = 640, quality = 0.72) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            try {
              let w = img.width;
              let h = img.height;
              if (w > maxDim || h > maxDim) {
                if (w > h) {
                  h = Math.round((h * maxDim) / w);
                  w = maxDim;
                } else {
                  w = Math.round((w * maxDim) / h);
                  h = maxDim;
                }
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL('image/jpeg', quality));
            } catch (_) {
              resolve(e.target.result);
            }
          };
          img.onerror = () => resolve(e.target.result);
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    function handleMultiProductImagesUpload(event) {
      const files = [...(event.target.files || [])];
      if (files.length === 0) return;
      files.forEach(async (file) => {
        const compressedUrl = await compressImageFileToDataUrl(file, 640, 0.72);
        window.__tempProductImages = window.__tempProductImages || [];
        window.__tempProductImages.push(compressedUrl);
        renderProductImagesGalleryEditor();
        renderFlavorRowsInEditor();
        renderVariantRowsInEditor();
      });
    }

    function addProductImageUrlInEditor() {
      const inp = document.getElementById('newProdImageUrlInput');
      const url = (inp?.value || '').trim();
      if (!url) return;
      window.__tempProductImages = window.__tempProductImages || [];
      window.__tempProductImages.push(url);
      inp.value = '';
      renderProductImagesGalleryEditor();
      renderFlavorRowsInEditor();
      renderVariantRowsInEditor();
    }

    function removeProductImageInEditor(idx) {
      window.__tempProductImages.splice(idx, 1);
      renderProductImagesGalleryEditor();
      renderFlavorRowsInEditor();
      renderVariantRowsInEditor();
    }

    function renderProductImagesGalleryEditor() {
      const box = document.getElementById('productImagesGalleryEditor');
      if (!box) return;
      const imgs = window.__tempProductImages || [];
      if (imgs.length === 0) {
        box.innerHTML = `<p class="text-[11px] text-zinc-500">Chưa có ảnh nào. Hãy tải ảnh lên hoặc dán URL.</p>`;
        return;
      }
      box.innerHTML = imgs
        .map(
          (url, i) => `
          <div class="relative group h-16 w-16 rounded-xl border ${i === 0 ? 'border-orange-500' : 'border-zinc-700'} overflow-hidden bg-zinc-900">
            <img src="${escapeAttr(url)}" class="h-full w-full object-cover" />
            <span class="absolute bottom-0 left-0 right-0 bg-black/70 text-center text-[9px] text-white">Ảnh #${i + 1}</span>
            <button type="button" onclick="removeProductImageInEditor(${i})" class="absolute top-0.5 right-0.5 rounded bg-rose-600 px-1 text-[10px] font-bold text-white">×</button>
          </div>
        `
        )
        .join('');
    }

    function renderFlavorRowsInEditor() {
      const box = document.getElementById('flavorRowsContainer');
      if (!box) return;
      const flavors = window.__tempFlavors || [];
      const imgs = window.__tempProductImages || [];

      box.innerHTML = flavors
        .map(
          (f, i) => `
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center rounded-xl border border-zinc-800 bg-[#111114] p-2.5">
            <input type="text" value="${escapeAttr(f.name)}" onchange="window.__tempFlavors[${i}].name = this.value; renderVariantRowsInEditor();" placeholder="Tên hương vị (VD: Chocolate)" class="sm:col-span-5 rounded-lg border border-zinc-700 bg-[#18181b] px-2.5 py-1.5 text-xs text-white" />
            <select onchange="window.__tempFlavors[${i}].image = this.value" class="sm:col-span-5 rounded-lg border border-zinc-700 bg-[#18181b] px-2.5 py-1.5 text-xs text-zinc-200">
              <option value="">-- Ảnh mặc định của sản phẩm --</option>
              ${imgs
                .map(
                  (url, imgIdx) =>
                    `<option value="${escapeAttr(url)}" ${f.image === url ? 'selected' : ''}>Liên kết Ảnh #${imgIdx + 1}</option>`
                )
                .join('')}
            </select>
            <div class="sm:col-span-2 text-right">
              ${
                flavors.length > 1
                  ? `<button type="button" onclick="window.__tempFlavors.splice(${i}, 1); renderFlavorRowsInEditor(); renderVariantRowsInEditor();" class="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-600 hover:text-white">Xóa</button>`
                  : ''
              }
            </div>
          </div>
        `
        )
        .join('');
    }

    function addFlavorRowInEditor() {
      window.__tempFlavors = window.__tempFlavors || [];
      window.__tempFlavors.push({
        id: 'flv-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        name: 'Vị mới',
        image: ''
      });
      renderFlavorRowsInEditor();
      renderVariantRowsInEditor();
    }

    function updateVariantFlavorOverride(vIdx, flvId, field, value) {
      const v = window.__tempVariants[vIdx];
      if (!v) return;
      if (field === 'price') {
        v.flavorPrices = v.flavorPrices || {};
        v.flavorPrices[flvId] = value ? Number(value) : 0;
      } else if (field === 'image') {
        v.flavorImages = v.flavorImages || {};
        v.flavorImages[flvId] = value;
      }
    }

    function renderVariantRowsInEditor() {
      const box = document.getElementById('variantRowsContainer');
      if (!box) return;
      const vars = window.__tempVariants || [];
      const flavors = window.__tempFlavors || [];
      const imgs = window.__tempProductImages || [];

      box.innerHTML = vars
        .map(
          (v, i) => `
          <div class="rounded-xl border border-zinc-800 bg-[#111114] p-3 space-y-2.5">
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-12 items-center">
              <div class="sm:col-span-3">
                <label class="text-[10px] text-zinc-400">Trọng lượng / Size</label>
                <input type="text" value="${escapeAttr(v.size)}" onchange="window.__tempVariants[${i}].size = this.value" placeholder="VD: 5 lbs" class="w-full rounded-lg border border-zinc-700 bg-[#18181b] px-2.5 py-1 text-xs text-white" />
              </div>
              <div class="sm:col-span-3">
                <label class="text-[10px] text-orange-400 font-semibold">Giá bán mặc định (đ)</label>
                <input type="number" value="${Number(v.sellingPrice || 0)}" onchange="window.__tempVariants[${i}].sellingPrice = Number(this.value)" class="w-full rounded-lg border border-zinc-700 bg-[#18181b] px-2.5 py-1 text-xs font-bold text-orange-400" />
              </div>
              <div class="sm:col-span-3">
                <label class="text-[10px] text-emerald-400 font-semibold">Giá nhập vào (Admin)</label>
                <input type="number" value="${Number(v.costPrice || 0)}" onchange="window.__tempVariants[${i}].costPrice = Number(this.value)" class="w-full rounded-lg border border-zinc-700 bg-[#18181b] px-2.5 py-1 text-xs font-bold text-emerald-400" />
              </div>
              <div class="sm:col-span-2">
                <label class="text-[10px] text-zinc-400">Ảnh theo size</label>
                <select onchange="window.__tempVariants[${i}].image = this.value" class="w-full rounded-lg border border-zinc-700 bg-[#18181b] px-2 py-1 text-xs text-zinc-200">
                  <option value="">Mặc định</option>
                  ${imgs
                    .map(
                      (url, imgIdx) =>
                        `<option value="${escapeAttr(url)}" ${v.image === url ? 'selected' : ''}>Ảnh #${imgIdx + 1}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="sm:col-span-1 text-right pt-3">
                ${
                  vars.length > 1
                    ? `<button type="button" onclick="window.__tempVariants.splice(${i}, 1); renderVariantRowsInEditor();" class="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-600 hover:text-white">Xóa</button>`
                    : ''
                }
              </div>
            </div>

            ${
              flavors.length > 0
                ? `<div class="border-t border-zinc-800/80 pt-2">
                    <p class="text-[10px] font-semibold text-zinc-400 mb-1.5">Tùy chỉnh giá &amp; ảnh riêng khi chọn từng hương vị cho size này (để trống = dùng giá/ảnh mặc định):</p>
                    <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      ${flavors
                        .map((f) => {
                          const curP = v.flavorPrices && v.flavorPrices[f.id] ? v.flavorPrices[f.id] : '';
                          const curImg = v.flavorImages && v.flavorImages[f.id] ? v.flavorImages[f.id] : '';
                          return `
                            <div class="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#18181b] p-1.5 text-[11px]">
                              <span class="truncate font-semibold text-zinc-300 min-w-[72px]">${escapeHtml(f.name)}:</span>
                              <input type="number" value="${curP}" placeholder="Giá riêng (đ)" onchange="updateVariantFlavorOverride(${i}, '${f.id}', 'price', this.value)" class="w-24 rounded border border-zinc-700 bg-[#111114] px-2 py-0.5 text-[11px] text-orange-300" />
                              <select onchange="updateVariantFlavorOverride(${i}, '${f.id}', 'image', this.value)" class="flex-1 rounded border border-zinc-700 bg-[#111114] px-1.5 py-0.5 text-[11px] text-zinc-300">
                                <option value="">Ảnh theo vị</option>
                                ${imgs
                                  .map(
                                    (url, imgIdx) =>
                                      `<option value="${escapeAttr(url)}" ${curImg === url ? 'selected' : ''}>Ảnh #${imgIdx + 1}</option>`
                                  )
                                  .join('')}
                              </select>
                            </div>
                          `;
                        })
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        `
        )
        .join('');
    }

    function addVariantRowInEditor() {
      window.__tempVariants = window.__tempVariants || [];
      window.__tempVariants.push({
        id: 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        size: 'Size mới',
        costPrice: 850000,
        sellingPrice: 1050000,
        image: '',
        flavorPrices: {},
        flavorImages: {}
      });
      renderVariantRowsInEditor();
    }

    function saveProductFromEditor(event, prodId, isExisting) {
      event.preventDefault();
      const name = document.getElementById('editProdName').value.trim();
      const category = document.getElementById('editProdCategory').value;
      const brand = document.getElementById('editProdBrand').value.trim() || 'PLATINUM';
      const badge = document.getElementById('editProdBadge').value.trim();
      const images = (window.__tempProductImages || []).filter(Boolean);
      const image = images[0] || 'https://placehold.co/600x450/18181b/f97316?text=Platinum+Supplement';
      const flavors = (window.__tempFlavors || []).filter((f) => f.name && f.name.trim());
      const variants = (window.__tempVariants || []).filter((v) => v.size && Number(v.sellingPrice) > 0);

      if (variants.length === 0) {
        showToastMsg('Vui lòng nhập ít nhất 1 kích cỡ và giá bán hợp lệ.', 'error');
        return;
      }

      const payload = {
        id: prodId,
        name,
        brand,
        category,
        rating: 4.9,
        badge,
        image,
        images,
        flavors: flavors.length > 0 ? flavors : [{ id: 'flv-default', name: 'Nguyên bản', image: '' }],
        description: 'Sản phẩm chính hãng Platinum Supplements.',
        variants
      };

      if (isExisting) {
        const idx = appState.products.findIndex((p) => p.id === prodId);
        if (idx >= 0) appState.products[idx] = payload;
      } else {
        appState.products.push(payload);
      }

      recordAdminCodeChange('1. Sản phẩm', isExisting ? 'Cập nhật' : 'Thêm mới', `${name} (${variants.length} kích cỡ, ${payload.flavors.length} hương vị)`);
      saveState(appState, true);
      renderAll();
      closeModal();
      showToastMsg(isExisting ? `Đã cập nhật sản phẩm "${name}" vào mã nguồn chính thức!` : `Đã thêm sản phẩm "${name}" vào mã nguồn chính thức!`, 'success');
    }

    function deleteProduct(prodId) {
      const target = appState.products.find((p) => p.id === prodId);
      appState.products = appState.products.filter((p) => p.id !== prodId);
      recordAdminCodeChange('1. Sản phẩm', 'Xóa', target ? target.name : prodId);
      saveState(appState, true);
      renderAll();
      if (currentUser) openAdminDashboard('products');
      showToastMsg('Đã xóa sản phẩm & ghi nhận vào mã nguồn chính thức.', 'info');
    }

    function resetToStandardProducts() {
      appState.products = getStandardProductsCatalog();
      selectedCategory = 'Tất cả';
      recordAdminCodeChange('1. Sản phẩm', 'Khôi phục chuẩn', 'Khôi phục 3 sản phẩm tiêu chuẩn Platinum Supplements');
      saveState(appState, true);
      renderAll();
      if (currentUser) openAdminDashboard('products');
      showToastMsg('Đã khôi phục danh mục sản phẩm chuẩn của Platinum Supplements!', 'success');
    }

    function openEditMemberModal(memberId) {
      const m = appState.members.find((item) => item.id === memberId);
      if (!m) return;
      const isTargetOwner = isOwnerEmail(m.email);

      document.getElementById('modalTitle').textContent = `Sửa Thành Viên — ${m.name}`;
      document.getElementById('modalBody').innerHTML = `
        <form onsubmit="saveEditedMember(event, '${m.id}')" class="space-y-4">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Tên thành viên</label>
              <input id="editMemName" type="text" required value="${escapeAttr(m.name)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Email thành viên *</label>
              <input id="editMemEmail" type="email" required ${isTargetOwner ? 'disabled' : ''} value="${escapeAttr(m.email)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
            </div>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Số điện thoại</label>
              <input id="editMemPhone" type="tel" required value="${escapeAttr(m.phone || OWNER_CONFIG.phone)}" placeholder="VD: Liên hệ qua biểu mẫu" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Vai trò &amp; Phân quyền</label>
              <select id="editMemRole" ${isTargetOwner ? 'disabled' : ''} class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white">
                ${isTargetOwner ? `<option value="Chủ sở hữu (Owner)" selected>Chủ sở hữu (Owner)</option>` : ''}
                <option value="Quản trị viên" ${m.role === 'Quản trị viên' ? 'selected' : ''}>Quản trị viên (Sửa mọi thứ trừ thanh toán)</option>
                <option value="Thành viên thường" ${m.role === 'Thành viên thường' ? 'selected' : ''}>Thành viên thường (Được cấp quyền Quản trị hỗ trợ)</option>
                <option value="Khách hàng" ${m.role === 'Khách hàng' ? 'selected' : ''}>Khách hàng (Không có quyền Quản trị)</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Thành phố / Khu vực (Tùy chọn)</label>
              <select id="editMemRegion" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white">
                <option value="">-- Không chọn --</option>
                ${VIETNAM_REGIONS.map((r) => `<option value="${escapeAttr(r)}" ${m.region === r ? 'selected' : ''}>${escapeHtml(r)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-semibold text-zinc-300">Điểm Xếp hạng (Ranking)</label>
              <input id="editMemPoints" type="number" min="0" max="1200" value="${Number(m.points || 0)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
            </div>
          </div>
          ${currentUser?.role === 'owner' && !isTargetOwner ? `<div><label class="mb-1 block text-xs font-semibold text-zinc-300">Mật khẩu mới (để trống để giữ nguyên)</label><input id="editMemPassword" type="password" minlength="8" autocomplete="new-password" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" /></div>` : ''}
          <div class="flex justify-end gap-2">
            <button type="button" onclick="openAdminDashboard('members')" class="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-300">Quay lại</button>
            <button type="submit" class="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600">Lưu thay đổi</button>
          </div>
        </form>
      `;
      openModalBackdrop();
    }

    function saveEditedMember(event, memberId) {
      event.preventDefault();
      const idx = appState.members.findIndex((m) => m.id === memberId);
      if (idx < 0) return;

      const emailInput = document.getElementById('editMemEmail');
      const nextEmail = emailInput ? emailInput.value.trim().toLowerCase() : appState.members[idx].email;

      appState.members[idx].name = document.getElementById('editMemName').value.trim();
      if (emailInput && !emailInput.disabled) {
        appState.members[idx].email = nextEmail;
      }
      appState.members[idx].phone = document.getElementById('editMemPhone').value.trim() || OWNER_CONFIG.phone;
      const roleSelect = document.getElementById('editMemRole');
      if (roleSelect && !roleSelect.disabled) {
        appState.members[idx].role = roleSelect.value;
      }
      appState.members[idx].region = document.getElementById('editMemRegion').value;
      appState.members[idx].points = Number(document.getElementById('editMemPoints').value || 0);
      const newPassword = document.getElementById('editMemPassword')?.value;
      if (newPassword) appState.members[idx].password = newPassword;

      recordAdminCodeChange('2. Thành viên', 'Cập nhật', `${appState.members[idx].name} (${appState.members[idx].email})`);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('members');
      showToastMsg('Đã cập nhật thông tin thành viên vào mã nguồn chính thức!', 'success');
    }

    function deleteMember(memberId) {
      const target = appState.members.find((m) => m.id === memberId);
      appState.members = appState.members.filter((m) => m.id !== memberId);
      recordAdminCodeChange('2. Thành viên', 'Xóa', target ? target.name : memberId);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('members');
      showToastMsg('Đã xóa thành viên.', 'info');
    }

    function addNewMember(event) {
      event.preventDefault();
      const name = document.getElementById('newMemberName').value.trim();
      const email = document.getElementById('newMemberEmail').value.trim().toLowerCase();
      const phone = document.getElementById('newMemberPhone').value.trim();
      const role = document.getElementById('newMemberRole').value;
      const region = document.getElementById('newMemberRegion').value;
      const points = Number(document.getElementById('newMemberPoints').value || 0);

      appState.members.push({
        id: 'mem-' + Date.now(),
        name,
        email,
        phone,
        role,
        region,
        points,
        specialty: role === 'Quản trị viên' ? 'Quản lý hệ thống & đơn hàng' : 'Chăm sóc khách hàng & phản hồi email'
      });
      recordAdminCodeChange('2. Thành viên', 'Thêm mới', `${name} (${role})`);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('members');
      showToastMsg(`Đã thêm thành viên ${name} vào mã nguồn chính thức!`, 'success');
    }

    function generateDefaultQrSvg(bank = 'VCB', stk = 'Liên hệ qua biểu mẫu', holder = 'Liên hệ qua biểu mẫu') {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">
        <rect width="220" height="220" rx="16" fill="#ffffff"/>
        <rect x="16" y="16" width="52" height="52" rx="6" fill="none" stroke="#111827" stroke-width="8"/>
        <rect x="30" y="30" width="24" height="24" rx="2" fill="#f97316"/>
        <rect x="152" y="16" width="52" height="52" rx="6" fill="none" stroke="#111827" stroke-width="8"/>
        <rect x="166" y="30" width="24" height="24" rx="2" fill="#111827"/>
        <rect x="16" y="152" width="52" height="52" rx="6" fill="none" stroke="#111827" stroke-width="8"/>
        <rect x="30" y="166" width="24" height="24" rx="2" fill="#111827"/>
        <g fill="#111827">
          <rect x="86" y="22" width="12" height="12"/><rect x="110" y="22" width="12" height="12"/>
          <rect x="86" y="46" width="24" height="12"/><rect x="122" y="46" width="12" height="24"/>
          <rect x="22" y="86" width="24" height="12"/><rect x="58" y="86" width="12" height="24"/>
          <rect x="86" y="86" width="48" height="48" rx="8" fill="#f97316"/>
          <rect x="148" y="86" width="18" height="12"/><rect x="178" y="86" width="22" height="24"/>
          <rect x="86" y="150" width="14" height="24"/><rect x="112" y="150" width="24" height="12"/>
          <rect x="150" y="150" width="24" height="24"/><rect x="184" y="164" width="16" height="36"/>
        </g>
        <text x="110" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">PLATINUM</text>
        <text x="110" y="212" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#374151">${escapeHtml(bank)} • ${escapeHtml(stk)}</text>
      </svg>`;
      return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
    }

    async function submitContactMessage(event) {
      event.preventDefault();
      try {
        await serverRequest('/api/messages',{method:'POST',body:JSON.stringify({
          senderName:document.getElementById('contactName').value.trim(),senderContact:document.getElementById('contactEmail').value.trim(),content:document.getElementById('contactContent').value.trim()
        })});
        closeModal();showToastMsg('Đã gửi liên hệ đến đội ngũ hỗ trợ!','success');
      }catch(error){showToastMsg(error.message,'error');}
    }

    function replyMessage(event, msgId) {
      event.preventDefault();
      const input = event.target.querySelector('input');
      const replyText = (input?.value || '').trim();
      if (!replyText) return;
      const msg = appState.messages.find((m) => m.id === msgId);
      if (msg) {
        msg.reply = `${replyText} — (${currentUser?.name || 'Platinum Support'})`;
        saveState(appState, true);
        openAdminDashboard('messages');
        showToastMsg('Đã gửi phản hồi tới khách hàng!', 'success');
      }
    }

    function showInfoModal(title, message) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = `
        <div class="space-y-4">
          <p class="text-sm leading-relaxed text-zinc-300">${escapeHtml(message)}</p>
          <div class="flex justify-end">
            <button onclick="closeModal()" class="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600">Đóng</button>
          </div>
        </div>
      `;
      openModalBackdrop();
    }

    function previewUploadedQr(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        appState.paymentSettings.qrImage = e.target.result;
        const img = document.getElementById('adminQrPreview');
        if (img) img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }

    function regenerateAutoQrPreview() {
      const bank = document.getElementById('payBankName')?.value || appState.paymentSettings.bankName;
      const stk = document.getElementById('payAccountNumber')?.value || appState.paymentSettings.accountNumber;
      const holder = document.getElementById('payAccountHolder')?.value || appState.paymentSettings.accountHolder;
      const qr = generateDefaultQrSvg(bank, stk, holder);
      appState.paymentSettings.qrImage = qr;
      const img = document.getElementById('adminQrPreview');
      if (img) img.src = qr;
    }

    function savePaymentSettings(event) {
      event.preventDefault();
      appState.paymentSettings.bankName = document.getElementById('payBankName').value.trim();
      appState.paymentSettings.accountNumber = document.getElementById('payAccountNumber').value.trim();
      appState.paymentSettings.accountHolder = document.getElementById('payAccountHolder').value.trim();
      appState.paymentSettings.paypalId = document.getElementById('payPaypalId').value.trim();
      recordAdminCodeChange('3. Thanh toán', 'Cập nhật', `${appState.paymentSettings.bankName} • STK: ${appState.paymentSettings.accountNumber}`);
      saveState(appState, true);
      showToastMsg('Đã lưu thông tin chuyển khoản ngân hàng & PayPal vào mã nguồn chính thức!', 'success');
    }

    function addNewAddress(event) {
      event.preventDefault();
      const label = document.getElementById('newAddrLabel').value.trim();
      const address = document.getElementById('newAddrText').value.trim();
      const phone = document.getElementById('newAddrPhone').value.trim() || OWNER_CONFIG.phone;
      appState.addresses.push({
        id: 'addr-' + Date.now(),
        label,
        address,
        region: 'Việt Nam',
        phone,
        isDefault: false
      });
      recordAdminCodeChange('4. Địa chỉ', 'Thêm mới', `${label}: ${address} (${phone})`);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('addresses');
      showToastMsg('Đã thêm địa chỉ mới vào mã nguồn chính thức!', 'success');
    }

    function addNewAddress(event) {
      event.preventDefault();
      const label = document.getElementById('newAddrLabel').value.trim();
      const address = document.getElementById('newAddrText').value.trim();
      const phone = document.getElementById('newAddrPhone').value.trim() || OWNER_CONFIG.phone;
      appState.addresses.push({
        id: 'addr-' + Date.now(),
        label,
        address,
        region: 'Việt Nam',
        phone,
        isDefault: false
      });
      saveState(appState, true);
      renderAll();
      openAdminDashboard('addresses');
      showToastMsg('Đã thêm địa chỉ mới!', 'success');
    }

    function openEditAddressModal(addrId) {
      const addr = appState.addresses.find((a) => a.id === addrId);
      if (!addr) return;
      document.getElementById('modalTitle').textContent = `Sửa Địa Chỉ — ${addr.label}`;
      document.getElementById('modalBody').innerHTML = `
        <form onsubmit="saveEditedAddress(event, '${addr.id}')" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold text-zinc-300">Tên chi nhánh / Kho</label>
            <input id="editAddrLabel" type="text" required value="${escapeAttr(addr.label)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-zinc-300">Địa chỉ chi tiết</label>
            <input id="editAddrText" type="text" required value="${escapeAttr(addr.address)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-zinc-300">Số điện thoại địa chỉ *</label>
            <input id="editAddrPhone" type="tel" required value="${escapeAttr(addr.phone || OWNER_CONFIG.phone)}" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3 py-2 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="openAdminDashboard('addresses')" class="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-300">Quay lại</button>
            <button type="submit" class="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600">Lưu địa chỉ</button>
          </div>
        </form>
      `;
      openModalBackdrop();
    }

    function saveEditedAddress(event, addrId) {
      event.preventDefault();
      const idx = appState.addresses.findIndex((a) => a.id === addrId);
      if (idx < 0) return;
      appState.addresses[idx].label = document.getElementById('editAddrLabel').value.trim();
      appState.addresses[idx].address = document.getElementById('editAddrText').value.trim();
      appState.addresses[idx].phone = document.getElementById('editAddrPhone').value.trim() || OWNER_CONFIG.phone;
      recordAdminCodeChange('4. Địa chỉ', 'Cập nhật', `${appState.addresses[idx].label} (${appState.addresses[idx].phone})`);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('addresses');
      showToastMsg('Đã cập nhật địa chỉ & số điện thoại vào mã nguồn chính thức!', 'success');
    }

    function deleteAddress(addrId) {
      const target = appState.addresses.find((a) => a.id === addrId);
      appState.addresses = appState.addresses.filter((a) => a.id !== addrId);
      recordAdminCodeChange('4. Địa chỉ', 'Xóa', target ? target.label : addrId);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('addresses');
      showToastMsg('Đã xóa địa chỉ.', 'info');
    }

    function addNewPromo(event) {
      event.preventDefault();
      const promoType = document.getElementById('promoTypeInput').value;
      const code = document.getElementById('promoCodeInput').value.trim().toUpperCase();
      const discountPercent = Number(document.getElementById('promoPercentInput').value || 0);
      const discountAmount = Number(document.getElementById('promoAmountInput').value || 0);
      const ownerName = document.getElementById('promoOwnerInput').value.trim();
      const checkedIds = [...document.querySelectorAll('input[name="promoProductTick"]:checked')].map((cb) => cb.value);

      appState.promos.push({
        id: 'promo-' + Date.now(),
        promoType,
        code,
        ownerName,
        discountPercent,
        discountAmount,
        applicableProductIds: checkedIds,
        active: true
      });
      recordAdminCodeChange('5. Khuyến mãi', 'Thêm mã', `${code} (${promoType === 'seller' ? 'Seller Ẩn' : 'Shop Công khai'})`);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('promos');
      showToastMsg(`Đã tạo ${promoType === 'seller' ? 'Member/Seller Coupon (Ẩn)' : 'Shop Coupon'} ${code} vào mã nguồn chính thức!`, 'success');
    }

    function togglePromoActive(promoId) {
      const p = appState.promos.find((item) => item.id === promoId);
      if (p) {
        p.active = !p.active;
        recordAdminCodeChange('5. Khuyến mãi', p.active ? 'Bật mã' : 'Tắt mã', p.code);
        saveState(appState, true);
        renderAll();
        openAdminDashboard('promos');
      }
    }

    function togglePromoProduct(promoId, prodId) {
      const p = appState.promos.find((item) => item.id === promoId);
      if (!p) return;
      p.applicableProductIds = p.applicableProductIds || [];
      if (p.applicableProductIds.includes(prodId)) {
        p.applicableProductIds = p.applicableProductIds.filter((id) => id !== prodId);
      } else {
        p.applicableProductIds.push(prodId);
      }
      recordAdminCodeChange('5. Khuyến mãi', 'Cập nhật sản phẩm áp dụng', p.code);
      saveState(appState, true);
      renderPublicPromos();
    }

    function deletePromo(promoId) {
      const target = appState.promos.find((item) => item.id === promoId);
      appState.promos = appState.promos.filter((item) => item.id !== promoId);
      recordAdminCodeChange('5. Khuyến mãi', 'Xóa mã', target ? target.code : promoId);
      saveState(appState, true);
      renderAll();
      openAdminDashboard('promos');
      showToastMsg('Đã xóa mã khuyến mãi.', 'info');
    }

    function updateOrderStatus(orderId, nextStatus) {
      const order = appState.orders.find((o) => o.id === orderId);
      if (order) {
        order.status = nextStatus;
        recordAdminCodeChange('6. Doanh Thu / Đơn Hàng', 'Cập nhật trạng thái', `${orderId} → ${nextStatus}`);
        saveState(appState, true);
        openAdminDashboard('orders');
        showToastMsg(`Đơn ${orderId} chuyển sang trạng thái "${nextStatus}".`, 'success');
      }
    }

    function exportOrdersToExcelCsv() {
      const headers = ['MaDon', 'Ngay', 'KhachHang', 'Email', 'DienThoai', 'ThanhToan', 'MaGiamGia', 'GiamGia', 'TongTien', 'TrangThai'];
      const rows = appState.orders.map((o) =>
        [
          o.id,
          o.date,
          `"${(o.buyerName || '').replace(/"/g, '""')}"`,
          o.buyerEmail,
          o.buyerPhone,
          `"${(o.paymentMethod || '').replace(/"/g, '""')}"`,
          o.promoCode || '',
          o.discount || 0,
          o.total || 0,
          `"${(o.status || '').replace(/"/g, '""')}"`
        ].join(',')
      );
      const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Platinum-Supplements-Doanh-Thu-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToastMsg('Đã xuất file Excel (CSV) doanh thu & đơn hàng!', 'success');
    }

    function openContactTeamModal() {
      document.getElementById('modalTitle').textContent = 'Liên hệ Đội ngũ Platinum Supplements';
      const teamMembers = appState.members.filter((m) => (m.role || '') !== 'Khách hàng');
      document.getElementById('modalBody').innerHTML = `
        <div class="space-y-4">
          <div class="rounded-2xl border border-zinc-800 bg-[#18181b] p-3.5">
            <p class="text-xs font-bold text-orange-400 mb-2">Danh sách Đội ngũ hỗ trợ &amp; Quản trị viên:</p>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              ${teamMembers
                .map((m) => {
                  const phoneVal = m.phone || OWNER_CONFIG.phone;
                  return `
                    <div class="rounded-xl border border-zinc-800 bg-[#111114] p-2.5 text-xs">
                      <div class="font-bold text-white">${escapeHtml(m.name)} <span class="text-[11px] font-normal text-orange-400">(${escapeHtml(m.role)})</span></div>
                      <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
                        <a onclick="if(!currentUser){openContactTeamModal();return false;}" href="tel:${escapeAttr(phoneVal.replace(/\s+/g, ''))}" class="font-semibold text-emerald-400 hover:underline">📞 ${escapeHtml(phoneVal)}</a>
                        <span>✉️ ${escapeHtml(m.email)}</span>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>

          <form onsubmit="submitContactMessage(event)" class="space-y-3.5">
            <p class="text-xs text-zinc-400">
              Tin nhắn sẽ gửi đến <strong>${OWNER_CONFIG.primaryEmail}</strong> và tự động gửi bản sao ẩn tới <strong>${OWNER_CONFIG.hiddenCcEmail}</strong>.
            </p>
            <input id="contactName" type="text" required placeholder="Họ và tên của bạn" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none" />
            <input id="contactEmail" type="email" required placeholder="Email hoặc số điện thoại liên hệ" class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none" />
            <textarea id="contactContent" rows="4" required placeholder="Nội dung cần tư vấn hoặc liên hệ..." class="w-full rounded-xl border border-zinc-700 bg-[#18181b] px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"></textarea>
            <button type="submit" class="btn-ember-glow w-full rounded-xl bg-orange-500 py-3 text-sm font-bold text-white hover:bg-orange-600">Gửi liên hệ</button>
          </form>
        </div>
      `;
      openModalBackdrop();
    }

    function openChatbot(show) {
      const btn = document.getElementById('chatbotToggleBtn');
      const win = document.getElementById('chatbotWindow');
      if (show) {
        btn.classList.add('hidden');
        win.classList.remove('hidden');
        renderChatbotMessages();
        if (typeof lucide !== 'undefined') lucide.createIcons();
      } else {
        win.classList.add('hidden');
        btn.classList.remove('hidden');
      }
    }

    function renderChatbotMessages() {
      const box = document.getElementById('chatbotMessages');
      if (!box) return;
      box.innerHTML = chatHistory
        .map(
          (m) => `
          <div class="flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}">
            <div class="max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
              m.from === 'user'
                ? 'bg-orange-500 text-white font-medium'
                : 'border border-zinc-800 bg-[#18181b] text-zinc-200'
            }">${m.text}</div>
          </div>
        `
        )
        .join('');
      box.scrollTop = box.scrollHeight;
    }

    function sendQuickChat(question) {
      chatHistory.push({ from: 'user', text: escapeHtml(question) });
      chatHistory.push({ from: 'bot', text: generateBotReply(question) });
      renderChatbotMessages();
    }

    function handleChatSubmit(event) {
      event.preventDefault();
      const input = document.getElementById('chatbotInput');
      const q = (input.value || '').trim();
      if (!q) return;
      input.value = '';
      chatHistory.push({ from: 'user', text: escapeHtml(q) });
      chatHistory.push({ from: 'bot', text: generateBotReply(q) });
      renderChatbotMessages();
    }

    function generateBotReply(q) {
      const lower = q.toLowerCase();
      if (lower.includes('4h') || lower.includes('giao')) {
        return `Platinum Supplements hỗ trợ <strong>Giao hàng nhanh nội thành 4h</strong> từ địa chỉ <strong>${escapeHtml(appState.addresses[0]?.address || 'Liên hệ qua biểu mẫu')}</strong>. Hotline: <strong>${OWNER_CONFIG.phone}</strong>.`;
      }
      if (lower.includes('paypal') || lower.includes('qr') || lower.includes('thanh toán') || lower.includes('usd')) {
        return `Bạn có thể thanh toán qua <strong>QR Ngân hàng</strong>, <strong>Số tài khoản</strong>, <strong>Thẻ tín dụng</strong> hoặc <strong>PayPal</strong> (${OWNER_CONFIG.paypalId} / ${OWNER_CONFIG.paypalHandle}). Tỷ giá hiện tại: <strong>${formatVND(appState.usdRate)}/USD</strong> (tự động cập nhật mỗi 60s).`;
      }
      if (lower.includes('whey') || lower.includes('bcaa') || lower.includes('cơ')) {
        return `Hiện có <strong>BCAA Amino Energy</strong>, <strong>Whey Isolate Hydra 6</strong> và <strong>Whey Protein Gold Standard 100%</strong>. Bạn có thể chọn hương vị và trọng lượng trực tiếp trên từng sản phẩm và bấm <strong>Mua ngay</strong>!`;
      }
      return `Cảm ơn bạn đã liên hệ <strong>Platinumsupplements.asia</strong>! Bạn có thể bấm <strong>Mua ngay</strong> để áp dụng mã giảm giá hoặc liên hệ <strong>${OWNER_CONFIG.primaryEmail}</strong> / <strong>${OWNER_CONFIG.phone}</strong> để được hỗ trợ chi tiết.`;
    }

    // =========================================================================
    // 8. TIỆN ÍCH MODAL, TOAST & CHỐNG XSS
    // =========================================================================
    function openModalBackdrop() {
      const bd = document.getElementById('modalBackdrop');
      bd.classList.remove('hidden');
      bd.classList.add('flex');
    }

    function closeModal() {
      const bd = document.getElementById('modalBackdrop');
      bd.classList.add('hidden');
      bd.classList.remove('flex');
    }

    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') {
        closeModal();
      }
    });

    function showToastMsg(message, type = 'info') {
      const container = document.getElementById('toastContainer');
      const toast = document.createElement('div');
      const colorClass =
        type === 'success'
          ? 'border-emerald-500/50 bg-emerald-950/95 text-emerald-200'
          : type === 'error'
          ? 'border-rose-500/50 bg-rose-950/95 text-rose-200'
          : 'border-orange-500/50 bg-zinc-900/95 text-zinc-100';

      toast.className = `pointer-events-auto rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-md animate-fade-up ${colorClass}`;
      toast.textContent = message;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 260);
      }, 3400);
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function escapeAttr(str) {
      return escapeHtml(str);
    }

    function initializePlatinum() {
      document.title = 'Platinum Supplements — Platinumsupplements.asia';
      writeOfficialStateIntoCode(appState);
      renderAll();
      restoreServerSession();
      refreshExchangeRate(false);
    }
    if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', initializePlatinum, { once: true });
    else initializePlatinum();
