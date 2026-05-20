import { useState, useEffect } from 'react'
import { EntityImage } from '../components/EntityImage'
import { OrderFiles } from '../components/OrderFiles'

const DELIVERY_TERMS = ['Ex Works', 'FOB', 'CIF', 'DAP']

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
          <span style={{ flex: 1, fontSize: 12, color: '#712B13' }}>Διαγραφή παραγγελίας #{order.order_number}; Η ενέργεια δεν αναιρείται.</span>
          <button className="btn-secondary" onClick={() => setShowDelete(false)}>Ακύρωση</button>
          <button style={{ padding: '5px 12px', background: '#D85A30', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
            onClick={deleteOrder}>Διαγραφή</button>
        </div>
      )}

      <div>
        <div className="section-label">Στοιχεία παραγγελίας</div>
        <div className="inner-card" style={{ padding: '4px 12px' }}>
          {[
            { label: 'Πελάτης', key: 'client_id', view: order.client_name,
              edit: <select value={form.client_id} onChange={e => setForm({...form, client_id: e.target.value})} style={{ flex: 1 }}>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select> },
            { label: 'Κατάσταση', key: 'status', view: <span className={`badge ${statusClass(order.status)}`}>{order.status}</span>,
              edit: <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} style={{ flex: 1 }}>
                <option>Εκκρεμής</option><option>Ολοκληρωμένη</option><option>Ακυρωμένη</option>
              </select> },
            { label: 'Ημ. παραγγελίας', key: 'order_date', view: order.order_date,
              edit: <input type="date" value={form.order_date} onChange={e => setForm({...form, order_date: e.target.value})} style={{ flex: 1 }} /> },
            { label: 'Ημ. αποστολής', key: 'ship_date', view: order.ship_date || '—',
              edit: <input type="date" value={form.ship_date} onChange={e => setForm({...form, ship_date: e.target.value})} style={{ flex: 1 }} /> },
            { label: 'Όροι παράδοσης', key: 'delivery_terms', view: order.delivery_terms || 'Ex Works',
              edit: <select value={form.delivery_terms} onChange={e => setForm({...form, delivery_terms: e.target.value})} style={{ flex: 1 }}>
                {DELIVERY_TERMS.map(t => <option key={t}>{t}</option>)}
              </select> },
            { label: 'Προμήθεια (%)', key: 'commission_pct', view: `${order.commission_pct || 0}%`,
              edit: <input type="number" value={form.commission_pct} step="0.1" min="0" max="100" onChange={e => setForm({...form, commission_pct: e.target.value})} style={{ flex: 1 }} /> },
            { label: 'Αρ. προτιμολογίου', key: 'invoice_number', view: order.invoice_number || '—',
              edit: <input value={form.invoice_number} placeholder="π.χ. ΠΡΟ-2026-001" onChange={e => setForm({...form, invoice_number: e.target.value})} style={{ flex: 1 }} /> },
            { label: 'Σημειώσεις', key: 'notes', view: order.notes || '—',
              edit: <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} style={{ flex: 1, minHeight: 50 }} /> },
          ].map(f => (
            <div key={f.key} className="attr-row">
              <span className="attr-label">{f.label}</span>
              {editing ? f.edit : (typeof f.view === 'string' ? <span className="attr-value">{f.view}</span> : f.view)}
            </div>
          ))}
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
                  <div style={{ fontSize: 11, color: '#888' }}>{it.quantity} {it.unit}{it.producer_name ? ` · ${it.producer_name}` : ''}</div>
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
              <input type="number" placeholder="Ποσ." value={selQty} onChange={e => setSelQty(e.target.value)} style={{ width: 70 }} />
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

