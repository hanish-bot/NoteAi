'use client'
import { useParams } from 'next/navigation'
import { PYQSolver } from '@/components/PYQSolver'

export default function PYQPage() {
  const { id } = useParams()
  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      <h1 className="text-2xl font-bold text-white mb-2">📝 PYQ Auto-Solver</h1>
      <p className="mb-6" style={{ color: '#94A3B8' }}>Previous year question paper upload karo — AI apke notes se answers generate karega</p>
      <PYQSolver notebookId={id as string} />
    </div>
  )
}
