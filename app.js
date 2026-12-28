/* ============================================================
   Baburam Scrap Center — Doorstep Scrap Pickup Service
   Vanilla JS app: rate list, calculator, callback booking,
   direct-call CTAs, and a client-side admin rate manager
   backed by localStorage.
   ============================================================ */

/* ============================================================
   CONFIGURATION — edit these to match your business
   ============================================================ */

/* 🔁 SINGLE OWNER PHONE NUMBER — replace the placeholder below.
   Use international dial format: '+' followed by country code and
   the subscriber number, with no spaces (e.g. '+919876543210').
   Every call button on the site is wired from this one constant. */
const OWNER_PHONE_NUMBER = '+919516805680';
const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTIu7zMKbXpAFe6umJ2vANFlKKPymAQl5SJjKQGqvArID9av7E7iuf7dqVzK9KGtKOpF6YnXSEJo8-f/pub?gid=0&single=true&output=csv';

const CONFIG = {
  businessName: 'Baburam Scrap Center',
  minimumPickupKg: 10,
  // ⚠️ ADMIN PIN — change this before going live. Default: 1234
  adminPin: '1234',
  localStorageRatesKey: 'baburamscrap.rates.v2', /* v2: adds per-item /images/items/ photo paths */
  localStorageUpdatedKey: 'baburamscrap.rates.updated.v1',
};

/* Derived phone helpers (single source of truth: OWNER_PHONE_NUMBER) */
const telHref = () => 'tel:' + OWNER_PHONE_NUMBER;
const prettyPhone = () => {
  const digits = OWNER_PHONE_NUMBER.replace(/\D/g, '');
  return digits.length >= 12 ? '+' + digits.slice(0, 2) + ' ' + digits.slice(2, 7) + ' ' + digits.slice(7) : OWNER_PHONE_NUMBER;
};

/* ============================================================
   DEFAULT SCRAP RATE DATA
   Category keys map to the pill filters and admin dropdown.
   ============================================================ */
const CATEGORIES = {
  paper:   { label: 'Paper & Cardboard',     icon: 'fa-solid fa-newspaper' },
  metal:   { label: 'Metals',                icon: 'fa-solid fa-magnet' },
  plastic: { label: 'Plastics',              icon: 'fa-solid fa-bottle-water' },
  ewaste:  { label: 'E-Waste & Appliances',  icon: 'fa-solid fa-plug' },
  'metals-wholesale': { label: 'Metals • Wholesale', icon: 'fa-solid fa-industry' },
  recyclables: { label: 'Recyclables', icon: 'fa-solid fa-recycle' },
  wholesale: { label: 'Wholesale', icon: 'fa-solid fa-warehouse' },
};
const DOORSTEP_CATEGORY_KEYS = ['paper', 'metal', 'plastic', 'ewaste'];

const ITEM_IMG_DIR = 'images/items/';

const DEFAULT_ITEMS = [
  { id: 'newspaper',   name: 'Newspaper',        category: 'paper',   rate: 14,   unit: 'kg',    note: 'Clean & dry',        img: ITEM_IMG_DIR + 'newspaper.jpg',        available: true },
  { id: 'books',       name: 'Books / Office Paper', category: 'paper', rate: 12, unit: 'kg',   note: 'Loose or bundled',   img: ITEM_IMG_DIR + 'books-office-paper.jpg', available: true },
  { id: 'cardboard',   name: 'Cardboard Boxes',  category: 'paper',   rate: 8,    unit: 'kg',    note: 'Flattened preferred', img: ITEM_IMG_DIR + 'cardboard-boxes.jpg',  available: true },
  { id: 'magazines',   name: 'Magazines / Glossy Paper', category: 'paper', rate: 10, unit: 'kg', note: 'Clean & dry',       img: ITEM_IMG_DIR + 'magazines.jpg',        available: true },
  { id: 'iron',        name: 'Iron (Loose / Scrap)', category: 'metal', rate: 26, unit: 'kg',    note: 'Rust-free earns more', img: ITEM_IMG_DIR + 'iron-scrap.jpg',     available: true },
  { id: 'steel',       name: 'Steel Utensils',   category: 'metal',   rate: 35,   unit: 'kg',    note: 'Old pots, plates',   img: ITEM_IMG_DIR + 'steel-utensils.jpg',   available: true },
  { id: 'copper',      name: 'Copper Wire / Scrap', category: 'metal', rate: 480, unit: 'kg',    note: 'Higher rate if insulation removed', img: ITEM_IMG_DIR + 'copper-wire.jpg', available: true },
  { id: 'brass',       name: 'Brass Items',      category: 'metal',    rate: 340,  unit: 'kg',    note: 'Tap fittings, decor', img: ITEM_IMG_DIR + 'brass-items.jpg',    available: true },
  { id: 'aluminium',   name: 'Aluminium (Foil / Cans / Scrap)', category: 'metal', rate: 110, unit: 'kg', note: 'Clean cans fetch top rate', img: ITEM_IMG_DIR + 'aluminium-scrap.jpg', available: true },
  { id: 'hardplastic', name: 'Hard Plastic (Buckets, Toys)', category: 'plastic', rate: 12, unit: 'kg', note: 'Rigid plastic only', img: ITEM_IMG_DIR + 'hard-plastic.jpg', available: true },
  { id: 'pet',         name: 'PET Bottles / Soft Plastic', category: 'plastic', rate: 8, unit: 'kg', note: 'Crushed & dry',     img: ITEM_IMG_DIR + 'pet-bottles.jpg',      available: true },
  { id: 'mixplastic',  name: 'Mixed Plastic Containers', category: 'plastic', rate: 6, unit: 'kg', note: 'Labels removed preferred', img: ITEM_IMG_DIR + 'mixed-plastic.jpg', available: true },
  { id: 'laptop',      name: 'Old Laptop',       category: 'ewaste',  rate: 250,  unit: 'piece', note: 'Working or for parts', img: ITEM_IMG_DIR + 'old-laptop.jpg',      available: true },
  { id: 'desktop',     name: 'Old Desktop CPU',  category: 'ewaste',  rate: 300,  unit: 'piece', note: 'With or without monitor', img: ITEM_IMG_DIR + 'desktop-cpu.jpg', available: true },
  { id: 'monitor',     name: 'Old Monitor (LCD/LED)', category: 'ewaste', rate: 120, unit: 'piece', note: 'Intact screen',     img: ITEM_IMG_DIR + 'old-monitor.jpg',      available: true },
  { id: 'washing',     name: 'Washing Machine', category: 'ewaste',   rate: 400,  unit: 'piece', note: 'Top or front load',  img: ITEM_IMG_DIR + 'washing-machine.jpg',   available: true },
  { id: 'fridge',      name: 'Refrigerator',     category: 'ewaste',   rate: 500,  unit: 'piece', note: 'Single/double door differs', img: ITEM_IMG_DIR + 'refrigerator.jpg', available: true },
  { id: 'ac',          name: 'Split AC (Old)',   category: 'ewaste',   rate: 3500, unit: 'piece', note: 'With outdoor unit',   img: ITEM_IMG_DIR + 'split-ac.jpg',        available: true },
  { id: 'tv',          name: 'Old TV (CRT/LCD)', category: 'ewaste',    rate: 200,  unit: 'piece', note: 'Any size considered', img: ITEM_IMG_DIR + 'old-tv.jpg',          available: true },
  { id: 'ups',         name: 'UPS / Inverter Battery', category: 'ewaste', rate: 150, unit: 'piece', note: 'Any condition considered', img: ITEM_IMG_DIR + 'ups-battery.jpg', available: true },
];
const DOORSTEP_RATE_IDS = new Set([
  ...Array.from({ length: 20 }, (_, index) => String(index + 1)),
  ...DEFAULT_ITEMS.map((item) => item.id),
]);

