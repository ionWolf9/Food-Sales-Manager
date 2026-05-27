import { useState, useEffect, useRef } from 'react'
import { EntityImage } from '../components/EntityImage'

const DAYS = ['Κυριακή','Δευτέρα','Τρίτη','Τετάρτη','Πέμπτη','Παρασκευή','Σάββατο']
const MONTHS = ['Ιανουαρίου','Φεβρουαρίου','Μαρτίου','Απριλίου','Μαΐου','Ιουνίου',
  'Ιουλίου','Αυγούστου','Σεπτεμβρίου','Οκτωβρίου','Νοεμβρίου','Δεκεμβρίου']

function useDateTime() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return now
}

function getShipUrgency(shipDate) {
  if (!shipDate) return null
  const today = new Date(); today.setHours(0,0,0,0)
  const ship = new Date(shipDate); ship.setHours(0,0,0,0)
  const diff = (ship - today) / 86400000
  if (diff < 0) return 'overdue'
  if (diff <= 7) return 'week'
  if (diff <= 31) return 'month'
  return null
}

function useLogo() {
  const [src, setSrc] = useState(null)
  const load = async () => {
    try {
      const path = await window.api.getLogo()
      if (path) {
        const data = await window.api.getPhoto(path)
        setSrc(data)
      }
    } catch {}
  }
  useEffect(() => { load() }, [])
  return { src, reload: load }
}

