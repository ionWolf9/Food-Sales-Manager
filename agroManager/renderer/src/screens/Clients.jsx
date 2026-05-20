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

export default function Clients({ navigate }) {
  const [clients, setClients] = useState([])
  const [selected, setSelected] = useState(null)
  const [editingField, setEditingField] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [orders, setOrders] = useState([])
  const [form, setForm] = useState({ name:'', type:'Εταιρία', city:'', region:'', phone:'', contact_person:'', email:'', notes:'', photo_path:'' })

  useEffect(() => { load() }, [])

  async function load() {
    const data = await window.api.getClients()
    setClients(data)
    if (data.length > 0) selectClient(data[0])
  }

  async function selectClient(c) {
    setSelected(c)
    setEditingField(null)
    setShowDeleteConfirm(false)
    const allOrders = await window.api.getOrders(new Date().getFullYear())
    setOrders(allOrders.filter(o => o.client_id === c.id))
  }

  async function saveField(field, value) {
    const updated = { ...selected, [field]: value }
    await window.api.updateClient(selected.id, updated)
    setSelected(updated)
    setClients(prev => prev.map(c => c.id === selected.id ? { ...c, [field]: value } : c))
    setEditingField(null)
  }

  async function savePhoto(path) {
    const updated = { ...selected, photo_path: path }
    await window.api.updateClient(selected.id, updated)
    setSelected(updated)
    setClients(prev => prev.map(c => c.id === selected.id ? { ...c, photo_path: path } : c))
  }

  async function createClient() {
    if (!form.name.trim()) return
    await window.api.createClient(form)
    setForm({ name:'', type:'Εταιρία', city:'', region:'', phone:'', contact_person:'', email:'', notes:'', photo_path:'' })
    setShowForm(false)
    load()
  }

  async function deleteClient() {
    await window.api.deleteClient(selected.id)
    setShowDeleteConfirm(false)
    setSelected(null)
    load()
  }

  const fields = [
    { key: 'phone', label: 'Τηλέφωνο' },
    { key: 'email', label: 'Email' },
    { key: 'contact_person', label: 'Υπεύθυνος' },
    { key: 'city', label: 'Πόλη' },
    { key: 'type', label: 'Τύπος' },
    { key: 'notes', label: 'Σημειώσεις' },
  ]

  const statusClass = (s) => s === 'Εκκρεμής' ? 'badge-orange' : s === 'Ολοκληρωμένη' ? 'badge-green' : 'badge-gray'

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
        <span className="topbar-title" style={{ paddingLeft: 8 }}>Πελάτες</span>
        <button className="btn-icon" onClick={() => setShowForm(true)}>+</button>
      </div>

      {showForm && (
        <div style={{ background: '#fff', borderBottom: '0.5px solid #e0e0e0', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 500 }}>Νέος πελάτης</div>
          <div className="field-row">
            <div className="field"><label>Επωνυμία <span className="required">*</span></label>
              <input placeholder="π.χ. Αφοί Νικολάου" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div className="field"><label>Τύπος</label>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option>Εταιρία</option><option>Ιδιώτης</option>
                <option>Σούπερ μάρκετ</option><option>Εστιατόριο / Καφέ</option>
              </select></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Πόλη</label>
              <input placeholder="π.χ. Βέροια" value={form.city} onChange={e => setForm({...form, city: e.target.value})} /></div>
            <div className="field"><label>Υπεύθυνος</label>
              <input placeholder="π.χ. Νίκος Νικολάου" value={form.contact_person} onChange={e => setForm({...form, contact_person: e.target.value})} /></div>
          </div>
          <div className="field-row">
            <div className="field"><label>Τηλέφωνο</label>
              <input placeholder="π.χ. 2331 00000" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} /></div>
            <div className="field"><label>Email</label>
              <input placeholder="π.χ. info@mail.com" value={form.email} onChange={e => setForm({...form, email: e.target.value})} /></div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Ακύρωση</button>
            <button className="btn-primary" onClick={createClient}>Αποθήκευση</button>
          </div>
        </div>
      )}

      <div className="layout-row">
        <div className="master-list">
          <div className="list-header"><span>Λίστα</span></div>
          {clients.map(c => (
            <div key={c.id} className={`list-item ${selected?.id === c.id ? 'selected' : ''}`}
              onClick={() => selectClient(c)}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <EntityImage photoPath={c.photo_path} size={28} color="#FAECE7" stroke="#993C1D" />
              <div>
                <div className="list-item-name">{c.name}</div>
                <div className="list-item-sub">{c.order_count || 0} παραγγελίες</div>
              </div>
            </div>
          ))}
          {clients.length === 0 && (
            <div style={{ padding: 16, fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν πελάτες</div>
          )}
        </div>

        {selected ? (
          <div className="detail-panel">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <EntityImage photoPath={selected.photo_path} size={64} color="#FAECE7" stroke="#993C1D" onUpdate={savePhoto} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 500 }}>{selected.name}</div>
                <div style={{ fontSize: 11, color: '#888' }}>{selected.city || '—'}</div>
              </div>
              <button className="btn-edit" style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7' }}
                onClick={() => setShowDeleteConfirm(true)}>Διαγραφή</button>
            </div>

            {showDeleteConfirm && (
              <div style={{ background: '#FAECE7', border: '0.5px solid #F5C4B3', borderRadius: 8, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ flex: 1, fontSize: 12, color: '#712B13' }}>Διαγραφή του «{selected.name}»; Η ενέργεια δεν αναιρείται.</span>
                <button className="btn-secondary" onClick={() => setShowDeleteConfirm(false)}>Ακύρωση</button>
                <button style={{ padding: '5px 12px', background: '#D85A30', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
                  onClick={deleteClient}>Διαγραφή</button>
              </div>
            )}

            <div>
              <div className="section-label">Στοιχεία</div>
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
              <div className="section-label">Παραγγελίες</div>
              <div className="inner-card">
                {orders.length === 0 ? (
                  <div style={{ padding: '8px 0', fontSize: 12, color: '#aaa' }}>Δεν υπάρχουν παραγγελίες</div>
                ) : orders.map(o => (
                  <div key={o.id} className="row-item">
                    <div className="thumb" style={{ background: '#FAEEDA' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#854F0B" strokeWidth="2">
                        <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                      </svg>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>#{o.order_number} · {o.items_summary || '—'}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>Αποστολή: {o.ship_date || '—'}</div>
                    </div>
                    <span className={`badge ${statusClass(o.status)}`}>{o.status}</span>
                  </div>
                ))}
                <div style={{ padding: '8px 0', fontSize: 12, color: '#185FA5', cursor: 'pointer' }}
                  onClick={() => navigate('orders')}>
                  + Νέα παραγγελία
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, color: '#aaa' }}>
            Επιλέξτε πελάτη
          </div>
        )}
      </div>
    </div>
  )
}