/* Clean SVG icon shown inside rate-card image slots whenever the local
   photo is missing (before /images/items/*.jpg files are added), for
   admin-created items without an image, or when a file fails to load. */
const ITEM_FALLBACK_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>' +
  '<path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/></svg>';

/* ============================================================
   SCRAP CATALOG, LOGISTICS, PUNE COVERAGE + FAQ DATA
   ============================================================ */
const CATALOG = [
  { id: 'sms-scrap', sheetId: '21', name: 'SMS Scrap (Steel Melting Shop)', cats: ['metals', 'wholesale'], unit: 'MT',
    icon: 'fa-solid fa-industry',
    img: 'https://images.unsplash.com/photo-1504328345606-18bbc8c9d7d1?w=600&h=400&fit=crop&q=80',
    desc: 'Heavy melting steel, furnace-grade iron offcuts, and structural scrap.',
    badges: ['HMS 1 & 2', 'Furnace grade', 'Structural scrap'] },
  { id: 'gi-scrap', sheetId: '22', name: 'GI Scrap (Galvanized Iron)', cats: ['metals'], unit: 'kg',
    icon: 'fa-solid fa-layer-group',
    img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=400&fit=crop&q=80',
    desc: 'Zinc-coated sheets, ducts, pipes, and fabrication trimmings.',
    badges: ['Sheets', 'Pipes & ducts', 'Fab trimmings'] },
  { id: 'sas-steel', sheetId: '23', name: 'SAS Steel', cats: ['metals', 'wholesale'], unit: 'kg',
    icon: 'fa-solid fa-magnet',
    img: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=600&h=400&fit=crop&q=80',
    desc: 'Specialty, structural, and alloy steel scrap grades for industrial and wholesale buyers.',
    badges: ['Alloy grades', 'Structural', 'Industrial buyers'] },
  { id: 'plastic-scrap', sheetId: '24', name: 'Plastic Scrap', cats: ['recyclables'], unit: 'kg',
    icon: 'fa-solid fa-bottle-water',
    img: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=600&h=400&fit=crop&q=80',
    desc: 'Sorted industrial and commercial polymers — HDPE, PP, LDPE and PET.',
    badges: ['HDPE', 'PP', 'LDPE', 'PET'] },
  { id: 'wiring-scrap', sheetId: '25', name: 'Wiring & Cable Scrap', cats: ['recyclables'], unit: 'kg',
    icon: 'fa-solid fa-plug-circle-bolt',
    img: 'https://images.unsplash.com/photo-1550985616-10810253b84d?w=600&h=400&fit=crop&q=80',
    desc: 'Insulated copper and aluminium cables, industrial harness, and electrical wiring.',
    badges: ['Cu cable', 'Al cable', 'Industrial harness'] },
  { id: 'wholesale-scrap', sheetId: '26', name: 'Wholesale Scrap', cats: ['wholesale'], unit: 'MT',
    icon: 'fa-solid fa-warehouse',
    img: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=600&h=400&fit=crop&q=80',
    desc: 'Bulk tonnage and truckload deals with digital weighbridge slips and GST invoicing.',
    badges: ['Weighbridge slip', 'GST invoice', 'Truckload deals'] },
];

const CATALOG_TABS = [
  { key: 'all', label: 'All' },
  { key: 'metals', label: 'Metals' },
  { key: 'recyclables', label: 'Recyclables' },
  { key: 'wholesale', label: 'Wholesale' },
];

const CAT_LABEL = { metals: 'Metals', recyclables: 'Recyclables', wholesale: 'Wholesale' };

const LOGISTICS = [
  { id: 'scrap-pickup', title: 'Scrap Pickup & Drop', icon: 'fa-solid fa-truck-ramp-box', meta: 'Load: 10 kg – 5 MT',
    img: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=600&h=400&fit=crop&q=80',
    desc: 'Doorstep residential, shop, and factory scrap collection with instant digital weighing and on-spot payment.',
    points: ['Homes, shops & factories', 'Instant digital weighing', 'On-spot UPI / cash payment'] },
  { id: 'anything-transport', title: 'Anything Pickup & Drop', icon: 'fa-solid fa-truck-fast', meta: 'Mini-truck / tempo / 3-wheeler',
    img: 'https://images.unsplash.com/photo-1586528116493-a029325540fa?w=600&h=400&fit=crop&q=80',
    desc: 'Point-to-point hyperlocal goods, hardware, and material transport across Pune.',
    points: ['Point-to-point across Pune', 'Mini-truck, tempo & 3-wheeler options', 'Same-day dispatch'] },
  { id: 'dump-pickup', title: 'Dump Pickup & Drop', icon: 'fa-solid fa-dumpster', meta: 'Debris & rubble loads',
    img: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&h=400&fit=crop&q=80',
    desc: 'Construction debris, renovation rubble, and bulk waste clearance with responsible disposal.',
    points: ['Construction & renovation debris', 'Bulk waste clearance', 'Responsible disposal'] },
];

