'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import './admin.css';
import {Categories, Media} from './CatalogManagers';

const tabs = [
  ['overview', 'Tổng quan'],
  ['products', 'Sản phẩm'],
  ['orders', 'Đơn hàng'],
  ['members', 'Thành viên'],
  ['promos', 'Khuyến mãi'],
  ['messages', 'Hộp thư'],
  ['settings', 'Thanh toán'],
  ['categories', 'Danh mục'],
  ['media', 'Thư viện ảnh'],
];

function api(path, options = {}) {
  return fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  }).then(async (res) => {
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || 'Không thể kết nối máy chủ.');
    return body;
  });
}

function Icon({ name }) {
  const paths = {
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    box: 'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM4 7.5l8 4.5 8-4.5M12 12v9',
    bag: 'M5 8h14l1 12H4zM8 8a4 4 0 0 1 8 0',
    users: 'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 20v-2a4 4 0 0 0-3-3.87M16 2.13a4 4 0 0 1 0 7.75',
    tag: 'M20 13 13 20l-9-9V4h7zM7 7h.01',
    mail: 'M4 5h16v14H4zM4 7l8 6 8-6',
    gear: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1',
    logout: 'M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6',
    plus: 'M12 5v14M5 12h14',
    search: 'm21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z',
  };
  return <svg className="admin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.grid} /></svg>;
}

function money(value) { return Number(value || 0).toLocaleString('vi-VN') + 'đ'; }
function formatPriceInput(value) { return Number(value || 0).toLocaleString('vi-VN'); }
function parsePriceInput(value) { const digits = String(value || '').replace(/\D/g, ''); return digits ? Number(digits) : 0; }

