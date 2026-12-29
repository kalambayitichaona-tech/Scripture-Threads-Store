const CONFIG = window.STORE_CONFIG || {};
let supabaseClient = null;
if ((CONFIG.SUPABASE_URL || '').startsWith('http') && window.supabase) {
  supabaseClient = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SHAPES = {
  'Classic Tee': 'M115 35 L155 20 Q200 45 245 20 L285 35 L375 95 L340 165 L290 135 L290 430 L110 430 L110 135 L60 165 L25 95 Z',
  'Oversized Tee': 'M105 40 L152 22 Q200 48 248 22 L295 40 L385 130 L340 205 L310 180 L310 440 L90 440 L90 180 L60 205 L15 130 Z'
};

const products = [
  { id: 1, name: 'Faith Over Fear Tee', verse: '2 Timothy 1:7', color: 'Midnight Black', bg: '#1c1917', text: '#ffffff', price: 28 },
  { id: 2, name: 'Still Waters Heavy Tee', verse: 'Psalm 23:2', color: 'Desert Sand', bg: '#e7dcc8', text: '#1c1917', price: 30 },
  { id: 3, name: 'Unshakable Courage Tee', verse: 'Joshua 1:9', color: 'Forest Olive', bg: '#1e3a2f', text: '#f5f5f4', price: 28 },
  { id: 4, name: 'Grace Abounds Oversized Tee', verse: '2 Corinthians 12:9', color: 'Pure White', bg: '#ffffff', text: '#1c1917', price: 34 }
];

let customState = {
  garment: 'Classic Tee',
  price: 28,
  fabricHex: '#1c1917',
  inkHex: '#ffffff',
  colorName: 'Midnight Black',
  verse: 'I can do all things through Christ who gives me strength.',
  reference: 'Philippians 4:13',
  fontClass: 'font-serif-verse'
};

let cart = [];
try {
  const saved = JSON.parse(localStorage.getItem('scripture_cart') || '[]');
  if (Array.isArray(saved)) cart = saved.filter(i => !String(i.title).includes('Hoodie'));
} catch (e) {}

function renderProducts() {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = products.map(p => `
    <div class="bg-stone-50 border border-stone-200 rounded-2xl overflow-hidden flex flex-col">
      <div class="h-52 flex flex-col items-center justify-center p-6 text-center border-b border-stone-200" style="background-color:${p.bg}; color:${p.text};">
        <span class="font-serif-verse text-lg font-bold leading-snug">${p.verse}</span>
        <span class="text-xs opacity-75 mt-2">${p.color}</span>
      </div>
      <div class="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div class="flex justify-between items-start gap-2">
            <h3 class="font-bold text-base">${p.name}</h3>
            <span class="font-bold text-stone-900">$${p.price}</span>
          </div>
          <p class="text-xs text-stone-500 mt-1">100% Cotton • Unisex Fit</p>
        </div>
        <div class="mt-4 flex gap-2">
          <select id="size-${p.id}" class="border border-stone-300 rounded-lg px-2.5 py-2 text-xs bg-white">
            <option value="S">S</option>
            <option value="M" selected>M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
          </select>
          <button onclick="addProductToCart(${p.id})" class="flex-1 bg-stone-900 text-white text-xs font-semibold py-2.5 rounded-lg hover:bg-stone-800 transition">
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function selectGarment(name, price, btn) {
  customState.garment = name;
  customState.price = price;
  const key = SHAPES[name] ? name : 'Classic Tee';
  document.getElementById('garment-path').setAttribute('d', SHAPES[key]);
  document.getElementById('preview-label-garment').textContent = name;
  document.getElementById('custom-price-label').textContent = `$${price}`;
  document.querySelectorAll('.garment-btn').forEach(b => {
    b.classList.remove('border-2', 'border-stone-900', 'bg-stone-900', 'text-white');
    b.classList.add('border', 'border-stone-300');
  });
  btn.classList.remove('border', 'border-stone-300');
  btn.classList.add('border-2', 'border-stone-900', 'bg-stone-900', 'text-white');
}

function selectColor(fabricHex, inkHex, colorName, btn) {
  document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('ring-2', 'ring-stone-900'));
  btn.classList.add('ring-2', 'ring-stone-900');
  customState.fabricHex = fabricHex;
  customState.inkHex = inkHex;
  customState.colorName = colorName;
  document.getElementById('garment-svg').setAttribute('fill', fabricHex);
  document.getElementById('preview-print-box').style.color = inkHex;
}

const PRESETS = {
  "BSB": [
    "I can do all things through Christ who gives me strength.|Philippians 4:13",
    "Do not be afraid; do not be discouraged, for the LORD your God is with you wherever you go.|Joshua 1:9",
    "The LORD is my shepherd; I shall not want.|Psalm 23:1",
    "For we walk by faith, not by sight.|2 Corinthians 5:7",
    "Be still and know that I am God.|Psalm 46:10"
  ],
  "KJV": [
    "I can do all things through Christ which strengtheneth me.|Philippians 4:13",
    "Be strong and of a good courage; be not afraid, neither be thou dismayed.|Joshua 1:9",
    "The LORD is my shepherd; I shall not want.|Psalm 23:1",
    "For we walk by faith, not by sight.|2 Corinthians 5:7",
    "Be still, and know that I am God.|Psalm 46:10"
  ]
};

function applyTranslation() {
  const list = PRESETS[document.getElementById('translation-select').value];
  Array.from(document.getElementById('preset-select').options).forEach((o, i) => o.value = list[i]);
  applyPresetVerse();
}

function applyPresetVerse() {
  const val = document.getElementById('preset-select').value;
  const [verse, ref] = val.split('|');
  document.getElementById('custom-verse-input').value = verse;
  document.getElementById('custom-ref-input').value = ref;
  updateCustomText();
}

function updateCustomText() {
  const verse = document.getElementById('custom-verse-input').value.trim();
  const ref = document.getElementById('custom-ref-input').value.trim();
  customState.verse = verse || 'Your Bible Verse Here';
  customState.reference = ref;
  document.getElementById('preview-verse-text').textContent = customState.verse;
  document.getElementById('preview-verse-ref').textContent = customState.reference;
}

function updateFontStyle() {
  const fontClass = document.getElementById('font-select').value;
  const textEl = document.getElementById('preview-verse-text');
  textEl.classList.remove('font-serif-verse', 'font-bold-verse', 'font-minimal-verse');
  textEl.classList.add(fontClass);
  customState.fontClass = fontClass;
}

// Label only verses that still match a preset exactly.
function translationOf(verse) {
  const chosen = document.getElementById('translation-select').value;
  return PRESETS[chosen].some(p => p.split('|')[0] === verse) ? ` (${chosen})` : '';
}

function addCustomDesignToCart() {
  const size = document.getElementById('custom-size-select').value;
  cart.push({
    title: `Custom ${customState.garment} (${customState.reference || 'Custom Verse'})`,
    details: `${customState.colorName} • Size ${size} • “${customState.verse}”${translationOf(customState.verse)}`,
    font: customState.fontClass,
    fit: customState.garment.includes('Oversized') ? 'oversized' : 'classic',
    price: customState.price,
    qty: 1
  });
  saveAndRenderCart();
  toggleCart(true);
}

function addProductToCart(id) {
  const p = products.find(item => item.id === id);
  const size = document.getElementById(`size-${id}`).value;
  cart.push({
    title: p.name,
    details: `${p.color} • Size ${size} • ${p.verse}`,
    fit: p.name.includes('Oversized') ? 'oversized' : 'classic',
    price: p.price,
    qty: 1
  });
  saveAndRenderCart();
  toggleCart(true);
}

function removeFromCart(index) {
  cart.splice(index, 1);
  saveAndRenderCart();
}

const vipCode = () => document.getElementById('vip-code-input').value.trim().toUpperCase();

// Preview only. The database checks the code and sets the real discount.
function vipDiscount() {
  if (!vipCode()) return 0;
  return cart.filter(i => i.fit === 'classic').slice(0, 2).reduce((sum, i) => sum + Math.min(i.price, 30), 0);
}

function renderVipNote() {
  const note = document.getElementById('vip-note');
  const off = vipDiscount();
  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  note.textContent = off
    ? `If your code is valid: -$${off.toFixed(2)}, you pay $${(total - off).toFixed(2)}. It is checked when you order.`
    : 'VIP codes apply to Classic-fit shirts only.';
  note.classList.toggle('hidden', !vipCode());
}

function saveAndRenderCart() {
  renderVipNote();
  try { localStorage.setItem('scripture_cart', JSON.stringify(cart)); } catch (e) {}
  document.getElementById('cart-count').textContent = cart.reduce((sum, i) => sum + i.qty, 0);
  const container = document.getElementById('cart-items');
  const subtotalEl = document.getElementById('cart-subtotal');

  if (cart.length === 0) {
    container.innerHTML = `<p class="text-stone-500 text-sm text-center py-10">Your cart is empty.</p>`;
    subtotalEl.textContent = '$0.00';
    return;
  }

  let total = 0;
  container.innerHTML = cart.map((item, idx) => {
    total += item.price * item.qty;
    return `
      <div class="border border-stone-200 rounded-xl p-3.5 flex justify-between items-start gap-3">
        <div>
          <p class="font-semibold text-sm">${esc(item.title)}</p>
          <p class="text-xs text-stone-500 mt-0.5">${esc(item.details)}</p>
          <p class="text-sm font-bold mt-1.5">$${Number(item.price)}</p>
        </div>
        <button onclick="removeFromCart(${idx})" class="text-xs text-red-600 hover:underline">Remove</button>
      </div>
    `;
  }).join('');
  subtotalEl.textContent = `$${total.toFixed(2)}`;
}

function showSuccess(detail) {
  const box = document.getElementById('order-success');
  document.getElementById('success-detail').textContent = detail || '';
  box.classList.toggle('hidden', detail === null);
  box.classList.toggle('flex', detail !== null);
  ['cart-items', 'checkout-panel'].forEach(id => document.getElementById(id).classList.toggle('hidden', detail !== null));
}

function toggleCart(open) {
  showSuccess(null);
  document.getElementById('cart-drawer').classList.toggle('hidden', !open);
}

function showStatus(text) {
  const msg = document.getElementById('order-status-msg');
  msg.textContent = text;
  msg.classList.remove('hidden');
}

let sending = false;
async function placeOrder() {
  if (sending) return;
  if (cart.length === 0) return alert('Your cart is empty!');
  const name = document.getElementById('checkout-name').value.trim();
  const contact = document.getElementById('checkout-email').value.trim();
  const address = document.getElementById('checkout-address').value.trim();

  if (!name || !contact || !address) {
    return alert('Please enter your name, contact info, and delivery address.');
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const code = vipCode();
  const off = vipDiscount();
  if (code && !off) return showStatus('Add a Classic-fit shirt to use a VIP code, or clear the code.');

  if (supabaseClient) {
    sending = true;
    showStatus('Sending your order...');
    let failed = true;
    try {
      const { error } = await supabaseClient.from('orders').insert([{
        customer_name: name,
        customer_contact: contact,
        delivery_address: address,
        items: cart,
        total_amount: total,
        status: 'pending',
        ...(code ? { vip_code: code } : {})
      }]);
      failed = !!error;
      if (error && error.message.includes('INVALID_VIP')) {
        sending = false;
        return showStatus('That VIP code is not valid or was already used. Your order was not sent.');
      }
      if (error) console.error('Order failed:', error.message);
    } catch (e) { console.error(e); }
    sending = false;
    if (failed) return showStatus('Your order was not sent. Your cart is saved, please try again.');
      } else if (CONFIG.WHATSAPP_NUMBER) {
    const lines = cart.map(i => `- ${i.title}: ${i.details} ($${i.price})`);
    const text = `New order\n${lines.join('\n')}\nTotal: $${total.toFixed(2)}\nName: ${name}\nContact: ${contact}\nAddress: ${address}`;
    window.open(`https://wa.me/${CONFIG.WHATSAPP_NUMBER.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    return showStatus('Press send in WhatsApp to complete your order. Your cart is kept until you remove the items.');
  } else {
    return showStatus('Online ordering is not open yet. Your cart is saved.');
  }

  cart = [];
  document.getElementById('vip-code-input').value = '';
  saveAndRenderCart();
  ['checkout-name', 'checkout-email', 'checkout-address'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('order-status-msg').classList.add('hidden');
  const due = total - off;
  const next = due > 0
    ? `Order total: $${due.toFixed(2)}. Our team will contact you shortly to confirm payment and delivery.`
    : 'Your VIP gift covers this order, so there is nothing to pay. Our team will contact you shortly to arrange delivery.';
  const pay = due > 0 && CONFIG.PAYMENT_DETAILS ? ` Payment details: ${CONFIG.PAYMENT_DETAILS}` : '';
  showSuccess(next + pay);
}

renderProducts();
saveAndRenderCart();
  
let installPrompt = null;
const installBtn = document.getElementById('install-btn');
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  installBtn.classList.remove('hidden');
});
installBtn.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.classList.add('hidden');
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
