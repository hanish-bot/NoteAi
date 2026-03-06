import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Book from '@/models/Book'
import { uploadFileToS3 } from '@/lib/s3'
import { processDocument } from '@/lib/document-processor'

// GET: list all books
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await connectDB()
  const books = await Book.find().sort({ createdAt: -1 }).lean()
  return NextResponse.json({ books })
}

// POST: add a new reference book (with optional PDF upload)
export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const contentType = req.headers.get('content-type') || ''
  let title = '', author = '', isbn = '', description = ''
  let relevantSubjects: string[] = []
  let semester: number | undefined
  let file: File | null = null

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData()
    title = formData.get('title') as string
    author = (formData.get('author') as string) || ''
    isbn = (formData.get('isbn') as string) || ''
    description = (formData.get('description') as string) || ''
    semester = formData.get('semester') ? Number(formData.get('semester')) : undefined
    relevantSubjects = formData.get('subjects')
      ? JSON.parse(formData.get('subjects') as string)
      : []
    file = formData.get('file') as File | null
  } else {
    const body = await req.json()
    title = body.title
    author = body.author || ''
    isbn = body.isbn || ''
    description = body.description || ''
    semester = body.semester
    relevantSubjects = body.relevantSubjects || []
  }

  if (!title) return NextResponse.json({ error: 'title is required' }, { status: 400 })

  const userId = (session.user as any).id
  await connectDB()

  let storageUrl: string | undefined

  const book = await Book.create({
    title, author, isbn, description, relevantSubjects, semester,
    addedBy: userId,
    status: file ? 'processing' : 'indexed',
    storageUrl,
  })

  // If file uploaded, process and index it
  if (file) {
    const buffer = Buffer.from(await file.arrayBuffer())
    const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf'
    const fileType = (['pdf', 'docx', 'txt'] as const).find(t => t === ext) || 'pdf'

    if (process.env.AWS_BUCKET && process.env.AWS_ACCESS_KEY_ID !== 'REPLACE_ME') {
      storageUrl = await uploadFileToS3(file, `books/${userId}/${Date.now()}-${file.name}`)
      await Book.findByIdAndUpdate(book._id, { storageUrl })
    }

    processDocument({
      documentId: book._id.toString(),
      buffer,
      fileType,
      title: `[Book] ${title}`,
      semester,
      subject: relevantSubjects[0],
    })
      .then(async ({ chunks }) => {
        await Book.findByIdAndUpdate(book._id, { status: 'indexed', totalChunks: chunks })
      })
      .catch(async () => {
        await Book.findByIdAndUpdate(book._id, { status: 'failed' })
      })
  }

  return NextResponse.json({ book }, { status: 201 })
}
