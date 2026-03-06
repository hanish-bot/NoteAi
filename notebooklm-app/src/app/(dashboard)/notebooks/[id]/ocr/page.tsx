'use client'
import { useParams } from 'next/navigation'
import { OCRUploader } from '@/components/OCRUploader'

export default function OCRPage() {
  const { id } = useParams()
  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto" style={{ backgroundColor: '#0F0F23' }}>
      <h1 className="text-2xl font-bold text-white mb-2">✍️ Handwritten Notes Scanner</h1>
      <p className="mb-6" style={{ color: '#94A3B8' }}>Handwritten notes ki photo lo — AI text extract karke notebook mein add kar dega</p>
      <OCRUploader notebookId={id as string} />
    </div>
  )
}
