import { useState, useEffect } from 'react'
import { EntityImage } from '../components/EntityImage'

export default function Offers({ navigate }) {
  const [offers, setOffers] = useState([])
  const [products, setProducts] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ product_id:'', discount_pct:'', offer_price:'', valid_until:'' })

  useEffect(() => { load() }, [])

  async function load() {
    const [offs, prods] = await Promise.all([window.api.getOffers(), window.api.getProducts()])
    setOffers(offs)
    setProducts(prods)
  }

  async function createOffer() {
    if (!form.product_id) return
    const prod = products.find(p => p.id === parseInt(form.product_id))
    const discount = parseFloat(form.discount_pct) || 0
    const offerPrice = form.offer_price
      ? parseFloat(form.offer_price)
      : prod ? prod.price * (1 - discount / 100) : 0
    await window.api.createOffer({
      ...form,
      product_id: parseInt(form.product_id),
      discount_pct: discount,
      offer_price: offerPrice
    })
    setForm({ product_id:'', discount_pct:'', offer_price:'', valid_until:'' })
    setShowForm(false)
    load()
  }

  async function deleteOffer(id) {
    await window.api.deleteOffer(id)
    load()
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
        <button className="btn-home" style={{ marginLeft: 4 }} onClick={() => navigate(-1)}>← Πίσω</button>
        <span className="topbar-title" style={{ paddingLeft: 8 }}>Προσφορές</span>
        <button className="btn-icon" onClick={() => setShowForm(true)}>+</button>
      </div>

      {showForm && (
        <div style={{ background: '#fff', borderBottom: '0.5px solid #e0e0e0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Νέα προσφορά</div>
          <div className="field-row">
            <div className="field"><label>Προϊόν <span className="required">*</span></label>
              <select value={form.product_id} onChange={e => setForm({...form, product_id: e.target.value})}>
                <option value="">— Επιλογή —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.price}€/{p.unit})</option>)}
              </select></div>
            <div className="field"><label>Έκπτωση (%)</label>
              <input type="number" placeholder="π.χ. 15" value={form.discount_pct}
                onChange={e => setForm({...form, discount_pct: e.target.value})} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Τιμή προσφοράς (€) — προαιρετικό</label>
              <input type="number" placeholder="Υπολογίζεται αυτόματα" value={form.offer_price}
                onChange={e => setForm({...form, offer_price: e.target.value})} /></div>
            <div className="field"><label>Ισχύει έως</label>
              <input type="date" value={form.valid_until}
                onChange={e => setForm({...form, valid_until: e.target.value})} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Ακύρωση</button>
            <button className="btn-primary" onClick={createOffer}>Αποθήκευση</button>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8, background: '#f5f5f5' }}>
        {offers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, fontSize: 13, color: '#aaa' }}>
            Δεν υπάρχουν ενεργές προσφορές
          </div>
        ) : offers.map(o => (
          <div key={o.id} style={{ background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 10, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <EntityImage photoPath={o.photo_path} size={44} color="#EEEDFE" stroke="#534AB7" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a' }}>{o.product_name}</div>
              <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>
                Κανονική: {o.original_price}€ → Προσφορά: {o.offer_price?.toFixed(2)}€/{o.unit}
                {o.valid_until ? ` · έως ${o.valid_until}` : ''}
              </div>
            </div>
            <span className="badge badge-blue" style={{ fontSize: 12, padding: '3px 10px' }}>-{o.discount_pct}%</span>
            <button className="btn-edit"
              style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
              onClick={() => deleteOffer(o.id)}>Διαγραφή</button>
          </div>
        ))}
      </div>
    </div>
  )
}