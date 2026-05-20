const Database = require('better-sqlite3')
const path = require('path')
const { app } = require('electron')

const dbPath = app.isPackaged
  ? path.join(app.getPath('userData'), 'agromanager.db')
  : path.join(__dirname, '..', 'agromanager.db')

const db = new Database(dbPath)

// Ενεργοποίηση foreign keys
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// Migration — προσθήκη νέων πεδίων αν δεν υπάρχουν
const orderCols = db.pragma('table_info(orders)').map(c => c.name)
const clientCols = db.pragma('table_info(clients)').map(c => c.name)
const producerCols = db.pragma('table_info(producers)').map(c => c.name)
const productCols = db.pragma('table_info(products)').map(c => c.name)
const settingsCols = db.pragma('table_info(settings)').map(c => c.name)

// Αρχικές ρυθμίσεις logo αν δεν υπάρχουν
const existingLogo = db.prepare("SELECT value FROM settings WHERE key='logo_path'").get()
if (!existingLogo) {
  db.prepare("INSERT INTO settings (key, value) VALUES ('logo_path', '')").run()
}
const existingLoginBg = db.prepare("SELECT value FROM settings WHERE key='login_bg_path'").get()
if (!existingLoginBg) {
  db.prepare("INSERT INTO settings (key, value) VALUES ('login_bg_path', '')").run()
}
const existingLoginLogo = db.prepare("SELECT value FROM settings WHERE key='loginlogo_path'").get()
if (!existingLoginLogo) {
  db.prepare("INSERT INTO settings (key, value) VALUES ('loginlogo_path', '')").run()
}
// Orders
if (!orderCols.includes('commission_pct'))
  db.exec("ALTER TABLE orders ADD COLUMN commission_pct REAL DEFAULT 0")
if (!orderCols.includes('delivery_terms'))
  db.exec("ALTER TABLE orders ADD COLUMN delivery_terms TEXT DEFAULT 'Ex Works'")
if (!orderCols.includes('invoice_number'))
  db.exec("ALTER TABLE orders ADD COLUMN invoice_number TEXT")

// Products
if (!productCols.includes('photo_path'))
  db.exec("ALTER TABLE products ADD COLUMN photo_path TEXT")

// Producers
if (!producerCols.includes('photo_path'))
  db.exec("ALTER TABLE producers ADD COLUMN photo_path TEXT")

// Clients
if (!clientCols.includes('photo_path'))
  db.exec("ALTER TABLE clients ADD COLUMN photo_path TEXT")


// ── Δημιουργία πινάκων ──────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS order_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_type TEXT,
    file_size INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  );
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS producers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    region TEXT,
    city TEXT,
    phone TEXT,
    email TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT DEFAULT 'Εταιρία',
    city TEXT,
    region TEXT,
    phone TEXT,
    contact_person TEXT,
    email TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT UNIQUE,
    producer_id INTEGER REFERENCES producers(id),
    category TEXT,
    description TEXT,
    price REAL DEFAULT 0,
    unit TEXT DEFAULT 'kg',
    package_weight TEXT,
    photo_path TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER REFERENCES clients(id),
    order_date TEXT NOT NULL,
    ship_date TEXT,
    status TEXT DEFAULT 'Εκκρεμής',
    notes TEXT,
    year INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    quantity REAL,
    unit TEXT DEFAULT 'kg'
  );

  
  CREATE TABLE IF NOT EXISTS product_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    price REAL NOT NULL,
    valid_from TEXT NOT NULL,
    valid_until TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

