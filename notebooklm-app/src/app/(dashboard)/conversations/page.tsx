'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MessageSquare, BookOpen, Clock, ChevronRight, Inbox } from 'lucide-react'

interface ConversationItem {
  _id: string; title: string; messageCount: number; updatedAt: string
  notebookId: { _id: string; name: string; semester?: number; subject?: string } | null
}

const card = { backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 14, padding: 16, display: 'block', textDecoration: 'none', cursor: 'pointer', transition: 'all 0.2s' }

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    fetch('/api/conversations').then(r => r.json()).then(data => {
      setConversations(data.conversations ?? [])
      setTotal(data.total ?? 0)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <div style={{ width: 32, height: 32, border: '3px solid rgba(99,102,241,0.3)', borderTopColor: '#6366F1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )

  return (
    <div style={{ padding: 28, maxWidth: 800, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ color: '#F1F5F9', fontSize: 22, fontWeight: 700, margin: 0 }}>💬 Conversations</h1>
        <p style={{ color: '#64748B', fontSize: 13, marginTop: 6 }}>{total} conversation{total !== 1 ? 's' : ''} across all notebooks</p>
      </div>

      {conversations.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Inbox size={32} style={{ color: '#6366F1', opacity: 0.6 }} />
          </div>
          <p style={{ color: '#F1F5F9', fontWeight: 600, margin: 0 }}>No conversations yet</p>
          <p style={{ color: '#64748B', fontSize: 13, marginTop: 6 }}>Start chatting in a notebook to see your history here</p>
          <Link href="/" style={{ display: 'inline-block', marginTop: 20, background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', color: '#fff', borderRadius: 12, padding: '10px 20px', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
            Go to Notebooks
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {conversations.map(conv => (
            <Link
              key={conv._id}
              href={conv.notebookId ? `/notebooks/${conv.notebookId._id}?convId=${conv._id}` : '/'}
              style={card}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.border = '1px solid rgba(99,102,241,0.5)'; el.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.border = '1px solid rgba(99,102,241,0.2)'; el.style.transform = 'translateY(0)' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, minWidth: 0 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(99,102,241,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <MessageSquare size={16} color="#6366F1" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ color: '#F1F5F9', fontSize: 14, fontWeight: 500, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.title ?? 'Conversation'}
                    </p>
                    {conv.notebookId && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                        <BookOpen size={11} color="#64748B" />
                        <span style={{ color: '#64748B', fontSize: 12 }}>{conv.notebookId.name}</span>
                        {conv.notebookId.semester && (
                          <span style={{ backgroundColor: 'rgba(99,102,241,0.15)', color: '#A5B4FC', fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>
                            Sem {conv.notebookId.semester}
                          </span>
                        )}
                        {conv.notebookId.subject && (
                          <span style={{ backgroundColor: 'rgba(139,92,246,0.15)', color: '#C4B5FD', fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>
                            {conv.notebookId.subject}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0, color: '#64748B', fontSize: 12 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MessageSquare size={11} /> {conv.messageCount}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={11} /> {new Date(conv.updatedAt).toLocaleDateString()}</span>
                  <ChevronRight size={14} color="#6366F1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