export default function AdminDashboard({ initialTab = 'overview' }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [state, setState] = useState(null);
  const [revision, setRevision] = useState(null);
  const [tab, setTabState] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [login, setLogin] = useState({ email: '', password: '' });
  const [query, setQuery] = useState('');

  const load = async (section = tab, includeSession = true) => {
    setLoading(true); setError('');
    try {
      let activeUser = user;
      if (includeSession || !activeUser) {
        const result = await api('/api/auth/session');
        activeUser = result.user;
        if (!activeUser) { setUser(null); setState(null); return; }
        setUser(activeUser);
      }
      const admin = await api(`/api/admin/${section}`);
      setState(current => ({ ...(current || {}), ...(section === 'overview' ? { overview: admin.data } : { [section === 'settings' ? 'paymentSettings' : section]: admin.data }) }));
      setRevision(admin.revision || null);
      if(section==='categories'){const products=await api('/api/admin/products');setState(current=>({...current,products:products.data}));}
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { setTabState(initialTab); setState(null); load(initialTab, true); }, [initialTab]);

  const navigate = (section) => router.push(section === 'overview' ? '/admin' : `/admin/${section}`);

  const save = async (next, successMessage = 'Đã lưu vào Supabase.') => {
    setBusy(true); setError('');
    try {
      const fields=['products','orders','members','promos','messages','paymentSettings','media','categories'];
      const changed=fields.find(field=>JSON.stringify(state?.[field])!==JSON.stringify(next[field]));
      const before={...(state||{}),...(changed?{[changed]:next[changed]}:{})};
      if(!changed){setBusy(false);return true;}
      const section=changed==='paymentSettings'?'settings':changed;
      const result = await api(`/api/admin/${section}`, { method: 'POST', body: JSON.stringify({ data: next[changed], revision }) });
      const normalized=changed==='members'?result.data.map(member=>({...member,password:next[changed].find(item=>item.id===member.id)?.password})):result.data;
      setState(current=>({...before,...(current||{}),[changed]:normalized})); setRevision(result.revision || null); setNotice(successMessage);
      setTimeout(() => setNotice(''), 2600);
      return true;
    } catch (e) { setError(e.message); return false; }
    finally { setBusy(false); }
  };

  const loginSubmit = async (event) => {
    event.preventDefault(); setBusy(true); setError('');
    try { const result = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(login) }); setUser(result.user); const admin = await api(`/api/admin/${tab}`);setState(tab==='overview'?{overview:admin.data}:{[tab==='settings'?'paymentSettings':tab]:admin.data}); setRevision(admin.revision || null); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const logout = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); setState(null); };

  if (loading) return <main className="admin-shell"><div className="admin-loading"><span className="admin-pulse" /> Đang tải khu vực quản trị</div></main>;
  if (!user) return <main className="admin-shell admin-login-page"><div className="admin-login-card"><div className="admin-brand"><span className="admin-mark">P</span><span>Platinum <b>admin</b></span></div><p className="admin-eyebrow">PRIVATE CONTROL ROOM</p><h1>Đăng nhập quản trị</h1><p className="admin-muted">Phiên làm việc được bảo vệ bằng cookie HttpOnly và quyền máy chủ.</p><form onSubmit={loginSubmit} className="admin-form"><label>Email<input required type="email" value={login.email} onChange={e => setLogin({ ...login, email: e.target.value })} autoComplete="username" /></label><label>Mật khẩu<input required type="password" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} autoComplete="current-password" /></label>{error && <div className="admin-error">{error}</div>}<button disabled={busy} className="admin-primary">{busy ? 'Đang xác thực' : 'Vào bảng điều khiển'}</button></form><a className="admin-back" href="/">← Về cửa hàng</a></div></main>;

  const overview = state?.overview || {};
  const orders = state?.orders || overview.orders || [], products = state?.products || [], members = state?.members || [], messages = state?.messages || [];
  const revenue = state?.overview?.revenue ?? orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const filteredOrders = orders.filter(o => !query || `${o.id} ${o.buyerName} ${o.buyerEmail}`.toLowerCase().includes(query.toLowerCase()));
  const currentLabel = tabs.find(t => t[0] === tab)?.[1];
  const patch = (field, value) => setState(current => ({ ...(current||{}), [field]: value }));

  return <main className="admin-shell"><div className="admin-app">
    <aside className="admin-sidebar"><div className="admin-brand"><span className="admin-mark">P</span><span>Platinum <b>admin</b></span></div><div className="admin-nav-label">WORKSPACE</div><nav>{tabs.map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => navigate(id)}><span>{tabs.findIndex(t => t[0] === id) + 1}.</span>{label}</button>)}</nav><div className="admin-sidebar-footer"><div className="admin-user-mini"><span>{(user.name || 'A').slice(0, 1)}</span><div><strong>{user.name || user.email}</strong><small>{user.role}</small></div></div><button className="admin-logout" onClick={logout}><Icon name="logout" />Đăng xuất</button></div></aside>
    <section className="admin-main"><header className="admin-topbar"><div><p className="admin-eyebrow">CONTROL ROOM / {currentLabel?.toUpperCase()}</p><h1>{currentLabel}</h1></div><div className="admin-top-actions"><a href="/" className="admin-link">Xem cửa hàng ↗</a><button className="admin-icon-button" onClick={() => load(tab)} aria-label="Tải lại dữ liệu">↻</button></div></header>{error && <div className="admin-error admin-banner">{error}</div>}{notice && <div className="admin-notice">{notice}</div>}
      {tab === 'overview' && <Overview orders={orders} products={Array(overview.productCount||0)} members={Array(overview.memberCount||0)} revenue={revenue} pendingCount={overview.pendingCount} orderCount={overview.orderCount} setTab={navigate} />}
      {tab === 'categories' && <Categories state={state||{}} save={save} busy={busy} />}
      {tab === 'media' && <Media state={state||{}} save={save} busy={busy} />}
      {tab === 'products' && <Products state={state} patch={patch} save={save} busy={busy} />}
      {tab === 'orders' && <Orders orders={filteredOrders} query={query} setQuery={setQuery} patch={patch} state={state} save={save} busy={busy} />}
      {tab === 'members' && <Members state={state} patch={patch} save={save} busy={busy} user={user} />}
      {tab === 'promos' && <Promos state={state} patch={patch} save={save} busy={busy} />}
      {tab === 'messages' && <Messages state={state} patch={patch} save={save} busy={busy} />}
      {tab === 'settings' && <Settings state={state} patch={patch} save={save} busy={busy} />}
    </section>
  </div></main>;
}