const PUNE_REGIONS = [
  { id: 'central', label: 'Central Pune', icon: 'fa-solid fa-city',
    areas: ['Shivajinagar', 'Deccan Gymkhana', 'Sadashiv Peth', 'Narayan Peth', 'Swargate', 'Camp', 'Koregaon Park', 'Kalyani Nagar'] },
  { id: 'east', label: 'East Pune & IT Corridor', icon: 'fa-solid fa-microchip',
    areas: ['Hadapsar', 'Magarpatta', 'Kharadi', 'Viman Nagar', 'Wagholi', 'Mundhwa', 'Lonikand', 'Undri', 'Kondhwa'] },
  { id: 'west', label: 'West Pune', icon: 'fa-solid fa-mountain-sun',
    areas: ['Kothrud', 'Karve Nagar', 'Bavdhan', 'Warje', 'Paud Road', 'Sus', 'Pashan', 'Baner', 'Balewadi', 'Aundh'] },
  { id: 'north', label: 'North Pune & PCMC (Pimpri-Chinchwad)', icon: 'fa-solid fa-industry',
    areas: ['Pimpri', 'Chinchwad', 'Wakad', 'Hinjawadi (Phase 1, 2 & 3)', 'Ravet', 'Akurdi', 'Nigdi', 'Bhosari MIDC', 'Moshi', 'Chakan MIDC'] },
  { id: 'south', label: 'South Pune', icon: 'fa-solid fa-map-location-dot',
    areas: ['Katraj', 'Dhankawadi', 'Ambegaon', 'Sinhagad Road', 'Bibwewadi', 'Sahakarnagar', 'Narhe', 'Saswad Road'] },
];

/* Curated pincode → region hints for the availability checker.
   Any other 411xxx / 412xxx / 4105xx code is treated as Pune-region covered. */
const PINCODE_MAP = {
  '411001': 'Central Pune', '411004': 'Central Pune', '411005': 'Central Pune',
  '411006': 'Central Pune', '411030': 'Central Pune',
  '411014': 'East Pune & IT Corridor', '411028': 'East Pune & IT Corridor',
  '411036': 'East Pune & IT Corridor', '411048': 'East Pune & IT Corridor',
  '412207': 'East Pune & IT Corridor', '412208': 'East Pune & IT Corridor',
  '411007': 'West Pune', '411008': 'West Pune', '411021': 'West Pune',
  '411033': 'West Pune', '411038': 'West Pune', '411045': 'West Pune', '411052': 'West Pune',
  '411017': 'North Pune & PCMC (Pimpri-Chinchwad)', '411018': 'North Pune & PCMC (Pimpri-Chinchwad)',
  '411019': 'North Pune & PCMC (Pimpri-Chinchwad)', '411026': 'North Pune & PCMC (Pimpri-Chinchwad)',
  '411027': 'North Pune & PCMC (Pimpri-Chinchwad)', '411035': 'North Pune & PCMC (Pimpri-Chinchwad)',
  '411044': 'North Pune & PCMC (Pimpri-Chinchwad)', '411057': 'North Pune & PCMC (Pimpri-Chinchwad)',
  '412101': 'North Pune & PCMC (Pimpri-Chinchwad)', '412109': 'North Pune & PCMC (Pimpri-Chinchwad)',
  '410501': 'North Pune & PCMC (Pimpri-Chinchwad)',
  '411037': 'South Pune', '411041': 'South Pune', '411043': 'South Pune',
  '411046': 'South Pune', '411009': 'South Pune',
};

const FAQS = [
  { q: 'Are your weighing scales accurate?',
    a: 'Yes. Every pickup executive carries a certified digital weighing scale, and all items are weighed in front of you. You see the exact reading and the calculated amount before payment is made.' },
  { q: 'Which items do you accept?',
    a: 'We accept newspaper, books, cardboard, magazines, iron, steel, copper, brass, aluminium, hard and soft plastics, PET bottles, plus e-waste such as laptops, desktops, monitors, TVs, washing machines, refrigerators, ACs and inverter batteries. Industrial buyers can also sell SMS scrap, GI scrap, SAS steel grades, plastic scrap and wiring/cable scrap in bulk — with weighbridge slips and GST invoicing on wholesale loads. Hazardous chemicals are not accepted.' },
  { q: 'Do you provide transport or debris removal, not just scrap pickup?',
    a: 'Yes. Beyond scrap collection we run three logistics services across all Pune regions: hyperlocal goods transport for anything pickup & drop (mini-truck, tempo or 3-wheeler), and dump pickup & drop for construction debris, renovation rubble and bulk waste with responsible disposal.' },
  { q: 'Is there a minimum pickup quantity?',
    a: 'Yes — a minimum load of about 10 kg of scrap (or an equivalent value, e.g. a single appliance) is required for a free doorstep pickup. Smaller loads can be clubbed with your next monthly pickup.' },
  { q: 'How and when do I get paid?',
    a: 'Immediately after weighing, on the spot — via UPI to any Indian UPI ID, or in cash, whichever you prefer. There are no deductions or hidden charges.' },
  { q: 'Do I need to be home during pickup?',
    a: 'Yes, or an authorised family member should be present, since items are weighed and paid at the doorstep. You can reschedule free of charge over a phone call to Baburam Scrap Center.' },
  { q: 'How often do rates change?',
    a: 'Scrap rates follow the wholesale commodity market, so they are reviewed regularly. The “Rates last updated” badge on this page always shows the date our listed prices were last verified.' },
];

/* ============================================================
   STATE
   ============================================================ */
let rates = [];                       // current material list (source of truth)
let activeCategory = 'all';            // pill filter
let searchTerm = '';                  // rate search box
let estimate = {};                     // { materialId: qty } — qty is kg or pieces
let activeCatalogTab = 'all';         // scrap materials catalog filter
let regionSearchTerm = '';            // Pune coverage area search
let adminAuthenticated = false;
let adminDraft = [];                  // admin edits held here until "Save Changes"
let liveRatesLoaded = false;

/* ============================================================
   SMALL HELPERS
   ============================================================ */
const $ = (sel) => document.querySelector(sel);
const rupee = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hasNumericRate = (item) => Number.isFinite(item?.rate) && item.rate > 0;
const rateText = (item) => hasNumericRate(item) ? rupee(item.rate) : 'Call for Live Rate';
const estimateAmountText = (item, qty) => hasNumericRate(item)
  ? rupee(item.rate * (Number(qty) || 0))
  : 'Call for Live Rate';

function estimateTotalText() {
  const rows = estimateRows();
  if (!rows.length) return rupee(0);
  const hasCallRate = rows.some(({ mat }) => !hasNumericRate(mat));
  const total = estimateTotalValue();
  if (hasCallRate) return total > 0 ? `${rupee(total)} + Call` : 'Call for Live Rate';
  return rupee(total);
}

