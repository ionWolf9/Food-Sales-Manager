import { useState, useEffect, useRef } from 'react'

export function CompanyLogo({ size = 48, editable = false }) {
  const [src, setSrc] = useState(null)
  const fileRef = useRef()

  useEffect(() => { loadLogo() }, [])

  async function loadLogo() {
    try {
      const path = await window.api.getLogo()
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
      const filename = `logo_${Date.now()}_${file.name}`
      await window.api.saveLogo({ buffer, filename })
      loadLogo()
    }
    reader.readAsArrayBuffer(file)
  }

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {src ? (
        <img src={src} alt="Logo" style={{ width: size, height: size, objectFit: 'contain', borderRadius: 8 }} />
      ) : (
        <div style={{
          width: size, height: size, borderRadius: 8,
          border: editable ? '1.5px dashed #B5D4F4' : '0.5px solid #e0e0e0',
          background: '#f8f8f8', display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: editable ? 'pointer' : 'default'
        }} onClick={() => editable && fileRef.current?.click()}>
          <svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="1.5">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </div>
      )}
      {editable && (
        <>
          <div onClick={() => fileRef.current?.click()}
            style={{ position: 'absolute', bottom: -4, right: -4, width: 18, height: 18, borderRadius: '50%', background: '#185FA5', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid #fff' }}>
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M12 5v14M5 12h14"/></svg>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
        </>
      )}
    </div>
  )
}