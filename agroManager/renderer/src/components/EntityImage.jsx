import { useState, useEffect, useRef } from 'react'

export function EntityImage({ photoPath, size = 32, color = '#EEEDFE', stroke = '#534AB7', onUpdate }) {
  const [src, setSrc] = useState(null)
  const fileRef = useRef()

  useEffect(() => {
    if (!photoPath) return setSrc(null)
    window.api.getPhoto(photoPath).then(data => setSrc(data)).catch(() => setSrc(null))
  }, [photoPath])

  async function handleFile(e) {
    const file = e.target.files[0]
    if (!file || !onUpdate) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const buffer = Array.from(new Uint8Array(ev.target.result))
      const filename = `entity_${Date.now()}_${file.name}`
      const path = await window.api.savePhoto({ buffer, filename })
      onUpdate(path)
    }
    reader.readAsArrayBuffer(file)
  }

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {src
        ? <img src={src} alt="" style={{ width: size, height: size, borderRadius: size > 40 ? 8 : 6, objectFit: 'cover', border: '0.5px solid #e0e0e0' }} />
        : <div style={{ width: size, height: size, borderRadius: size > 40 ? 8 : 6, background: color, border: '0.5px solid #e0e0e0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.5">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            </svg>
          </div>
      }
      {onUpdate && (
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