const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  // AUTH
  checkPassword: (pw) => ipcRenderer.invoke('auth:check', pw),

  // SUPPLIERS
  getSuppliers: () => ipcRenderer.invoke('suppliers:getAll'),
  createSupplier: (data) => ipcRenderer.invoke('suppliers:create', data),
  updateSupplier: (id, data) => ipcRenderer.invoke('suppliers:update', id, data),
  deleteSupplier: (id) => ipcRenderer.invoke('suppliers:delete', id),

  // CLIENTS
  getClients: () => ipcRenderer.invoke('clients:getAll'),
  createClient: (data) => ipcRenderer.invoke('clients:create', data),
  updateClient: (id, data) => ipcRenderer.invoke('clients:update', id, data),
  deleteClient: (id) => ipcRenderer.invoke('clients:delete', id),

  // PRODUCTS
  getProducts: () => ipcRenderer.invoke('products:getAll'),
  createProduct: (data) => ipcRenderer.invoke('products:create', data),
  updateProduct: (id, data) => ipcRenderer.invoke('products:update', id, data),
  deleteProduct: (id) => ipcRenderer.invoke('products:delete', id),

  // ORDERS
  getOrders: (year) => ipcRenderer.invoke('orders:getAll', year),
  createOrder: (data) => ipcRenderer.invoke('orders:create', data),
  updateOrder: (id, data) => ipcRenderer.invoke('orders:update', id, data),
  deleteOrder: (id) => ipcRenderer.invoke('orders:delete', id),
  getOrderYears: () => ipcRenderer.invoke('orders:getYears'),

  // ORDERS extra
  getOrderById: (id) => ipcRenderer.invoke('orders:getById', id),
  getOrderItems: (id) => ipcRenderer.invoke('orders:getItems', id),

  getLogo: () => ipcRenderer.invoke('logo:get'),
  saveLogo: (data) => ipcRenderer.invoke('logo:save', data),

  getLoginBg: () => ipcRenderer.invoke('loginbg:get'),
  saveLoginBg: (data) => ipcRenderer.invoke('loginbg:save', data),

  getLoginLogo: () => ipcRenderer.invoke('loginlogo:get'),
  saveLoginLogo: (data) => ipcRenderer.invoke('loginlogo:save', data),

  // ORDER FILES
  getOrderFiles: (orderId) => ipcRenderer.invoke('orderfiles:get', orderId),
  addOrderFile: (data) => ipcRenderer.invoke('orderfiles:add', data),
  deleteOrderFile: (id) => ipcRenderer.invoke('orderfiles:delete', id),
  openOrderFile: (filePath) => ipcRenderer.invoke('orderfiles:open', filePath),

  // PHOTOS
  savePhoto: (data) => ipcRenderer.invoke('photo:save', data),
  getPhoto: (filePath) => ipcRenderer.invoke('photo:getPath', filePath),

  // PRODUCT PRICES
  getPriceHistory: (productId) => ipcRenderer.invoke('prices:getHistory', productId),
  addProductPrice: (data) => ipcRenderer.invoke('prices:add', data),
  updateProductPrice: (id, data) => ipcRenderer.invoke('prices:update', id, data),
  deleteProductPrice: (id) => ipcRenderer.invoke('prices:delete', id),
  getExpiringPrices: () => ipcRenderer.invoke('prices:getExpiring'),
})