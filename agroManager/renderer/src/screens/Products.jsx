import { useState, useEffect, useRef } from 'react'
import { EntityImage } from '../components/EntityImage'

function InlineEdit({ value, onSave, onCancel }) {
  const [val, setVal] = useState(value || '')
  return (
    <div style={{ display: 'flex', gap: 4, flex: 1 }}>
      <input value={val} onChange={e => setVal(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') onSave(val); if (e.key === 'Escape') onCancel() }}
        autoFocus style={{ flex: 1 }} />
      <button className="btn-save-inline" onClick={() => onSave(val)}>Αποθήκευση</button>
      <button className="btn-edit" onClick={onCancel}>Ακύρωση</button>
    </div>
  )
}

function PriceChart({ history }) {
  if (!history || history.length < 2) return (
    <div style={{ padding: '16px 0', fontSize: 12, color: '#aaa', textAlign: 'center' }}>
      Χρειάζονται τουλάχιστον 2 καταχωρήσεις για γράφημα
    </div>
  )

  const prices = history.map(h => h.price)
  const dates = history.map(h => h.valid_from)
  const minP = Math.min(...prices) * 0.95
  const maxP = Math.max(...prices) * 1.05
  const range = maxP - minP || 1

  const W = 340, H = 100, PAD = 8
  const xStep = (W - PAD * 2) / (history.length - 1)

  const points = history.map((h, i) => ({
    x: PAD + i * xStep,
    y: H - PAD - ((h.price - minP) / range) * (H - PAD * 2)
  }))

  const polyline = points.map(p => `${p.x},${p.y}`).join(' ')
  const area = `${points[0].x},${H} ${polyline} ${points[points.length-1].x},${H}`

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg width={W} height={H} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#185FA5" stopOpacity="0.25"/>
            <stop offset="100%" stopColor="#185FA5" stopOpacity="0.02"/>
          </linearGradient>
        </defs>
        {/* Grid lines */}
        {[0, 0.5, 1].map((t, i) => (
          <line key={i} x1={PAD} y1={PAD + t * (H - PAD * 2)} x2={W - PAD} y2={PAD + t * (H - PAD * 2)}
            stroke="#f0f0f0" strokeWidth="1"/>
        ))}
        {/* Area */}
        <polygon points={area} fill="url(#priceGrad)" />
        {/* Line */}
        <polyline points={polyline} fill="none" stroke="#185FA5" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/>
        {/* Points + Labels */}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3" fill="#185FA5" />
            <text x={p.x} y={p.y - 7} textAnchor="middle" fontSize="9" fill="#666">
              {history[i].price}€
            </text>
            <text x={p.x} y={H - 1} textAnchor="middle" fontSize="8" fill="#aaa">
              {dates[i].slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export default function Products({ navigate, initialParams = {} }) {
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [selected, setSelected] = useState(null)
  const [editingField, setEditingField] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [clientOrders, setClientOrders] = useState([])
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [priceHistory, setPriceHistory] = useState([])
  const [showPriceForm, setShowPriceForm] = useState(false)
  const [priceForm, setPriceForm] = useState({ price: '', valid_from: '', valid_until: '', notes: '' })
  const fileInputRef = useRef()
  const [form, setForm] = useState({
    name:'', code:'', producer_id:'', category:'', description:'',
    price:'', unit:'kg', package_weight:'', photo_path:''
  })

  useEffect(() => {
    load(initialParams.productId || null)
  }, [])

  async function load(targetId = null) {
    const [prods, sups] = await Promise.all([
      window.api.getProducts(),
      window.api.getSuppliers()
    ])
    setProducts(prods)
    setSuppliers(sups)
    if (prods.length > 0) {
      // Αν έχουμε συγκεκριμένο ID, επέλεξέ το — αλλιώς το πρώτο
      const target = targetId ? prods.find(p => p.id === targetId) : prods[0]
      if (target) selectProduct(target)
    }
  }

  async function selectProduct(p) {
    setSelected(p)
    setEditingField(null)
    setShowDeleteConfirm(false)
    setShowPriceForm(false)
    const year = new Date().getFullYear()
    const [allOrders, ph] = await Promise.all([
      window.api.getOrders(year),
      window.api.getPriceHistory(p.id)
    ])
    setClientOrders(allOrders.filter(o => o.items_summary && o.items_summary.includes(p.name)))
    setPriceHistory(ph)
  }

  async function saveField(field, value) {
    const updated = { ...selected, [field]: field === 'price' ? parseFloat(value) || 0 : value }
    await window.api.updateProduct(selected.id, updated)
    setSelected(updated)
    setProducts(prev => prev.map(p => p.id === selected.id ? { ...p, [field]: updated[field] } : p))
    setEditingField(null)
  }

  async function savePhoto(path) {
    const updated = { ...selected, photo_path: path }
    await window.api.updateProduct(selected.id, updated)
    setSelected(updated)
    setProducts(prev => prev.map(p => p.id === selected.id ? { ...p, photo_path: path } : p))
  }

  async function createProduct() {
    if (!form.name.trim()) return
    await window.api.createProduct({
      ...form,
      price: parseFloat(form.price) || 0,
      producer_id: parseInt(form.producer_id) || null,
    })
    setForm({ name:'', code:'', producer_id:'', category:'', description:'', price:'', unit:'kg', package_weight:'', photo_path:'' })
    setShowForm(false)
    load()
  }

  async function deleteProduct() {
    await window.api.deleteProduct(selected.id)
    setShowDeleteConfirm(false)
    setSelected(null)
    load()
  }

  async function addPrice() {
    if (!priceForm.price || !priceForm.valid_from) return
    await window.api.addProductPrice({
      product_id: selected.id,
      price: parseFloat(priceForm.price),
      valid_from: priceForm.valid_from,
      valid_until: priceForm.valid_until || null,
      notes: priceForm.notes || null
    })
    setPriceForm({ price: '', valid_from: '', valid_until: '', notes: '' })
    setShowPriceForm(false)
    const ph = await window.api.getPriceHistory(selected.id)
    setPriceHistory(ph)
    // Ενημέρωση τρέχουσας τιμής στο προϊόν
    if (priceForm.price) {
      const updated = { ...selected, price: parseFloat(priceForm.price) }
      await window.api.updateProduct(selected.id, updated)
      setSelected(updated)
      setProducts(prev => prev.map(p => p.id === selected.id ? { ...p, price: updated.price } : p))
    }
  }

  async function deletePrice(id) {
    await window.api.deleteProductPrice(id)
    const ph = await window.api.getPriceHistory(selected.id)
    setPriceHistory(ph)
  }

  const fields = [
    { key: 'unit', label: 'Μονάδα' },
    { key: 'package_weight', label: 'Βάρος συσκ.' },
    { key: 'category', label: 'Κατηγορία' },
    { key: 'description', label: 'Περιγραφή' },
  ]

  const statusClass = (s) => s === 'Εκκρεμής' ? 'badge-orange' : 'badge-green'

  function getPriceUrgency(validUntil) {
    if (!validUntil) return null
    const today = new Date(); today.setHours(0,0,0,0)
    const d = new Date(validUntil); d.setHours(0,0,0,0)
    const diff = (d - today) / 86400000
    if (diff < 0) return 'overdue'
    if (diff <= 7) return 'week'
    if (diff <= 31) return 'month'
    return null
  }

  const currentPrice = priceHistory.length > 0 ? priceHistory[priceHistory.length - 1] : null

  return (
    <div className="screen">
      <div className="topbar">
        <button className="btn-home" onClick={() => navigate('dashboard')}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          </svg>
          Αρχική
        </button>
        <button className="btn-home" style={{ marginLeft: 4 }} onClick={() => navigate(-1)}>← Πίσω</button>
        <span className="topbar-title" style={{ paddingLeft: 8 }}>Προϊόντα</span>
        <button className="btn-icon" onClick={() => setShowForm(true)}>+</button>
      </div>

      {showForm && (
        <div style={{ background: '#fff', borderBottom: '0.5px solid #e0e0e0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 380 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Νέο προϊόν</div>
          <div className="field-row">
            <div className="field"><label>Όνομα <span className="required">*</span></label>
              <input placeholder="π.χ. Κεράσια Βέροιας" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div className="field"><label>Κωδικός</label>
              <input placeholder="π.χ. PRD-001" value={form.code} onChange={e => setForm({...form, code: e.target.value})} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Προμηθευτής</label>
              <select value={form.producer_id} onChange={e => setForm({...form, producer_id: e.target.value})}>
                <option value="">— Επιλογή —</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></div>
            <div className="field"><label>Κατηγορία</label>
              <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                <option value="">— Επιλογή —</option>
                <option>Φρούτα</option><option>Λαχανικά</option>
                <option>Ελαιόλαδο</option><option>Μέλι</option><option>Τυροκομικά</option>
              </select></div>
          </div>
          <div className="field-row3">
            <div className="field"><label>Τιμή (€)</label>
              <input type="number" placeholder="0.00" step="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})} /></div>
            <div className="field"><label>Μονάδα</label>
              <select value={form.unit} onChange={e => setForm({...form, unit: e.target.value})}>
                <option>kg</option><option>λίτρο</option><option>τεμάχιο</option><option>κιβώτιο</option>
              </select></div>
            <div className="field"><label>Βάρος συσκ.</label>
              <input placeholder="π.χ. 5 kg" value={form.package_weight} onChange={e => setForm({...form, package_weight: e.target.value})} /></div>
          </div>
          <div className="field"><label>Περιγραφή</label>
            <input placeholder="Σύντομη περιγραφή..." value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Ακύρωση</button>
            <button className="btn-primary" onClick={createProduct}>Αποθήκευση</button>
          </div>
        </div>
      )}

      <div className="layout-row">
        {/* Master List */}
        <div className="master-list">
          <div className="list-header"><span>Κατάλογος</span></div>
          {products.map(p => (
            <div key={p.id} className={`list-item ${selected?.id === p.id ? 'selected' : ''}`}
              onClick={() => selectProduct(p)}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <EntityImage photoPath={p.photo_path} size={28} color="#EEEDFE" stroke="#534AB7" />
              <div>
                <div className="list-item-name">{p.name}</div>
                <div className="list-item-sub">{p.producer_name || '—'}</div>
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <div style={{ padding: 16, fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν προϊόντα</div>
          )}
        </div>

        {/* Detail */}
        {selected ? (
          <div className="detail-panel">
            {/* Header */}
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <EntityImage photoPath={selected.photo_path} size={72} color="#EEEDFE" stroke="#534AB7" onUpdate={savePhoto} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 500 }}>{selected.name}</div>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
                  {selected.code ? `ΚΩΔ: ${selected.code}` : 'Χωρίς κωδικό'} · {selected.category || '—'}
                </div>
                <div style={{ marginTop: 6, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">{selected.price}€/{selected.unit}</span>
                  {selected.package_weight && <span className="badge badge-gray">{selected.package_weight}</span>}
                  {currentPrice?.valid_until && (
                    <span className={`badge ${getPriceUrgency(currentPrice.valid_until) === 'week' ? 'badge-orange' : getPriceUrgency(currentPrice.valid_until) === 'month' ? 'badge-yellow' : 'badge-gray'}`}>
                      Λήγει {currentPrice.valid_until}
                    </span>
                  )}
                </div>
              </div>
              <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
                onClick={() => setShowDeleteConfirm(true)}>Διαγραφή</button>
            </div>

            {showDeleteConfirm && (
              <div style={{ background: '#FAECE7', border: '0.5px solid #F5C4B3', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ flex: 1, fontSize: 12, color: '#712B13' }}>Διαγραφή του «{selected.name}»;</span>
                <button className="btn-secondary" onClick={() => setShowDeleteConfirm(false)}>Ακύρωση</button>
                <button style={{ padding: '5px 12px', background: '#D85A30', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }} onClick={deleteProduct}>Διαγραφή</button>
              </div>
            )}

            {/* Χαρακτηριστικά */}
            <div>
              <div className="section-label">Χαρακτηριστικά</div>
              <div className="inner-card">
                {fields.map(f => (
                  <div key={f.key} className="attr-row">
                    <span className="attr-label">{f.label}</span>
                    {editingField === f.key ? (
                      <InlineEdit value={String(selected[f.key] || '')} onSave={v => saveField(f.key, v)} onCancel={() => setEditingField(null)} />
                    ) : (
                      <>
                        <span className="attr-value">{selected[f.key] || '—'}</span>
                        <button className="btn-edit" onClick={() => setEditingField(f.key)}>Αλλαγή</button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Προμηθευτής */}
            <div>
              <div className="section-label">Προμηθευτής</div>
              <div className="inner-card" style={{ padding: '8px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
                  onClick={() => navigate('suppliers')}>
                  <div className="avatar" style={{ width: 30, height: 30, fontSize: 11, background: '#E1F5EE', color: '#085041' }}>
                    {selected.producer_name ? selected.producer_name.slice(0,2).toUpperCase() : '—'}
                  </div>
                  <div style={{ flex: 1, fontSize: 12, fontWeight: 500 }}>{selected.producer_name || '—'}</div>
                  <span style={{ color: '#ccc' }}>›</span>
                </div>
              </div>
            </div>

            {/* Ιστορικό τιμών */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div className="section-label" style={{ marginBottom: 0 }}>Ιστορικό τιμών</div>
                <button className="btn-edit" onClick={() => setShowPriceForm(v => !v)}>
                  {showPriceForm ? 'Ακύρωση' : '+ Νέα τιμή'}
                </button>
              </div>

              {showPriceForm && (
                <div style={{ background: '#f8f8f8', border: '0.5px solid #e0e0e0', borderRadius: 8, padding: 12, marginBottom: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="field-row">
                    <div className="field"><label>Τιμή (€) <span className="required">*</span></label>
                      <input type="number" step="0.01" placeholder="0.00" value={priceForm.price}
                        onChange={e => setPriceForm({...priceForm, price: e.target.value})} /></div>
                    <div className="field"><label>Ισχύει από <span className="required">*</span></label>
                      <input type="date" value={priceForm.valid_from}
                        onChange={e => setPriceForm({...priceForm, valid_from: e.target.value})} /></div>
                  </div>
                  <div className="field-row">
                    <div className="field"><label>Ισχύει έως</label>
                      <input type="date" value={priceForm.valid_until}
                        onChange={e => setPriceForm({...priceForm, valid_until: e.target.value})} /></div>
                    <div className="field"><label>Σημείωση</label>
                      <input placeholder="π.χ. Νέα εποχή" value={priceForm.notes}
                        onChange={e => setPriceForm({...priceForm, notes: e.target.value})} /></div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button className="btn-primary" onClick={addPrice}>Αποθήκευση τιμής</button>
                  </div>
                </div>
              )}

              {/* Γράφημα */}
              {priceHistory.length >= 2 && (
                <div style={{ background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 8, padding: '10px 12px', marginBottom: 8 }}>
                  <PriceChart history={priceHistory} unit={selected.unit} />
                </div>
              )}

              {/* Λίστα τιμών */}
              <div className="inner-card">
                {priceHistory.length === 0 ? (
                  <div style={{ padding: '8px 0', fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν καταχωρημένες τιμές</div>
                ) : [...priceHistory].reverse().map(ph => {
                  const urgency = getPriceUrgency(ph.valid_until)
                  return (
                    <div key={ph.id} className="attr-row">
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 500, color: '#1a1a1a' }}>
                          {ph.price}€/{selected.unit}
                          {ph.notes && <span style={{ fontWeight: 400, color: '#888', marginLeft: 6 }}>· {ph.notes}</span>}
                        </div>
                        <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>
                          {ph.valid_from}{ph.valid_until ? ` → ${ph.valid_until}` : ' → ∞'}
                        </div>
                      </div>
                      {urgency && (
                        <span className={`badge ${urgency === 'week' || urgency === 'overdue' ? 'badge-orange' : 'badge-yellow'}`}>
                          {urgency === 'overdue' ? 'Έληξε' : urgency === 'week' ? 'Εβδομάδα' : 'Μήνας'}
                        </span>
                      )}
                      <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
                        onClick={() => deletePrice(ph.id)}>×</button>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Πελάτες με παραγγελία */}
            <div>
              <div className="section-label">Πελάτες με παραγγελία</div>
              <div className="inner-card">
                {clientOrders.length === 0 ? (
                  <div style={{ padding: '8px 0', fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν παραγγελίες</div>
                ) : clientOrders.map(o => (
                  <div key={o.id} className="row-item">
                    <div className="thumb" style={{ background: '#FAECE7' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#993C1D" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{o.client_name}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>#{o.order_number} · Αποστ. {o.ship_date || '—'}</div>
                    </div>
                    <span className={`badge ${statusClass(o.status)}`}>{o.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: '#aaa' }}>
            Επιλέξτε προϊόν
          </div>
        )}
      </div>
    </div>
  )
}