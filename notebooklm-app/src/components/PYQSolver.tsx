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
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors mb-4"
          >
            <div className="text-4xl mb-3">📄</div>
            <p className="text-gray-600 font-medium">Question paper upload karo</p>
            <p className="text-gray-400 text-sm mt-1">PDF ya Image (JPG/PNG) — max 10MB</p>
            {file && <p className="text-indigo-600 text-sm mt-2 font-medium">✓ {file.name}</p>}
            <input ref={fileRef} type="file" accept=".pdf,image/*" onChange={e => setFile(e.target.files?.[0] || null)} className="hidden" />
          </div>
          <button
            onClick={solve}
            disabled={!file || loading}
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? '⏳ Solving questions from your notes...' : '🤖 Auto Solve PYQ'}
          </button>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </div>
      )}

      {results && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                ✅ {results.length} questions solved
                {total > results.length && <span className="text-gray-500 text-sm ml-2">(top {results.length} of {total})</span>}
              </h2>
              <p className="text-sm text-gray-500">Answers based on your notebook notes</p>
            </div>
            <div className="flex gap-2">
              <button onClick={printAnswerSheet} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium">
                🖨 Print Answer Sheet
              </button>
              <button onClick={() => setResults(null)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium">
                + New PYQ
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {results.map((qa, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenIndex(openIndex === i ? null : i)}
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50"
                >
                  <span className="font-medium text-gray-800">
                    <span className="text-indigo-600 mr-2">Q{i + 1}.</span>
                    {qa.question.length > 100 ? qa.question.slice(0, 100) + '...' : qa.question}
                  </span>
                  <span className="text-gray-400 ml-2">{openIndex === i ? '▲' : '▼'}</span>
                </button>
                {openIndex === i && (
                  <div className="border-t border-gray-100 p-4">
                    <div className="text-sm text-gray-500 mb-2 font-medium">Full Question: {qa.question}</div>
                    <div className="text-gray-700 whitespace-pre-wrap leading-relaxed text-sm">
                      {qa.answer}
                    </div>
                    {qa.sources.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {qa.sources.map((s, j) => (
                          <span key={j} className="text-xs px-2 py-1 bg-indigo-50 text-indigo-700 rounded-full">📎 {s}</span>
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
