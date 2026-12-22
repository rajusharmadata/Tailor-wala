'use strict';
/* Tailor Wala order book. Everything runs in the browser; orders are
   kept in localStorage under one key so the book survives a reload. */

// Sample starting prices (₹) — edit these to the shop's real rates.
const SERVICES = [
  { id: 'shirt',    name: 'Shirt',              includes: 'Full/half sleeve, one pocket', price: 450 },
  { id: 'pant',     name: 'Pant / trouser',     includes: 'Pleated or plain, side pockets', price: 550 },
  { id: 'kurta',    name: 'Kurta',              includes: 'Band or round neck, side slit', price: 600 },
  { id: 'kurta-pajama', name: 'Kurta-pajama set', includes: 'Kurta with pajama or churidar', price: 950 },
  { id: 'blouse',   name: 'Blouse',             includes: 'Simple cut, with lining extra', price: 400 },
  { id: 'suit',     name: 'Salwar suit set',    includes: 'Kameez + salwar/churidar', price: 900 },
  { id: 'sherwani', name: 'Sherwani / bandhgala', includes: 'With lining, trial included', price: 3500 },
  { id: 'blazer',   name: 'Blazer',             includes: 'Half canvas, trial included', price: 2800 },
];
const ALTERATIONS = [
  ['Pant length shortening', 120], ['Waist in/out (pant or skirt)', 150],
  ['Shirt sleeve shortening', 120], ['Zip replacement', 180],
  ['Blouse fitting', 200], ['Hem / fall pico (saree)', 150],
];
const STATUSES = ['Booked', 'Cutting', 'Stitching', 'Ready', 'Delivered'];
const KEY = 'tailor-wala-orders-v1';
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

const $ = (s) => document.querySelector(s);
let orders = load();

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
  catch { return []; }
}
function save() { localStorage.setItem(KEY, JSON.stringify(orders)); }
function nextSlip() { return orders.reduce((m, o) => Math.max(m, o.slip), 100) + 1; }
function service(id) { return SERVICES.find((s) => s.id === id) || SERVICES[0]; }
function esc(t) { const d = document.createElement('div'); d.textContent = t ?? ''; return d.innerHTML; }

function renderPrices() {
  $('#price-rows').innerHTML = SERVICES.map((s) => `
    <tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.includes)}</td>
    <td class="num">${inr.format(s.price)}</td>
    <td><button type="button" class="pick" data-pick="${s.id}">Book</button></td></tr>`).join('');
  $('#alteration-list').innerHTML = ALTERATIONS.map(([n, p]) =>
    `<li><span>${esc(n)}</span><b>${inr.format(p)}</b></li>`).join('');
  $('#service-select').innerHTML = SERVICES.map((s) =>
    `<option value="${s.id}">${esc(s.name)} — from ${inr.format(s.price)}</option>`).join('');
}

function renderEstimate() {
  const form = $('#order-form');
  const s = service(form.service.value);
  const advance = Math.max(0, Number(form.advance.value) || 0);
  $('#estimate').textContent =
    `Estimate ${inr.format(s.price)} · advance ${inr.format(advance)} · balance on delivery ${inr.format(Math.max(0, s.price - advance))}`;
  $('#next-slip').textContent = `Slip no. ${nextSlip()}`;
}

function renderOrders() {
  const q = $('#search').value.trim().toLowerCase();
  const status = $('#status-filter').value;
  const shown = orders.filter((o) =>
    (!status || o.status === status) &&
    (!q || `${o.customer} ${o.phone} ${o.slip}`.toLowerCase().includes(q)));
  const pending = orders.filter((o) => o.status !== 'Delivered').length;
  const balance = orders.filter((o) => o.status !== 'Delivered')
    .reduce((sum, o) => sum + Math.max(0, o.price - o.advance), 0);
  $('#book-summary').textContent = orders.length
    ? `${pending} order(s) still in the shop · ${inr.format(balance)} balance to collect.`
    : '';
  $('#orders').innerHTML = shown.length ? shown.map((o) => {
    const m = [['Chest', o.chest], ['Waist', o.waist], ['Length', o.length], ['Sleeve', o.sleeve]]
      .filter(([, v]) => v).map(([k, v]) => `${k} ${v}″`).join(' · ');
    const due = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
      .format(new Date(o.delivery + 'T00:00:00'));
    return `<article class="order">
      <span class="no">${o.slip}</span>
      <div>
        <p><strong>${esc(o.customer)}</strong> — ${esc(service(o.service).name)}
           <span class="status">${esc(o.status)}</span></p>
        <p class="meta">${esc(o.phone)} · delivery ${due} · ${inr.format(o.price)},
           advance ${inr.format(o.advance)}, balance ${inr.format(Math.max(0, o.price - o.advance))}</p>
        ${m ? `<p class="meta">${esc(m)}</p>` : ''}
        ${o.notes ? `<p class="meta">Note: ${esc(o.notes)}</p>` : ''}
      </div>
      <div class="actions">
        ${o.status !== 'Delivered'
          ? `<button type="button" data-advance="${o.slip}">Move to ${STATUSES[STATUSES.indexOf(o.status) + 1]}</button>` : ''}
        <button type="button" class="remove" data-remove="${o.slip}">Remove</button>
      </div>
    </article>`;
  }).join('')
    : `<p class="empty">${orders.length ? 'No order matches that search.' :
        'The book is empty. Write the first order on the slip above — it will appear here with its slip number.'}</p>`;
}

$('#price-rows').addEventListener('click', (e) => {
  const id = e.target.dataset.pick;
  if (!id) return;
  $('#order-form').service.value = id;
  renderEstimate();
  $('#order-form').customer.focus();
});

$('#order-form').addEventListener('input', renderEstimate);
$('#order-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const customer = String(f.get('customer')).trim();
  const phone = String(f.get('phone')).trim();
  const delivery = String(f.get('delivery'));
  const err = $('#form-error');
  const problem = !customer ? 'Write the customer name on the slip.'
    : phone.replace(/\D/g, '').length < 10 ? 'Mobile number should have at least 10 digits.'
    : !delivery ? 'Pick a delivery date — that is the promise on the slip.'
    : '';
  err.hidden = !problem;
  err.textContent = problem;
  if (problem) return;
  orders.unshift({
    slip: nextSlip(), customer, phone, delivery,
    service: String(f.get('service')), price: service(String(f.get('service'))).price,
    advance: Math.max(0, Number(f.get('advance')) || 0),
    chest: f.get('chest'), waist: f.get('waist'), length: f.get('length'), sleeve: f.get('sleeve'),
    notes: String(f.get('notes')).trim(), status: 'Booked',
  });
  save();
  e.target.reset();
  renderEstimate(); renderOrders();
  $('#book-heading').scrollIntoView({ behavior: 'smooth' });
});

$('#orders').addEventListener('click', (e) => {
  const adv = e.target.dataset.advance, rem = e.target.dataset.remove;
  if (adv) {
    const o = orders.find((x) => x.slip === Number(adv));
    if (o) o.status = STATUSES[Math.min(STATUSES.length - 1, STATUSES.indexOf(o.status) + 1)];
  } else if (rem) {
    if (!confirm(`Remove slip ${rem} from the book?`)) return;
    orders = orders.filter((x) => x.slip !== Number(rem));
  } else return;
  save(); renderOrders(); renderEstimate();
});
$('#search').addEventListener('input', renderOrders);
$('#status-filter').addEventListener('change', renderOrders);

renderPrices(); renderEstimate(); renderOrders();
