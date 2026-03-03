import mongoose, { Schema, Document } from 'mongoose'

export interface IConversationDocument extends Document {
  notebookId: mongoose.Types.ObjectId
  userId: mongoose.Types.ObjectId
  title?: string
}

const ConversationSchema = new Schema<IConversationDocument>(
  {
    notebookId: { type: Schema.Types.ObjectId, ref: 'Notebook', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'New Conversation' },
  },
  { timestamps: true }
)

ConversationSchema.index({ notebookId: 1 })
ConversationSchema.index({ userId: 1 })

export default mongoose.models.Conversation || mongoose.model<IConversationDocument>('Conversation', ConversationSchema)
