'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, BookOpen, Trash2, Loader2, MessageSquare } from 'lucide-react'

interface BookmarkItem {
  _id: string; query: string; content: string
  sources: { documentId: string; title: string; excerpt: string }[]
  notebookId: { _id: string; name: string } | null
  createdAt: string
}

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/bookmarks').then(r => r.json()).then(data => setBookmarks(data.bookmarks ?? [])).finally(() => setLoading(false))
  }, [])

  async function deleteBookmark(id: string) {
    if (!confirm('Remove this bookmark?')) return
    setDeletingId(id)
    const res = await fetch(`/api/bookmarks/${id}`, { method: 'DELETE' })
    if (res.ok) setBookmarks(prev => prev.filter(b => b._id !== id))
    setDeletingId(null)
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <div style={{ width: 32, height: 32, border: '3px solid rgba(99,102,241,0.3)', borderTopColor: '#6366F1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )

  return (
    <div style={{ padding: 28, maxWidth: 800, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ color: '#F1F5F9', fontSize: 22, fontWeight: 700, margin: 0 }}>🔖 Saved Answers</h1>
        <p style={{ color: '#64748B', fontSize: 13, marginTop: 6 }}>{bookmarks.length} bookmarked answer{bookmarks.length !== 1 ? 's' : ''}</p>
      </div>

      {bookmarks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Bookmark size={32} style={{ color: '#6366F1', opacity: 0.6 }} />
          </div>
          <p style={{ color: '#F1F5F9', fontWeight: 600, margin: 0 }}>No saved answers yet</p>
          <p style={{ color: '#64748B', fontSize: 13, marginTop: 6 }}>Bookmark helpful AI responses by clicking the bookmark icon in chat</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bookmarks.map(bm => (
            <div key={bm._id} style={{ backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 16, overflow: 'hidden' }}>
              {/* Question */}
              <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 }}>
                    <MessageSquare size={14} color="#6366F1" style={{ flexShrink: 0, marginTop: 2 }} />
                    <p style={{ color: '#F1F5F9', fontSize: 14, fontWeight: 500, margin: 0 }}>{bm.query}</p>
                  </div>
                  <button onClick={() => deleteBookmark(bm._id)} disabled={deletingId === bm._id}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4, flexShrink: 0 }}
                    title="Remove bookmark">
                    {deletingId === bm._id
                      ? <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                      : <Trash2 size={14} />}
                  </button>
                </div>
              </div>

              {/* Answer */}
              <div style={{ padding: '12px 16px' }}>
                <p style={{ color: '#94A3B8', fontSize: 13, lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap', overflow: expanded === bm._id ? 'visible' : 'hidden', display: expanded === bm._id ? 'block' : '-webkit-box', WebkitLineClamp: expanded === bm._id ? 'none' : '4', WebkitBoxOrient: 'vertical' as any }}>
                  {bm.content}
                </p>
                {bm.content.length > 300 && (
                  <button onClick={() => setExpanded(prev => prev === bm._id ? null : bm._id)}
                    style={{ background: 'none', border: 'none', color: '#6366F1', fontSize: 12, fontWeight: 500, cursor: 'pointer', marginTop: 6, padding: 0 }}>
                    {expanded === bm._id ? 'Show less ▲' : 'Show more ▼'}
                  </button>
                )}
              </div>

              {/* Footer */}
              <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(99,102,241,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {bm.sources.slice(0, 3).map((s, i) => (
                    <span key={i} style={{ backgroundColor: 'rgba(99,102,241,0.15)', color: '#A5B4FC', fontSize: 11, padding: '2px 8px', borderRadius: 99, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.title}>
                      {s.title}
                    </span>
                  ))}
                  {bm.notebookId && (
                    <Link href={`/notebooks/${bm.notebookId._id}`}
                      style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748B', fontSize: 12, textDecoration: 'none' }}>
                      <BookOpen size={11} /> {bm.notebookId.name}
                    </Link>
                  )}
                </div>
                <span style={{ color: '#64748B', fontSize: 12 }}>{new Date(bm.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