function toast(message, type = 'success') {
  const el = $('#toast');
  el.textContent = message;
  el.className = 'toast show ' + type;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.className = 'toast ' + type; }, 2600);
}

function openModal(id) { $('#' + id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeModal(id) { $('#' + id).hidden = true; document.body.style.overflow = ''; }

/* ============================================================
   PERSISTENCE — rates + "last updated" timestamp
   ============================================================ */
function loadRates() {
  rates = structuredClone(DEFAULT_ITEMS);

  if (!localStorage.getItem(CONFIG.localStorageUpdatedKey)) {
    localStorage.setItem(CONFIG.localStorageUpdatedKey, new Date().toISOString());
  }
}

function normalizeLocalImagePath(path) {
  return typeof path === 'string' && path.startsWith('/images/')
    ? path.slice(1)
    : path;
}

function categoryKeyFromLabel(label) {
  const raw = String(label || '').trim();
  const normalized = raw.toLowerCase()
    .replace(/[&•]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const aliases = {
    paper: 'paper',
    'paper cardboard': 'paper',
    metals: 'metal',
    plastic: 'plastic',
    plastics: 'plastic',
    'e waste appliances': 'ewaste',
    'e waste': 'ewaste',
    'metals wholesale': 'metals-wholesale',
    recyclables: 'recyclables',
    wholesale: 'wholesale',
  };
  const knownKey = raw.toLowerCase();
  if (CATEGORIES[knownKey]) return knownKey;

  const key = aliases[normalized];
  if (key) return key;

  const fallbackKey = normalized.replace(/\s+/g, '-') || 'other';
  if (!CATEGORIES[fallbackKey]) {
    CATEGORIES[fallbackKey] = { label: raw || 'Other', icon: 'fa-solid fa-box' };
  }
  return fallbackKey;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((values) => values.some((value) => value.trim()));
}

function parseSheetRate(value) {
  const clean = String(value || '').replace(/[₹,\s]/g, '');
  const number = Number(clean);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function parseGoogleSheetCsv(csvText) {
  const rows = parseCsv(csvText.replace(/^\uFEFF/, ''));
  if (!rows.length) throw new Error('The CSV is empty.');

  const headers = rows.shift().map((header) => header.trim().toLowerCase());
  const required = ['id', 'name', 'category', 'rate', 'unit', 'note', 'image'];
  const indexes = Object.fromEntries(required.map((header) => [header, headers.indexOf(header)]));
  if (Object.values(indexes).some((index) => index < 0)) {
    throw new Error('The CSV headers do not match the expected columns.');
  }

  return rows.map((row, index) => {
    const value = (header) => String(row[indexes[header]] || '').trim();
    const name = value('name');
    const categoryLabel = value('category');
    if (!name || !categoryLabel) return null;

    return {
      id: value('id') || `sheet-${index + 1}`,
      name,
      category: categoryKeyFromLabel(categoryLabel),
      rate: parseSheetRate(value('rate')),
      unit: value('unit') || 'kg',
      note: value('note'),
      img: normalizeLocalImagePath(value('image')),
      available: true,
    };
  }).filter(Boolean);
}

function setLiveRatesStatus(state, message) {
  const badge = $('#liveRatesStatus');
  const text = $('#liveRatesStatusText');
  const refresh = $('#refreshLiveRates');
  badge.dataset.state = state;
  text.textContent = message;
  refresh.disabled = state === 'loading';
}

async function fetchLiveRates() {
  setLiveRatesStatus('loading', 'Loading live rates…');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${GOOGLE_SHEET_CSV_URL}&t=${Date.now()}&r=${Math.random()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`CSV request failed (${response.status})`);

    const liveItems = parseGoogleSheetCsv(await response.text());
    if (!liveItems.length) throw new Error('The CSV contained no usable rows.');

    rates = liveItems;
    liveRatesLoaded = true;
    if (activeCategory !== 'all' && !liveItems.some((item) => item.category === activeCategory)) {
      activeCategory = 'all';
    }
    localStorage.setItem(CONFIG.localStorageUpdatedKey, new Date().toISOString());
    renderCategoryPills();
    refreshPublicViews();
    setLiveRatesStatus('live', 'Rates updated live');
  } catch {
    setLiveRatesStatus(
      'fallback',
      liveRatesLoaded ? 'Live refresh failed — showing last loaded rates' : 'Showing default rates',
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

function persistRates(list) {
  rates = list;
  localStorage.setItem(CONFIG.localStorageRatesKey, JSON.stringify(list));
  localStorage.setItem(CONFIG.localStorageUpdatedKey, new Date().toISOString());
}

function lastUpdatedLabel() {
  const iso = localStorage.getItem(CONFIG.localStorageUpdatedKey);
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ============================================================
   NAVBAR — mobile menu toggle
   ============================================================ */
function initNavbar() {
  const toggle = $('#menuToggle');
  const links = $('#navLinks');
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
  });
  // Close mobile menu after choosing a link
  links.addEventListener('click', (e) => {
    if (e.target.closest('a') && links.classList.contains('open')) {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
    }
  });
}

/* ============================================================
   RATE LIST RENDERING (search + category pills + cards)
   ============================================================ */
function renderCategoryPills() {
  const wrap = $('#categoryPills');
  const pills = [{ key: 'all', label: 'All' }]
    .concat(Object.entries(CATEGORIES)
      .filter(([key]) => DOORSTEP_CATEGORY_KEYS.includes(key))
      .map(([key, c]) => ({ key, label: c.label })));

  wrap.innerHTML = pills.map((p) =>
    `<button class="pill ${p.key === activeCategory ? 'active' : ''}" data-cat="${p.key}" role="tab"
       aria-selected="${p.key === activeCategory}">${esc(p.label)}</button>`
  ).join('');

  wrap.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderCategoryPills();
      renderRateGrid();
    });
  });
}

function visibleRates() {
  const term = searchTerm.trim().toLowerCase();
  return rates.filter((m) => {
    const doorstepOk = DOORSTEP_RATE_IDS.has(String(m.id));
    const catOk = activeCategory === 'all' || m.category === activeCategory;
    const termOk = !term || m.name.toLowerCase().includes(term) || (CATEGORIES[m.category]?.label || '').toLowerCase().includes(term);
    return doorstepOk && catOk && termOk;
  });
}

function renderRateGrid() {
  const grid = $('#rateGrid');
  const list = visibleRates();
  $('#rateEmpty').hidden = list.length > 0;

  grid.innerHTML = list.map((m) => {
    const cat = CATEGORIES[m.category] || { icon: 'fa-solid fa-box', label: m.category };
    const qty = estimate[m.id];
    const inEstimate = qty != null;
    return `
      <article class="material-card ${m.available ? '' : 'paused'}" data-id="${esc(m.id)}">
        <div class="rc-img-wrap">
          <span class="rc-fallback" aria-hidden="true">${ITEM_FALLBACK_SVG}</span>
          ${m.img
            ? `<img class="rc-img" src="${esc(m.img)}" alt="${esc(m.name)} scrap photo" loading="lazy"
                 onerror="this.hidden = true;" />`
            : ''}
          <span class="rc-cat">${esc(cat.label)}</span>
        </div>
        <div class="mc-body">
          <h3 class="mc-name">${esc(m.name)}</h3>
          <div class="mc-price">${rateText(m)}${hasNumericRate(m)
            ? ` <small>/ ${m.unit === 'piece' ? 'piece' : 'kg'}</small>`
            : ''}</div>
          <p class="mc-note"><i class="fa-solid fa-circle-check"></i> ${esc(m.note || '—')}</p>
          ${m.available
            ? `<button class="mc-add ${inEstimate ? 'added' : ''}" data-add="${esc(m.id)}">
                 <i class="fa-solid ${inEstimate ? 'fa-check' : 'fa-plus'}"></i>
                 ${inEstimate ? `In estimate (${qty} ${m.unit === 'piece' ? 'pcs' : 'kg'})` : '+ Add to Estimate'}
               </button>`
            : `<span class="mc-paused-tag"><i class="fa-solid fa-pause"></i> Temporarily paused</span>`}
          <a class="mc-call" href="${telHref()}" title="Call Baburam Scrap Center for today's ${esc(m.name)} rate">
            <i class="fa-solid fa-phone"></i> Call for Live Rate
          </a>
        </div>
      </article>`;
  }).join('');

  // Bind add buttons
  grid.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.add;
      const mat = rates.find((r) => r.id === id);
      if (!estimate[id]) estimate[id] = mat.unit === 'piece' ? 1 : 5; // sensible default qty
      renderRateGrid();
      renderEstimate();
      toast(`${mat.name} added to your estimate`);
    });
  });
}

