(() => {
'use strict';
const KEY = 'msr_v1', DAY = 864e5;
const CATS = {
  food:{n:'أكل',c:'#F97316',i:'🍽️'}, coffee:{n:'قهوة',c:'#A16207',i:'☕'}, transport:{n:'مواصلات',c:'#0EA5E9',i:'🚕'},
  bills:{n:'فواتير',c:'#8B5CF6',i:'💡'}, fun:{n:'ترفيه',c:'#EC4899',i:'🎬'}, shop:{n:'تسوق',c:'#14B8A6',i:'🛍️'},
  health:{n:'صحة',c:'#EF4444',i:'💊'}, other:{n:'أخرى',c:'#64748B',i:'📦'}
};
const QUICK = [{cat:'coffee',a:35},{cat:'transport',a:40},{cat:'food',a:120}];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const parse = s => new Date(s + 'T00:00:00');
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmt = n => Math.round(n).toLocaleString('en-US');
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dLabel = s => parse(s).toLocaleDateString('ar-EG-u-nu-latn', {day:'numeric', month:'short'});
const addMonth = s => {
  const d = parse(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d);
};

/* ---------- Data (localStorage schema v1) ----------
 { v:1, settings:{budget,rate,theme}, expenses:[{id,title,amount,cat,date}],
   subs:[{id,name,price,cur:'EGP'|'USD',renew:'YYYY-MM-DD',status:'keep'|'review'}] } */
function seed(theme = 'light') {
  const t = today(), d = n => iso(addDays(t, -n)), r = n => iso(addDays(t, n));
  const e = (title, amount, cat, n) => ({id:uid(), title, amount, cat, date:d(n)});
  return {
    v:1, settings:{budget:15000, rate:50, theme, catBudgets:{food:3000, coffee:600, transport:1000, bills:2000, fun:1000, shop:2000, health:1000, other:1000}},
    expenses:[e('قهوة الصباح',35,'coffee',0), e('غداء',120,'food',0), e('أوبر للعمل',85,'transport',1), e('فاتورة الكهرباء',850,'bills',2),
      e('سوبر ماركت',640,'food',3), e('تذكرة سينما',180,'fun',4), e('قهوة مع صديق',60,'coffee',5), e('صيدلية',210,'health',6),
      e('ملابس',900,'shop',7), e('مواصلات',40,'transport',8), e('عشاء',260,'food',9), e('إنترنت',350,'bills',10)],
    subs:[
      {id:uid(), name:'Netflix', price:15, cur:'USD', renew:r(1), status:'keep'},
      {id:uid(), name:'أنغامي', price:60, cur:'EGP', renew:r(12), status:'keep'},
      {id:uid(), name:'ChatGPT Plus', price:20, cur:'USD', renew:r(5), status:'review'},
      {id:uid(), name:'شاهد VIP', price:120, cur:'EGP', renew:r(20), status:'review'}]
  };
}
let S = load();
function load() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!s || s.v !== 1) s = seed();
  if (!s.settings.catBudgets) s.settings.catBudgets = {food:3000, coffee:600, transport:1000, bills:2000, fun:1000, shop:2000, health:1000, other:1000};
  s.subs.forEach(x => { while (parse(x.renew) < today()) x.renew = addMonth(x.renew); });
  return s;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const egp = s => s.cur === 'USD' ? s.price * S.settings.rate : s.price;
const daysTo = s => Math.round((parse(s.renew) - today()) / DAY);

/* ---------- Calculations ---------- */
function monthExp() {
  const t = today(); return S.expenses.filter(e => { const d = parse(e.date); return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth(); });
}
function calc() {
  const t = today(), dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), left = dim - t.getDate() + 1;
  const ms = monthExp(), spent = ms.reduce((a, e) => a + e.amount, 0);
  const tod = ms.filter(e => e.date === iso(t)).reduce((a, e) => a + e.amount, 0);
  const subsT = S.subs.reduce((a, s) => a + egp(s), 0);
  const budgetEnabled = Number(S.settings.budget) > 0;
  const remaining = budgetEnabled ? S.settings.budget - subsT - spent : null;
  const base = budgetEnabled ? (S.settings.budget - subsT - (spent - tod)) / left : 0;
  return {left, spent, today:tod, subsT, remaining, base, safe:budgetEnabled ? base - tod : 0, budgetEnabled};
}
function catTotals() {
  const m = {}; monthExp().forEach(e => m[e.cat] = (m[e.cat] || 0) + e.amount);
  return Object.entries(m).map(([k, v]) => ({k, v, ...CATS[k]})).sort((a, b) => b.v - a.v);
}

