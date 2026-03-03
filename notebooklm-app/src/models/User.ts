import mongoose, { Schema, Document, SaveOptions } from 'mongoose'
import bcrypt from 'bcryptjs'

export interface IUserDocument extends Document {
  email: string
  name: string
  password: string
  role: 'student' | 'teacher' | 'admin'
  department?: string
  semester?: number
  comparePassword(candidate: string): Promise<boolean>
}

const UserSchema = new Schema<IUserDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
    department: { type: String },
    semester: { type: Number },
  },
  { timestamps: true }
)

UserSchema.pre('save', async function (this: IUserDocument, _opts: SaveOptions) {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 10)
})

UserSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password)
}

export default mongoose.models.User || mongoose.model<IUserDocument>('User', UserSchema)
