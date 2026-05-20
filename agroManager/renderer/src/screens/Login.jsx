import { useState, useEffect, useRef } from 'react'
import { LoginLogo } from '../components/LoginLogo'

export default function Login({ navigate }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [bgSrc, setBgSrc] = useState(null)
  const bgRef = useRef()

  useEffect(() => { loadBg() }, [])

  async function loadBg() {
    try {
      const path = await window.api.getLoginBg()
      if (path) {
        const data = await window.api.getPhoto(path)
        setBgSrc(data)
      }
    } catch {}
  }

  async function handleBgChange(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const buffer = new Uint8Array(ev.target.result)
      const filename = `loginbg_${Date.now()}_${file.name}`
      await window.api.saveLoginBg({ buffer, filename })
      loadBg()
    }
    reader.readAsArrayBuffer(file)
  }

  const handleLogin = async () => {
    if (!password) return
    setLoading(true)
    setError(false)
    try {
      const ok = await window.api.checkPassword(password)
      if (ok) {
        navigate('dashboard')
      } else {
        setError(true)
      }
    } catch {
      setError(true)
    }
    setLoading(false)
  }

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

      {/* Background */}
      {bgSrc ? (
        <img src={bgSrc} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #0f2010 0%, #1a3a1a 40%, #2d5a2d 100%)' }} />
      )}

      {/* Overlay */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />

      {/* Κουμπί αλλαγής background */}
      <label style={{
        position: 'absolute', top: 12, right: 14, zIndex: 10,
        fontSize: 10, color: 'rgba(255,255,255,0.4)', cursor: 'pointer',
        background: 'rgba(0,0,0,0.25)', borderRadius: 4, padding: '2px 8px',
        border: '0.5px solid rgba(255,255,255,0.15)'
      }}>
        Αλλαγή φόντου
        <input ref={bgRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleBgChange} />
      </label>

      {/* Login card */}
      <div style={{
        position: 'relative', zIndex: 1,
        width: 340,
        background: 'rgba(255,255,255,0.10)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '0.5px solid rgba(255,255,255,0.25)',
        borderRadius: 20,
        padding: '28px 28px 32px',
        display: 'flex', flexDirection: 'column', gap: 20,
        boxShadow: '0 8px 40px rgba(0,0,0,0.4)'
      }}>

        {/* Logo — μεγάλο, σχεδόν στις άκρες */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <LoginLogo size={260} />
          <div style={{
            fontSize: 22, fontWeight: 700, color: '#fff',
            fontFamily: '"Georgia", serif',
            letterSpacing: '0.05em',
            textShadow: '0 2px 8px rgba(0,0,0,0.4)',
            textAlign: 'center'
          }}>
             KANOURA FOOD SALES MANAGER
          </div>
        </div>

        {/* Διαχωριστής */}
        <div style={{ height: '0.5px', background: 'rgba(255,255,255,0.2)' }} />

        {/* Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', letterSpacing: '0.03em' }}>
            Κωδικός πρόσβασης
          </label>
          <input
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => { setPassword(e.target.value); setError(false) }}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            autoFocus
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: error ? '0.5px solid #ff6b6b' : '0.5px solid rgba(255,255,255,0.3)',
              borderRadius: 8,
              padding: '10px 14px',
              color: '#fff',
              fontSize: 14,
              outline: 'none',
              width: '100%'
            }}
          />
          {error && (
            <div style={{ fontSize: 12, color: '#ff8a80', textAlign: 'center' }}>
              Λάθος κωδικός. Δοκιμάστε ξανά.
            </div>
          )}
        </div>

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: '100%', padding: '11px',
            background: loading ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.92)',
            color: '#1a3a1a',
            border: 'none', borderRadius: 10,
            fontSize: 14, fontWeight: 600,
            cursor: loading ? 'default' : 'pointer',
            letterSpacing: '0.02em',
            boxShadow: '0 2px 12px rgba(0,0,0,0.2)'
          }}
          onMouseEnter={e => { if (!loading) e.target.style.background = '#fff' }}
          onMouseLeave={e => { if (!loading) e.target.style.background = 'rgba(255,255,255,0.92)' }}
        >
          {loading ? 'Παρακαλώ περιμένετε...' : 'Είσοδος'}
        </button>
      </div>
    </div>
  )
}