function Overview({ orders, products, members, revenue, pendingCount, orderCount, setTab }) { return <div className="admin-content"><div className="admin-kpis"><Kpi label="Doanh thu" value={money(revenue)} detail={`${orderCount ?? orders.length} đơn hàng`} /><Kpi label="Sản phẩm" value={products.length} detail="Đang xuất bản" /><Kpi label="Thành viên" value={members.length} detail="Tài khoản nội bộ" /><Kpi label="Đơn mới" value={pendingCount ?? orders.filter(o => o.status !== 'Đã giao / Đang giao').length} detail="Cần xử lý" /></div><div className="admin-grid-2"><section className="admin-panel"><div className="admin-panel-head"><div><p className="admin-eyebrow">ACTIVITY</p><h2>Đơn hàng gần đây</h2></div><button className="admin-text-button" onClick={() => setTab('orders')}>Xem tất cả →</button></div>{orders.slice(0, 5).map(o => <div className="admin-list-row" key={o.id}><span className="admin-avatar">{(o.buyerName || '?').slice(0, 1)}</span><div><strong>{o.buyerName || 'Khách hàng'}</strong><small>{o.id} · {o.date}</small></div><b className="admin-row-value">{money(o.total)}</b></div>)}{!orders.length && <Empty text="Chưa có đơn hàng" />}</section><section className="admin-panel admin-accent-panel"><p className="admin-eyebrow">QUICK ACTIONS</p><h2>Điều hành nhanh</h2><p className="admin-muted">Các thao tác lưu trực tiếp vào Vercel Storage, có kiểm tra phiên và quyền máy chủ.</p><div className="admin-quick-grid"><button onClick={() => setTab('products')}><Icon name="plus" />Thêm sản phẩm</button><button onClick={() => setTab('orders')}><Icon name="bag" />Xử lý đơn</button><button onClick={() => setTab('messages')}><Icon name="mail" />Mở hộp thư</button><button onClick={() => setTab('settings')}><Icon name="gear" />Cài thanh toán</button></div></section></div></div> }
function Kpi({ label, value, detail }) { return <div className="admin-kpi"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div> }
function Empty({ text }) { return <div className="admin-empty">{text}</div> }
function Panel({ title, eyebrow, children, action }) { return <section className="admin-panel"><div className="admin-panel-head"><div><p className="admin-eyebrow">{eyebrow}</p><h2>{title}</h2></div>{action}</div>{children}</section> }

