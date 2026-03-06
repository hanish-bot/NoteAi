'use client'
import { useState, useRef } from 'react'

interface QA {
  question: string
  answer: string
  sources: string[]
}

interface PYQSolverProps {
  notebookId: string
}

export function PYQSolver({ notebookId }: PYQSolverProps) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<QA[] | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const fileRef = useRef<HTMLInputElement>(null)

  async function solve() {
    if (!file) return
    setLoading(true)
    setError('')
    setResults(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch(`/api/notebooks/${notebookId}/pyq`, { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResults(data.questions)
      setTotal(data.total)
      setOpenIndex(0)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function printAnswerSheet() {
    if (!results) return
    const html = `<html><head><title>Answer Sheet</title><style>
      body{font-family:Arial,sans-serif;padding:30px;max-width:800px;margin:0 auto}
      h1{color:#4F46E5;border-bottom:2px solid #4F46E5;padding-bottom:10px}
      .qa{margin-bottom:30px;page-break-inside:avoid}
      .q{font-weight:bold;color:#1F2937;margin-bottom:8px}
      .a{color:#374151;line-height:1.7;white-space:pre-wrap}
      .src{font-size:12px;color:#6B7280;margin-top:6px}
    </style></head><body>
    <h1>Answer Sheet</h1>
    ${results.map((r, i) => `
      <div class="qa">
        <div class="q">Q${i + 1}: ${r.question}</div>
        <div class="a">${r.answer}</div>
        ${r.sources.length ? `<div class="src">Sources: ${r.sources.join(', ')}</div>` : ''}
      </div>`).join('')}
    </body></html>`
    const w = window.open('', '_blank')!
    w.document.write(html)
    w.document.close()
    w.print()
  }

  return (
    <div className="space-y-6">
      {!results && (
        <div className="rounded-2xl p-6" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl p-8 text-center cursor-pointer transition-all mb-4"
            style={{ border: '2px dashed rgba(99,102,241,0.4)', backgroundColor: 'rgba(99,102,241,0.05)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.7)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(99,102,241,0.1)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.4)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(99,102,241,0.05)' }}
          >
            <div className="text-4xl mb-3">📄</div>
            <p className="font-medium text-white">Question paper upload karo</p>
            <p className="text-sm mt-1" style={{ color: '#94A3B8' }}>PDF ya Image (JPG/PNG) — max 10MB</p>
            {file && <p className="text-sm mt-2 font-medium" style={{ color: '#A5B4FC' }}>✓ {file.name}</p>}
            <input ref={fileRef} type="file" accept=".pdf,image/*" onChange={e => setFile(e.target.files?.[0] || null)} className="hidden" />
          </div>
          <button
            onClick={solve}
            disabled={!file || loading}
            className="w-full py-3 text-white rounded-xl font-semibold disabled:opacity-50 transition-all"
            style={{ background: 'linear-gradient(135deg, #EC4899, #8B5CF6)', boxShadow: (!file || loading) ? 'none' : '0 0 20px rgba(236,72,153,0.3)' }}
          >
            {loading ? '⏳ Solving questions from your notes...' : '🤖 Auto Solve PYQ'}
          </button>
          {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
        </div>
      )}

      {results && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">
                ✅ {results.length} questions solved
                {total > results.length && <span className="text-sm ml-2" style={{ color: '#94A3B8' }}>(top {results.length} of {total})</span>}
              </h2>
              <p className="text-sm" style={{ color: '#94A3B8' }}>Answers based on your notebook notes</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={printAnswerSheet}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
                style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: '#94A3B8', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                🖨 Print Answer Sheet
              </button>
              <button
                onClick={() => setResults(null)}
                className="px-4 py-2 text-white rounded-xl text-sm font-medium transition-all"
                style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
              >
                + New PYQ
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {results.map((qa, i) => (
              <div key={i} className="rounded-2xl overflow-hidden" style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.15)' }}>
                <button
                  onClick={() => setOpenIndex(openIndex === i ? null : i)}
                  className="w-full flex items-center justify-between p-4 text-left transition-all"
                  style={{ color: 'white' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(99,102,241,0.08)' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '' }}
                >
                  <span className="font-medium">
                    <span className="mr-2" style={{ color: '#6366F1' }}>Q{i + 1}.</span>
                    {qa.question.length > 100 ? qa.question.slice(0, 100) + '...' : qa.question}
                  </span>
                  <span className="ml-2" style={{ color: '#94A3B8' }}>{openIndex === i ? '▲' : '▼'}</span>
                </button>
                {openIndex === i && (
                  <div className="p-4" style={{ borderTop: '1px solid rgba(99,102,241,0.15)' }}>
                    <div className="text-sm font-medium mb-2" style={{ color: '#94A3B8' }}>Full Question: {qa.question}</div>
                    <div className="whitespace-pre-wrap leading-relaxed text-sm" style={{ color: '#E2E8F0' }}>
                      {qa.answer}
                    </div>
                    {qa.sources.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {qa.sources.map((s, j) => (
                          <span key={j} className="text-xs px-2 py-1 rounded-full" style={{ backgroundColor: 'rgba(99,102,241,0.2)', color: '#A5B4FC' }}>📎 {s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
