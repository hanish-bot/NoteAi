'use client'
import { useParams } from 'next/navigation'
import { OCRUploader } from '@/components/OCRUploader'

export default function OCRPage() {
  const { id } = useParams()
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">✍️ Handwritten Notes Scanner</h1>
      <p className="text-gray-500 mb-6">Handwritten notes ki photo lo — AI text extract karke notebook mein add kar dega</p>
      <OCRUploader notebookId={id as string} />
    </div>
  )
}
