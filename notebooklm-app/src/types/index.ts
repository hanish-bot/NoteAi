export interface IUser {
  _id: string
  email: string
  name: string
  role: 'student' | 'teacher' | 'admin'
  department?: string
  semester?: number
}

export interface INotebook {
  _id: string
  name: string
  description?: string
  ownerId: string
  semester?: number
  subject?: string
  documents: string[]
  isShared: boolean
  createdAt: Date
  updatedAt: Date
}

export interface IDocument {
  _id: string
  title: string
  fileName: string
  fileType: 'pdf' | 'docx' | 'txt' | 'pptx'
  semester?: number
  subject?: string
  chapter?: string
  uploadedBy: string
  notebookId?: string
  storageUrl: string
  status: 'uploading' | 'processing' | 'indexed' | 'failed'
  totalChunks: number
  tags: string[]
}

export interface IMessage {
  _id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  sources: Array<{ documentId: string; title: string; excerpt: string }>
  usedChunkIds?: string[]
  createdAt: Date
}

export interface IConversation {
  _id: string
  notebookId: string
  userId: string
  title?: string
  createdAt: Date
}

export interface IFeedback {
  _id: string
  messageId: string
  userId: string
  query: string
  answer: string
  rating: number
  comment?: string
  usedChunkIds: string[]
  usedDocumentIds: string[]
  isGoodExample: boolean
  isFlagged: boolean
}
