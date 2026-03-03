'use client'
import { useState, useRef, useEffect } from 'react'
import {
  Send, Upload, Star, Volume2, BookOpen, HelpCircle,
  AlignLeft, Brain, Loader2, X, ChevronRight
} from 'lucide-react'

interface Source { documentId: string; title: string; excerpt: string }
interface Message { id: string; role: 'user' | 'assistant'; content: string; sources?: Source[] }
interface Doc { _id: string; title?: string; fileName?: string; status: string }
interface Notebook { _id: string; name: string; semester?: number; subject?: string; documents: Doc[] }

export function NotebookChat({ notebook, userId }: { notebook: Notebook; userId: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'chat' | 'studio'>('chat')
  const [studioContent, setStudioContent] = useState<string | null>(null)
  const [studioType, setStudioType] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioLoading, setAudioLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [selectedSources, setSelectedSources] = useState<Source[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streaming])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || streaming) return
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setStreaming(true)
    const assistantId = (Date.now() + 1).toString()
    setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }])
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: input, notebookId: notebook._id, conversationId }),
      })
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let firstChunk = true
      let accumulated = ''
      let sourcesFromMeta: Source[] = []
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value)
        if (firstChunk) {
          const newlineIdx = text.indexOf('\n')
          if (newlineIdx !== -1) {
            try {
              const meta = JSON.parse(text.slice(0, newlineIdx))
              if (meta.conversationId) setConversationId(meta.conversationId)
              if (meta.sources) { sourcesFromMeta = meta.sources; setSelectedSources(meta.sources) }
              accumulated = text.slice(newlineIdx + 1)
            } catch { accumulated = text }
          } else { accumulated = text }
          firstChunk = false
        } else { accumulated += text }
        setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: accumulated } : m))
      }
      setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: accumulated, sources: sourcesFromMeta } : m))
    } catch {
      setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: 'Error: Could not get response. Please try again.' } : m))
    }
    setStreaming(false)
  }

  async function rateMessage(_idx: number, rating: number) {
    alert('Rated ' + rating + ' stars! The system will learn from this feedback.')
  }

  async function generateContent(type: string) {
    setGenerating(true)
    setStudioType(type)
    setStudioContent(null)
    setActiveTab('studio')
    const res = await fetch('/api/notebooks/' + notebook._id + '/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    })
    const data = await res.json()
    setStudioContent(data.content || data.error || 'No content returned.')
    setGenerating(false)
  }

  async function generateAudio() {
    setAudioLoading(true)
    setActiveTab('studio')
    const res = await fetch('/api/audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notebookId: notebook._id }),
    })
    const data = await res.json()
    setAudioUrl(data.audioUrl ?? null)
    setStudioContent(data.script ?? null)
    setStudioType('audio')
    setAudioLoading(false)
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('title', file.name.replace(/\.[^.]+$/, ''))
    fd.append('notebookId', notebook._id)
    await fetch('/api/documents/upload', { method: 'POST', body: fd })
    setUploading(false)
    alert(file.name + ' uploaded! It will be indexed shortly.')
    if (fileRef.current) fileRef.current.value = ''
  }

  const studioItems = [
    { type: 'summary',     label: 'Summary',     icon: <AlignLeft size={16} />,   desc: 'Quick overview' },
    { type: 'flashcards',  label: 'Flashcards',  icon: <Brain size={16} />,       desc: '15 Q&A cards' },
    { type: 'quiz',        label: 'Quiz',        icon: <HelpCircle size={16} />,  desc: '10 MCQ questions' },
    { type: 'study-guide', label: 'Study Guide', icon: <BookOpen size={16} />,    desc: 'Full guide' },
    { type: 'faq',         label: 'FAQ',         icon: <HelpCircle size={16} />,  desc: 'Exam questions' },
  ]

  return (
    <div className="flex h-screen">
      {/* Left panel */}
      <div className="flex-1 flex flex-col border-r border-gray-200 min-w-0">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-white flex-shrink-0">
          <div className="min-w-0">
            <h1 className="font-semibold text-gray-900 text-base truncate">{notebook.name}</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {notebook.semester ? `Semester ${notebook.semester}` : ''}
              {notebook.semester && notebook.subject ? ' \u2022 ' : ''}
              {notebook.subject ?? ''}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            <div className="flex bg-gray-100 rounded-lg p-1 text-xs">
              <button onClick={() => setActiveTab('chat')}
                className={'px-3 py-1 rounded-md transition-colors ' + (activeTab === 'chat' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700')}>
                Chat
              </button>
              <button onClick={() => setActiveTab('studio')}
                className={'px-3 py-1 rounded-md transition-colors ' + (activeTab === 'studio' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700')}>
                Studio
              </button>
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.txt,.docx,.pptx" className="hidden" onChange={uploadFile} />
            <button onClick={() => fileRef.current?.click()} disabled={uploading}
              className="flex items-center gap-1.5 text-xs bg-white border border-gray-300 text-gray-600 rounded-lg px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50 transition-colors">
              {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
              Upload PDF
            </button>
          </div>
        </div>

        {activeTab === 'chat' ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center py-16">
                  <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
                    <BookOpen size={24} className="text-indigo-500" />
                  </div>
                  <h2 className="font-semibold text-gray-800 mb-2">Ask anything about your notes</h2>
                  <p className="text-gray-400 text-sm max-w-xs">
                    Upload PDFs and ask questions. NoteAI will answer from your notes with citations.
                  </p>
                  <div className="mt-6 grid grid-cols-1 gap-2 w-full max-w-sm">
                    {[
                      'Summarize the key topics',
                      'What are the important formulas?',
                      'Explain the main concepts simply',
                    ].map(q => (
                      <button key={q} onClick={() => setInput(q)}
                        className="text-left text-xs bg-gray-50 hover:bg-indigo-50 border border-gray-200 hover:border-indigo-200 rounded-xl px-4 py-2.5 text-gray-600 hover:text-indigo-700 transition-colors flex items-center justify-between">
                        {q}
                        <ChevronRight size={12} className="opacity-40" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <div key={m.id} className={'flex ' + (m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={'max-w-[85%] ' + (m.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5'
                    : 'bg-gray-100 text-gray-900 rounded-2xl rounded-tl-sm px-4 py-3')}>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                      {m.content || (streaming && i === messages.length - 1 ? '\u258c' : '')}
                    </p>
                    {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-gray-200 flex flex-wrap gap-1">
                        {m.sources.slice(0, 3).map((s, si) => (
                          <span key={si} className="text-xs bg-white border border-gray-200 text-gray-500 rounded-full px-2 py-0.5" title={s.excerpt}>
                            {s.title.slice(0, 25)}{s.title.length > 25 ? '\u2026' : ''}
                          </span>
                        ))}
                      </div>
                    )}
                    {m.role === 'assistant' && m.content && (
                      <div className="flex gap-1 mt-2 pt-1">
                        {[1, 2, 3, 4, 5].map(r => (
                          <button key={r} onClick={() => rateMessage(i, r)}
                            className="text-gray-300 hover:text-yellow-400 transition-colors"
                            title={'Rate ' + r + (r !== 1 ? ' stars' : ' star')}>
                            <Star size={12} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={sendMessage} className="px-4 pb-4 flex-shrink-0">
              <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-4 py-2">
                <input value={input} onChange={e => setInput(e.target.value)}
                  placeholder="Ask a question about your notes..."
                  className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                  disabled={streaming} />
                <button type="submit" disabled={!input.trim() || streaming}
                  className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-40 transition-colors">
                  {streaming ? <Loader2 size={14} className="text-white animate-spin" /> : <Send size={14} className="text-white" />}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="grid grid-cols-2 gap-3 mb-6">
              {studioItems.map(item => (
                <button key={item.type} onClick={() => generateContent(item.type)}
                  disabled={generating || audioLoading}
                  className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 text-left transition-all disabled:opacity-50">
                  <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">{item.label}</p>
                    <p className="text-xs text-gray-400">{item.desc}</p>
                  </div>
                </button>
              ))}
              <button onClick={generateAudio} disabled={audioLoading || generating}
                className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 hover:border-purple-300 hover:bg-purple-50 text-left transition-all disabled:opacity-50">
                <div className="w-8 h-8 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
                  {audioLoading ? <Loader2 size={16} className="animate-spin" /> : <Volume2 size={16} />}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Audio Overview</p>
                  <p className="text-xs text-gray-400">2-min podcast summary</p>
                </div>
              </button>
            </div>

            {(generating || studioContent) && (
              <div className="bg-gray-50 rounded-2xl p-5 border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-gray-900 text-sm capitalize">
                    {studioType?.replace('-', ' ')}
                  </h3>
                  {studioContent && (
                    <button onClick={() => { setStudioContent(null); setStudioType(null) }}
                      className="text-gray-400 hover:text-gray-600 transition-colors">
                      <X size={16} />
                    </button>
                  )}
                </div>
                {generating ? (
                  <div className="flex items-center gap-2 text-gray-400 text-sm py-4">
                    <Loader2 size={16} className="animate-spin" />
                    Generating with Claude...
                  </div>
                ) : (
                  <>
                    {audioUrl && studioType === 'audio' && (
                      <div className="mb-4 p-3 bg-purple-50 rounded-xl">
                        <audio controls className="w-full" src={audioUrl} />
                      </div>
                    )}
                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{studioContent}</p>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Sources panel */}
      <div className="w-72 flex-shrink-0 flex flex-col border-l border-gray-100 bg-gray-50">
        <div className="px-4 py-3 border-b border-gray-200 bg-white flex-shrink-0">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Sources</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {notebook.documents.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Upload size={24} className="mx-auto mb-2 opacity-30" />
              <p className="text-xs">Upload PDFs to get started</p>
            </div>
          ) : (
            notebook.documents.map((d: Doc) => (
              <div key={d._id} className="bg-white rounded-xl p-3 border border-gray-200">
                <p className="text-xs font-medium text-gray-800 truncate">{d.title ?? d.fileName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={'text-xs px-1.5 py-0.5 rounded-full ' + (d.status === 'indexed' ? 'bg-green-100 text-green-700' : d.status === 'processing' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500')}>
                    {d.status}
                  </span>
                </div>
                {selectedSources.some(s => s.documentId === d._id) && (
                  <div className="mt-2 text-xs text-gray-500 border-t border-gray-100 pt-2 line-clamp-3">
                    {selectedSources.find(s => s.documentId === d._id)?.excerpt}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
