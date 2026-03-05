'use client'
import { useParams } from 'next/navigation'
import { PYQSolver } from '@/components/PYQSolver'

export default function PYQPage() {
  const { id } = useParams()
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">📝 PYQ Auto-Solver</h1>
      <p className="text-gray-500 mb-6">Previous year question paper upload karo — AI apke notes se answers generate karega</p>
      <PYQSolver notebookId={id as string} />
    </div>
  )
}
