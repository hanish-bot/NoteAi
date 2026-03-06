import mongoose, { Schema, Document } from 'mongoose'

export interface INotebookDocument extends Document {
  name: string
  description?: string
  ownerId: mongoose.Types.ObjectId
  semester?: number
  subject?: string
  documents: mongoose.Types.ObjectId[]
  isShared: boolean
  isPublic: boolean
}

const NotebookSchema = new Schema<INotebookDocument>(
  {
    name: { type: String, required: true },
    description: String,
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    semester: Number,
    subject: String,
    documents: [{ type: Schema.Types.ObjectId, ref: 'Doc' }],
    isShared: { type: Boolean, default: false },
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
)

NotebookSchema.index({ ownerId: 1 })
NotebookSchema.index({ isPublic: 1 })

export default mongoose.models.Notebook || mongoose.model<INotebookDocument>('Notebook', NotebookSchema)
