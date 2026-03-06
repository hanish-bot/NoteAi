'use client'
import { useState, useEffect } from 'react'

const HELP_ITEMS = [
  {
    q: '📁 Notebook kaise banayein?',
    a: 'Sidebar mein "New Notebook" click karo → name, subject, description do → Create karo. Fir notes upload karo.',
  },
  {
    q: '📄 Notes kaise upload karein?',
    a: 'Notebook kholo → "📤 Upload" button → PDF ya image select karo. AI automatically text extract kar lega.',
  },
  {
    q: '🤖 AI se kaise baat karein?',
    a: 'Notebook mein neeche chat box mein apna question type karo. AI sirf aapke notes ke basis pe jawab deta hai.',
  },
  {
    q: '📊 PPT kaise banayein?',
    a: 'Notebook → toolbar mein "📊 PPT" → topic daalo, theme chunao → Generate karo → .pptx download karo.',
  },
  {
    q: '🧠 Mind Map kaise banayein?',
    a: 'Notebook → "🧠 Mind Map" → topic type karo → Generate → Canvas par interactive map dikhai dega.',
  },
  {
    q: '🎬 Animated Video kaise banayein?',
    a: 'Notebook → "🎬 Video" → topic + slides count → Generate → Canvas animation + voice narration → Record kar lo.',
  },
  {
    q: '🖼 Infographic kaise banayein?',
    a: 'Notebook → "🖼 Infographic" → topic (optional) → Generate → HD PNG canvas banegi → Download karo.',
  },
  {
    q: '🌐 Notebook publish kaise karein?',
    a: 'Notebook mein header mein "🔒 Private" button click karo → "🌐 Published" ho jayega → Explore page par dikhega.',
  },
  {
    q: '🔍 Dusron ke notebooks kahan milenge?',
    a: 'Sidebar mein "Explore" link hai → wahan sab public notebooks milenge → Click karke notes dekh sakte ho.',
  },
  {
    q: '🔖 Answers save kaise karein?',
    a: 'Chat mein AI ka jawab aaya → Bookmark icon (🔖) click karo → Sidebar "Saved Answers" mein milega.',
  },
  {
    q: '✍️ Handwritten notes scan kaise karein?',
    a: 'Notebook → "✍️ Handwriting" → image upload karo → OCR text extract hoga → Notes mein save karo.',
  },
  {
    q: '📝 PYQ (Previous Year Questions) kaise solve karein?',
    a: 'Notebook → "📝 PYQ Solver" → question paste karo → AI aapke notes se answer dhundh ke dega.',
  },
]

export default function HelpWidget() {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [search, setSearch] = useState('')

  // Auto-open on first visit
  useEffect(() => {
    const seen = localStorage.getItem('helpWidgetSeen')
    if (!seen) {
      setTimeout(() => setOpen(true), 1500)
      localStorage.setItem('helpWidgetSeen', '1')
    }
  }, [])

  const filtered = HELP_ITEMS.filter(item =>
    item.q.toLowerCase().includes(search.toLowerCase()) ||
    item.a.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }}>
      {/* Panel */}
      {open && (
        <div
          className="mb-3 rounded-2xl flex flex-col"
          style={{
            width: 340,
            maxHeight: 520,
            backgroundColor: '#13132A',
            border: '1px solid rgba(99,102,241,0.3)',
            boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.1)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3 flex-shrink-0"
            style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(139,92,246,0.15))',
              borderBottom: '1px solid rgba(99,102,241,0.2)',
              borderRadius: '16px 16px 0 0',
            }}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
              >
                💡
              </div>
              <div>
                <p className="text-sm font-bold text-white">NoteAI Help</p>
                <p className="text-xs" style={{ color: '#94A3B8' }}>Kuch samajh nahi aaya? Yahan poochho</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-sm transition-all"
              style={{ color: '#94A3B8', backgroundColor: 'rgba(255,255,255,0.05)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.1)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.05)' }}
            >
              ✕
            </button>
          </div>

          {/* Search */}
          <div className="px-3 py-2 flex-shrink-0" style={{ borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
            <input
              type="text"
              placeholder="🔍 Search help topics..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
              style={{ backgroundColor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}
            />
          </div>

          {/* Items */}
          <div className="overflow-y-auto flex-1 p-2" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(99,102,241,0.3) transparent' }}>
            {filtered.length === 0 && (
              <p className="text-center py-8 text-sm" style={{ color: '#64748B' }}>Koi result nahi mila 😕</p>
            )}
            {filtered.map((item, i) => (
              <div key={i} className="mb-1">
                <button
                  onClick={() => setExpanded(expanded === i ? null : i)}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
                  style={{
                    color: expanded === i ? '#A5B4FC' : '#CBD5E1',
                    backgroundColor: expanded === i ? 'rgba(99,102,241,0.12)' : 'transparent',
                  }}
                  onMouseEnter={e => {
                    if (expanded !== i) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.04)'
                  }}
                  onMouseLeave={e => {
                    if (expanded !== i) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span>{item.q}</span>
                    <span className="flex-shrink-0 text-xs" style={{ color: '#6366F1' }}>
                      {expanded === i ? '▲' : '▼'}
                    </span>
                  </div>
                </button>
                {expanded === i && (
                  <div
                    className="mx-2 mb-2 px-3 py-2.5 rounded-xl text-xs leading-relaxed"
                    style={{
                      color: '#94A3B8',
                      backgroundColor: 'rgba(99,102,241,0.07)',
                      border: '1px solid rgba(99,102,241,0.15)',
                    }}
                  >
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div
            className="px-4 py-2.5 text-center flex-shrink-0"
            style={{ borderTop: '1px solid rgba(99,102,241,0.1)', borderRadius: '0 0 16px 16px' }}
          >
            <p className="text-xs" style={{ color: '#475569' }}>
              NoteAI v2.0 • Made with ❤️ for students
            </p>
          </div>
        </div>
      )}

      {/* Floating Button */}
      <div className="flex justify-end">
        <button
          onClick={() => setOpen(!open)}
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold text-white transition-all duration-200 hover:scale-110"
          style={{
            background: open
              ? 'linear-gradient(135deg, #4F46E5, #7C3AED)'
              : 'linear-gradient(135deg, #6366F1, #8B5CF6)',
            boxShadow: open
              ? '0 8px 25px rgba(99,102,241,0.5)'
              : '0 8px 25px rgba(99,102,241,0.4)',
          }}
          title="Help"
        >
          {open ? '✕' : '?'}
        </button>
      </div>
    </div>
  )
}
