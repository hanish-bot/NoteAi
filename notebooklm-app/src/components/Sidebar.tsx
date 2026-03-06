'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import {
  BookOpen, LogOut, Plus, Home, MessageSquare,
  Bookmark, BookMarked, ShieldCheck, Sparkles, Globe
} from 'lucide-react'

interface Props {
  user: { name?: string; email?: string; role?: string }
}

export function Sidebar({ user }: Props) {
  const path = usePathname()
  const isAdmin = user.role === 'admin'
  const isTeacherOrAdmin = user.role === 'admin' || user.role === 'teacher'

  const navLinks = [
    { href: '/', label: 'Home', icon: <Home size={16} /> },
    { href: '/notebooks/new', label: 'New Notebook', icon: <Plus size={16} /> },
    { href: '/conversations', label: 'Conversations', icon: <MessageSquare size={16} /> },
    { href: '/bookmarks', label: 'Saved Answers', icon: <Bookmark size={16} /> },
    { href: '/explore', label: 'Explore', icon: <Globe size={16} /> },
    ...(isTeacherOrAdmin ? [{ href: '/books', label: 'Reference Books', icon: <BookMarked size={16} /> }] : []),
    ...(isAdmin ? [{ href: '/admin', label: 'Admin', icon: <ShieldCheck size={16} /> }] : []),
  ]

  return (
    <aside className="w-60 flex-shrink-0 flex flex-col h-full" style={{ backgroundColor: '#0F0F23', borderRight: '1px solid rgba(99,102,241,0.15)' }}>
      {/* Logo */}
      <div className="px-5 py-4" style={{ borderBottom: '1px solid rgba(99,102,241,0.15)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
            <Sparkles size={14} className="text-white" />
          </div>
          <span className="font-bold text-white text-sm tracking-tight">NoteAI</span>
        </div>
        <p className="text-xs mt-1.5 truncate" style={{ color: '#94A3B8' }}>{user.email}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navLinks.map(({ href, label, icon }) => {
          const active = href === '/' ? path === '/' : path.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all duration-150"
              style={active
                ? { background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(139,92,246,0.15))', color: '#A5B4FC', borderLeft: '2px solid #6366F1' }
                : { color: '#94A3B8' }
              }
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.05)' }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.backgroundColor = '' }}
            >
              {icon}
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User footer */}
      <div className="px-3 py-3" style={{ borderTop: '1px solid rgba(99,102,241,0.15)' }}>
        <div className="flex items-center gap-2 px-2 py-2 mb-1">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}>
            {user.name?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-white truncate">{user.name}</p>
            <p className="text-xs capitalize" style={{ color: '#94A3B8' }}>{user.role}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm w-full transition-all duration-150"
          style={{ color: '#94A3B8' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.05)'; (e.currentTarget as HTMLElement).style.color = '#F1F5F9' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = ''; (e.currentTarget as HTMLElement).style.color = '#94A3B8' }}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
