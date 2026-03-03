import mongoose, { Schema, Document } from 'mongoose'

export interface IMessageDocument extends Document {
  conversationId: mongoose.Types.ObjectId
  role: 'user' | 'assistant'
  content: string
  sources: Array<{ documentId: string; title: string; excerpt: string }>
  usedChunkIds: string[]
  userQuery?: string  // stored on assistant messages to link back to user's question
}

const MessageSchema = new Schema<IMessageDocument>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    sources: [{
      documentId: String,
      title: String,
      excerpt: String,
      _id: false,
    }],
    usedChunkIds: [String],
    userQuery: String,
  },
  { timestamps: true }
)

MessageSchema.index({ conversationId: 1, createdAt: 1 })

export default mongoose.models.Message || mongoose.model<IMessageDocument>('Message', MessageSchema)
