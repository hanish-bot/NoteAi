import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Doc from '@/models/Document'
import { uploadFileToS3 } from '@/lib/s3'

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

    const allowedTypes = ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Unsupported file type' }, { status: 400 })
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'bin'
    const fileTypeMap: Record<string, 'pdf' | 'docx' | 'txt' | 'pptx'> = {
      pdf: 'pdf', txt: 'txt', docx: 'docx', pptx: 'pptx',
    }
    const fileType = fileTypeMap[ext] || 'pdf'

    const userId = (session.user as any).id
    const key = `documents/${userId}/${Date.now()}-${file.name}`

    let storageUrl = `local://${key}` // fallback if S3 not configured
    if (process.env.AWS_BUCKET && process.env.AWS_ACCESS_KEY_ID !== 'REPLACE_ME') {
      storageUrl = await uploadFileToS3(file, key)
    }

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

    // Trigger N8N workflow (non-blocking)
    const n8nUrl = process.env.N8N_WEBHOOK_URL
    if (n8nUrl) {
      fetch(`${n8nUrl}/document-upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: doc._id.toString(), storageUrl, fileName: file.name, fileType }),
      }).catch(() => {}) // fire-and-forget
    }

    return NextResponse.json({ success: true, documentId: doc._id }, { status: 201 })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}
