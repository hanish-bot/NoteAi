'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { BookOpen, LogOut, Plus, Home } from 'lucide-react'

interface Props {
  user: { name?: string; email?: string; role?: string }
}

export function Sidebar({ user }: Props) {
  const path = usePathname()

  return (
    <aside className="w-60 flex-shrink-0 flex flex-col bg-gray-900 text-gray-100 h-full">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <BookOpen size={20} className="text-indigo-400" />
          <span className="font-semibold text-white text-sm">NoteAI</span>
        </div>
        <p className="text-xs text-gray-400 mt-1 truncate">{user.email}</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <Link href="/" className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${path === '/' ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
          <Home size={16} />
          Home
        </Link>
        <Link href="/notebooks/new" className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors text-gray-300 hover:bg-gray-800`}>
          <Plus size={16} />
          New Notebook
        </Link>
      </nav>

      {/* User footer */}
      <div className="px-3 py-3 border-t border-gray-700">
        <div className="flex items-center gap-2 px-3 py-2 mb-1">
          <div className="w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">
            {user.name?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-200 truncate">{user.name}</p>
            <p className="text-xs text-gray-400 capitalize">{user.role}</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-gray-200 w-full transition-colors"
        >
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </aside>
  )
}
