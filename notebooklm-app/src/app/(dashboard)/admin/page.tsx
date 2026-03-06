'use client'
import { useEffect, useState } from 'react'
import { Users, FileText, BookOpen, MessageSquare, TrendingUp, CheckCircle, Star, AlertCircle, Shield } from 'lucide-react'

interface Analytics {
  overview: {
    totalUsers: number; totalDocs: number; totalNotebooks: number; totalQueries: number
    indexedDocs: number; failedDocs: number; avgRating: string
  }
  topSubjects: { _id: string; count: number }[]
  docsByStatus: { _id: string; count: number }[]
  usersByRole: { _id: string; count: number }[]
  recentQueries: { content: string; createdAt: string }[]
}

interface UserItem { _id: string; name: string; email: string; role: string; createdAt: string }

const card = { backgroundColor: '#1A1A35', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 16, padding: 20 }
const muted = { color: '#64748B' }
const label = { color: '#94A3B8', fontSize: 12 }

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [users, setUsers] = useState<UserItem[]>([])
  const [tab, setTab] = useState<'overview' | 'users'>('overview')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { fetchAnalytics(); fetchUsers() }, [])

  async function fetchAnalytics() {
    try {
      const res = await fetch('/api/admin/analytics')
      if (!res.ok) { setError('Access denied — Admin only'); return }
      setAnalytics(await res.json())
    } catch { setError('Failed to load analytics') }
    finally { setLoading(false) }
  }

  async function fetchUsers() {
    const res = await fetch('/api/admin/users')
    if (res.ok) setUsers((await res.json()).users)
  }

  async function changeRole(userId: string, role: string) {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    })
    if (res.ok) fetchUsers()
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
      <div style={{ width: 36, height: 36, border: '3px solid rgba(99,102,241,0.3)', borderTopColor: '#6366F1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )

  if (error) return (
    <div style={{ padding: 32, textAlign: 'center', marginTop: 80 }}>
      <AlertCircle size={40} style={{ color: '#F87171', margin: '0 auto 12px' }} />
      <p style={{ color: '#F87171', fontWeight: 600 }}>{error}</p>
    </div>
  )

  const ov = analytics?.overview

  const statCards = [
    { label: 'Total Users', value: ov?.totalUsers ?? 0, Icon: Users, color: '#6366F1', bg: 'rgba(99,102,241,0.15)' },
    { label: 'Documents', value: ov?.totalDocs ?? 0, Icon: FileText, color: '#10B981', bg: 'rgba(16,185,129,0.15)' },
    { label: 'Notebooks', value: ov?.totalNotebooks ?? 0, Icon: BookOpen, color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)' },
    { label: 'Queries Asked', value: ov?.totalQueries ?? 0, Icon: MessageSquare, color: '#F59E0B', bg: 'rgba(245,158,11,0.15)' },
  ]

  return (
    <div style={{ padding: 28, maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Shield size={20} color="#fff" />
        </div>
        <div>
          <h1 style={{ color: '#F1F5F9', fontSize: 22, fontWeight: 700, margin: 0 }}>Admin Dashboard</h1>
          <p style={{ ...label, margin: 0 }}>System analytics & user management</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid rgba(99,102,241,0.15)', paddingBottom: 0 }}>
        {(['overview', 'users'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 20px', fontSize: 13, fontWeight: 500, border: 'none', cursor: 'pointer',
            borderBottom: tab === t ? '2px solid #6366F1' : '2px solid transparent',
            color: tab === t ? '#A5B4FC' : '#64748B', background: 'transparent',
            textTransform: 'capitalize', marginBottom: -1, transition: 'all 0.2s',
          }}>
            {t === 'overview' ? '📊 Overview' : '👥 Users'}
          </button>
        ))}
      </div>

      {tab === 'overview' && analytics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Stat Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            {statCards.map(({ label: lbl, value, Icon, color, bg }) => (
              <div key={lbl} style={card}>
                <div style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                  <Icon size={18} color={color} />
                </div>
                <p style={{ color: '#F1F5F9', fontSize: 26, fontWeight: 700, margin: 0 }}>{value}</p>
                <p style={{ ...label, marginTop: 4 }}>{lbl}</p>
              </div>
            ))}
          </div>

          {/* Second row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div style={card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <CheckCircle size={16} color="#10B981" />
                <span style={{ color: '#94A3B8', fontSize: 13, fontWeight: 500 }}>Indexed Docs</span>
              </div>
              <p style={{ color: '#10B981', fontSize: 24, fontWeight: 700, margin: 0 }}>{ov?.indexedDocs ?? 0}</p>
              {(ov?.failedDocs ?? 0) > 0 && <p style={{ color: '#F87171', fontSize: 12, marginTop: 4 }}>{ov?.failedDocs} failed</p>}
            </div>

            <div style={card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Star size={16} color="#F59E0B" />
                <span style={{ color: '#94A3B8', fontSize: 13, fontWeight: 500 }}>Avg Rating</span>
              </div>
              <p style={{ color: '#F59E0B', fontSize: 24, fontWeight: 700, margin: 0 }}>{ov?.avgRating ?? 'N/A'} <span style={{ color: '#64748B', fontSize: 14 }}>/ 5</span></p>
            </div>

            <div style={card}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <TrendingUp size={16} color="#8B5CF6" />
                <span style={{ color: '#94A3B8', fontSize: 13, fontWeight: 500 }}>Users by Role</span>
              </div>
              {analytics.usersByRole.map(r => (
                <div key={r._id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#94A3B8', fontSize: 13, textTransform: 'capitalize' }}>{r._id}</span>
                  <span style={{ color: '#F1F5F9', fontSize: 13, fontWeight: 600 }}>{r.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={card}>
              <h3 style={{ color: '#F1F5F9', fontSize: 14, fontWeight: 600, margin: '0 0 16px' }}>📚 Top Subjects</h3>
              {analytics.topSubjects.length === 0
                ? <p style={muted}>No data yet</p>
                : analytics.topSubjects.map(s => (
                  <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
                    <span style={{ color: '#94A3B8', fontSize: 13 }}>{s._id}</span>
                    <span style={{ background: 'rgba(99,102,241,0.15)', color: '#A5B4FC', fontSize: 11, padding: '2px 8px', borderRadius: 99 }}>{s.count} docs</span>
                  </div>
                ))
              }
            </div>
            <div style={card}>
              <h3 style={{ color: '#F1F5F9', fontSize: 14, fontWeight: 600, margin: '0 0 16px' }}>💬 Recent Queries</h3>
              {analytics.recentQueries.length === 0
                ? <p style={muted}>No queries yet</p>
                : analytics.recentQueries.slice(0, 6).map((q, i) => (
                  <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
                    <p style={{ color: '#94A3B8', fontSize: 12, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.content}</p>
                    <p style={{ ...muted, fontSize: 11, marginTop: 2 }}>{new Date(q.createdAt).toLocaleDateString()}</p>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(99,102,241,0.2)', backgroundColor: 'rgba(99,102,241,0.05)' }}>
                {['Name', 'Email', 'Role', 'Joined', 'Change Role'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '12px 16px', color: '#64748B', fontWeight: 600, fontSize: 12 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id} style={{ borderBottom: '1px solid rgba(99,102,241,0.08)' }}>
                  <td style={{ padding: '12px 16px', color: '#F1F5F9', fontWeight: 500 }}>{u.name}</td>
                  <td style={{ padding: '12px 16px', color: '#94A3B8' }}>{u.email}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      padding: '3px 10px', borderRadius: 99, fontSize: 11, fontWeight: 600,
                      backgroundColor: u.role === 'admin' ? 'rgba(239,68,68,0.15)' : u.role === 'teacher' ? 'rgba(99,102,241,0.15)' : 'rgba(16,185,129,0.15)',
                      color: u.role === 'admin' ? '#F87171' : u.role === 'teacher' ? '#A5B4FC' : '#34D399',
                    }}>{u.role}</span>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#64748B' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <select defaultValue={u.role} onChange={e => changeRole(u._id, e.target.value)}
                      style={{ fontSize: 12, backgroundColor: '#252545', border: '1px solid rgba(99,102,241,0.3)', color: '#94A3B8', borderRadius: 8, padding: '4px 8px', cursor: 'pointer' }}>
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: '#64748B' }}>No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
