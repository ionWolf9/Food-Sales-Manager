const { app, BrowserWindow, ipcMain, shell } = require('electron')
const path = require('path')
const db = require('./database/db')
const fs = require('fs')

const isDev = !app.isPackaged

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'default',
    title: 'AgroManager'
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, 'renderer/dist/index.html'))
  }
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// ── IPC Handlers ──────────────────────────────────────────

// AUTH
ipcMain.handle('auth:check', (_, password) => {
  return db.checkPassword(password)
})

// SUPPLIERS (πρώην Producers)
ipcMain.handle('suppliers:getAll', () => db.getProducers())
ipcMain.handle('suppliers:create', (_, data) => db.createProducer(data))
ipcMain.handle('suppliers:update', (_, id, data) => db.updateProducer(id, data))
ipcMain.handle('suppliers:delete', (_, id) => db.deleteProducer(id))

// Κράτα και τα παλιά για συμβατότητα
ipcMain.handle('producers:getAll', () => db.getProducers())
ipcMain.handle('producers:create', (_, data) => db.createProducer(data))
ipcMain.handle('producers:update', (_, id, data) => db.updateProducer(id, data))
ipcMain.handle('producers:delete', (_, id) => db.deleteProducer(id))

// CLIENTS
ipcMain.handle('clients:getAll', () => db.getClients())
ipcMain.handle('clients:create', (_, data) => db.createClient(data))
ipcMain.handle('clients:update', (_, id, data) => db.updateClient(id, data))
ipcMain.handle('clients:delete', (_, id) => db.deleteClient(id))

// PRODUCTS
ipcMain.handle('products:getAll', () => db.getProducts())
ipcMain.handle('products:create', (_, data) => db.createProduct(data))
ipcMain.handle('products:update', (_, id, data) => db.updateProduct(id, data))
ipcMain.handle('products:delete', (_, id) => db.deleteProduct(id))

// ORDERS
ipcMain.handle('orders:getAll', (_, year) => db.getOrders(year))
ipcMain.handle('orders:create', (_, data) => db.createOrder(data))
ipcMain.handle('orders:update', (_, id, data) => db.updateOrder(id, data))
ipcMain.handle('orders:delete', (_, id) => db.deleteOrder(id))
ipcMain.handle('orders:getYears', () => db.getOrderYears())
// ORDERS extra
ipcMain.handle('orders:getById', (_, id) => db.getOrderById(id))
ipcMain.handle('orders:getItems', (_, id) => db.getOrderItems(id))

ipcMain.handle('orderfiles:get', (_, orderId) => db.getOrderFiles(orderId))

ipcMain.handle('orderfiles:add', async (_, { orderId, buffer, originalName, fileType, fileSize }) => {
  const userDataPath = app.getPath('userData')
  const filesDir = path.join(userDataPath, 'order_files', String(orderId))
  if (!fs.existsSync(filesDir)) fs.mkdirSync(filesDir, { recursive: true })
  const ext = path.extname(originalName)
  const filename = `${Date.now()}${ext}`
  const filePath = path.join(filesDir, filename)
  fs.writeFileSync(filePath, Buffer.from(buffer))
  return db.addOrderFile({
    order_id: orderId,
    filename,
    original_name: originalName,
    file_path: filePath,
    file_type: fileType,
    file_size: fileSize
  })
})

ipcMain.handle('orderfiles:delete', async (_, id) => {
  const file = db.deleteOrderFile(id)
  if (file && fs.existsSync(file.file_path)) {
    fs.unlinkSync(file.file_path)
  }
  return true
})

ipcMain.handle('orderfiles:open', async (_, filePath) => {
  if (fs.existsSync(filePath)) {
    await shell.openPath(filePath)
    return true
  }
  return false
})

// PRODUCT PRICES
ipcMain.handle('prices:getHistory', (_, productId) => db.getPriceHistory(productId))
ipcMain.handle('prices:add', (_, data) => db.addProductPrice(data))
ipcMain.handle('prices:update', (_, id, data) => db.updateProductPrice(id, data))
ipcMain.handle('prices:delete', (_, id) => db.deleteProductPrice(id))
ipcMain.handle('prices:getExpiring', () => db.getExpiringPrices())

// LOGO
ipcMain.handle('logo:get', () => db.getLogo())
ipcMain.handle('logo:save', async (_, { buffer, filename }) => {
  const userDataPath = app.getPath('userData')
  const photosDir = path.join(userDataPath, 'photos')
  if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir, { recursive: true })
  const filePath = path.join(photosDir, filename)
  fs.writeFileSync(filePath, Buffer.from(buffer))
  db.saveLogo(filePath)
  return filePath
})

ipcMain.handle('loginbg:get', () => db.getLoginBg())
ipcMain.handle('loginbg:save', async (_, { buffer, filename }) => {
  const userDataPath = app.getPath('userData')
  const photosDir = path.join(userDataPath, 'photos')
  if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir, { recursive: true })
  const filePath = path.join(photosDir, filename)
  fs.writeFileSync(filePath, Buffer.from(buffer))
  db.saveLoginBg(filePath)
  return filePath
})

ipcMain.handle('loginlogo:get', () => db.getLoginLogo())
ipcMain.handle('loginlogo:save', async (_, { buffer, filename }) => {
  const userDataPath = app.getPath('userData')
  const photosDir = path.join(userDataPath, 'photos')
  if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir, { recursive: true })
  const filePath = path.join(photosDir, filename)
  fs.writeFileSync(filePath, Buffer.from(buffer))
  db.saveLoginLogoPath(filePath)
  return filePath
})

// PHOTOS
ipcMain.handle('photo:save', async (_, { buffer, filename }) => {
    const userDataPath = app.getPath('userData')
    const photosDir = path.join(userDataPath, 'photos')
    if (!fs.existsSync(photosDir)) fs.mkdirSync(photosDir, { recursive: true })
    const filePath = path.join(photosDir, filename)
    fs.writeFileSync(filePath, Buffer.from(buffer))
    return filePath
  })
  
  ipcMain.handle('photo:getPath', (_, filePath) => {
    if (!filePath || !fs.existsSync(filePath)) return null
    const data = fs.readFileSync(filePath)
    return `data:image/jpeg;base64,${data.toString('base64')}`
  })