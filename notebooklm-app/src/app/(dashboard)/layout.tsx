import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { Sidebar } from '@/components/Sidebar'
import HelpWidget from '@/components/HelpWidget'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#0F0F23' }}>
      <Sidebar user={session.user as any} />
      <main className="flex-1 overflow-auto">{children}</main>
      <HelpWidget />
    </div>
  )
}