/* ---------- UI helpers ---------- */
function count(el, to) {
  const from = el._v || 0; el._v = to; const t0 = performance.now(), D = 800;
  (function f(n) { const k = Math.min(1, (n - t0) / D), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(f); })(t0);
}
let tt;
function toast(msg) {
  const t = $('#toast'); t.classList.remove('show'); void t.offsetWidth;
  t.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12"/><path d="M6.5 12.5l4 4 7-8"/></svg><span>${esc(msg)}</span>`;
  t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2200);
}
const openSheet = (html, mount) => { $('#sheetBody').innerHTML = html; document.body.classList.add('sheet-open'); mount && mount($('#sheetBody')); };
const closeSheet = () => document.body.classList.remove('sheet-open');
const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); el.focus(); };
const empty = (t, s) => `<div class="empty"><svg viewBox="0 0 140 110" fill="none"><rect x="20" y="30" width="100" height="62" rx="14" fill="var(--soft)" stroke="var(--bd)" stroke-width="2"/><rect x="82" y="52" width="38" height="20" rx="8" fill="#10B981" opacity=".85"/><circle cx="94" cy="62" r="3.5" fill="#fff"/><path d="M34 70h14l7-16 9 26 7-10h8" stroke="#4F46E5" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="112" cy="20" r="5" fill="#F59E0B" opacity=".7"/><circle cx="26" cy="16" r="3" fill="#4F46E5" opacity=".5"/></svg><b>${t}</b><p>${s}</p></div>`;
const moon = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const sun = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
function applyTheme() {
  document.documentElement.dataset.theme = S.settings.theme;
  $('#themeBtn').innerHTML = S.settings.theme === 'dark' ? sun : moon;
  $('meta[name=theme-color]').content = S.settings.theme === 'dark' ? '#0B1730' : '#2563EB';
}

