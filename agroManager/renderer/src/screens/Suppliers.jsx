import { useState, useEffect } from 'react'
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

export default function Producers({ navigate }) {
  const [producers, setProducers] = useState([])
  const [selected, setSelected] = useState(null)
  const [editingField, setEditingField] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [products, setProducts] = useState([])
  const [form, setForm] = useState({ name:'', code:'', region:'', city:'', phone:'', email:'', notes:'', photo_path:'' })

  useEffect(() => { load() }, [])

  async function load() {
    const data = await window.api.getSuppliers()
    setProducers(data)
    if (data.length > 0) selectProducer(data[0])
  }

  async function selectProducer(p) {
    setSelected(p)
    setEditingField(null)
    setShowDeleteConfirm(false)
    const allProducts = await window.api.getProducts()
    setProducts(allProducts.filter(pr => pr.producer_id === p.id))
  }

  async function saveField(field, value) {
    const updated = { ...selected, [field]: value }
    await window.api.updateSupplier(selected.id, updated)
    setSelected(updated)
    setProducers(prev => prev.map(p => p.id === selected.id ? { ...p, [field]: value } : p))
    setEditingField(null)
  }

  async function savePhoto(path) {
    const updated = { ...selected, photo_path: path }
    await window.api.updateProducer(selected.id, updated)
    setSelected(updated)
    setProducers(prev => prev.map(p => p.id === selected.id ? { ...p, photo_path: path } : p))
  }

  async function createProducer() {
    if (!form.name.trim()) return
    await window.api.createSupplier(form)
    setForm({ name:'', code:'', region:'', city:'', phone:'', email:'', notes:'', photo_path:'' })
    setShowForm(false)
    load()
  }

  async function deleteProducer() {
    await window.api.deleteSupplier(selected.id)
    setShowDeleteConfirm(false)
    setSelected(null)
    load()
  }

  const fields = [
    { key: 'phone', label: 'Τηλέφωνο' },
    { key: 'email', label: 'Email' },
    { key: 'city', label: 'Πόλη' },
    { key: 'region', label: 'Περιοχή' },
    { key: 'notes', label: 'Σημειώσεις' },
  ]

  const initials = (name) => name ? name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase() : '—'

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
        <span className="topbar-title" style={{ paddingLeft: 8 }}>Προμηθευτής</span>
        <button className="btn-icon" onClick={() => setShowForm(true)}>+</button>
      </div>

      {showForm && (
        <div style={{ background: '#fff', borderBottom: '0.5px solid #e0e0e0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Νέος προμηθευτής</div>
          <div className="field-row">
            <div className="field"><label>Επωνυμία <span className="required">*</span></label>
              <input placeholder="π.χ. Κτήμα Παπαδόπουλου" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div className="field"><label>Κωδικός</label>
              <input placeholder="Αυτόματος αν κενό" value={form.code} onChange={e => setForm({...form, code: e.target.value})} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Περιοχή</label>
              <input placeholder="π.χ. Ημαθία" value={form.region} onChange={e => setForm({...form, region: e.target.value})} /></div>
            <div className="field"><label>Πόλη</label>
              <input placeholder="π.χ. Βέροια" value={form.city} onChange={e => setForm({...form, city: e.target.value})} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Τηλέφωνο</label>
              <input placeholder="π.χ. 6977 000000" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            <div className="field"><label>Email</label>
              <input placeholder="π.χ. info@mail.com" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Ακύρωση</button>
            <button className="btn-primary" onClick={createProducer}>Αποθήκευση</button>
          </div>
        </div>
      )}

      <div className="layout-row">
        <div className="master-list">
          <div className="list-header"><span>Λίστα</span></div>
          {producers.map(p => (
            <div key={p.id} className={`list-item ${selected?.id === p.id ? 'selected' : ''}`}
              onClick={() => selectProducer(p)}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <EntityImage photoPath={p.photo_path} size={28} color="#E1F5EE" stroke="#0F6E56" />
              <div>
                <div className="list-item-name">{p.name}</div>
                <div className="list-item-sub">{p.product_count || 0} προϊόντα · {p.region || '—'}</div>
              </div>
            </div>
          ))}
          {producers.length === 0 && (
            <div style={{ padding: 16, fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν προμηθευτής</div>
          )}
        </div>

        {selected ? (
          <div className="detail-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <EntityImage photoPath={selected.photo_path} size={64} color="#E1F5EE" stroke="#0F6E56" onUpdate={savePhoto} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 500 }}>{selected.name}</div>
                <div style={{ fontSize: 11, color: '#888' }}>{selected.region}{selected.city ? ` · ${selected.city}` : ''}</div>
              </div>
              <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
                onClick={() => setShowDeleteConfirm(true)}>Διαγραφή</button>
            </div>

            {showDeleteConfirm && (
              <div style={{ background: '#FAECE7', border: '0.5px solid #F5C4B3', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ flex: 1, fontSize: 12, color: '#712B13' }}>Διαγραφή του «{selected.name}»; Η ενέργεια δεν αναιρείται.</span>
                <button className="btn-secondary" onClick={() => setShowDeleteConfirm(false)}>Ακύρωση</button>
                <button style={{ padding: '5px 12px', background: '#D85A30', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
                  onClick={deleteProducer}>Διαγραφή</button>
              </div>
            )}

            <div>
              <div className="section-label">Στοιχεία επικοινωνίας</div>
              <div className="inner-card">
                {fields.map(f => (
                  <div key={f.key} className="attr-row">
                    <span className="attr-label">{f.label}</span>
                    {editingField === f.key ? (
                      <InlineEdit value={selected[f.key]} onSave={v => saveField(f.key, v)} onCancel={() => setEditingField(null)} />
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

            <div>
              <div className="section-label">Προϊόντα προμηθευτής</div>
              <div className="inner-card">
                {products.length === 0 ? (
                  <div style={{ padding: '8px 0', fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν προϊόντα</div>
                ) : products.map(pr => (
                  <div key={pr.id} className="row-item">
                    <EntityImage photoPath={pr.photo_path} size={32} color="#EEEDFE" stroke="#534AB7" />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>{pr.name}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>{pr.code} · {pr.price}€/{pr.unit}</div>
                    </div>
                  </div>
                ))}
                <div style={{ padding: '8px 0', fontSize: 12, color: '#185FA5', cursor: 'pointer' }}
                  onClick={() => navigate('products')}>
                  + Προσθήκη προϊόντος
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: '#aaa' }}>
            Επιλέξτε προμηθευτή
          </div>
        )}
      </div>
    </div>
  )
}