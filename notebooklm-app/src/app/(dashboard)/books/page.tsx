'use client'
import { useEffect, useState } from 'react'
import { BookOpen, Plus, Upload, CheckCircle, Clock, AlertCircle, X } from 'lucide-react'

interface Book {
  _id: string
  title: string
  author?: string
  isbn?: string
  description?: string
  relevantSubjects: string[]
  semester?: number
  status: 'processing' | 'indexed' | 'failed'
  totalChunks: number
  createdAt: string
}

const statusIcon = (s: string) => {
  if (s === 'indexed') return <CheckCircle size={14} className="text-green-500" />
  if (s === 'failed') return <AlertCircle size={14} className="text-red-500" />
  return <Clock size={14} className="text-yellow-500 animate-pulse" />
}

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '', author: '', isbn: '', description: '', subjects: '', semester: '',
  })
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => { fetchBooks() }, [])

  async function fetchBooks() {
    const res = await fetch('/api/books')
    if (res.ok) setBooks((await res.json()).books)
  }

  async function submitBook(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    const fd = new FormData()
    fd.append('title', form.title)
    if (form.author) fd.append('author', form.author)
    if (form.isbn) fd.append('isbn', form.isbn)
    if (form.description) fd.append('description', form.description)
    if (form.semester) fd.append('semester', form.semester)
    fd.append('subjects', JSON.stringify(
      form.subjects.split(',').map(s => s.trim()).filter(Boolean)
    ))
    if (file) fd.append('file', file)

    const res = await fetch('/api/books', { method: 'POST', body: fd })
    setSaving(false)
    if (res.ok) {
      setShowForm(false)
      setForm({ title: '', author: '', isbn: '', description: '', subjects: '', semester: '' })
      setFile(null)
      fetchBooks()
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reference Books</h1>
          <p className="text-sm text-gray-500 mt-1">Add textbooks to the knowledge base for RAG</p>
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus size={16} /> Add Book
        </button>
      </div>

      {/* Add Book Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 text-lg">Add Reference Book</h2>
              <button onClick={() => setShowForm(false)}><X size={20} className="text-gray-400 hover:text-gray-600" /></button>
            </div>
            <form onSubmit={submitBook} className="space-y-3">
              <input required placeholder="Book title *" value={form.title}
                onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Author" value={form.author}
                  onChange={e => setForm(p => ({ ...p, author: e.target.value }))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                <input placeholder="ISBN (optional)" value={form.isbn}
                  onChange={e => setForm(p => ({ ...p, isbn: e.target.value }))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <input placeholder="Relevant subjects (comma separated)" value={form.subjects}
                onChange={e => setForm(p => ({ ...p, subjects: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              <input type="number" placeholder="Semester (optional)" min="1" max="8" value={form.semester}
                onChange={e => setForm(p => ({ ...p, semester: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              <textarea placeholder="Short description (optional)" rows={2} value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />

              {/* File Upload */}
              <label className="flex items-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-3 cursor-pointer hover:border-indigo-400 transition-colors">
                <Upload size={16} className="text-gray-400" />
                <span className="text-sm text-gray-500">{file ? file.name : 'Upload PDF/DOCX to index (optional)'}</span>
                <input type="file" accept=".pdf,.docx,.txt" hidden onChange={e => setFile(e.target.files?.[0] || null)} />
              </label>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={saving}
                  className="flex-1 bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
                  {saving ? 'Saving...' : 'Add Book'}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 text-gray-500 hover:text-gray-700 text-sm">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Books List */}
      {books.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <BookOpen size={48} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No reference books yet</p>
          <p className="text-sm mt-1">Add textbooks to make them searchable in the RAG chatbot</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {books.map(book => (
            <div key={book._id} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex gap-3">
                  <div className="w-10 h-12 bg-indigo-50 rounded flex items-center justify-center flex-shrink-0">
                    <BookOpen size={18} className="text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{book.title}</h3>
                    {book.author && <p className="text-sm text-gray-500">by {book.author}</p>}
                    {book.description && <p className="text-sm text-gray-600 mt-1">{book.description}</p>}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {book.relevantSubjects.map(s => (
                        <span key={s} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">{s}</span>
                      ))}
                      {book.semester && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">Sem {book.semester}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 flex-shrink-0 ml-4">
                  {statusIcon(book.status)}
                  <span className="capitalize">{book.status}</span>
                  {book.totalChunks > 0 && <span className="text-gray-400">• {book.totalChunks} chunks</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