function initRateSearch() {
  $('#rateSearch').addEventListener('input', (e) => {
    searchTerm = e.target.value;
    renderRateGrid();
  });
}

/* ============================================================
   CALCULATOR / ESTIMATE
   ============================================================ */
function estimateRows() {
  return Object.keys(estimate)
    .map((id) => ({ mat: rates.find((r) => r.id === id), qty: estimate[id] }))
    .filter((row) => row.mat); // drop rows whose material was deleted
}

function renderEstimate() {
  const listEl = $('#estimateList');
  const rows = estimateRows();

  if (!rows.length) {
    listEl.innerHTML = `<p class="estimate-empty" id="estimateEmpty"><i class="fa-solid fa-basket-shopping"></i> Nothing added yet. Pick items from the rate list above to get an instant estimate.</p>`;
  } else {
    listEl.innerHTML = rows.map(({ mat, qty }) => {
      const unitLabel = mat.unit === 'piece' ? 'pieces' : 'kg';
      return `
        <div class="est-row" data-row="${esc(mat.id)}">
          <div class="est-info">
            <strong>${esc(mat.name)}</strong>
            <small>${rateText(mat)}${hasNumericRate(mat)
              ? ` / ${unitLabel === 'pieces' ? 'piece' : 'kg'}`
              : ''}</small>
          </div>
          <button class="est-remove" data-remove="${esc(mat.id)}" aria-label="Remove ${esc(mat.name)}"><i class="fa-solid fa-xmark"></i></button>
          <div class="est-qty">
            <label for="qty-${esc(mat.id)}">${unitLabel}</label>
            <input type="number" id="qty-${esc(mat.id)}" min="0" step="${mat.unit === 'piece' ? 1 : 0.5}" value="${qty}" data-qty="${esc(mat.id)}" inputmode="decimal" />
          </div>
          <span class="est-amount">${estimateAmountText(mat, qty)}</span>
        </div>`;
    }).join('');

    listEl.querySelectorAll('[data-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        delete estimate[btn.dataset.remove];
        renderEstimate();
        renderRateGrid();
        updateEstimateBar();
      });
    });
    listEl.querySelectorAll('[data-qty]').forEach((input) => {
      input.addEventListener('input', (e) => {
        const id = e.target.dataset.qty;
        const v = Math.max(0, Number(e.target.value) || 0);
        estimate[id] = v;
        // Update the row amount + totals without a full re-render (keeps focus).
        const row = e.target.closest('.est-row');
        const mat = rates.find((r) => r.id === id);
        row.querySelector('.est-amount').textContent = estimateAmountText(mat, v);
        updateTotals();
        updateEstimateBar();
      });
    });
  }

  updateTotals();
  updateEstimateBar();
}

function estimateTotalValue() {
  return estimateRows().reduce((sum, { mat, qty }) => sum + mat.rate * (Number(qty) || 0), 0);
}

function updateTotals() {
  $('#estimateTotal').textContent = estimateTotalText();
}

/* Sticky bottom bar summarizing the estimate on mobile & desktop */
function updateEstimateBar() {
  const bar = $('#estimateBar');
  const count = estimateRows().length;
  bar.hidden = count === 0;
  $('#ebCount').textContent = count;
  $('#ebTotal').textContent = estimateTotalText();
  $('#callFloat').classList.toggle('shifted', count > 0);
}

/* Build a human-readable item list used in the booking form notes */
function estimateItemsText() {
  return estimateRows().map(({ mat, qty }) => {
    const unit = mat.unit === 'piece' ? 'pc' : 'kg';
    return `• ${mat.name} — approx ${qty} ${unit} @ ${rateText(mat)}${hasNumericRate(mat) ? `/${unit}` : ''} ≈ ${estimateAmountText(mat, qty)}`;
  }).join('\n');
}

function initCalculatorActions() {
  $('#clearEstimate').addEventListener('click', () => {
    estimate = {};
    renderEstimate();
    renderRateGrid();
    toast('Estimate cleared');
  });

  // "Book Pickup with This Estimate" → auto-fill booking form + scroll
  $('#estimateToBooking').addEventListener('click', () => {
    const rows = estimateRows();
    if (!rows.length) { toast('Add at least one material to your estimate first.', 'error'); return; }
    fillBookingFromEstimate();
    $('#book').scrollIntoView({ behavior: 'smooth' });
    toast('Estimate copied into the booking form');
  });
}

