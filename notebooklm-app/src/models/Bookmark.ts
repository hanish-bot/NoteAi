import mongoose, { Schema, Document } from 'mongoose'

export interface IBookmark extends Document {
  userId: mongoose.Types.ObjectId
  notebookId?: mongoose.Types.ObjectId
  conversationId?: mongoose.Types.ObjectId
  query: string
  content: string
  sources: Array<{ documentId: string; title: string; excerpt: string }>
  note?: string
}

const BookmarkSchema = new Schema<IBookmark>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    notebookId: { type: Schema.Types.ObjectId, ref: 'Notebook' },
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    query: { type: String, required: true },
    content: { type: String, required: true },
    sources: [{
      documentId: String,
      title: String,
      excerpt: String,
      _id: false,
    }],
    note: String,
  },
  { timestamps: true }
)

BookmarkSchema.index({ userId: 1, createdAt: -1 })

export default mongoose.models.Bookmark || mongoose.model<IBookmark>('Bookmark', BookmarkSchema)
