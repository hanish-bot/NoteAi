import mongoose, { Schema, Document } from 'mongoose'

export interface IBook extends Document {
  title: string
  author?: string
  isbn?: string
  relevantSubjects: string[]
  semester?: number
  description?: string
  addedBy: mongoose.Types.ObjectId
  status: 'processing' | 'indexed' | 'failed'
  totalChunks: number
  storageUrl?: string
  createdAt: Date
}

const BookSchema = new Schema<IBook>(
  {
    title: { type: String, required: true },
    author: String,
    isbn: String,
    relevantSubjects: [String],
    semester: Number,
    description: String,
    addedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['processing', 'indexed', 'failed'], default: 'processing' },
    totalChunks: { type: Number, default: 0 },
    storageUrl: String,
  },
  { timestamps: true }
)

export default mongoose.models.Book || mongoose.model<IBook>('Book', BookSchema)