function fillBookingFromEstimate() {
  const items = estimateItemsText();
  const existing = $('#bkItems').value.trim();
  const suffix = existing ? '\n' + existing : '';
  $('#bkItems').value = items + suffix;
  $('#formEstimateValue').textContent = estimateTotalText();
  $('#formEstimateBadge').hidden = false;
}

/* ============================================================
   BOOKING FORM — validation + callback request confirmation
   ============================================================ */
function setErr(inputId, message) {
  const field = $('#' + inputId).closest('.form-field');
  field.classList.toggle('invalid', Boolean(message));
  field.querySelector('.err').textContent = message || '';
}

function initBookingForm() {
  const form = $('#bookingForm');
  const dateInput = $('#bkDate');
  // Allow today onward only
  dateInput.min = new Date().toISOString().split('T')[0];

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // --- Validation ---
    const name = $('#bkName').value.trim();
    const phone = $('#bkPhone').value.trim();
    const area = $('#bkArea').value.trim();
    const date = dateInput.value;
    const slot = $('#bkSlot').value;

    let ok = true;
    if (name.length < 2) { setErr('bkName', 'Please enter your full name.'); ok = false; } else setErr('bkName');
    if (!/^[6-9]\d{9}$/.test(phone)) { setErr('bkPhone', 'Enter a valid 10-digit Indian mobile number.'); ok = false; } else setErr('bkPhone');
    if (area.length < 3) { setErr('bkArea', 'Please enter your locality or colony.'); ok = false; } else setErr('bkArea');
    if (!date) { setErr('bkDate', 'Choose a preferred date.'); ok = false; } else setErr('bkDate');
    if (!slot) { setErr('bkSlot', 'Choose a time slot.'); ok = false; } else setErr('bkSlot');
    if (!ok) { toast('Please fix the highlighted fields.', 'error'); return; }

    // --- Callback request confirmation (direct calls go via the Call Now buttons) ---
    toast(`Thanks ${name.split(' ')[0]}! Your callback request is recorded — ${CONFIG.businessName} will call you on ${phone} shortly to confirm your pickup.`);
  });
}

/* ============================================================
   SCRAP MATERIALS CATALOG RENDERING (filter tabs + cards)
   ============================================================ */
function renderCatalogTabs() {
  const wrap = $('#catalogTabs');
  wrap.innerHTML = CATALOG_TABS.map((t) =>
    `<button class="pill ${t.key === activeCatalogTab ? 'active' : ''}" data-tab="${t.key}" role="tab"
       aria-selected="${t.key === activeCatalogTab}">${esc(t.label)}</button>`
  ).join('');

  wrap.querySelectorAll('.pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCatalogTab = btn.dataset.tab;
      renderCatalogTabs();
      renderCatalogGrid();
    });
  });
}

function visibleCatalog() {
  return activeCatalogTab === 'all'
    ? CATALOG
    : CATALOG.filter((c) => c.cats.includes(activeCatalogTab));
}

function renderCatalogGrid() {
  const grid = $('#catalogGrid');
  const list = visibleCatalog();
  $('#catalogEmpty').hidden = list.length > 0;

  grid.innerHTML = list.map((c) => {
    const liveItem = rates.find((item) =>
      String(item.id) === String(c.sheetId)
      || item.name.trim().toLowerCase() === c.name.trim().toLowerCase()
    );
    const liveRate = liveItem && hasNumericRate(liveItem)
      ? `${rupee(liveItem.rate)} / ${esc(liveItem.unit || c.unit)}`
      : 'Call for Live Rate';

    return `
    <article class="catalog-card">
      <div class="cc-img-wrap">
        <span class="cc-fallback" aria-hidden="true">${ITEM_FALLBACK_SVG}</span>
        <img class="cc-img" src="${c.img}" alt="${esc(c.name)} — scrap material photo" loading="lazy"
             onerror="this.hidden = true;" />
        <span class="cc-cat">${c.cats.map((k) => esc(CAT_LABEL[k] || k)).join(' • ')}</span>
      </div>
      <div class="cc-body">
        <h3 class="cc-name">${esc(c.name)}</h3>
        <span class="cc-unit"><i class="fa-solid fa-indian-rupee-sign"></i> ${liveRate}</span>
        <p class="cc-desc">${esc(c.desc)}</p>
        <div class="cc-badges">${c.badges.map((b) => `<span class="cc-badge">${esc(b)}</span>`).join('')}</div>
        <a class="btn btn-call btn-sm cc-cta" href="${telHref()}" title="Call Baburam Scrap Center for a live ${esc(c.name)} rate">
          <i class="fa-solid fa-phone"></i> Call for Live Rate
        </a>
      </div>
    </article>`;
  }).join('');
}

/* ============================================================
   LOGISTICS SERVICES RENDERING (3-column service banners)
   ============================================================ */
function renderLogistics() {
  $('#logiGrid').innerHTML = LOGISTICS.map((l) => `
    <article class="logi-card">
      <div class="logi-img-wrap">
        <img class="logi-img" src="${l.img}" alt="${esc(l.title)} — service photo" loading="lazy" />
      </div>
      <div class="logi-body">
        <div class="logi-head">
          <h3 class="cc-name">${esc(l.title)}</h3>
          <span class="logi-meta"><i class="fa-solid fa-truck"></i> ${esc(l.meta)}</span>
        </div>
        <p class="cc-desc">${esc(l.desc)}</p>
        <ul class="logi-points">${l.points.map((p) => `<li><i class="fa-solid fa-circle-check"></i> ${esc(p)}</li>`).join('')}</ul>
        <a class="btn btn-call btn-sm cc-cta" href="${telHref()}" title="Call Baburam Scrap Center to book ${esc(l.title)}">
          <i class="fa-solid fa-phone-volume"></i> Call Now for Pickup
        </a>
      </div>
    </article>`).join('');
}

/* ============================================================
   PUNE REGION COVERAGE RENDERING (search + accordions + pills)
   ============================================================ */
function normalizedArea(a) { return a.split('(')[0].trim().toLowerCase(); }

function allAreasFlat() {
  return PUNE_REGIONS.flatMap((r) => r.areas.map((a) => ({ area: a, region: r.label })));
}