export default function Dashboard({ navigate }) {
  const now = useDateTime()
  const { src: headerSrc, reload: reloadLogo } = useLogo()
  const fileRef = useRef()
  const [orders, setOrders] = useState([])
  const [offers, setOffers] = useState([])
  const [counts, setCounts] = useState({ producers: 0, clients: 0, products: 0, orders: 0 })
  const [expiringPrices, setExpiringPrices] = useState([])
  useEffect(() => { loadData() }, [])

  async function loadData() {
    try {
      const [sups, clients, products, ords, expPrices] = await Promise.all([
        window.api.getSuppliers(),
        window.api.getClients(),
        window.api.getProducts(),
        window.api.getOrders(new Date().getFullYear()),
        window.api.getExpiringPrices(),
      ])
      setCounts({
        producers: sups.length,
        clients: clients.length,
        products: products.length,
        orders: ords.filter(o => o.status === 'Εκκρεμής').length
      })
      setOrders(ords.filter(o => {
        const u = getShipUrgency(o.ship_date)
        // Μόνο week και month — όχι overdue, όχι ok, όχι null
        return u === 'week' || u === 'month'
      }))
      setExpiringPrices(expPrices.filter(p => {
        if (!p.valid_until) return false
        const today = new Date(); today.setHours(0,0,0,0)
        const d = new Date(p.valid_until); d.setHours(0,0,0,0)
        const diff = (d - today) / 86400000
        // Μόνο μελλοντικές — όχι περασμένες
        return diff >= 0 && diff <= 31
      }))
    } catch (e) {
      console.error(e)
    }
  }

  async function handleHeaderImage(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const buffer = Array.from(new Uint8Array(ev.target.result))
      const filename = `logo_${Date.now()}_${file.name}`
      await window.api.saveLogo({ buffer, filename })
      reloadLogo()
    }
    reader.readAsArrayBuffer(file)
  }

  const dateStr = `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`
  const timeStr = now.toLocaleTimeString('el-GR')

  const shortcuts = [
    { label: 'Προμηθευτές', count: `${counts.producers} καταχ.`, screen: 'suppliers', bg: '#E1F5EE', stroke: '#0F6E56',
      icon: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></> },
    { label: 'Πελάτες', count: `${counts.clients} ενεργοί`, screen: 'clients', bg: '#FAECE7', stroke: '#993C1D',
      icon: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></> },
    { label: 'Προϊόντα', count: `${counts.products} στον κατ.`, screen: 'products', bg: '#EEEDFE', stroke: '#534AB7',
      icon: <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/> },
    { label: 'Παραγγελίες', count: `${counts.orders} εκκρ.`, screen: 'orders', bg: '#FAEEDA', stroke: '#854F0B',
      icon: <><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></> },
    { label: 'Ιστορικό', count: 'προηγ. χρονιές', screen: 'history', bg: '#F1EFE8', stroke: '#5F5E5A',
      icon: <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/> },
  ]

  const weekOrders = orders.filter(o => getShipUrgency(o.ship_date) === 'week' || getShipUrgency(o.ship_date) === 'overdue')
  const monthOrders = orders.filter(o => getShipUrgency(o.ship_date) === 'month')
  const urgentOrders = [...weekOrders, ...monthOrders]

  return (
    <div className="screen">

      {/* ── HEADER με background εικόνα ── */}
      <div style={{ position: 'relative', overflow: 'hidden', height: 165, flexShrink: 0, background: '#1a2a1a' }}>

        {/* Background image */}
        {headerSrc && (
          <img src={headerSrc} alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} />
        )}

        {/* Gradient overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(36, 97, 12, 0.65) 0%, rgba(83, 83, 83, 0.3) 60%, rgba(243, 243, 243, 0.05) 100%)' }} />

        {/* Κείμενο */}
        <div style={{ position: 'relative', zIndex: 1, padding: '16px 22px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{
            fontSize: 30, fontWeight: 700, color: '#fff',
            fontFamily: '"Georgia", "Times New Roman", serif',
            letterSpacing: '0.06em',
            textShadow: '0 2px 10px rgba(54, 157, 10, 0.5)',
            lineHeight: 1.1
          }}>
            KANOURA FOOD SALES MANAGER
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 6 }}>
            <div style={{ fontSize: 17, color: 'rgba(255,255,255,0.88)', textShadow: '0 1px 4px rgba(54, 157, 10, 0.5)' }}>
              {dateStr}
            </div>
            <div style={{ fontSize: 17, fontWeight: 500, color: 'rgba(255, 255, 255, 0.95)', textShadow: '0 1px 4px rgba(54, 157, 10, 0.5)' }}>
              {timeStr}
            </div>
          </div>
        </div>

        {/* Αλλαγή εικόνας — διακριτικό πάνω δεξιά */}
        <label style={{
          position: 'absolute', top: 8, right: 10, zIndex: 2,
          fontSize: 10, color: 'rgba(255,255,255,0.45)', cursor: 'pointer',
          background: 'rgba(0,0,0,0.25)', borderRadius: 4, padding: '2px 7px',
          border: '0.5px solid rgba(255,255,255,0.15)'
        }}>
          Αλλαγή εικόνας
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleHeaderImage} />
        </label>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Shortcuts */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 11 }}>
          {shortcuts.map(s => (
            <div key={s.screen} onClick={() => navigate(s.screen)}
              style={{ background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 12, padding: '16px 12px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ width: 36, height: 36, borderRadius: 8, background: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={s.stroke} strokeWidth="2">
                  {s.icon}
                </svg>
              </div>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a' }}>{s.label}</div>
              <div style={{ fontSize: 11, color: '#888' }}>{s.count}</div>
            </div>
          ))}
        </div>

        {/* Bottom panels */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>

          {/* Παραγγελίες προτεραιότητας */}
          <div style={{ background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#1a1a1a', marginBottom: 10, paddingBottom: 8, borderBottom: '0.5px solid #f0f0f0' }}>
              Παραγγελίες — προτεραιότητα
            </div>
            {urgentOrders.length === 0 ? (
              <div style={{ fontSize: 12, color: '#aaa', padding: '10px 0' }}>Δεν υπάρχουν επείγουσες παραγγελίες</div>
            ) : urgentOrders.map(o => {
              const urgency = getShipUrgency(o.ship_date)
              return (
                <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '0.5px solid #f5f5f5' }} onClick={() => navigate('orders', { orderId: o.id })}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: (urgency === 'week' || urgency === 'overdue') ? '#D85A30' : '#EF9F27', flexShrink: 0 }}/>
                  <div style={{ flex: 1, fontSize: 12 }}>
                    <div style={{ color: '#1a1a1a' }}>{o.client_name} · {o.items_summary || '—'}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>Αποστολή: {o.ship_date}</div>
                  </div>
                  <span className={`badge ${(urgency === 'week' || urgency === 'overdue') ? 'badge-orange' : 'badge-yellow'}`}>
                    {(urgency === 'week' || urgency === 'overdue') ? 'Εβδομάδα' : 'Μήνας'}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Επικείμενες ενημερώσεις τιμών */}
          <div style={{ background: '#fff', border: '0.5px solid #e0e0e0', borderRadius: 12, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingBottom: 8, borderBottom: '0.5px solid #f0f0f0' }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#1a1a1a' }}>Ενημέρωση τιμών</div>
              <span style={{ fontSize: 11, color: '#185FA5', cursor: 'pointer' }} onClick={() => navigate('products')}>Όλα →</span>
            </div>
            {expiringPrices.length === 0 ? (
              <div style={{ fontSize: 12, color: '#aaa', padding: '10px 0' }}>Δεν υπάρχουν επικείμενες ενημερώσεις</div>
            ) : expiringPrices.map(p => {
              const today = new Date(); today.setHours(0,0,0,0)
              const d = new Date(p.valid_until); d.setHours(0,0,0,0)
              const diff = (d - today) / 86400000
              const isWeek = diff <= 7
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '0.5px solid #f5f5f5' }} onClick={() => navigate('products', { productId: p.product_id })}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: isWeek ? '#D85A30' : '#EF9F27', flexShrink: 0 }}/>
                  <EntityImage photoPath={p.photo_path} size={24} color="#EEEDFE" stroke="#534AB7" />
                  <div style={{ flex: 1, fontSize: 12 }}>
                    <div style={{ color: '#1a1a1a' }}>{p.product_name}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>Λήγει: {p.valid_until} · {p.price}€/{p.unit}</div>
                  </div>
                  <span className={`badge ${isWeek ? 'badge-orange' : 'badge-yellow'}`}>
                    {isWeek ? 'Εβδομάδα' : 'Μήνας'}
                  </span>
                </div>
              )
            })}
          </div>

        </div>
      </div>
    </div>
  )
}