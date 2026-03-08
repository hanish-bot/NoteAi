import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Doc from '@/models/Document'
import Notebook from '@/models/Notebook'
import { uploadFileToS3 } from '@/lib/s3'
import { processDocument } from '@/lib/document-processor'

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const title = formData.get('title') as string
    const notebookId = formData.get('notebookId') as string | null
    const semester = formData.get('semester') ? Number(formData.get('semester')) : undefined
    const subject = formData.get('subject') as string | null
    const chapter = formData.get('chapter') as string | null
    const tags = formData.get('tags') ? JSON.parse(formData.get('tags') as string) : []

    if (!file || !title) {
      return NextResponse.json({ error: 'file and title are required' }, { status: 400 })
    }

    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Unsupported file type. Use PDF, DOCX, TXT, or PPTX.' }, { status: 400 })
    }

    const MAX_SIZE = 10 * 1024 * 1024 // 10 MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large. Maximum size is 10 MB.' }, { status: 400 })
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
    const fileTypeMap: Record<string, 'pdf' | 'docx' | 'txt' | 'pptx'> = {
      pdf: 'pdf', txt: 'txt', docx: 'docx', pptx: 'pptx',
    }
    const fileType = fileTypeMap[ext] || 'pdf'

    const userId = session.user.id
    const key = `documents/${userId}/${Date.now()}-${file.name}`

    // Read file into buffer (needed for text extraction)
    const buffer = Buffer.from(await file.arrayBuffer())

    // Upload to S3 if configured
    let storageUrl = `local://${key}`
    if (process.env.AWS_BUCKET && process.env.AWS_ACCESS_KEY_ID !== 'REPLACE_ME') {
      storageUrl = await uploadFileToS3(file, key)
    }

    // Save document record to MongoDB
    await connectDB()
    const doc = await Doc.create({
      title,
      fileName: file.name,
      fileType,
      semester,
      subject,
      chapter,
      uploadedBy: userId,
      ...(notebookId && { notebookId }),
      storageUrl,
      tags,
      status: 'processing',
    })

    // Link doc to notebook's documents array
    if (notebookId) {
      await Notebook.findByIdAndUpdate(notebookId, { $addToSet: { documents: doc._id } })
    }

    // Process document inline (non-blocking — fire and forget)
    // We don't await so the API returns quickly; status is updated when done
    processDocument({
      documentId: doc._id.toString(),
      buffer,
      fileType,
      title,
      semester,
      subject: subject ?? undefined,
      chapter: chapter ?? undefined,
      notebookId: notebookId ?? undefined,
    })
      .then(async ({ chunks }) => {
        await Doc.findByIdAndUpdate(doc._id, { status: 'indexed', totalChunks: chunks })
      })
      .catch(async (err) => {
        console.error('Document processing error:', err)
        await Doc.findByIdAndUpdate(doc._id, { status: 'failed' })
      })

    return NextResponse.json({ success: true, documentId: doc._id }, { status: 201 })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
