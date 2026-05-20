import { useState, useEffect, useRef } from 'react'

export function OrderFiles({ orderId }) {
  const [files, setFiles] = useState([])
  const fileRef = useRef()

  useEffect(() => { loadFiles() }, [orderId])

  async function loadFiles() {
    const data = await window.api.getOrderFiles(orderId)
    setFiles(data)
  }

  async function handleFileSelect(e) {
    const selected = Array.from(e.target.files)
    for (const file of selected) {
      await new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = async (ev) => {
          const buffer = Array.from(new Uint8Array(ev.target.result))
          await window.api.addOrderFile({
            orderId,
            buffer,
            originalName: file.name,
            fileType: file.type,
            fileSize: file.size
          })
          resolve()
        }
        reader.readAsArrayBuffer(file)
      })
    }
    e.target.value = ''
    await loadFiles()
  }

  async function openFile(filePath) {
    await window.api.openOrderFile(filePath)
  }

  async function deleteFile(id) {
    await window.api.deleteOrderFile(id)
    loadFiles()
  }

  function formatSize(bytes) {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  function getFileIcon(fileType, name) {
    const ext = name.split('.').pop().toLowerCase()
    if (fileType?.includes('pdf') || ext === 'pdf') return { icon: 'PDF', bg: '#FAECE7', color: '#993C1D' }
    if (fileType?.includes('image') || ['jpg','jpeg','png','gif'].includes(ext)) return { icon: 'IMG', bg: '#EEEDFE', color: '#534AB7' }
    if (['xls','xlsx'].includes(ext)) return { icon: 'XLS', bg: '#E1F5EE', color: '#085041' }
    if (['doc','docx'].includes(ext)) return { icon: 'DOC', bg: '#E6F1FB', color: '#0C447C' }
    return { icon: ext.toUpperCase().slice(0,3), bg: '#f0f0f0', color: '#666' }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <div className="section-label" style={{ marginBottom: 0 }}>Αρχεία & Έγγραφα</div>
        <button className="btn-edit" onClick={() => fileRef.current?.click()}>+ Προσθήκη</button>
        <input ref={fileRef} type="file" multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt"
          style={{ display: 'none' }} onChange={handleFileSelect} />
      </div>

      <div className="inner-card">
        {files.length === 0 ? (
          <div style={{ padding: '12px 0', fontSize: 12, color: '#aaa', textAlign: 'center' }}>
            <div style={{ marginBottom: 6 }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ddd" strokeWidth="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
              </svg>
            </div>
            Δεν υπάρχουν αρχεία — πατήστε "+ Προσθήκη"
          </div>
        ) : files.map(f => {
          const { icon, bg, color } = getFileIcon(f.file_type, f.original_name)
          return (
            <div key={f.id} className="row-item">
              <div style={{
                width: 36, height: 36, borderRadius: 6, background: bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, fontSize: 9, fontWeight: 700, color, letterSpacing: '0.03em'
              }}>
                {icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 12, fontWeight: 500, color: '#185FA5', cursor: 'pointer',
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                }}
                  onClick={() => openFile(f.file_path)}
                  title={f.original_name}>
                  {f.original_name}
                </div>
                <div style={{ fontSize: 10, color: '#aaa', marginTop: 1 }}>
                  {formatSize(f.file_size)} · {f.created_at?.slice(0, 10)}
                </div>
              </div>
              <button className="btn-edit" onClick={() => openFile(f.file_path)} style={{ fontSize: 10 }}>
                Άνοιγμα
              </button>
              <button className="btn-edit"
                style={{ color: '#D85A30', borderColor: '#F5C4B3', background: '#FAECE7', fontSize: 10 }}
                onClick={() => deleteFile(f.id)}>×</button>
            </div>
          )
        })}
      </div>
    </div>
  )
}