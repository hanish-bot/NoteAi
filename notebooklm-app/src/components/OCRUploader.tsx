'use client'
import { useState, useRef } from 'react'

interface OCRUploaderProps {
  notebookId: string
  onTextExtracted?: (text: string) => void
}

export function OCRUploader({ notebookId, onTextExtracted }: OCRUploaderProps) {
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [extractedText, setExtractedText] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    setExtractedText('')
    setSaved(false)
    setError('')
  }

  async function extractText() {
    const file = fileRef.current?.files?.[0]
    if (!file) return
    setLoading(true)
    setError('')
    try {
      const fd = new FormData()
      fd.append('image', file)
      const res = await fetch('/api/documents/ocr', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setExtractedText(data.extractedText)
      onTextExtracted?.(data.extractedText)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveToNotebook() {
    if (!extractedText) return
    setSaved(false)
    setError('')
    try {
      const title = `Handwritten Notes ${new Date().toLocaleDateString('en-IN')}`
      const blob = new Blob([extractedText], { type: 'text/plain' })
      const file = new File([blob], `${title}.txt`, { type: 'text/plain' })
      const fd = new FormData()
      fd.append('file', file)
      fd.append('notebookId', notebookId)
      const res = await fetch('/api/documents/upload', { method: 'POST', body: fd })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.error || 'Failed to save')
      }
      setSaved(true)
    } catch (e: any) {
      setError(e.message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload zone */}
      <div
        onClick={() => fileRef.current?.click()}
        className="rounded-2xl p-8 text-center cursor-pointer transition-all"
        style={{ border: '2px dashed rgba(99,102,241,0.4)', backgroundColor: 'rgba(99,102,241,0.05)' }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.7)'
          ;(e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(99,102,241,0.1)'
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.4)'
          ;(e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(99,102,241,0.05)'
        }}
      >
        <div className="text-4xl mb-3">✍️</div>
        <p className="font-medium text-white">Photo click karo ya drag karo</p>
        <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>JPG, PNG, WEBP — max 10MB</p>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
      </div>

      {preview && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Image preview */}
          <div>
            <p className="text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>Uploaded Image</p>
            <img src={preview} alt="Handwritten notes" className="w-full rounded-xl object-contain max-h-80" style={{ border: '1px solid rgba(99,102,241,0.2)' }} />
            <button
              onClick={extractText}
              disabled={loading}
              className="w-full mt-3 py-2.5 text-white rounded-xl font-semibold disabled:opacity-50 transition-all"
              style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)', boxShadow: loading ? 'none' : '0 0 15px rgba(245,158,11,0.3)' }}
            >
              {loading ? '⏳ Extracting text...' : '🔍 Extract Text'}
            </button>
          </div>

          {/* Extracted text */}
          {extractedText && (
            <div>
              <p className="text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>Extracted Text</p>
              <textarea
                value={extractedText}
                onChange={e => setExtractedText(e.target.value)}
                className="w-full h-64 rounded-xl p-3 text-sm focus:outline-none resize-none"
                style={{ backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)', color: '#E2E8F0' }}
                placeholder="Extracted text will appear here..."
              />
              <button
                onClick={saveToNotebook}
                disabled={saved}
                className="w-full mt-3 py-2.5 text-white rounded-xl font-semibold disabled:opacity-50 transition-all"
                style={{ background: saved ? 'linear-gradient(135deg, #059669, #10B981)' : 'linear-gradient(135deg, #10B981, #059669)', boxShadow: saved ? 'none' : '0 0 15px rgba(16,185,129,0.3)' }}
              >
                {saved ? '✅ Saved to Notebook!' : '💾 Save to Notebook'}
              </button>
              {saved && <p className="text-sm mt-1 text-center" style={{ color: '#34D399' }}>Notes add ho gaye — ab chat mein use kar sakte ho!</p>}
            </div>
          )}
        </div>
      )}

      {error && <p className="text-red-400 text-sm">{error}</p>}
    </div>
  )
}
