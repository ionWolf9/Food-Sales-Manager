import { useState, useEffect, useRef } from 'react'

export function LoginLogo({ size = 120 }) {
  const [src, setSrc] = useState(null)
  const fileRef = useRef()

  useEffect(() => { load() }, [])

  async function load() {
    try {
      const path = await window.api.getLoginLogo()  // ← άλλαξε εδώ
      if (path) {
        const data = await window.api.getPhoto(path)
        setSrc(data)
      }
    } catch {}
  }
  
  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const buffer = Array.from(new Uint8Array(ev.target.result))
      const filename = `loginlogo_${Date.now()}_${file.name}`
      await window.api.saveLoginLogo({ buffer, filename })  // ← άλλαξε εδώ
      load()
    }
    reader.readAsArrayBuffer(file)
  }

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {src ? (
        <img src={src} alt="Logo"
          style={{ width: size, height: size, objectFit: 'contain', borderRadius: 12 }} />
      ) : (
        <div onClick={() => fileRef.current?.click()}
          style={{
            width: size, height: size, borderRadius: 12,
            border: '1.5px dashed rgba(255,255,255,0.3)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', gap: 8
          }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textAlign: 'center' }}>
            Κλικ για<br/>ανέβασμα
          </div>
        </div>
      )}
      {/* Κουμπί αλλαγής όταν υπάρχει εικόνα */}
      {src && (
        <div onClick={() => fileRef.current?.click()}
          style={{
            position: 'absolute', bottom: -6, right: -6,
            width: 24, height: 24, borderRadius: '50%',
            background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', border: '2px solid rgba(255,255,255,0.3)'
          }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14"/>
          </svg>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
    </div>
  )
}