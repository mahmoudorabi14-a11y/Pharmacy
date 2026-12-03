const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const seed = { meds: [
  {id:1,name:'باراسيتامول 500',price:25,qty:40,exp:'2027-08-01'},
  {id:2,name:'فيتامين سي',price:60,qty:5,exp:'2027-03-01'},
  {id:3,name:'محلول ملحي',price:18,qty:20,exp:'2027-01-15'}], orders: [] };
let db = seed;
try { db = JSON.parse(localStorage.getItem('pharmacy')) || seed; } catch {}
const save = () => { try { localStorage.setItem('pharmacy', JSON.stringify(db)); } catch {} };
let cart = {}, tab = 'shop', query = '';
const tabs = {shop:'الأدوية', cart:'السلة', stock:'المخزون', orders:'الطلبات'};
const days = d => (new Date(d) - Date.now()) / 864e5;
const med = id => db.meds.find(m => m.id === id);
const total = () => Object.entries(cart).reduce((t,[id,n]) => t + med(+id).price * n, 0);

function render() {
  $('#nav').innerHTML = Object.entries(tabs).map(([k,v]) =>
    `<button class="${k===tab?'on':''}" onclick="go('${k}')">${v}${k==='cart'?` (${Object.values(cart).reduce((a,b)=>a+b,0)})`:''}</button>`).join('');
  ({shop, cart:cartView, stock, orders})[tab]();
}
function go(t) { tab = t; render(); }

function shop() {
  $('#view').innerHTML = `<input id="q" placeholder="ابحث عن دواء" value="${esc(query)}"><div id="list"></div>`;
  const list = () => $('#list').innerHTML = db.meds.filter(m => m.name.includes(query)).map(m => {
    const ok = m.qty > (cart[m.id]||0) && days(m.exp) > 0;
    return `<div class="card row"><div><b>${esc(m.name)}</b><div>${m.price} ج.م</div></div>
    ${ok ? `<button onclick="add(${m.id})">أضف للسلة</button>` : '<span class="muted">غير متاح</span>'}</div>`;
  }).join('') || '<p>مفيش نتائج</p>';
  $('#q').oninput = e => { query = e.target.value.trim(); list(); };
  list();
}
function add(id) { cart[id] = (cart[id]||0) + 1; render(); }
function remove(id) { delete cart[id]; render(); }

function cartView() {
  const items = Object.entries(cart);
  if (!items.length) return $('#view').innerHTML = '<p>السلة فاضية</p>';
  $('#view').innerHTML = items.map(([id,n]) => `<div class="card row"><span>${esc(med(+id).name)} × ${n}</span><button class="del" onclick="remove(${id})">حذف</button></div>`).join('') +
  `<h3>الإجمالي: ${total()} ج.م</h3><form class="card" id="f"><input name="name" placeholder="الاسم" required>
  <input name="phone" type="tel" placeholder="الموبايل" pattern="01[0-9]{9}" required><input name="address" placeholder="العنوان" required><button>تأكيد الطلب</button></form>`;
  $('#f').onsubmit = e => {
    e.preventDefault();
    if (items.some(([id,n]) => med(+id).qty < n)) return alert('الكمية مش متاحة');
    const c = Object.fromEntries(new FormData(e.target));
    db.orders.unshift({...c, id:Date.now(), total:total(), done:false,
      items:items.map(([id,n]) => ({id:+id, n, name:med(+id).name}))});
    items.forEach(([id,n]) => med(+id).qty -= n);
    cart = {}; save(); alert('تم تسجيل الطلب'); go('shop');
  };
}

function stock() {
  $('#view').innerHTML = `<form class="card" id="f"><input name="name" placeholder="اسم الدواء" required>
  <input name="price" type="number" min="0" step="0.01" placeholder="السعر" required><input name="qty" type="number" min="0" placeholder="الكمية" required>
  <label>تاريخ الصلاحية<input name="exp" type="date" required></label><button>إضافة دواء</button></form>` +
  db.meds.map(m => `<div class="card row"><div><b>${esc(m.name)}</b><div class="muted">${m.price} ج.م · الكمية ${m.qty} · ${esc(m.exp)}</div>
  ${m.qty<10?'<div class="warn">⚠ قرب يخلص</div>':''}${days(m.exp)<90?`<div class="warn">⚠ ${days(m.exp)<0?'منتهي الصلاحية':'صلاحيته قربت تنتهي'}</div>`:''}</div>
  <div><button onclick="restock(${m.id})">+10</button> <button class="del" onclick="drop(${m.id})">حذف</button></div></div>`).join('');
  $('#f').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    db.meds.push({id:Date.now(), name:d.name.trim(), price:+d.price, qty:+d.qty, exp:d.exp});
    save(); render();
  };
}
function restock(id) { med(id).qty += 10; save(); render(); }
function drop(id) { if (confirm('تحذف الدواء؟')) { db.meds = db.meds.filter(m => m.id !== id); delete cart[id]; save(); render(); } }

function orders() {
  const sales = db.orders.filter(o => o.done).reduce((t,o) => t + o.total, 0);
  $('#view').innerHTML = `<div class="card"><b>إجمالي المبيعات المسلّمة: ${sales} ج.م</b></div>` +
  (db.orders.map(o => `<div class="card"><b>${esc(o.name)}</b> · ${esc(o.phone)}<div>${esc(o.address)}</div>
  <div class="muted">${o.items.map(i => `${esc(i.name)} × ${i.n}`).join('، ')}</div>
  <div class="row"><b>${o.total} ج.م</b>${o.done?'<span>✔ تم التسليم</span>':`<button onclick="done(${o.id})">تم التسليم</button>`}</div></div>`).join('') || '<p>مفيش طلبات</p>');
}
function done(id) { db.orders.find(o => o.id === id).done = true; save(); render(); }
render();
