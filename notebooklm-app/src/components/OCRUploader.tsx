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
        className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors"
      >
        <div className="text-4xl mb-3">✍️</div>
        <p className="text-gray-600 font-medium">Photo click karo ya drag karo</p>
        <p className="text-gray-400 text-sm mt-1">JPG, PNG, WEBP — max 10MB</p>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
      </div>

      {preview && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Image preview */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Uploaded Image</p>
            <img src={preview} alt="Handwritten notes" className="w-full rounded-lg border border-gray-200 object-contain max-h-80" />
            <button
              onClick={extractText}
              disabled={loading}
              className="w-full mt-3 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? '⏳ Extracting text...' : '🔍 Extract Text'}
            </button>
          </div>

          {/* Extracted text */}
          {extractedText && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Extracted Text</p>
              <textarea
                value={extractedText}
                onChange={e => setExtractedText(e.target.value)}
                className="w-full h-64 border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                placeholder="Extracted text will appear here..."
              />
              <button
                onClick={saveToNotebook}
                disabled={saved}
                className="w-full mt-3 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
              >
                {saved ? '✅ Saved to Notebook!' : '💾 Save to Notebook'}
              </button>
              {saved && <p className="text-green-600 text-sm mt-1 text-center">Notes add ho gaye — ab chat mein use kar sakte ho!</p>}
            </div>
          )}
        </div>
      )}

      {error && <p className="text-red-500 text-sm">{error}</p>}
    </div>
  )
}