function Products({ state, patch, save, busy }) { const [draft, setDraft] = useState(null); const list = state.products || []; const commit = async (next, message = 'Cập nhật/Thêm sản phẩm thành công') => { if(await save({ ...state, products: next }, message)) setDraft(null); }; const startNew = () => setDraft({ id: `prod-${Date.now()}`, name: '', brand: 'Platinum Supplements', category: 'Whey Protein', rating: 5, badge: '', image: '', images: [], flavors: [{ id: `flv-${Date.now()}`, name: 'Nguyên bản', image: '' }], description: '', variants: [{ id: `v-${Date.now()}`, size: 'Tiêu chuẩn', sellingPrice: 0, image: '', flavorPrices: {}, flavorImages: {} }] }); return <div className="admin-content"><Panel title="Danh mục sản phẩm" eyebrow="CATALOG" action={<button className="admin-primary small" disabled={busy} onClick={startNew}><Icon name="plus" />Thêm sản phẩm</button>}><div className="admin-product-table">{busy && <div className="admin-table-loading" role="status">Đang cập nhật sản phẩm…</div>}<div className="admin-product-head"><span>Sản phẩm</span><span>Danh mục</span><span>Giá từ</span><span>Trạng thái</span><span>Hành động</span></div>{list.map(p => { const price=Math.min(...(p.variants || []).map(v => Number(v.sellingPrice || 0))); return <div className={`admin-product-row ${p.deletedAt?'is-deleted':''}`} key={p.id}><div className="admin-product-cell"><div className="admin-product-thumb">{p.image ? <img src={p.image} alt="" /> : <span>P</span>}</div><div><strong>{p.name || 'Chưa đặt tên'}</strong><small>{p.brand || '—'} · {p.id}</small></div></div><span className="admin-product-category">{p.category || '—'}</span><b>{Number.isFinite(price) ? money(price) : '—'}</b><span className={`admin-product-status ${p.deletedAt?'deleted':'live'}`}>{p.deletedAt ? 'Đã xóa mềm' : 'Đang bán'}</span><div className="admin-product-actions"><button className="admin-secondary small" disabled={busy} onClick={() => setDraft(JSON.parse(JSON.stringify(p)))}>Chỉnh sửa</button><button className="admin-danger small" disabled={busy || Boolean(p.deletedAt)} onClick={() => { if (window.confirm(`Xóa sản phẩm "${p.name}"?`)) commit(list.map(x => x.id === p.id ? { ...x, deletedAt: new Date().toISOString(), active: false } : x), 'Đã xóa sản phẩm'); }}>Xóa</button></div></div> })}</div>{!list.length && <Empty text="Chưa có sản phẩm" />}</Panel>{draft && <ProductEditor draft={draft} setDraft={setDraft} onSave={() => { if (!draft.name.trim()) return; const next = list.some(p => p.id === draft.id) ? list.map(p => p.id === draft.id ? { ...draft, deletedAt: undefined, active: true } : p) : [draft, ...list]; commit(next, 'Cập nhật/Thêm sản phẩm thành công'); }} onDelete={() => commit(list.map(p => p.id === draft.id ? { ...p, deletedAt: new Date().toISOString(), active: false } : p))} busy={busy} />}</div> }
function ProductEditor({ draft, setDraft, onSave, onDelete, busy }) { const [uploading,setUploading]=useState(false),[uploadError,setUploadError]=useState(''); const upload=async file=>{if(!file)return;setUploading(true);setUploadError('');try{const form=new FormData();form.set('file',file);const response=await fetch('/api/admin/upload',{method:'POST',body:form,credentials:'same-origin'});const result=await response.json();if(!response.ok)throw Error(result.error||'Tải ảnh thất bại');setDraft({...draft,image:result.url,images:[result.url,...(draft.images||[]).filter(x=>x!==result.url)]});}catch(e){setUploadError(e.message)}finally{setUploading(false)}}; return <div className="admin-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setDraft(null)}}><div className="admin-product-modal" role="dialog" aria-modal="true" aria-labelledby="product-editor-title"><div className="admin-panel-head"><div><p className="admin-eyebrow">PRODUCT EDITOR</p><h2 id="product-editor-title">{draft.deletedAt?'Sản phẩm đã xóa mềm':draft.name?'Chỉnh sửa sản phẩm':'Thêm sản phẩm'}</h2></div><button className="admin-secondary" onClick={() => setDraft(null)}>Đóng</button></div><div className="admin-form-grid"><label>Tên sản phẩm<input autoFocus required value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label><label>Thương hiệu<input value={draft.brand} onChange={e => setDraft({ ...draft, brand: e.target.value })} /></label><label>Danh mục<input value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })} /></label><label>Giá bán<input type="text" inputMode="numeric" value={formatPriceInput(draft.variants?.[0]?.sellingPrice || 0)} onChange={e => setDraft({ ...draft, variants:(draft.variants||[]).map((v,i)=>i===0?{...v,sellingPrice:parsePriceInput(e.target.value)}:v) })} /></label><label>Tải ảnh lên Cloudinary<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={e=>upload(e.target.files?.[0])} /></label></div>{draft.image&&<img className="admin-editor-preview" src={draft.image} alt="Xem trước sản phẩm" />}{uploadError&&<div className="admin-error">{uploadError}</div>}<label>Mô tả<textarea value={draft.description || ''} onChange={e => setDraft({ ...draft, description: e.target.value })} /></label><div className="admin-modal-actions"><button className="admin-secondary" onClick={() => setDraft(null)}>Hủy</button><button disabled={busy||uploading||!draft.name.trim()} className="admin-primary" onClick={onSave}>{busy ? 'Đang lưu' : draft.deletedAt ? 'Khôi phục sản phẩm' : 'Lưu sản phẩm'}</button></div></div></div> }
function Orders({ orders, query, setQuery, patch, state, save, busy }) { return <div className="admin-content"><Panel title="Đơn hàng" eyebrow="COMMERCE" action={<div className="admin-search"><Icon name="search" /><input placeholder="Tìm mã đơn hoặc khách hàng" value={query} onChange={e => setQuery(e.target.value)} /></div>}>{orders.map(o => <div className="admin-order-row" key={o.id}><div><strong>{o.id}</strong><small>{o.buyerName} · {o.buyerEmail}</small></div><span className="admin-status">{o.status}</span><b>{money(o.total)}</b><select value={o.status} disabled={busy} onChange={e => { const next = { ...state, orders: state.orders.map(x => x.id === o.id ? { ...x, status: e.target.value } : x) }; patch('orders', next.orders); save(next); }}><option>Chờ xác nhận</option><option>Đã giao / Đang giao</option><option>Đã hủy</option></select></div>)}{!orders.length && <Empty text="Không có đơn phù hợp" />}</Panel></div> }
function Members({ state, patch, save, busy, user }) {
  const [passwords, setPasswords] = useState({});
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Thành viên thường', region: '' });
  const [formError, setFormError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const isOwner = user.role === 'owner';
  const addMember = async (event) => {
    event.preventDefault();
    setFormError('');
    const email = form.email.trim().toLowerCase();
    if (!form.name.trim() || /^\S+@\S+\.\S+$/.test(email) === false || form.password.length < 8) {
      setFormError('Nhập họ tên, email hợp lệ và mật khẩu tối thiểu 8 ký tự.');
      return;
    }
    if ((state.members || []).some(m => m.email?.toLowerCase() === email)) {
      setFormError('Email này đã tồn tại trong danh sách thành viên.');
      return;
    }
    const nextMember = { id: `member-${Date.now()}`, name: form.name.trim(), email, password: form.password, role: form.role, active: true, region: form.region.trim(), phone: '', points: 0, specialty: 'Thành viên Platinum Supplements' };
    const saved = await save({ ...state, members: [nextMember, ...(state.members || [])] }, 'Đã thêm tài khoản thành viên');
    if (!saved) return;
    setForm({ name: '', email: '', password: '', role: 'Thành viên thường', region: '' });
    setShowCreate(false);
  };
  return <div className="admin-content"><Panel title="Thành viên nội bộ" eyebrow="ACCESS" action={isOwner&&<button className="admin-primary small" disabled={busy} onClick={()=>{setFormError('');setShowCreate(true)}}><Icon name="plus"/>Thêm tài khoản</button>}>
    <div className="admin-member-table"><div className="admin-table-heading"><span>Tài khoản</span><span>Vai trò</span><span>Truy cập / Mật khẩu</span></div>{(state.members || []).map(m => <div className={`admin-table-row admin-member-row ${m.active===false?'is-disabled':''}`} key={m.id}><div className="admin-member-identity"><span className="admin-avatar">{(m.name || 'M').slice(0, 1)}</span><div className="admin-grow"><strong>{m.name}</strong><small>{m.email || 'Email ẩn'} · {m.region || 'Chưa đặt khu vực'}</small></div></div><select value={m.email?.toLowerCase()===user.email?.toLowerCase()?'Quản trị viên':m.role} disabled={busy||!isOwner||m.email?.toLowerCase()===user.email?.toLowerCase()} onChange={e => { const next={...state,members:state.members.map(x=>x.id===m.id?{...x,role:e.target.value}:x)};patch('members',next.members);save(next); }}><option>Khách hàng</option><option>Thành viên thường</option><option>Quản trị viên</option></select><div className="admin-password-action">{isOwner&&m.email?.toLowerCase()!==user.email?.toLowerCase()?<><button className={`admin-toggle ${m.active!==false?'on':''}`} disabled={busy} onClick={()=>{const next={...state,members:state.members.map(x=>x.id===m.id?{...x,active:x.active===false}:x)};patch('members',next.members);save(next);}}>{m.active===false?'Kích hoạt':'Vô hiệu hóa'}</button><input type="password" minLength={8} autoComplete="new-password" placeholder="Mật khẩu mới" aria-label={`Mật khẩu mới cho ${m.name}`} value={passwords[m.id]||''} onChange={e=>setPasswords({...passwords,[m.id]:e.target.value})}/><button className="admin-secondary small" disabled={busy||(passwords[m.id]||'').length<8} onClick={async()=>{const next={...state,members:state.members.map(x=>x.id===m.id?{...x,password:passwords[m.id]}:x)};await save(next);setPasswords({...passwords,[m.id]:''});}}>Cấp mật khẩu</button></>:<span className="admin-muted">Chủ sở hữu</span>}</div></div>)}{!state.members?.length&&<Empty text="Chưa có thành viên nội bộ"/>}</div>
  </Panel>{showCreate&&<div className="admin-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setShowCreate(false)}}><form className="admin-product-modal admin-member-modal" role="dialog" aria-modal="true" aria-labelledby="member-create-title" onSubmit={addMember}><div className="admin-panel-head"><div><p className="admin-eyebrow">NEW ACCOUNT</p><h2 id="member-create-title">Thêm tài khoản thành viên</h2></div><button type="button" className="admin-secondary" onClick={()=>setShowCreate(false)}>Đóng</button></div><div className="admin-form-grid"><label>Họ và tên<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Mật khẩu tạm<input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label><label>Vai trò<select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option>Thành viên thường</option><option>Quản trị viên</option><option>Khách hàng</option></select></label><label>Khu vực<input value={form.region} onChange={e=>setForm({...form,region:e.target.value})}/></label></div>{formError&&<div className="admin-error">{formError}</div>}<div className="admin-modal-actions"><button type="button" className="admin-secondary" disabled={busy} onClick={()=>setShowCreate(false)}>Hủy</button><button className="admin-primary" disabled={busy}>{busy?'Đang tạo tài khoản':'Tạo tài khoản'}</button></div></form></div>}</div>;
}
function Promos({ state, patch, save, busy }) { return <div className="admin-content"><Panel title="Mã khuyến mãi" eyebrow="PROMOTIONS">{(state.promos || []).map(p => <div className="admin-table-row" key={p.id}><div className="admin-grow"><strong>{p.code}</strong><small>{p.promoType} · Áp dụng cho {(p.applicableProductIds || []).length} sản phẩm</small></div><b>{p.discountPercent ? `${p.discountPercent}%` : money(p.discountAmount)}</b><button className={`admin-toggle ${p.active ? 'on' : ''}`} disabled={busy} onClick={() => { const next={...state,promos:state.promos.map(x=>x.id===p.id?{...x,active:!x.active}:x)};patch('promos',next.promos);save(next); }}>{p.active ? 'Đang bật' : 'Đã tắt'}</button></div>)}</Panel></div> }
function Messages({ state, patch, save, busy }) { return <div className="admin-content"><Panel title="Hộp thư hỗ trợ" eyebrow="SUPPORT">{(state.messages || []).map(m => <div className="admin-message" key={m.id}><div className="admin-message-head"><strong>{m.senderName}</strong><small>{m.time} · {m.senderContact}</small></div><p>{m.content}</p><input placeholder="Viết phản hồi nội bộ" defaultValue={m.reply || ''} onBlur={e => { if (!e.target.value.trim()) return; const next={...state,messages:state.messages.map(x=>x.id===m.id?{...x,reply:e.target.value}:x)};patch('messages',next.messages);save(next); }} disabled={busy} /></div>)}{!state.messages?.length && <Empty text="Hộp thư đang trống" />}</Panel></div> }
function Settings({ state, patch, save, busy }) { const [form, setForm] = useState(state.paymentSettings || {}); return <div className="admin-content"><Panel title="Thanh toán và vận hành" eyebrow="SETTINGS"><div className="admin-security-note">Thông tin thanh toán được trả về chỉ sau khi người mua đã đăng nhập. Không lưu bí mật trong trình duyệt.</div><div className="admin-form-grid"><label>Ngân hàng<input value={form.bankName || ''} onChange={e => setForm({ ...form, bankName: e.target.value })} /></label><label>Số tài khoản<input value={form.accountNumber || ''} onChange={e => setForm({ ...form, accountNumber: e.target.value })} /></label><label>Chủ tài khoản<input value={form.accountHolder || ''} onChange={e => setForm({ ...form, accountHolder: e.target.value })} /></label><label>PayPal ID<input value={form.paypalId || ''} onChange={e => setForm({ ...form, paypalId: e.target.value })} /></label><label>PayPal handle<input value={form.paypalHandle || ''} onChange={e => setForm({ ...form, paypalHandle: e.target.value })} /></label><label>Ghi chú thẻ<input value={form.cardNote || ''} onChange={e => setForm({ ...form, cardNote: e.target.value })} /></label></div><button disabled={busy} className="admin-primary" onClick={() => { patch('paymentSettings', form); save({ ...state, paymentSettings: form }); }}>{busy ? 'Đang lưu' : 'Lưu cài đặt'}</button></Panel></div> }