function renderRegions() {
  const listEl = $('#regionsList');
  const term = regionSearchTerm.trim().toLowerCase();

  const html = PUNE_REGIONS.map((r) => {
    const areas = term
      ? r.areas.filter((a) => a.toLowerCase().includes(term) || normalizedArea(a).includes(term) || r.label.toLowerCase().includes(term))
      : r.areas;
    if (term && !areas.length) return '';
    const open = Boolean(term) || r.id === 'central'; // first region open by default
    return `
      <div class="region-item ${open ? 'open' : ''}" data-region="${esc(r.id)}">
        <button class="region-q" aria-expanded="${open}">
          <span class="rq-label"><i class="${r.icon}"></i> ${esc(r.label)}</span>
          <span class="rq-count">${areas.length} areas <i class="fa-solid fa-chevron-down"></i></span>
        </button>
        <div class="region-body">
          <div class="loc-pill-row">
            ${areas.map((a) => `
              <a class="loc-pill" href="${telHref()}" title="Call Baburam Scrap Center to book pickup in ${esc(a)}">
                <i class="fa-solid fa-location-dot"></i> ${esc(a)} <i class="fa-solid fa-phone"></i>
              </a>`).join('')}
          </div>
        </div>
      </div>`;
  }).join('');

  listEl.innerHTML = html ||
    `<p class="empty-state"><i class="fa-solid fa-map-pin"></i> No matching areas — call us, we likely still cover it.</p>`;

  listEl.querySelectorAll('.region-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.region-item');
      const open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });
}

function initRegionSearch() {
  $('#regionSearch').addEventListener('input', (e) => {
    regionSearchTerm = e.target.value;
    renderRegions();
  });
}

/* Pincode / area availability checker */
function isPuneRegionPin(pin) {
  return /^41[12]\d{3}$/.test(pin) || /^4105\d{2}$/.test(pin);
}

function initPinChecker() {
  $('#pinCheckForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = $('#pinCheckInput').value.trim();
    const box = $('#pinResult');
    if (!raw) { box.hidden = true; return; }

    let covered = false;
    let heading = '';
    let sub = '';

    const pin = raw.match(/\b\d{6}\b/)?.[0];
    if (pin) {
      const region = PINCODE_MAP[pin];
      if (region) { covered = true; heading = `Pincode ${pin} is covered — ${region} route.`; }
      else if (isPuneRegionPin(pin)) { covered = true; heading = `Pincode ${pin} is covered — Pune region route.`; }
      else { heading = `Pincode ${pin} is outside our current Pune-region network.`; }
    } else {
      const norm = raw.toLowerCase();
      const hit = allAreasFlat().find((x) =>
        x.area.toLowerCase().includes(norm) || normalizedArea(x.area).includes(norm) || x.region.toLowerCase().includes(norm));
      if (hit) {
        covered = true;
        heading = `${hit.area} is covered!`;
        sub = `Served under our ${hit.region} route.`;
      } else {
        heading = `We couldn't match "${raw}" — but we serve all Pune regions listed below.`;
      }
    }

    box.className = 'pin-result ' + (covered ? 'ok' : 'miss');
    box.innerHTML = `
      <span class="pr-text"><i class="fa-solid ${covered ? 'fa-circle-check' : 'fa-circle-info'}"></i> ${esc(heading)}${sub ? ' ' + esc(sub) : ''}</span>
      ${covered
        ? `<a class="btn btn-call btn-sm" href="${telHref()}"><i class="fa-solid fa-phone-volume"></i> Call Now for Pickup</a>`
        : ''}
    `;
    box.hidden = false;
  });
}

/* ============================================================
   FAQ RENDERING
   ============================================================ */
function renderFaqs() {
  $('#faqList').innerHTML = FAQS.map(
    (f) => `
      <div class="faq-item">
        <button class="faq-q" aria-expanded="false">${esc(f.q)} <i class="fa-solid fa-chevron-down"></i></button>
        <div class="faq-a"><p>${esc(f.a)}</p></div>
      </div>`
  ).join('');

  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach((i) => {
        i.classList.remove('open');
        i.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });
}

/* ============================================================
   ADMIN PANEL — PIN login, table editor, add/delete,
   save to localStorage, reset, export/import JSON.
   ============================================================ */