/* ---------- Renderers ---------- */
function renderAlerts() {
  const due = S.subs.filter(s => daysTo(s) <= 2).sort((a, b) => daysTo(a) - daysTo(b));
  $('#alerts').innerHTML = due.map(s => { const d = daysTo(s);
    return `<div class="alert" data-id="${s.id}"><div class="al-t"><span class="bell">🔔</span><div><b>${esc(s.name)} يتجدد ${d <= 0 ? 'اليوم' : d === 1 ? 'غدًا' : 'بعد يومين'}</b><small>${fmt(egp(s))} ج.م${s.cur === 'USD' ? ` (${s.price}$)` : ''}</small></div></div><div class="al-a"><button class="btn sm pri" data-a="renew">تأكيد التجديد</button><button class="btn sm ghost" data-a="stop">إيقاف/إلغاء</button></div></div>`; }).join('');
}
function renderHero() {
  const c = calc(), over = c.budgetEnabled && c.safe < 0, pct = c.budgetEnabled && c.base > 0 ? c.today / c.base : 0;
  count($('#heroNum'), c.budgetEnabled ? Math.abs(c.safe) : c.today);
  $('#heroLbl').textContent = !c.budgetEnabled ? 'مصروفاتك المسجلة اليوم' : over ? 'تجاوزت ميزانية اليوم بمقدار' : 'الآمن للصرف اليوم';
  $('#heroBar').style.width = Math.min(100, pct * 100) + '%';
  $('#hero').className = 'card hero ' + (!c.budgetEnabled ? 'ok' : over ? 'bad' : pct > .8 ? 'warn' : 'ok');
  $('#heroMeta').innerHTML = !c.budgetEnabled
    ? `<span>مصروفات الشهر <b>${fmt(c.spent)}</b> ج.م</span><span>الميزانية غير مفعّلة</span>`
    : `<span>المتبقي بالشهر <b>${c.remaining < 0 ? '−' : ''}${fmt(Math.abs(c.remaining))}</b> ج.م</span><span><b>${c.left}</b> يوم متبقٍ</span>`;
}
function renderQuick() {
  $('#quick').innerHTML = QUICK.map((q, i) => `<button class="qbtn" data-i="${i}"><span>${CATS[q.cat].i}</span>${CATS[q.cat].n}<small>${q.a} ج.م</small></button>`).join('') +
    `<button class="qbtn more" data-i="more"><span>＋</span>مصروف آخر<small>&nbsp;</small></button>`;
}
function renderSummary() {
  const ct = catTotals(), tot = ct.reduce((a, x) => a + x.v, 0), top = ct[0];
  const nx = [...S.subs].sort((a, b) => daysTo(a) - daysTo(b))[0];
  $('#summary').innerHTML = `<div class="card"><small>أعلى فئة إنفاقًا</small>${top ? `<b>${top.i} ${top.n}</b><span class="sub">${Math.round(top.v / tot * 100)}% • ${fmt(top.v)} ج.م</span>` : '<b>—</b><span class="sub">لا توجد مصاريف</span>'}</div>
  <div class="card"><small>أقرب اشتراك</small>${nx ? `<b>${esc(nx.name)}</b><span class="sub">${daysTo(nx) <= 0 ? 'اليوم' : daysTo(nx) === 1 ? 'غدًا' : 'بعد ' + daysTo(nx) + ' يوم'} • ${fmt(egp(nx))} ج.م</span>` : '<b>—</b><span class="sub">لا توجد اشتراكات</span>'}</div>`;
}
let sel = null;
function renderOverview() {
  const ct = catTotals(), tot = ct.reduce((a, x) => a + x.v, 0);
  if (!tot) { $('#v-ov').innerHTML = `<div class="card">${empty('لا مصاريف هذا الشهر', 'أضف أول مصروف لتظهر الرسوم البيانية')}</div>`; return; }
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  const slices = ct.map(d => { const len = d.v / tot * C, s = `<circle class="slice" data-k="${d.k}" cx="100" cy="100" r="${R}" fill="none" stroke="${d.c}" stroke-width="26" stroke-dasharray="0 ${C}" stroke-dashoffset="${-off}" data-len="${len}" data-c="${C}"/>`; off += len; return s; }).join('');
  $('#v-ov').innerHTML = `<div class="card"><div class="donut-wrap" id="dw"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="${R}" fill="none" stroke="var(--soft)" stroke-width="26"/>${slices}</svg><div class="dc" id="dc"></div></div><div class="brk">${ct.map(d => { const lim = (S.settings.catBudgets && S.settings.catBudgets[d.k]) || 0, p = lim ? Math.round(d.v / lim * 100) : 0, warn = lim && p >= 80, over = lim && p >= 100, bc = over ? '#EF4444' : warn ? '#F59E0B' : d.c; return `<div class="brow ${over ? 'over' : warn ? 'warn' : ''}" data-k="${d.k}"><span class="ic" style="background:${d.c}22;width:34px;height:34px;font-size:17px">${d.i}</span><span class="nm">${d.n}${lim ? ` <small style="color:${over ? '#EF4444' : warn ? '#D97706' : 'var(--mu)'}">${p}%${warn ? ' ⚠️' : ''}</small>` : ''}</span><span class="v num">${fmt(d.v)} ج.م<small>${lim ? 'من ' + fmt(lim) : Math.round(d.v / tot * 100) + '%'}</small></span><span class="bar"><i style="width:0;background:${bc}" data-w="${lim ? Math.min(100, p) : d.v / tot * 100}"></i></span></div>`; }).join('')}</div><div class="detail" id="detail" hidden></div></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.slice').forEach(c => { const l = +c.dataset.len; c.style.strokeDasharray = `${Math.max(l - 2, .5)} ${c.dataset.c - l + 2}`; });
    $$('.bar i').forEach(i => i.style.width = i.dataset.w + '%');
  }));
  if (!ct.find(x => x.k === sel)) sel = null;
  pick(sel);
}
function pick(k) {
  sel = k; const ct = catTotals(), tot = ct.reduce((a, x) => a + x.v, 0), d = ct.find(x => x.k === k);
  $('#dw') && $('#dw').classList.toggle('has-sel', !!d);
  $$('.slice').forEach(c => c.classList.toggle('sel', c.dataset.k === k));
  $$('.brow').forEach(c => c.classList.toggle('sel', c.dataset.k === k));
  const dc = $('#dc'); if (!dc) return;
  dc.innerHTML = d ? `<span style="font-size:24px">${d.i}</span><small>${d.n}</small><b class="num">${fmt(d.v)}</b><span>${Math.round(d.v / tot * 100)}% من الإنفاق</span>` : `<small>إجمالي الشهر</small><b class="num">${fmt(tot)}</b><span>ج.م</span>`;
  const det = $('#detail'); det.hidden = !d;
  if (d) det.innerHTML = `<b>آخر مصروفات ${d.n}</b>` + monthExp().filter(e => e.cat === k).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(e => `<div class="dr"><span>${esc(e.title)} <small>${dLabel(e.date)}</small></span><b class="num">${fmt(e.amount)} ج.م</b></div>`).join('');
}
function renderSubs() {
  const tot = S.subs.reduce((a, s) => a + egp(s), 0), list = [...S.subs].sort((a, b) => daysTo(a) - daysTo(b));
  $('#v-subs').innerHTML = `<div class="sub-top"><div><small>إجمالي الاشتراكات شهريًا</small><br><b class="num">${fmt(tot)} ج.م</b></div><button class="btn pri" id="addSub">＋ اشتراك</button></div>` +
    (list.length ? list.map(s => { const d = daysTo(s);
      return `<div class="scard" data-id="${s.id}"><div class="srow"><div><b>${esc(s.name)}</b><br><small>التجديد القادم: ${dLabel(s.renew)}</small></div><div style="text-align:left"><b class="num">${fmt(egp(s))} ج.م</b><br><small class="num">${s.cur === 'USD' ? s.price + '$ × ' + S.settings.rate : 'جنيه مصري'}</small></div></div>
      <div class="srow" style="align-items:center"><div class="seg"><button data-s="keep" class="${s.status === 'keep' ? 'on k' : ''}">إبقاء</button><button data-s="review" class="${s.status === 'review' ? 'on r' : ''}">مراجعة</button></div><span class="pill ${d <= 2 ? 'warn' : ''}" style="margin-top:10px">${d <= 0 ? 'اليوم' : d === 1 ? 'غدًا' : 'بعد ' + d + ' يوم'}</span></div></div>`; }).join('') : empty('لا توجد اشتراكات', 'أضف اشتراكاتك لتتابع تواريخ التجديد'));
}
let fCat = 'all', newId = null;
function renderHistory() {
  const q = $('#q').value.trim().toLowerCase();
  const rows = [...S.expenses].filter(e => (fCat === 'all' || e.cat === fCat) && (!q || e.title.toLowerCase().includes(q) || CATS[e.cat].n.includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  $('#hSum').innerHTML = `<span>${rows.length} عملية</span><b class="num" style="color:var(--tx)">${fmt(rows.reduce((a, e) => a + e.amount, 0))} ج.م</b>`;
  $('#list').innerHTML = rows.length ? rows.map(e => { const c = CATS[e.cat];
    return `<li class="item ${e.id === newId ? 'in' : ''}" data-id="${e.id}"><span class="ic" style="background:${c.c}22">${c.i}</span><div class="mid"><b>${esc(e.title)}</b><small>${c.n} • ${dLabel(e.date)}</small></div><b class="amt num">−${fmt(e.amount)}</b><button class="del" aria-label="حذف"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></li>`; }).join('') : `<li>${empty('لا توجد نتائج', 'جرّب تغيير البحث أو الفلتر')}</li>`;
  newId = null;
}
function renderChips() {
  $('#hChips').innerHTML = `<button class="chip ${fCat === 'all' ? 'on' : ''}" data-k="all">الكل</button>` + Object.entries(CATS).map(([k, c]) => `<button class="chip ${fCat === k ? 'on' : ''}" data-k="${k}">${c.i} ${c.n}</button>`).join('');
}
function render() { renderAlerts(); renderHero(); renderSummary(); renderOverview(); renderSubs(); renderHistory(); renderFinance(); }

/* ---------- Sheets ---------- */
function expenseSheet(e) {
  const ed = !!e; e = e || {title:'', amount:'', cat:'food', date:iso(today())}; let cat = e.cat;
  openSheet(`<h3>${ed ? 'تعديل المصروف' : 'مصروف جديد'}</h3>
  <label>المبلغ (ج.م)<input id="f-a" type="number" inputmode="decimal" min="0" step="any" class="big2 num" value="${e.amount}" placeholder="0"></label>
  <label>الوصف<input id="f-t" value="${esc(e.title)}" placeholder="مثال: غداء"></label>
  <div class="chips" id="f-c">${Object.entries(CATS).map(([k, c]) => `<button type="button" class="chip ${k === cat ? 'on' : ''}" data-k="${k}">${c.i} ${c.n}</button>`).join('')}</div>
  <label>التاريخ<input id="f-d" type="date" value="${e.date}"></label>
  <div class="row-btns"><button class="btn pri grow" id="f-s">${ed ? 'حفظ التعديل' : 'إضافة'}</button>${ed ? '<button class="btn danger" id="f-x">حذف</button>' : ''}</div>`, b => {
    $('#f-c', b).onclick = ev => { const c = ev.target.closest('.chip'); if (!c) return; cat = c.dataset.k; $$('.chip', b).forEach(x => x.classList.toggle('on', x === c)); };
    $('#f-s', b).onclick = () => {
      const a = parseFloat($('#f-a', b).value); if (!(a > 0)) return shake($('#f-a', b));
      const rec = {id:ed ? e.id : uid(), title:$('#f-t', b).value.trim() || CATS[cat].n, amount:a, cat, date:$('#f-d', b).value || iso(today())};
      if (ed) S.expenses[S.expenses.findIndex(x => x.id === e.id)] = rec; else { S.expenses.push(rec); newId = rec.id; }
      save(); closeSheet(); render(); toast(ed ? 'تم حفظ التعديل' : 'تمت إضافة المصروف');
    };
    ed && ($('#f-x', b).onclick = () => { closeSheet(); delExpense(e.id); });
  });
}
function subSheet(s) {
  const ed = !!s; s = s || {name:'', price:'', cur:'EGP', renew:iso(addDays(today(), 7)), status:'keep'}; let cur = s.cur, st = s.status;
  openSheet(`<h3>${ed ? 'تعديل الاشتراك' : 'اشتراك جديد'}</h3>
  <label>اسم الخدمة<input id="s-n" value="${esc(s.name)}" placeholder="مثال: Netflix"></label>
  <label>السعر الشهري<input id="s-p" type="number" inputmode="decimal" min="0" step="any" class="big2 num" value="${s.price}" placeholder="0"></label>
  <div class="seg" id="s-c" style="margin:0 0 6px"><button type="button" data-v="EGP" class="${cur === 'EGP' ? 'on' : ''}">ج.م EGP</button><button type="button" data-v="USD" class="${cur === 'USD' ? 'on' : ''}">$ USD</button></div>
  <p class="hint num" id="s-h"></p>
  <label>تاريخ التجديد القادم<input id="s-d" type="date" value="${s.renew}"></label>
  <div class="seg" id="s-s" style="margin:0 0 16px"><button type="button" data-v="keep" class="${st === 'keep' ? 'on k' : ''}">إبقاء</button><button type="button" data-v="review" class="${st === 'review' ? 'on r' : ''}">مراجعة</button></div>
  <div class="row-btns"><button class="btn pri grow" id="s-s2">${ed ? 'حفظ' : 'إضافة'}</button>${ed ? '<button class="btn danger" id="s-x">حذف</button>' : ''}</div>`, b => {
    const hint = () => { const p = parseFloat($('#s-p', b).value) || 0; $('#s-h', b).textContent = cur === 'USD' ? `≈ ${fmt(p * S.settings.rate)} ج.م (سعر الصرف ${S.settings.rate})` : ''; };
    $('#s-p', b).oninput = hint; hint();
    $('#s-c', b).onclick = ev => { const x = ev.target.closest('button'); if (!x) return; cur = x.dataset.v; $$('button', $('#s-c', b)).forEach(y => y.classList.toggle('on', y === x)); hint(); };
    $('#s-s', b).onclick = ev => { const x = ev.target.closest('button'); if (!x) return; st = x.dataset.v; $$('button', $('#s-s', b)).forEach(y => y.className = y === x ? 'on ' + (st === 'keep' ? 'k' : 'r') : ''); };
    $('#s-s2', b).onclick = () => {
      const n = $('#s-n', b).value.trim(), p = parseFloat($('#s-p', b).value);
      if (!n) return shake($('#s-n', b)); if (!(p > 0)) return shake($('#s-p', b));
      const rec = {id:ed ? s.id : uid(), name:n, price:p, cur, renew:$('#s-d', b).value || iso(today()), status:st};
      if (ed) S.subs[S.subs.findIndex(x => x.id === s.id)] = rec; else S.subs.push(rec);
      save(); closeSheet(); render(); toast(ed ? 'تم حفظ الاشتراك' : 'تمت إضافة الاشتراك');
    };
    ed && ($('#s-x', b).onclick = () => { S.subs = S.subs.filter(x => x.id !== s.id); save(); closeSheet(); render(); toast('تم حذف الاشتراك'); });
  });
}
function settingsSheet() {
  openSheet(`<h3>الإعدادات</h3>
  <label>الميزانية الشهرية (ج.م)<input id="g-b" type="number" inputmode="decimal" min="0" class="num" value="${S.settings.budget}"><small class="hint">اكتب 0 لإلغاء تحديد ميزانية شهرية.</small></label>
  <label>سعر الدولار (جنيه لكل 1$)<input id="g-r" type="number" inputmode="decimal" min="0" step="any" class="num" value="${S.settings.rate}"></label>
  <div class="row-btns"><button class="btn pri grow" id="g-s">حفظ</button><button class="btn ghost grow" id="g-c">إدارة التصنيفات</button></div>
  <div class="row-btns"><button class="btn danger grow" id="g-x">إعادة ضبط البيانات التجريبية</button></div>
  <div class="row-btns"><button class="btn ghost grow" id="g-export">تصدير نسخة احتياطية</button><button class="btn ghost grow" id="g-import">استعادة نسخة</button></div>
  <input id="g-file" type="file" accept="application/json,.json" hidden>`, b => {
    $('#g-s', b).onclick = () => {
      const bu = parseFloat($('#g-b', b).value), r = parseFloat($('#g-r', b).value);
      if (!Number.isFinite(bu) || bu < 0) return shake($('#g-b', b)); if (!(r > 0)) return shake($('#g-r', b));
      S.settings.budget = bu; S.settings.rate = r; save(); closeSheet(); render(); toast('تم حفظ الإعدادات');
    };
    $('#g-c', b).onclick = catList;
    $('#g-x', b).onclick = () => { if (!confirm('سيتم حذف كل بياناتك واستبدالها ببيانات تجريبية. متابعة؟')) return; S = seed(S.settings.theme); sel = null; save(); closeSheet(); render(); toast('تمت إعادة الضبط'); };
    $('#g-export', b).onclick = () => {
      const backup = {app:'masrofy',version:1,exportedAt:new Date().toISOString(),data:S,extra:X,categories:CATS};
      const blob = new Blob([JSON.stringify(backup,null,2)], {type:'application/json'});
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href=url; a.download='masrofy-backup-'+iso(today())+'.json'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000); toast('تم تجهيز النسخة الاحتياطية');
    };
    $('#g-import', b).onclick = () => $('#g-file', b).click();
    $('#g-file', b).onchange = async ev => {
      const file=ev.target.files && ev.target.files[0]; if(!file) return;
      try {
        const raw=JSON.parse(await file.text()), data=raw.data || raw;
        if(data.v!==1 || !Array.isArray(data.expenses) || !Array.isArray(data.subs) || !data.settings) throw new Error('invalid');
        if(!confirm('استعادة النسخة ستستبدل البيانات الحالية. هل صدّرت نسخة من بياناتك الحالية؟ متابعة؟')) return;
        S=data; X=(raw.extra && Array.isArray(raw.extra.incomes) && Array.isArray(raw.extra.goals)) ? raw.extra : {incomes:[],goals:[]}; saveExtra();
        if(raw.categories && raw.categories.food && raw.categories.other){
          Object.keys(CATS).forEach(k=>delete CATS[k]); Object.assign(CATS,raw.categories);
          localStorage.setItem(CK,JSON.stringify(CATS));
        }
        save(); closeSheet(); applyTheme(); renderQuick(); renderChips(); render(); toast('تمت استعادة النسخة بنجاح');
      } catch(err) { toast('ملف النسخة غير صالح أو تالف'); }
      finally { ev.target.value=''; }
    };
  });
}
function delExpense(id) {
  const li = $(`.item[data-id="${id}"]`);
  const done = () => { S.expenses = S.expenses.filter(e => e.id !== id); save(); render(); toast('تم حذف المصروف'); };
  if (li) { li.classList.add('out'); setTimeout(done, 300); } else done();
}

/* ---------- التصنيفات الخاصة بي ---------- */
const CK = 'msr_cats';
try {
  const x = JSON.parse(localStorage.getItem(CK));
  if (x && x.food && x.other) {
    Object.keys(CATS).forEach(k => delete CATS[k]);
    Object.assign(CATS, x);
  }
} catch (e) {}

const fixQuick = () => {
  for (let i = QUICK.length - 1; i >= 0; i--) {
    if (!CATS[QUICK[i].cat]) QUICK.splice(i, 1);
  }
};
const saveCats = () => {
  localStorage.setItem(CK, JSON.stringify(CATS));
  save();
  fixQuick();
  renderQuick();
  renderChips();
  render();
};
const cleanCat = v => String(v || '').replace(/[<>&"']/g, '').trim();
const ensureBudgets = () => {
  S.settings = S.settings || {};
  S.settings.catBudgets = S.settings.catBudgets || {};
  return S.settings.catBudgets;
};
fixQuick();

function catList() {
  const budgets = ensureBudgets();
  const m = {};
  monthExp().forEach(e => { m[e.cat] = (m[e.cat] || 0) + e.amount; });

  const rows = Object.entries(CATS).map(([k, c]) => {
    const lim = Number(budgets[k]) || 0;
    const spent = Number(m[k]) || 0;
    const rem = lim - spent;
    const warn = lim > 0 && spent / lim >= 0.8 ? ' ⚠️' : '';
    return `<div class="row-btns"><button class="btn ghost grow" data-k="${k}">${esc(c.i)} ${esc(c.n)}${warn} — المتبقي ${fmt(rem)} من ${fmt(lim)}</button></div>`;
  }).join('');

  openSheet(
    `<h3>تصنيفاتي</h3>${rows}<div class="row-btns"><button class="btn pri grow" data-new="1">＋ تصنيف جديد</button></div>`,
    b => {
      $$('[data-k]', b).forEach(x => { x.onclick = () => catForm(x.dataset.k); });
      const addBtn = $('[data-new]', b);
      if (addBtn) addBtn.onclick = () => catForm('');
    }
  );
}

function catForm(k) {
  const budgets = ensureBudgets();
  const c = CATS[k] || { n: '', i: '📌' };
  const lim = Number(budgets[k]) || 0;

  openSheet(`<h3>${k ? 'تعديل التصنيف' : 'تصنيف جديد'}</h3>
  <label>الاسم<input id="c-n" value="${esc(cleanCat(c.n))}"></label>
  <label>الأيقونة (إيموجي)<input id="c-i" value="${esc(cleanCat(c.i))}"></label>
  <label>المبلغ المخصص (ج.م)<input id="c-b" type="number" inputmode="decimal" class="num" value="${lim}"></label>
  <label>إضافة أموال (ج.م)<input id="c-a" type="number" inputmode="decimal" class="num" placeholder="0"></label>
  <div class="row-btns"><button class="btn pri grow" id="c-s">حفظ</button>${k && k !== 'food' && k !== 'other' ? '<button class="btn danger" id="c-x">حذف</button>' : ''}</div>`, b => {
    $('#c-s', b).onclick = () => {
      const n = cleanCat($('#c-n', b).value);
      if (!n) return shake($('#c-n', b));
      const id = k || ('c' + uid());
      const palette = ['#2563EB', '#10B981', '#F59E0B', '#DB2777'];
      CATS[id] = {
        n,
        i: cleanCat($('#c-i', b).value) || '📌',
        c: c.c || palette[Object.keys(CATS).length % palette.length]
      };
      const baseLim = parseFloat($('#c-b', b).value) || 0;
      const addAmt = parseFloat($('#c-a', b).value) || 0;
      budgets[id] = Math.max(0, baseLim + addAmt);
      saveCats();
      catList();
      toast('تم الحفظ');
    };

    const x = $('#c-x', b);
    if (x) x.onclick = () => {
      if (!confirm('حذف التصنيف؟ مصاريفه تتحول إلى "أخرى".')) return;
      S.expenses.forEach(e => { if (e.cat === k) e.cat = 'other'; });
      delete CATS[k];
      delete budgets[k];
      fCat = 'all';
      sel = null;
      saveCats();
      catList();
      toast('تم الحذف');
    };
  });
}


/* ---------- Income, savings goals and reports; separate key preserves msr_v1 ---------- */
const EXTRA_KEY='msr_extra_v1';
function loadExtra(){try{const x=JSON.parse(localStorage.getItem(EXTRA_KEY));if(x&&Array.isArray(x.incomes)&&Array.isArray(x.goals))return x;}catch(e){}return {incomes:[],goals:[]};}
let X=loadExtra();
const saveExtra=()=>{try{localStorage.setItem(EXTRA_KEY,JSON.stringify(X));}catch(e){toast('تعذر حفظ البيانات على الجهاز');}};
const monthKey=d=>d.slice(0,7);
const monthIncome=()=>X.incomes.filter(x=>monthKey(x.date)===iso(today()).slice(0,7)).reduce((a,x)=>a+x.amount,0);
function renderFinance(){
 const inc=monthIncome(),exp=monthExp().reduce((a,x)=>a+x.amount,0),net=inc-exp;
 const months=Array.from({length:6},(_,i)=>{const d=new Date(today().getFullYear(),today().getMonth()-5+i,1);return {key:iso(d).slice(0,7),label:d.toLocaleDateString('ar-EG',{month:'short'}),income:0,expense:0};});
 months.forEach(x=>{x.income=X.incomes.filter(v=>monthKey(v.date)===x.key).reduce((a,v)=>a+v.amount,0);x.expense=S.expenses.filter(v=>monthKey(v.date)===x.key).reduce((a,v)=>a+v.amount,0);});
 const max=Math.max(1,...months.flatMap(x=>[x.income,x.expense]));
 const recent=[...X.incomes].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
 const goals=X.goals.map(g=>{const p=g.target>0?Math.min(100,g.saved/g.target*100):0;return '<div class="goal-row" data-goal="'+esc(g.id)+'"><div class="goal-top"><div><b>🎯 '+esc(g.name)+'</b><small>'+fmt(g.saved)+' من '+fmt(g.target)+' ج.م</small></div><b>'+Math.round(p)+'%</b></div><div class="goal-track"><i style="width:'+p+'%"></i></div><div class="goal-foot"><small>'+(g.date?'الموعد: '+dLabel(g.date):'بدون موعد محدد')+'</small><button class="text-action" data-contribute="'+esc(g.id)+'">＋ أضف ادخار</button></div></div>';}).join('');
 const bars=months.map(x=>'<div class="month-col"><div class="bar-pair"><i class="income-bar" style="height:'+Math.max(x.income?4:0,x.income/max*100)+'%"></i><i class="expense-bar" style="height:'+Math.max(x.expense?4:0,x.expense/max*100)+'%"></i></div><small>'+x.label+'</small></div>').join('');
 const incomes=recent.map(x=>'<div class="income-row"><span class="income-icon">＋</span><div><b>'+esc(x.title)+'</b><small>'+dLabel(x.date)+'</small></div><strong>+'+fmt(x.amount)+' ج.م</strong></div>').join('');
 $('#v-fin').innerHTML='<div class="finance-head"><div><small>ملخص الشهر الحالي</small><h2>تحليلك المالي</h2></div><span class="pill">'+new Date().toLocaleDateString('ar-EG',{month:'long',year:'numeric'})+'</span></div>'+
 '<div class="finance-grid"><div class="fin-stat"><small>الدخل المسجل</small><b>'+fmt(inc)+' <small>ج.م</small></b></div><div class="fin-stat"><small>المصروفات</small><b>'+fmt(exp)+' <small>ج.م</small></b></div><div class="fin-stat wide"><small>الصافي المسجل</small><b class="'+(net<0?'negative':'positive')+'">'+(net<0?'−':'')+fmt(Math.abs(net))+' <small>ج.م</small></b><span>'+(inc?(net>=0?'متبقي من دخلك':'مصروفاتك أعلى من دخلك'):'أضف دخلك لاحتساب الصافي')+'</span></div></div>'+
 '<div class="fin-actions"><button class="btn pri" id="addIncome">＋ إضافة دخل</button><button class="btn ghost" id="addGoal">＋ هدف ادخار</button></div>'+
 '<section class="fin-panel"><div class="panel-title"><b>مقارنة آخر 6 أشهر</b><small>الدخل مقابل المصروفات</small></div><div class="legend"><span><i class="income-dot"></i>الدخل</span><span><i class="expense-dot"></i>المصروفات</span></div><div class="month-bars">'+bars+'</div></section>'+
 '<section class="fin-panel"><div class="panel-title"><b>أهداف الادخار</b><small>'+X.goals.length+' أهداف</small></div>'+(goals||empty('لا توجد أهداف بعد','أنشئ هدفاً مثل شراء جهاز أو صندوق طوارئ'))+'</section>'+
 '<section class="fin-panel"><div class="panel-title"><b>آخر الدخل المضاف</b><small>'+X.incomes.length+' عملية إجمالاً</small></div>'+(incomes||empty('لا يوجد دخل مسجل','أضف راتبك أو أي دخل آخر'))+'</section>'+
 '<p class="finance-note">الأرقام تعتمد على الدخل الذي تسجله يدوياً والمصروفات المحفوظة في التطبيق. لا تتم مزامنة الحسابات البنكية.</p>';
}
function incomeSheet(){
 openSheet('<h3>إضافة دخل</h3><label>مصدر الدخل<input id="i-title" placeholder="مثال: مصروف شهري أو عمل"></label><label>المبلغ (ج.م)<input id="i-amount" type="number" inputmode="decimal" min="0" step="any" class="big2" placeholder="0"></label><label>التاريخ<input id="i-date" type="date" value="'+iso(today())+'"></label><button class="btn pri grow" id="i-save">حفظ الدخل</button>',b=>{
  $('#i-save',b).onclick=()=>{const title=$('#i-title',b).value.trim(),amount=Number($('#i-amount',b).value),date=$('#i-date',b).value||iso(today());if(!title)return shake($('#i-title',b));if(!(amount>0)||!Number.isFinite(amount))return shake($('#i-amount',b));X.incomes.push({id:uid(),title,amount,date});saveExtra();closeSheet();renderFinance();toast('تم تسجيل الدخل');};
 });
}
function goalSheet(){
 openSheet('<h3>هدف ادخار جديد</h3><label>اسم الهدف<input id="goal-name" placeholder="مثال: صندوق الطوارئ"></label><label>المبلغ المستهدف (ج.م)<input id="goal-target" type="number" min="1" step="any" inputmode="decimal" class="big2" placeholder="10000"></label><label>الموعد المستهدف (اختياري)<input id="goal-date" type="date" min="'+iso(today())+'"></label><button class="btn pri grow" id="goal-save">إنشاء الهدف</button>',b=>{
  $('#goal-save',b).onclick=()=>{const name=$('#goal-name',b).value.trim(),target=Number($('#goal-target',b).value),date=$('#goal-date',b).value;if(!name)return shake($('#goal-name',b));if(!(target>0)||!Number.isFinite(target))return shake($('#goal-target',b));X.goals.push({id:uid(),name,target,saved:0,date});saveExtra();closeSheet();renderFinance();toast('تم إنشاء هدف الادخار');};
 });
}
function contributeSheet(id){
 const g=X.goals.find(x=>x.id===id);if(!g)return;
 openSheet('<h3>إضافة ادخار: '+esc(g.name)+'</h3><p class="hint">المتبقي لتحقيق الهدف: '+fmt(Math.max(0,g.target-g.saved))+' ج.م</p><label>المبلغ المضاف (ج.م)<input id="contrib-amount" type="number" min="0" step="any" inputmode="decimal" class="big2" placeholder="0"></label><div class="row-btns"><button class="btn pri grow" id="contrib-save">تسجيل الادخار</button><button class="btn danger" id="goal-delete">حذف الهدف</button></div>',b=>{
  $('#contrib-save',b).onclick=()=>{const n=Number($('#contrib-amount',b).value);if(!(n>0)||!Number.isFinite(n))return shake($('#contrib-amount',b));g.saved+=n;saveExtra();closeSheet();renderFinance();toast('تم تحديث هدفك');};
  $('#goal-delete',b).onclick=()=>{if(!confirm('هل تريد حذف هدف الادخار؟'))return;X.goals=X.goals.filter(x=>x.id!==id);saveExtra();closeSheet();renderFinance();toast('تم حذف الهدف');};
 });
}

/* ---------- Events ---------- */
$('#alerts').onclick = ev => {
  const btn = ev.target.closest('[data-a]'); if (!btn) return;
  const box = btn.closest('.alert'), s = S.subs.find(x => x.id === box.dataset.id); if (!s) return;
  box.classList.add('out');
  setTimeout(() => {
    if (btn.dataset.a === 'renew') { s.renew = addMonth(s.renew); toast(`تم تجديد ${s.name}`); }
    else { S.subs = S.subs.filter(x => x.id !== s.id); toast(`تم إيقاف ${s.name}`); }
    save(); render();
  }, 300);
};
$('#quick').onclick = ev => {
  const b = ev.target.closest('.qbtn'); if (!b) return;
  if (b.dataset.i === 'more') return expenseSheet();
  const q = QUICK[+b.dataset.i], rec = {id:uid(), title:CATS[q.cat].n, amount:q.a, cat:q.cat, date:iso(today())};
  S.expenses.push(rec); newId = rec.id; save(); render(); toast(`${CATS[q.cat].n} −${q.a} ج.م`);
};
$('#v-ov').onclick = ev => { const t = ev.target.closest('[data-k]'); if (t) pick(sel === t.dataset.k ? null : t.dataset.k); };
$('#v-subs').onclick = ev => {
  if (ev.target.closest('#addSub')) return subSheet();
  const card = ev.target.closest('.scard'); if (!card) return;
  const s = S.subs.find(x => x.id === card.dataset.id), sb = ev.target.closest('[data-s]');
  if (sb) { s.status = sb.dataset.s; save(); renderSubs(); toast(s.status === 'keep' ? 'تم الإبقاء على الاشتراك' : 'وُضع للمراجعة'); }
  else subSheet(s);
};
$('#list').onclick = ev => {
  const li = ev.target.closest('.item'); if (!li) return;
  if (ev.target.closest('.del')) return delExpense(li.dataset.id);
  expenseSheet(S.expenses.find(e => e.id === li.dataset.id));
};
$('#q').oninput = renderHistory;
$('#hChips').onclick = ev => { const c = ev.target.closest('.chip'); if (!c) return; fCat = c.dataset.k; renderChips(); renderHistory(); };
$('#backdrop').onclick = closeSheet;
document.addEventListener('keydown', e => e.key === 'Escape' && closeSheet());
$('#setBtn').onclick = settingsSheet;
$('#themeBtn').onclick = () => { S.settings.theme = S.settings.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); };
function setView(i) {
  $$('.view').forEach((v, k) => v.classList.toggle('on', k === i));
  $$('#nav button').forEach((b, k) => b.classList.toggle('on', k === i));
  $('#ind').style.transform = `translateX(${-i * 100}%)`;
  if (i === 0) renderOverview();
  if (i === 2) renderFinance();
}
$('#nav').onclick = ev => { const b = ev.target.closest('button'); if (b) setView(+b.dataset.i); };
$('#v-fin').onclick = ev => { if(ev.target.closest('#addIncome')) return incomeSheet(); if(ev.target.closest('#addGoal')) return goalSheet(); const add=ev.target.closest('[data-contribute]'); if(add) contributeSheet(add.dataset.contribute); };

/* ---------- Init ---------- */
applyTheme(); renderQuick(); renderChips(); render(); setView(0); save();
if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