export default function History({ navigate }) {
  const [years, setYears] = useState([])
  const [selectedYear, setSelectedYear] = useState(null)
  const [orders, setOrders] = useState([])
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [clients, setClients] = useState([])
  const [products, setProducts] = useState([])

  useEffect(() => { load() }, [])

  async function load() {
    const [data, cls, prods] = await Promise.all([
      window.api.getOrderYears(),
      window.api.getClients(),
      window.api.getProducts()
    ])
    const currentYear = new Date().getFullYear()
    setYears(data.filter(y => y.year < currentYear))
    setClients(cls)
    setProducts(prods)
  }

  async function loadYear(year) {
    setSelectedYear(year)
    setSelectedOrderId(null)
    const data = await window.api.getOrders(year)
    setOrders(data)
  }

  async function reloadYear() {
    if (selectedYear) {
      const data = await window.api.getOrders(selectedYear)
      setOrders(data)
    }
  }

  const statusClass = (s) => s === 'Ολοκληρωμένη' ? 'badge-green' : s === 'Εκκρεμής' ? 'badge-orange' : 'badge-gray'

  function getDotColor(o) {
    if (o.status === 'Ολοκληρωμένη') return '#639922'
    if (o.status === 'Ακυρωμένη') return '#aaa'
    return '#185FA5'
  }

  return (
    <div className="screen">
      <div className="topbar">
        <button className="btn-home" onClick={() => navigate('dashboard')}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          </svg>
          Αρχική
        </button>
        {(selectedYear || selectedOrderId) && (
          <button className="btn-home" style={{ marginLeft: 4 }} onClick={() => {
            if (selectedOrderId) { setSelectedOrderId(null) }
            else { setSelectedYear(null); setOrders([]) }
          }}>← Πίσω</button>
        )}
        {!selectedYear && (
          <button className="btn-home" style={{ marginLeft: 4 }} onClick={() => navigate(-1)}>← Πίσω</button>
        )}
        <span className="topbar-title" style={{ paddingLeft: 8 }}>
          {selectedOrderId ? `Παραγγελία #${selectedOrderId}` : selectedYear ? `Παραγγελίες ${selectedYear}` : 'Ιστορικό χρονιών'}
        </span>
      </div>

      {!selectedYear && (
        <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 8, background: '#f5f5f5', overflowY: 'auto' }}>
          {years.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, fontSize: 13, color: '#aaa' }}>
              Δεν υπάρχει ιστορικό προηγούμενων χρονιών
            </div>
          ) : years.map(y => (
            <div key={y.year} onClick={() => loadYear(y.year)}
              style={{ background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 10, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#854F0B" strokeWidth="1.5">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500 }}>Παραγγελίες {y.year}</div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>Ιαν – Δεκ {y.year}</div>
              </div>
              <span style={{ color: '#ccc', fontSize: 16 }}>›</span>
            </div>
          ))}
        </div>
      )}

      {selectedYear && !selectedOrderId && (
        <div style={{ flex: 1, overflowY: 'auto', background: '#f5f5f5' }}>
          {orders.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: '#aaa', background: '#fff' }}>
              Δεν υπάρχουν παραγγελίες για το {selectedYear}
            </div>
          ) : (() => {
            const MONTHS_GR = ['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος',
              'Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος']

            const groups = {}
            orders.forEach(o => {
              const dateStr = o.ship_date || o.order_date
              const key = dateStr ? dateStr.slice(0, 7) : 'unknown'
              if (!groups[key]) groups[key] = []
              groups[key].push(o)
            })

            const sortedKeys = Object.keys(groups).sort()

            return sortedKeys.map(key => {
              const [yr, mo] = key.split('-')
              const monthLabel = key === 'unknown' ? 'Χωρίς ημερομηνία'
                : `${MONTHS_GR[parseInt(mo) - 1]} ${yr}`
              const monthOrders = groups[key]

              return (
                <div key={key} style={{ marginBottom: 2 }}>
                  <div style={{
                    padding: '7px 14px', fontSize: 11, fontWeight: 600,
                    color: '#666', background: '#eee',
                    borderBottom: '0.5px solid #e0e0e0',
                    letterSpacing: '0.04em', textTransform: 'uppercase',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                  }}>
                    <span>{monthLabel}</span>
                    <span style={{ fontWeight: 400, color: '#999' }}>{monthOrders.length} παραγγελίες</span>
                  </div>
                  {monthOrders.map(o => (
                    <div key={o.id}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', borderBottom: '0.5px solid #f0f0f0', background: '#fff', cursor: 'pointer' }}
                      onClick={() => setSelectedOrderId(o.id)}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: getDotColor(o), flexShrink: 0 }}/>
                      <div style={{ fontSize: 12, fontWeight: 500, minWidth: 40 }}>#{o.order_number}</div>
                      <div style={{ flex: 1, fontSize: 12 }}>
                        <div style={{ color: '#1a1a1a' }}>{o.client_name}</div>
                        <div style={{ color: '#888', fontSize: 11 }}>{o.items_summary || '—'}</div>
                      </div>
                      <div style={{ fontSize: 11, color: '#aaa' }}>{o.ship_date || '—'}</div>
                      <span className={`badge ${statusClass(o.status)}`}>{o.status}</span>
                      <span style={{ color: '#ccc', fontSize: 14 }}>›</span>
                    </div>
                  ))}
                </div>
              )
            })
          })()}
        </div>
      )}  

      {selectedOrderId && (
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <OrderDetail
            orderId={selectedOrderId}
            clients={clients}
            products={products}
            onBack={() => setSelectedOrderId(null)}
            onUpdate={reloadYear}
          />
        </div>

        
      )}
      
    </div>

    
  )
}