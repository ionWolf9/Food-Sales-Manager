import { useState, useEffect } from 'react'
import { EntityImage } from '../components/EntityImage'
import { OrderFiles } from '../components/OrderFiles'

const DELIVERY_TERMS = ['Ex Works', 'FOB', 'CIF', 'DAP']
const MONTHS_GR = ['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος',
  'Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος']

function OrderDetail({ orderId, clients, products, onBack, onUpdate }) {
  const [order, setOrder] = useState(null)
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [orderItems, setOrderItems] = useState([])
  const [selProd, setSelProd] = useState('')
  const [selQty, setSelQty] = useState('')
  const [selUnit, setSelUnit] = useState('kg')
  const [showDelete, setShowDelete] = useState(false)

  useEffect(() => { load() }, [orderId])

  async function load() {
    const [o, its] = await Promise.all([
      window.api.getOrderById(orderId),
      window.api.getOrderItems(orderId)
    ])
    setOrder(o)
    setItems(its)
    setForm({
      client_id: o.client_id,
      order_date: o.order_date,
      ship_date: o.ship_date || '',
      status: o.status,
      notes: o.notes || '',
      commission_pct: o.commission_pct || 0,
      delivery_terms: o.delivery_terms || 'Ex Works',
      invoice_number: o.invoice_number || ''
    })
    setOrderItems(its.map(i => ({
      product_id: i.product_id,
      name: i.product_name,
      quantity: i.quantity,
      unit: i.unit,
      photo_path: i.photo_path,
      producer_name: i.producer_name
    })))
  }

  async function save() {
    await window.api.updateOrder(orderId, {
      ...form,
      client_id: parseInt(form.client_id),
      commission_pct: parseFloat(form.commission_pct) || 0,
      items: orderItems.map(i => ({ product_id: i.product_id, quantity: i.quantity, unit: i.unit }))
    })
    setEditing(false)
    load()
    onUpdate()
  }

  async function deleteOrder() {
    await window.api.deleteOrder(orderId)
    onBack()
    onUpdate()
  }

  function addItem() {
    if (!selProd || !selQty) return
    const prod = products.find(p => p.id === parseInt(selProd))
    if (!prod) return
    setOrderItems(prev => [...prev, {
      product_id: prod.id, name: prod.name,
      quantity: parseFloat(selQty), unit: selUnit,
      photo_path: prod.photo_path, producer_name: prod.producer_name
    }])
    setSelProd(''); setSelQty(''); setSelUnit('kg')
  }

  if (!order) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: '#aaa' }}>
      Φόρτωση...
    </div>
  )

  const statusClass = (s) => s === 'Εκκρεμής' ? 'badge-orange' : s === 'Ολοκληρωμένη' ? 'badge-green' : 'badge-gray'

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 500 }}>Παραγγελία #{order.order_number}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{order.client_name} · {order.order_date}</div>
        </div>
        {!editing ? (
          <>
            <button className="btn-edit" onClick={() => setEditing(true)}>Επεξεργασία</button>
            <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
              onClick={() => setShowDelete(true)}>Διαγραφή</button>
          </>
        ) : (
          <>
            <button className="btn-save-inline" onClick={save}>Αποθήκευση</button>
            <button className="btn-edit" onClick={() => { setEditing(false); load() }}>Ακύρωση</button>
          </>
        )}
      </div>

      {showDelete && (
        <div style={{ background: '#FAECE7', border: '0.5px solid #F5C4B3', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ flex: 1, fontSize: 12, color: '#712B13' }}>
            Διαγραφή παραγγελίας #{order.order_number}; Η ενέργεια δεν αναιρείται.
          </span>
          <button className="btn-secondary" onClick={() => setShowDelete(false)}>Ακύρωση</button>
          <button style={{ padding: '5px 12px', background: '#D85A30', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
            onClick={deleteOrder}>Διαγραφή</button>
        </div>
      )}

      <div>
        <div className="section-label">Στοιχεία παραγγελίας</div>
        <div className="inner-card" style={{ padding: '4px 12px' }}>
          <div className="attr-row">
            <span className="attr-label">Πελάτης</span>
            {editing
              ? <select value={form.client_id} onChange={e => setForm({...form, client_id: e.target.value})} style={{ flex: 1 }}>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              : <span className="attr-value">{order.client_name}</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Κατάσταση</span>
            {editing
              ? <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} style={{ flex: 1 }}>
                  <option>Εκκρεμής</option><option>Ολοκληρωμένη</option><option>Ακυρωμένη</option>
                </select>
              : <span className={`badge ${statusClass(order.status)}`}>{order.status}</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Ημ. παραγγελίας</span>
            {editing
              ? <input type="date" value={form.order_date} onChange={e => setForm({...form, order_date: e.target.value})} style={{ flex: 1 }} />
              : <span className="attr-value">{order.order_date}</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Ημ. αποστολής</span>
            {editing
              ? <input type="date" value={form.ship_date} onChange={e => setForm({...form, ship_date: e.target.value})} style={{ flex: 1 }} />
              : <span className="attr-value">{order.ship_date || '—'}</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Όροι παράδοσης</span>
            {editing
              ? <select value={form.delivery_terms} onChange={e => setForm({...form, delivery_terms: e.target.value})} style={{ flex: 1 }}>
                  {DELIVERY_TERMS.map(t => <option key={t}>{t}</option>)}
                </select>
              : <span className="attr-value">{order.delivery_terms || 'Ex Works'}</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Προμήθεια (%)</span>
            {editing
              ? <input type="number" value={form.commission_pct} step="0.1" min="0" max="100"
                  onChange={e => setForm({...form, commission_pct: e.target.value})} style={{ flex: 1 }} />
              : <span className="attr-value">{order.commission_pct || 0}%</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Αρ. προτιμολογίου</span>
            {editing
              ? <input value={form.invoice_number} placeholder="π.χ. ΠΡΟ-2026-001"
                  onChange={e => setForm({...form, invoice_number: e.target.value})} style={{ flex: 1 }} />
              : <span className="attr-value">{order.invoice_number || '—'}</span>}
          </div>
          <div className="attr-row">
            <span className="attr-label">Σημειώσεις</span>
            {editing
              ? <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})}
                  style={{ flex: 1, minHeight: 50 }} />
              : <span className="attr-value">{order.notes || '—'}</span>}
          </div>
        </div>
      </div>

      <div>
        <div className="section-label">Προϊόντα παραγγελίας</div>
        <div className="inner-card">
          {(editing ? orderItems : items).length === 0
            ? <div style={{ padding: '8px 0', fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν προϊόντα</div>
            : (editing ? orderItems : items).map((it, i) => (
              <div key={i} className="row-item">
                <EntityImage photoPath={it.photo_path} size={32} color="#EEEDFE" stroke="#534AB7" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 500 }}>{it.product_name || it.name}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>
                    {it.quantity} {it.unit}{it.producer_name ? ` · ${it.producer_name}` : ''}
                  </div>
                </div>
                {editing && (
                  <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
                    onClick={() => setOrderItems(prev => prev.filter((_, j) => j !== i))}>×</button>
                )}
              </div>
            ))
          }
          {editing && (
            <div style={{ display: 'flex', gap: 6, padding: '8px 0', borderTop: '0.5px solid #f0f0f0', marginTop: 4 }}>
              <select value={selProd} onChange={e => setSelProd(e.target.value)} style={{ flex: 2 }}>
                <option value="">— Προσθήκη προϊόντος —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input type="number" placeholder="Ποσ." value={selQty}
                onChange={e => setSelQty(e.target.value)} style={{ width: 70 }} />
              <select value={selUnit} onChange={e => setSelUnit(e.target.value)} style={{ width: 65 }}>
                <option>kg</option><option>lt</option><option>τεμ</option>
              </select>
              <button className="btn-secondary" onClick={addItem}>+</button>
            </div>
          )}
        </div>
        <OrderFiles orderId={orderId} />
      </div>
    </div>
  )
  
}

export default function Orders({ navigate, initialParams = {} }) {
  const [orders, setOrders] = useState([])
  const [clients, setClients] = useState([])
  const [products, setProducts] = useState([])
  const [filter, setFilter] = useState('all')
  const [showForm, setShowForm] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState(initialParams.orderId || null)
  const [form, setForm] = useState({
    client_id: '', order_date: '', ship_date: '', status: 'Εκκρεμής',
    notes: '', commission_pct: '', delivery_terms: 'Ex Works', invoice_number: ''
  })
  const [orderItems, setOrderItems] = useState([])
  const [selProd, setSelProd] = useState('')
  const [selQty, setSelQty] = useState('')
  const [selUnit, setSelUnit] = useState('kg')
  const year = new Date().getFullYear()

  useEffect(() => { load() }, [])

  async function load() {
    const [ords, cls, prods] = await Promise.all([
      window.api.getOrders(year),
      window.api.getClients(),
      window.api.getProducts()
    ])
    setOrders(ords)
    setClients(cls)
    setProducts(prods)
  }

  function getUrgency(shipDate) {
    if (!shipDate) return null
    const today = new Date(); today.setHours(0,0,0,0)
    const ship = new Date(shipDate); ship.setHours(0,0,0,0)
    const diff = (ship - today) / 86400000
    if (diff < 0) return 'overdue'
    if (diff <= 7) return 'week'
    if (diff <= 31) return 'month'
    return 'ok'
  }

  function getRowBg(o) {
    if (o.status === 'Ολοκληρωμένη') return '#fff'
    const u = getUrgency(o.ship_date)
    if (u === 'overdue' || u === 'week') return '#FFF5EC'
    if (u === 'month') return '#FFFBF0'
    return '#fff'
  }

  function getDotColor(o) {
    if (o.status === 'Ολοκληρωμένη') return '#639922'
    if (o.status === 'Ακυρωμένη') return '#aaa'
    const u = getUrgency(o.ship_date)
    if (u === 'overdue' || u === 'week') return '#D85A30'
    if (u === 'month') return '#EF9F27'
    return '#185FA5'
  }

  const statusClass = (s) => {
    if (s === 'Εκκρεμής') return 'badge-orange'
    if (s === 'Ολοκληρωμένη') return 'badge-green'
    return 'badge-gray'
  }

  const filtered = orders.filter(o => {
    const u = getUrgency(o.ship_date)
    if (filter === 'week') return (u === 'week' || u === 'overdue') && o.status === 'Εκκρεμής'
    if (filter === 'month') return u === 'month' && o.status === 'Εκκρεμής'
    if (filter === 'pending') return o.status === 'Εκκρεμής'
    return true
  })

  // Ομαδοποίηση ανά μήνα — παλαιότεροι πρώτα
  const groupByMonth = (ordersList) => {
    const groups = {}
    ordersList.forEach(o => {
      const dateStr = o.ship_date || o.order_date
      const key = dateStr ? dateStr.slice(0, 7) : 'unknown'
      if (!groups[key]) groups[key] = []
      groups[key].push(o)
    })
    // Αύξουσα σειρά — παλαιότεροι μήνες πρώτα
    return Object.keys(groups).sort().map(key => ({
      key,
      label: key === 'unknown' ? 'Χωρίς ημερομηνία'
        : `${MONTHS_GR[parseInt(key.split('-')[1]) - 1]} ${key.split('-')[0]}`,
      orders: groups[key]
    }))
  }

  function addItem() {
    if (!selProd || !selQty) return
    const prod = products.find(p => p.id === parseInt(selProd))
    if (!prod) return
    setOrderItems(prev => [...prev, {
      product_id: prod.id, name: prod.name,
      quantity: parseFloat(selQty), unit: selUnit,
      photo_path: prod.photo_path, producer_name: prod.producer_name
    }])
    setSelProd(''); setSelQty(''); setSelUnit('kg')
  }

  async function createOrder() {
    if (!form.client_id || !form.order_date || !form.ship_date) return
    await window.api.createOrder({
      ...form,
      client_id: parseInt(form.client_id),
      commission_pct: parseFloat(form.commission_pct) || 0,
      items: orderItems.map(i => ({ product_id: i.product_id, quantity: i.quantity, unit: i.unit }))
    })
    setForm({ client_id:'', order_date:'', ship_date:'', status:'Εκκρεμής', notes:'', commission_pct:'', delivery_terms:'Ex Works', invoice_number:'' })
    setOrderItems([])
    setShowForm(false)
    load()
  }

  const weekCount = orders.filter(o => (getUrgency(o.ship_date) === 'week' || getUrgency(o.ship_date) === 'overdue') && o.status === 'Εκκρεμής').length
  const monthCount = orders.filter(o => getUrgency(o.ship_date) === 'month' && o.status === 'Εκκρεμής').length
  const pendingCount = orders.filter(o => o.status === 'Εκκρεμής').length

  const monthGroups = groupByMonth(filtered)

  return (
    <div className="screen">
      <div className="topbar">
        <button className="btn-home" onClick={() => navigate('dashboard')}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          </svg>
          Αρχική
        </button>
        {selectedOrderId && (
          <button className="btn-home" style={{ marginLeft: 4 }}
            onClick={() => setSelectedOrderId(null)}>← Πίσω</button>
        )}
        {!selectedOrderId && (
          <button className="btn-home" style={{ marginLeft: 4 }}
            onClick={() => navigate(-1)}>← Πίσω</button>
        )}
        <span className="topbar-title" style={{ paddingLeft: 8 }}>
          {selectedOrderId ? `Παραγγελία #${selectedOrderId}` : `Παραγγελίες ${year}`}
        </span>
        {!selectedOrderId && (
          <button className="btn-icon" onClick={() => setShowForm(true)}>+</button>
        )}
      </div>

      {/* Filters */}
      {!selectedOrderId && (
        <div style={{ padding: '8px 14px', background: '#fff', borderBottom: '0.5px solid #e0e0e0', display: 'flex', gap: 6 }}>
          {[
            { key: 'week',    label: `Εβδομάδα (${weekCount})`,     cls: 'badge-orange' },
            { key: 'month',   label: `Μήνας (${monthCount})`,       cls: 'badge-yellow' },
            { key: 'pending', label: `Εκκρεμείς (${pendingCount})`, cls: 'badge-blue'   },
            { key: 'all',     label: `Όλες (${orders.length})`,     cls: 'badge-gray'   },
          ].map(f => (
            <span key={f.key}
              className={`badge ${filter === f.key ? f.cls : 'badge-gray'}`}
              style={{ padding: '4px 12px', cursor: 'pointer', fontSize: 12 }}
              onClick={() => setFilter(f.key)}>
              {f.label}
            </span>
          ))}
        </div>
      )}

      {/* New Order Form */}
      {showForm && !selectedOrderId && (
        <div style={{ background: '#fff', borderBottom: '0.5px solid #e0e0e0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 440 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Νέα παραγγελία</div>
          <div className="field-row">
            <div className="field"><label>Πελάτης <span className="required">*</span></label>
              <select value={form.client_id} onChange={e => setForm({...form, client_id: e.target.value})}>
                <option value="">— Επιλογή —</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></div>
            <div className="field"><label>Κατάσταση</label>
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                <option>Εκκρεμής</option><option>Ολοκληρωμένη</option><option>Ακυρωμένη</option>
              </select></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Ημ. παραγγελίας <span className="required">*</span></label>
              <input type="date" value={form.order_date} onChange={e => setForm({...form, order_date: e.target.value})} /></div>
            <div className="field"><label>Ημ. αποστολής <span className="required">*</span></label>
              <input type="date" value={form.ship_date} onChange={e => setForm({...form, ship_date: e.target.value})} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Όροι παράδοσης</label>
              <select value={form.delivery_terms} onChange={e => setForm({...form, delivery_terms: e.target.value})}>
                {DELIVERY_TERMS.map(t => <option key={t}>{t}</option>)}
              </select></div>
            <div className="field"><label>Προμήθεια (%)</label>
              <input type="number" placeholder="0" value={form.commission_pct}
                onChange={e => setForm({...form, commission_pct: e.target.value})} /></div>
          </div>
          <div className="field"><label>Αρ. προτιμολογίου</label>
            <input placeholder="π.χ. ΠΡΟ-2026-001" value={form.invoice_number}
              onChange={e => setForm({...form, invoice_number: e.target.value})} /></div>

          <div style={{ fontSize: 12, fontWeight: 500, color: '#666' }}>Προϊόντα</div>
          {orderItems.map((it, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, padding: '4px 8px', background: '#f8f8f8', borderRadius: 6 }}>
              <EntityImage photoPath={it.photo_path} size={24} color="#EEEDFE" stroke="#534AB7" />
              <span style={{ flex: 1 }}>{it.name}</span>
              <span style={{ color: '#888' }}>{it.quantity} {it.unit}</span>
              <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
                onClick={() => setOrderItems(prev => prev.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 6 }}>
            <select value={selProd} onChange={e => setSelProd(e.target.value)} style={{ flex: 2 }}>
              <option value="">— Προσθήκη προϊόντος —</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input type="number" placeholder="Ποσ." value={selQty}
              onChange={e => setSelQty(e.target.value)} style={{ width: 80 }} />
            <select value={selUnit} onChange={e => setSelUnit(e.target.value)} style={{ width: 65 }}>
              <option>kg</option><option>lt</option><option>τεμ</option>
            </select>
            <button className="btn-secondary" onClick={addItem}>+</button>
          </div>

          <div className="field"><label>Σημειώσεις</label>
            <input placeholder="Οδηγίες αποστολής..." value={form.notes}
              onChange={e => setForm({...form, notes: e.target.value})} /></div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setOrderItems([]) }}>Ακύρωση</button>
            <button className="btn-primary" onClick={createOrder}>Αποθήκευση παραγγελίας</button>
          </div>
        </div>
      )}

      {/* Λίστα ή Καρτέλα */}
      {selectedOrderId ? (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <OrderDetail
            orderId={selectedOrderId}
            clients={clients}
            products={products}
            onBack={() => setSelectedOrderId(null)}
            onUpdate={load}
          />
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', background: '#f5f5f5' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: '#aaa', background: '#fff' }}>
              Δεν υπάρχουν παραγγελίες
            </div>
          ) : monthGroups.map(group => (
            <div key={group.key} style={{ marginBottom: 2 }}>
              {/* Month header */}
              <div style={{
                padding: '7px 14px', fontSize: 11, fontWeight: 600,
                color: '#555', background: '#e8e8e8',
                borderBottom: '0.5px solid #ddd',
                letterSpacing: '0.04em', textTransform: 'uppercase',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between'
              }}>
                <span>{group.label}</span>
                <span style={{ fontWeight: 400, color: '#999' }}>{group.orders.length} παραγγελίες</span>
              </div>

              {/* Orders του μήνα */}
              {group.orders.map(o => (
                <div key={o.id}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', borderBottom: '0.5px solid #f0f0f0', background: getRowBg(o), cursor: 'pointer' }}
                  onClick={() => setSelectedOrderId(o.id)}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: getDotColor(o), flexShrink: 0 }}/>
                  <div style={{ fontSize: 12, fontWeight: 500, minWidth: 40, color: '#1a1a1a' }}>
                    #{o.order_number}
                  </div>
                  <div style={{ flex: 1, fontSize: 12 }}>
                    <div style={{ color: '#1a1a1a' }}>{o.client_name}</div>
                    <div style={{ color: '#888', fontSize: 11 }}>{o.items_summary || '—'}</div>
                  </div>
                  <div style={{ fontSize: 11, color: '#aaa', minWidth: 80, textAlign: 'right' }}>
                    {o.ship_date || '—'}
                  </div>
                  <span className={`badge ${statusClass(o.status)}`}>{o.status}</span>
                  <span style={{ color: '#ccc', fontSize: 14 }}>›</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}