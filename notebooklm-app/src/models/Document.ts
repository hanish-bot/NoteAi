import mongoose, { Schema, Document } from 'mongoose'

export interface IDocumentChunk {
  chunkIndex: number
  text: string
  tokens: number
  pageStart?: number
  pageEnd?: number
  vectorId: string
  positiveRatings: number
  negativeRatings: number
  qualityFlag: 'ok' | 'low'
}

export interface IDocumentModel extends Document {
  title: string
  fileName: string
  fileType: 'pdf' | 'docx' | 'txt' | 'pptx'
  semester?: number
  subject?: string
  chapter?: string
  uploadedBy: mongoose.Types.ObjectId
  notebookId?: mongoose.Types.ObjectId
  storageUrl: string
  status: 'uploading' | 'processing' | 'indexed' | 'failed'
  totalChunks: number
  tags: string[]
}

const DocumentChunkSchema = new Schema<IDocumentChunk>({
  chunkIndex: { type: Number, required: true },
  text: { type: String, required: true },
  tokens: { type: Number, default: 0 },
  pageStart: Number,
  pageEnd: Number,
  vectorId: { type: String, required: true },
  positiveRatings: { type: Number, default: 0 },
  negativeRatings: { type: Number, default: 0 },
  qualityFlag: { type: String, enum: ['ok', 'low'], default: 'ok' },
}, { _id: false })

const DocumentSchema = new Schema<IDocumentModel>(
  {
    title: { type: String, required: true },
    fileName: { type: String, required: true },
    fileType: { type: String, enum: ['pdf', 'docx', 'txt', 'pptx'], required: true },
    semester: Number,
    subject: String,
    chapter: String,
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notebookId: { type: Schema.Types.ObjectId, ref: 'Notebook' },
    storageUrl: { type: String, required: true },
    status: { type: String, enum: ['uploading', 'processing', 'indexed', 'failed'], default: 'uploading' },
    totalChunks: { type: Number, default: 0 },
    tags: [String],
  },
  { timestamps: true }
)

// Indexes for efficient queries
DocumentSchema.index({ semester: 1, subject: 1 })
DocumentSchema.index({ notebookId: 1 })
DocumentSchema.index({ uploadedBy: 1 })

export const DocChunk = mongoose.models.DocChunk || mongoose.model('DocChunk', new Schema({
  documentId: { type: Schema.Types.ObjectId, ref: 'Doc', required: true },
  chunkIndex: Number,
  text: String,
  tokens: Number,
  pageStart: Number,
  pageEnd: Number,
  vectorId: String,
  positiveRatings: { type: Number, default: 0 },
  negativeRatings: { type: Number, default: 0 },
  qualityFlag: { type: String, enum: ['ok', 'low'], default: 'ok' },
}, { timestamps: true }))

export default mongoose.models.Doc || mongoose.model<IDocumentModel>('Doc', DocumentSchema)
