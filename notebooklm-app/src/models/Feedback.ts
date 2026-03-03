import mongoose, { Schema, Document } from 'mongoose'

export interface IFeedbackDocument extends Document {
  messageId: mongoose.Types.ObjectId
  userId: mongoose.Types.ObjectId
  query: string
  answer: string
  rating: number
  comment?: string
  usedChunkIds: string[]
  usedDocumentIds: string[]
  isGoodExample: boolean
  isFlagged: boolean
}

const FeedbackSchema = new Schema<IFeedbackDocument>(
  {
    messageId: { type: Schema.Types.ObjectId, ref: 'Message', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    query: { type: String, required: true },
    answer: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: String,
    usedChunkIds: [String],
    usedDocumentIds: [String],
    isGoodExample: { type: Boolean, default: false },
    isFlagged: { type: Boolean, default: false },
  },
  { timestamps: true }
)

FeedbackSchema.index({ isGoodExample: 1, rating: -1 })
FeedbackSchema.index({ isFlagged: 1 })

export default mongoose.models.Feedback || mongoose.model<IFeedbackDocument>('Feedback', FeedbackSchema)