`)

// Αρχικός κωδικός αν δεν υπάρχει
const existing = db.prepare("SELECT value FROM settings WHERE key='password'").get()
if (!existing) {
  db.prepare("INSERT INTO settings (key, value) VALUES ('password', '1234')").run()
}

// ── AUTH ─────────────────────────────────────────────────
function checkPassword(pw) {
  const row = db.prepare("SELECT value FROM settings WHERE key='password'").get()
  return row && row.value === pw
}

// ── PRODUCERS ────────────────────────────────────────────
function getProducers() {
  return db.prepare(`
    SELECT p.*, COUNT(pr.id) as product_count
    FROM producers p
    LEFT JOIN products pr ON pr.producer_id = p.id
    GROUP BY p.id ORDER BY p.name
  `).all()
}
function createProducer(data) {
  const stmt = db.prepare(`INSERT INTO producers (name,code,region,city,phone,email,notes)
    VALUES (@name,@code,@region,@city,@phone,@email,@notes)`)
  return stmt.run(data)
}
function updateProducer(id, data) {
  const stmt = db.prepare(`UPDATE producers SET name=@name, code=@code, region=@region,
    city=@city, phone=@phone, email=@email, notes=@notes, photo_path=@photo_path WHERE id=@id`)
  return stmt.run({ ...data, id })
}

function deleteProducer(id) {
  // Διαγραφή order_items που αφορούν προϊόντα αυτού του παραγωγού
  const products = db.prepare('SELECT id FROM products WHERE producer_id = ?').all(id)
  for (const p of products) {
    db.prepare('DELETE FROM order_items WHERE product_id = ?').run(p.id)
    db.prepare('DELETE FROM offers WHERE product_id = ?').run(p.id)
  }
  db.prepare('DELETE FROM products WHERE producer_id = ?').run(id)
  return db.prepare('DELETE FROM producers WHERE id = ?').run(id)
}

// ── CLIENTS ──────────────────────────────────────────────
function getClients() {
  return db.prepare(`
    SELECT c.*, COUNT(o.id) as order_count
    FROM clients c
    LEFT JOIN orders o ON o.client_id = c.id
    GROUP BY c.id ORDER BY c.name
  `).all()
}
function createClient(data) {
  const stmt = db.prepare(`INSERT INTO clients (name,type,city,region,phone,contact_person,email,notes)
    VALUES (@name,@type,@city,@region,@phone,@contact_person,@email,@notes)`)
  return stmt.run(data)
}

function updateClient(id, data) {
  const stmt = db.prepare(`UPDATE clients SET name=@name, type=@type, city=@city, region=@region,
    phone=@phone, contact_person=@contact_person, email=@email, notes=@notes, photo_path=@photo_path WHERE id=@id`)
  return stmt.run({ ...data, id })
}
function deleteClient(id) {
  // Βρες όλες τις παραγγελίες του πελάτη
  const orders = db.prepare('SELECT id FROM orders WHERE client_id = ?').all(id)
  for (const o of orders) {
    db.prepare('DELETE FROM order_items WHERE order_id = ?').run(o.id)
  }
  db.prepare('DELETE FROM orders WHERE client_id = ?').run(id)
  return db.prepare('DELETE FROM clients WHERE id = ?').run(id)
}

// ── PRODUCTS ─────────────────────────────────────────────
function getProducts() {
  return db.prepare(`
    SELECT pr.*, p.name as producer_name
    FROM products pr
    LEFT JOIN producers p ON p.id = pr.producer_id
    ORDER BY pr.name
  `).all()
}
function createProduct(data) {
  const stmt = db.prepare(`INSERT INTO products (name,code,producer_id,category,description,price,unit,package_weight,photo_path)
    VALUES (@name,@code,@producer_id,@category,@description,@price,@unit,@package_weight,@photo_path)`)
  return stmt.run(data)
}
function updateProduct(id, data) {
  const stmt = db.prepare(`UPDATE products SET name=@name,code=@code,producer_id=@producer_id,
    category=@category,description=@description,price=@price,unit=@unit,
    package_weight=@package_weight,photo_path=@photo_path WHERE id=@id`)
  return stmt.run({ ...data, id })
}
function deleteProduct(id) {
  db.prepare('DELETE FROM order_items WHERE product_id = ?').run(id)
  db.prepare('DELETE FROM product_prices WHERE product_id = ?').run(id)
  return db.prepare('DELETE FROM products WHERE id = ?').run(id)
}

function getLoginBg() {
  const row = db.prepare("SELECT value FROM settings WHERE key='login_bg_path'").get()
  return row ? row.value : ''
}
function saveLoginBg(path) {
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('login_bg_path', ?)").run(path)
  return path
}

// ── ORDERS ───────────────────────────────────────────────
function getOrders(year) {
  const y = year || new Date().getFullYear()
  const rows = db.prepare(`
    SELECT o.*, c.name as client_name,
      GROUP_CONCAT(p.name || ' ' || oi.quantity || oi.unit) as items_summary
    FROM orders o
    LEFT JOIN clients c ON c.id = o.client_id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    LEFT JOIN products p ON p.id = oi.product_id
    WHERE o.year = ?
    GROUP BY o.id
    ORDER BY o.id ASC
  `).all(y)
  // Αρίθμηση από 1 ανά χρονιά
  return rows.map((row, index) => ({ ...row, order_number: index + 1 }))
}
function createOrder(data) {
  const { items, ...orderData } = data
  orderData.year = new Date(orderData.order_date).getFullYear()
  const result = db.prepare(`
    INSERT INTO orders (client_id,order_date,ship_date,status,notes,year,commission_pct,delivery_terms,invoice_number)
    VALUES (@client_id,@order_date,@ship_date,@status,@notes,@year,@commission_pct,@delivery_terms,@invoice_number)
  `).run(orderData)
  const orderId = result.lastInsertRowid
  if (items && items.length) {
    const itemStmt = db.prepare('INSERT INTO order_items (order_id,product_id,quantity,unit) VALUES (?,?,?,?)')
    for (const item of items) {
      itemStmt.run(orderId, item.product_id, item.quantity, item.unit)
    }
  }
  return result
}
function updateOrder(id, data) {
  const { items, ...orderData } = data
  db.prepare(`
    UPDATE orders SET client_id=@client_id, order_date=@order_date, ship_date=@ship_date,
    status=@status, notes=@notes, commission_pct=@commission_pct,
    delivery_terms=@delivery_terms, invoice_number=@invoice_number WHERE id=@id
  `).run({ ...orderData, id })
  if (items) {
    db.prepare('DELETE FROM order_items WHERE order_id=?').run(id)
    const itemStmt = db.prepare('INSERT INTO order_items (order_id,product_id,quantity,unit) VALUES (?,?,?,?)')
    for (const item of items) {
      itemStmt.run(id, item.product_id, item.quantity, item.unit)
    }
  }
}

function deleteOrder(id) {
  return db.prepare('DELETE FROM orders WHERE id=?').run(id)
}
function getOrderYears() {
  return db.prepare('SELECT DISTINCT year FROM orders ORDER BY year DESC').all()
}
function getOrderById(id) {
  const order = db.prepare(`
    SELECT o.*, c.name as client_name
    FROM orders o
    LEFT JOIN clients c ON c.id = o.client_id
    WHERE o.id = ?
  `).get(id)
  
  if (!order) return null
  
  // Βρες τον order_number (θέση στη χρονιά)
  const yearOrders = db.prepare(`
    SELECT id FROM orders WHERE year = ? ORDER BY id ASC
  `).all(order.year)
  
  order.order_number = yearOrders.findIndex(r => r.id === order.id) + 1
  return order
}

function getOrderItems(orderId) {
  return db.prepare(`
    SELECT oi.*, p.name as product_name, p.unit as product_unit, 
           p.photo_path, p.price,
           pr.name as producer_name, pr.photo_path as producer_photo
    FROM order_items oi
    LEFT JOIN products p ON p.id = oi.product_id
    LEFT JOIN producers pr ON pr.id = p.producer_id
    WHERE oi.order_id = ?
  `).all(orderId)
}

function getOrderFiles(orderId) {
  return db.prepare('SELECT * FROM order_files WHERE order_id = ? ORDER BY created_at ASC').all(orderId)
}

function addOrderFile(data) {
  return db.prepare(`
    INSERT INTO order_files (order_id, filename, original_name, file_path, file_type, file_size)
    VALUES (@order_id, @filename, @original_name, @file_path, @file_type, @file_size)
  `).run(data)
}

function deleteOrderFile(id) {
  const file = db.prepare('SELECT file_path FROM order_files WHERE id = ?').get(id)
  db.prepare('DELETE FROM order_files WHERE id = ?').run(id)
  return file
}

// ── PRODUCT PRICES ────────────────────────────────────────
function getPriceHistory(productId) {
  return db.prepare(`
    SELECT * FROM product_prices
    WHERE product_id = ?
    ORDER BY valid_from ASC
  `).all(productId)
}

function addProductPrice(data) {
  return db.prepare(`
    INSERT INTO product_prices (product_id, price, valid_from, valid_until, notes)
    VALUES (@product_id, @price, @valid_from, @valid_until, @notes)
  `).run(data)
}

function updateProductPrice(id, data) {
  return db.prepare(`
    UPDATE product_prices SET price=@price, valid_from=@valid_from,
    valid_until=@valid_until, notes=@notes WHERE id=@id
  `).run({ ...data, id })
}

function deleteProductPrice(id) {
  return db.prepare('DELETE FROM product_prices WHERE id=?').run(id)
}

function getExpiringPrices() {
  // Τιμές που λήγουν μέσα στον επόμενο μήνα
  return db.prepare(`
    SELECT pp.*, p.name as product_name, p.unit, p.photo_path
    FROM product_prices pp
    LEFT JOIN products p ON p.id = pp.product_id
    WHERE pp.valid_until IS NOT NULL AND pp.valid_until != ''
    ORDER BY pp.valid_until ASC
  `).all()
}

function getLogo() {
  const row = db.prepare("SELECT value FROM settings WHERE key='logo_path'").get()
  return row ? row.value : ''
}

function saveLogo(path) {
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('logo_path', ?)").run(path)
  return path
}

function getLoginLogo() {
  const row = db.prepare("SELECT value FROM settings WHERE key='loginlogo_path'").get()
  return row ? row.value : ''
}
function saveLoginLogoPath(path) {
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('loginlogo_path', ?)").run(path)
  return path
}

module.exports = {
  checkPassword,getOrderById, getOrderItems, getLogo, saveLogo, getLoginBg, saveLoginBg, getLoginLogo, saveLoginLogoPath,
  getProducers, createProducer, updateProducer, deleteProducer,
  getClients, createClient, updateClient, deleteClient,
  getProducts, createProduct, updateProduct, deleteProduct,
  getOrders, createOrder, updateOrder, deleteOrder, getOrderYears, getOrderFiles, addOrderFile, deleteOrderFile,
  getPriceHistory, addProductPrice, updateProductPrice, deleteProductPrice, getExpiringPrices,
}