function initAdmin() {
  const loginBtn = $('#adminLoginBtn');
  const loginModal = $('#adminLoginModal');
  const panelModal = $('#adminPanelModal');

  // Footer trigger → login modal (or panel if already authenticated)
  loginBtn.addEventListener('click', () => {
    if (adminAuthenticated) { startAdminSession(); openModal('adminPanelModal'); }
    else { $('#adminPin').value = ''; setAdminPinErr(''); openModal('adminLoginModal'); setTimeout(() => $('#adminPin').focus(), 60); }
  });

  // Close buttons on all modals
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  // Click outside to close
  [loginModal, panelModal].forEach((ov) => {
    ov.addEventListener('click', (e) => { if (e.target === ov) closeModal(ov.id); });
  });
  // Escape closes topmost modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!panelModal.hidden) closeModal('adminPanelModal');
      else if (!loginModal.hidden) closeModal('adminLoginModal');
    }
  });

  // --- PIN submit ---
  $('#adminLoginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const pin = $('#adminPin').value;
    if (pin === CONFIG.adminPin) {
      adminAuthenticated = true;
      closeModal('adminLoginModal');
      startAdminSession();
      openModal('adminPanelModal');
      toast('Welcome! Admin panel unlocked.');
    } else {
      setAdminPinErr('Incorrect PIN. Try again.');
    }
  });

  // --- Table interactions (event delegation) ---
  $('#adminTableBody').addEventListener('input', (e) => {
    const td = e.target.closest('td[data-field]');
    if (!td) return;
    const id = td.closest('tr').dataset.id;
    const field = td.dataset.field;
    const mat = adminDraft.find((m) => m.id === id);
    if (!mat) return;

    if (field === 'rate') mat.rate = Math.max(0, Number(e.target.value) || 0);
    else if (field === 'available') mat.available = e.target.checked || e.target.value === 'true';
    else mat[field] = e.target.value; // name, note, category, unit
  });

  // Availability toggle & delete buttons
  $('#adminTableBody').addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-toggle]');
    if (toggle) {
      const mat = adminDraft.find((m) => m.id === toggle.dataset.toggle);
      mat.available = !mat.available;
      toggle.className = 'status-pill ' + (mat.available ? 'on' : 'off');
      toggle.innerHTML = mat.available ? '<i class="fa-solid fa-check"></i> In Stock' : '<i class="fa-solid fa-pause"></i> Paused';
      return;
    }
    const del = e.target.closest('[data-delete]');
    if (del && confirm('Delete this material from the rate list?')) {
      adminDraft = adminDraft.filter((m) => m.id !== del.dataset.delete);
      delete estimate[del.dataset.delete];
      renderAdminTable();
      renderEstimate();
    }
  });

  // --- Add new material ---
  $('#adminAddForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#newName').value.trim();
    const rate = Number($('#newRate').value);
    if (name.length < 2 || !(rate > 0)) {
      setAddErr('Enter a material name and a rate greater than zero.');
      return;
    }
    adminDraft.push({
      id: 'custom-' + Date.now().toString(36),
      name,
      category: $('#newCategory').value,
      rate,
      unit: $('#newUnit').value,
      note: $('#newNote').value.trim() || 'As per condition',
      img: '',
      available: true,
    });
    setAddErr('');
    e.target.reset();
    renderAdminTable();
    toast(`"${name}" added — remember to press Save Changes.`);
  });

  // --- Save changes ---
  $('#adminSave').addEventListener('click', () => {
    persistRates(structuredClone(adminDraft));
    // Drop estimate rows that reference removed materials, keep prices fresh
    Object.keys(estimate).forEach((id) => { if (!rates.some((r) => r.id === id)) delete estimate[id]; });
    refreshPublicViews();
    toast('Rates saved and published to the website.');
  });

  // --- Reset to defaults ---
  $('#adminReset').addEventListener('click', () => {
    if (!confirm('Reset ALL rates to the default list? Your custom items and edits will be lost.')) return;
    adminDraft = structuredClone(DEFAULT_ITEMS);
    persistRates(structuredClone(DEFAULT_ITEMS));
    estimate = {};
    refreshPublicViews();
    renderAdminTable();
    toast('Rates reset to defaults.');
  });

  // --- Export JSON backup ---
  $('#adminExport').addEventListener('click', () => {
    const payload = { exportedAt: new Date().toISOString(), business: CONFIG.businessName, rates: adminDraft };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `baburamscrap-rates-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Rate backup exported.');
  });

  // --- Import JSON backup ---
  $('#adminImportTrigger').addEventListener('click', () => $('#adminImportFile').click());
  $('#adminImportFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const list = Array.isArray(parsed) ? parsed : parsed.rates;
      if (!Array.isArray(list) || !list.every((m) => m.name && m.rate)) throw new Error('bad shape');
      const sanitized = list.map((m, i) => ({
        id: m.id || 'imp-' + i + '-' + Date.now().toString(36),
        name: String(m.name),
        category: CATEGORIES[m.category] ? m.category : 'paper',
        rate: Number(m.rate) || 0,
        unit: m.unit === 'piece' ? 'piece' : 'kg',
        note: String(m.note || ''),
        img: typeof m.img === 'string' ? m.img : '',
        available: m.available !== false,
      }));
      adminDraft = sanitized;
      renderAdminTable();
      toast(`Loaded ${sanitized.length} materials — press Save Changes to publish.`);
    } catch {
      toast('Could not read that file. Expected a Baburam Scrap Center rates JSON backup.', 'error');
    } finally {
      e.target.value = '';
    }
  });

  // --- Logout ---
  $('#adminLogout').addEventListener('click', () => {
    adminAuthenticated = false;
    closeModal('adminPanelModal');
    toast('Logged out of admin panel.');
  });
}

function setAdminPinErr(msg) {
  const field = $('#adminPin').closest('.form-field');
  field.classList.toggle('invalid', Boolean(msg));
  field.querySelector('.err').textContent = msg;
}
function setAddErr(msg) {
  $('[data-err-for="adminAddForm"]').textContent = msg;
}

/* Begin an admin session with a fresh editable draft copy */
function startAdminSession() {
  adminDraft = structuredClone(rates);
  renderAdminTable();
}

/* Editable table: one row per material */
function renderAdminTable() {
  $('#adminTableBody').innerHTML = adminDraft.map((m) => `
    <tr data-id="${esc(m.id)}">
      <td><input class="cell-name" type="text" value="${esc(m.name)}" data-field="name" aria-label="Material name"></td>
      <td>
        <select data-field="category" aria-label="Category">
          ${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}" ${m.category === k ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </td>
      <td><input class="cell-rate" type="number" min="0" step="0.5" value="${m.rate}" data-field="rate" aria-label="Rate in rupees"></td>
      <td>
        <select data-field="unit" aria-label="Unit">
          <option value="kg" ${m.unit === 'kg' ? 'selected' : ''}>per kg</option>
          <option value="piece" ${m.unit === 'piece' ? 'selected' : ''}>per piece</option>
        </select>
      </td>
      <td><input class="cell-note" type="text" value="${esc(m.note || '')}" data-field="note" aria-label="Condition note"></td>
      <td>
        <button class="status-pill ${m.available ? 'on' : 'off'}" data-toggle="${esc(m.id)}">
          ${m.available ? '<i class="fa-solid fa-check"></i> In Stock' : '<i class="fa-solid fa-pause"></i> Paused'}
        </button>
      </td>
      <td><button class="row-delete" data-delete="${esc(m.id)}" aria-label="Delete ${esc(m.name)}"><i class="fa-solid fa-trash"></i></button></td>
    </tr>`).join('');
}

/* Re-render every public view that depends on rates (used after admin save/reset) */
function refreshPublicViews() {
  $('#lastUpdatedDate').textContent = lastUpdatedLabel();
  renderCatalogGrid();
  renderRateGrid();
  renderEstimate();
  $('#formEstimateValue').textContent = estimateTotalText();
  $('#formEstimateBadge').hidden = estimateRows().length === 0;
}

/* ============================================================
   BOOT
   ============================================================ */
function init() {
  $('#footerYear').textContent = new Date().getFullYear();
  loadRates();
  $('#lastUpdatedDate').textContent = lastUpdatedLabel();

  initNavbar();
  renderCatalogTabs();
  renderCatalogGrid();
  renderLogistics();
  renderCategoryPills();
  initRateSearch();
  renderRateGrid();
  renderEstimate();
  $('#refreshLiveRates').addEventListener('click', fetchLiveRates);
  fetchLiveRates();
  initCalculatorActions();
  initBookingForm();
  renderRegions();
  initRegionSearch();
  initPinChecker();
  renderFaqs();
  initAdmin();
}

document.addEventListener('DOMContentLoaded', init);
