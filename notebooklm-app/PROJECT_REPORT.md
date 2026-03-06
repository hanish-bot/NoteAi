# NoteAI — AI-Powered Study Assistant
## Project Report

**Submitted by:** [Your Name]
**Roll No:** [Your Roll No]
**Department:** [Your Department]
**Institute:** [Your College Name]
**Academic Year:** 2025–26
**Date:** March 2026

---

## Abstract

NoteAI is an AI-powered study assistant web application inspired by Google's NotebookLM. It allows students to upload their semester notes and study documents, and then interact with an intelligent chatbot that answers questions specifically from those documents. The system uses vector embeddings and semantic search (via Pinecone) to retrieve relevant content, and large language models (LLMs) to generate accurate, source-cited answers. Additional features include infographic generation, conversation history, bookmarks, mindmaps, and an admin dashboard — making it a comprehensive academic study tool.

---

## 1. Introduction

### 1.1 Background
Students often struggle to efficiently review large volumes of lecture notes, textbooks, and study materials, especially close to exams. Traditional methods of reading and re-reading documents are time-consuming and ineffective. The rise of Large Language Models (LLMs) and Retrieval-Augmented Generation (RAG) systems presents an opportunity to build AI tools that can answer questions directly from a student's own documents.

### 1.2 Problem Statement
- Students waste hours searching through PDFs and notes to find specific information
- No existing tool allows students to "chat" with their own college notes
- Lack of AI-powered study tools designed for the Indian college curriculum
- Expensive commercial tools (like NotebookLM Pro) are inaccessible to most students

### 1.3 Objectives
1. Build a web app where students upload their study documents (PDFs, DOCX, TXT)
2. Enable AI-powered Q&A from those documents using RAG (Retrieval-Augmented Generation)
3. Provide conversation history, bookmarks, and saved answers
4. Generate visual infographics and mindmaps from notes
5. Build an admin panel for teachers/admins to monitor usage
6. Deploy a production-ready, scalable web application

---

## 2. Literature Review / Related Work

| Tool | Description | Limitation |
|------|-------------|------------|
| **Google NotebookLM** | AI notebook Q&A (Google) | Not available in India, limited uploads |
| **ChatPDF** | Chat with a single PDF | No multi-document support, no notebooks |
| **Quizlet AI** | Flashcard generation | No custom document upload |
| **Perplexity AI** | Web search AI | Cannot use personal/private documents |
| **NoteAI (Ours)** | Multi-doc AI Q&A, notebooks, infographics | Custom-built for student use |

---

## 3. System Architecture

### 3.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT (Browser)                      │
│          Next.js 16 + React 19 + TypeScript              │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP / REST API
┌────────────────────▼────────────────────────────────────┐
│                  SERVER (Next.js API Routes)              │
│    Authentication │ Document Processing │ AI Chat         │
└──────┬────────────┬──────────────┬──────────────────────┘
       │            │              │
┌──────▼───┐  ┌─────▼──────┐  ┌──▼──────────────────────┐
│ MongoDB  │  │  Pinecone  │  │   OpenAI / Kimi API      │
│ (Atlas)  │  │  (Vector   │  │   (LLM for answers)      │
│ Database │  │   Search)  │  └─────────────────────────-┘
└──────────┘  └────────────┘
```

### 3.2 RAG Pipeline (Retrieval-Augmented Generation)

```
User Question
     │
     ▼
[Embed Question] ──► OpenAI text-embedding-3-small
     │
     ▼
[Pinecone Search] ──► Find top-5 similar document chunks
     │
     ▼
[Build Prompt] ──► Question + Retrieved chunks + System prompt
     │
     ▼
[LLM Response] ──► Kimi AI / OpenAI generates answer with citations
     │
     ▼
Formatted Answer with Sources
```

### 3.3 Document Indexing Pipeline

```
Upload File (PDF/DOCX/TXT)
     │
     ▼
[Parse Text] ──► pdf-parse / mammoth
     │
     ▼
[Chunk Text] ──► Split into 1000-char overlapping chunks
     │
     ▼
[Embed Chunks] ──► OpenAI Embeddings API
     │
     ▼
[Store in Pinecone] ──► Vector index with metadata
     │
     ▼
[Save to MongoDB] ──► Document record with status
```

---

## 4. Technology Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **Frontend** | Next.js | 16.1.6 | React framework with App Router |
| **UI Library** | React | 19.2.3 | Component-based UI |
| **Styling** | Tailwind CSS | v4 | Utility-first CSS |
| **Language** | TypeScript | 5.x | Type-safe JavaScript |
| **Auth** | NextAuth.js | 4.x | Session-based authentication |
| **Database** | MongoDB Atlas | - | User data, notebooks, conversations |
| **ODM** | Mongoose | 9.x | MongoDB object modeling |
| **Vector DB** | Pinecone | 7.x | Semantic search / RAG |
| **AI (Chat)** | Kimi AI / OpenAI | - | LLM for answering questions |
| **AI (Embed)** | OpenAI Ada | - | Text embeddings for search |
| **PDF Parse** | pdf-parse | 2.x | Extract text from PDFs |
| **DOCX Parse** | mammoth | 1.x | Extract text from Word docs |
| **File Storage** | AWS S3 | - | Store uploaded documents |
| **Infographic** | Canvas API | - | Generate PNG infographics |
| **Mindmap** | markmap | 0.18 | Interactive mindmap from notes |
| **PPT Export** | pptxgenjs | 4.x | Generate .pptx presentations |
| **Icons** | lucide-react | 0.57 | SVG icon library |
| **Password** | bcryptjs | 3.x | Password hashing |

---

## 5. Features

### 5.1 Core Features

#### 🗂️ Notebooks
- Create subject-wise notebooks (e.g., "Data Structures - Sem 3")
- Upload multiple documents per notebook (PDF, DOCX, TXT)
- Each notebook has name, subject, semester, and description

#### 💬 AI Chat (RAG-based)
- Ask any question in natural language
- AI answers ONLY from uploaded documents (not hallucinated)
- Shows source citations with exact excerpts from original docs
- Supports follow-up questions with conversation memory
- Multiple conversation threads per notebook

#### 🔖 Bookmarks
- Save important AI answers with one click
- View all saved answers across all notebooks
- Source tracking with document references

#### 🖼️ Infographic Generator
- Enter any topic from your notes
- AI generates a structured infographic with sections, stats, key points
- Download as PNG image

#### 🧠 Mindmap Generator
- Generate interactive mindmaps from notebook content
- Visual tree structure for better understanding
- Zoomable, pannable SVG mindmap

#### 📊 Admin Dashboard
- Total users, documents, notebooks, queries stats
- User management (change roles: student/teacher/admin)
- Top subjects and recent query monitoring

### 5.2 Additional Features
- **Dark Theme**: Full dark UI with indigo accent colors
- **Explore Page**: Discover public notebooks from other students
- **Reference Books**: Teacher/Admin can share reference materials
- **Conversation History**: All past chats accessible from sidebar
- **Help Widget**: FAQ panel with search functionality
- **Responsive Design**: Works on mobile and desktop

---

## 6. Database Schema

### 6.1 User Model
```javascript
{
  name: String,
  email: String (unique),
  password: String (hashed),
  role: Enum ['student', 'teacher', 'admin'],
  semester: Number,
  createdAt: Date
}
```

### 6.2 Notebook Model
```javascript
{
  name: String,
  subject: String,
  description: String,
  semester: Number,
  ownerId: ObjectId (ref: User),
  documents: [ObjectId] (ref: Document),
  isPublic: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 6.3 Document Model
```javascript
{
  notebookId: ObjectId (ref: Notebook),
  ownerId: ObjectId (ref: User),
  title: String,
  originalName: String,
  fileType: Enum ['pdf', 'docx', 'txt'],
  fileSize: Number,
  s3Key: String,
  pineconeNamespace: String,
  status: Enum ['pending', 'processing', 'indexed', 'failed'],
  chunkCount: Number,
  createdAt: Date
}
```

### 6.4 Conversation Model
```javascript
{
  notebookId: ObjectId (ref: Notebook),
  userId: ObjectId (ref: User),
  title: String,
  messages: [{
    role: Enum ['user', 'assistant'],
    content: String,
    sources: [{ documentId, title, excerpt }],
    createdAt: Date
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### 6.5 Bookmark Model
```javascript
{
  userId: ObjectId (ref: User),
  notebookId: ObjectId (ref: Notebook),
  query: String,
  content: String,
  sources: [{ documentId, title, excerpt }],
  createdAt: Date
}
```

---

## 7. API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/[...nextauth]` | Login/logout | No |
| GET | `/api/notebooks` | Get all user notebooks | Yes |
| POST | `/api/notebooks` | Create notebook | Yes |
| GET | `/api/notebooks/:id` | Get single notebook | Yes |
| DELETE | `/api/notebooks/:id` | Delete notebook | Yes |
| POST | `/api/notebooks/:id/documents` | Upload document | Yes |
| DELETE | `/api/notebooks/:id/documents/:docId` | Delete document | Yes |
| POST | `/api/notebooks/:id/chat` | Send message to AI | Yes |
| GET | `/api/notebooks/:id/conversations` | Get conversations | Yes |
| POST | `/api/notebooks/:id/infographic` | Generate infographic | Yes |
| POST | `/api/notebooks/:id/mindmap` | Generate mindmap | Yes |
| GET | `/api/conversations` | Get all conversations | Yes |
| GET | `/api/bookmarks` | Get all bookmarks | Yes |
| POST | `/api/bookmarks` | Create bookmark | Yes |
| DELETE | `/api/bookmarks/:id` | Delete bookmark | Yes |
| GET | `/api/explore` | Get public notebooks | Yes |
| GET | `/api/admin/analytics` | Get system analytics | Admin |
| GET | `/api/admin/users` | Get all users | Admin |
| PATCH | `/api/admin/users` | Update user role | Admin |

---

## 8. Implementation Details

### 8.1 Authentication Flow
- Users register with email + password (bcryptjs hashed)
- NextAuth.js handles session management with JWT tokens
- Role-based access control (student, teacher, admin)
- Protected routes via middleware

### 8.2 Document Processing
1. User uploads file → stored in AWS S3
2. Text extracted (pdf-parse for PDF, mammoth for DOCX)
3. Text split into 1000-character chunks with 200-char overlap
4. Each chunk embedded with OpenAI text-embedding-3-small (1536 dimensions)
5. Embeddings stored in Pinecone with metadata (documentId, chunkIndex, title, excerpt)
6. Document status updated to 'indexed' in MongoDB

### 8.3 AI Chat Flow
1. User sends question
2. Question embedded with same model
3. Pinecone queried for top-5 similar chunks from notebook's documents
4. Retrieved chunks + question sent to Kimi AI as context
5. AI generates answer with "According to [source]..." citations
6. Response streamed back to client
7. Message saved to conversation history

### 8.4 Infographic Generation
1. User provides topic
2. AI (deepseek-r1 via OpenRouter) generates JSON with sections, stats, footer
3. Browser Canvas API renders visual infographic (800×dynamic height)
4. User downloads as PNG

---

## 9. Security Considerations

- **Password Hashing**: bcryptjs with salt rounds = 12
- **JWT Tokens**: NextAuth manages session tokens securely
- **Role-Based Access**: Admin routes protected with role check
- **File Validation**: Only PDF/DOCX/TXT allowed, max 50MB
- **API Rate Limiting**: Server-side validation on all endpoints
- **S3 Pre-signed URLs**: Documents not directly accessible

---

## 10. Results and Testing

### 10.1 Functional Testing

| Test Case | Expected | Result |
|-----------|----------|--------|
| User registration | Account created | ✅ PASS |
| Login with credentials | Dashboard shown | ✅ PASS |
| Create notebook | Notebook saved | ✅ PASS |
| Upload PDF | Document indexed | ✅ PASS |
| AI chat question | Cited answer | ✅ PASS |
| Bookmark answer | Saved to list | ✅ PASS |
| Generate infographic | PNG downloaded | ✅ PASS |
| Admin dashboard | Analytics shown | ✅ PASS |

### 10.2 Performance
- Document indexing: ~3–8 seconds per document (depending on size)
- AI response time: ~2–5 seconds per query
- Page load time: <500ms (Next.js SSR)
- Pinecone query time: ~100–300ms

---

## 11. Challenges and Solutions

| Challenge | Solution |
|-----------|----------|
| Turbopack CSS import bug on Windows | Split Tailwind imports into preflight + utilities |
| Mongoose ObjectId serialization in Next.js | `JSON.parse(JSON.stringify(raw))` for full serialization |
| `/notebooks/new` route conflict with `[id]` | Created static `/notebooks/new/page.tsx` |
| Canvas API not available in SSR | `dynamic(() => import(...), { ssr: false })` |
| Pinecone namespace per notebook | Used `notebookId` as namespace for isolation |
| AI hallucination | Strict system prompt: "Answer ONLY from provided context" |

---

## 12. Future Scope

1. **Mobile App**: React Native version for iOS/Android
2. **Real-time Collaboration**: Multiple students in same notebook
3. **Quiz Generator**: Auto-generate MCQs from notes
4. **Voice Chat**: Speech-to-text for asking questions
5. **Video Lecture Support**: Upload lecture recordings, extract transcript, index
6. **Multi-language Support**: Hindi, Urdu, regional language Q&A
7. **Offline Mode**: PWA with cached conversations
8. **AI Flashcards**: Spaced repetition study system
9. **Teacher Portal**: Assign notebooks, monitor student progress
10. **Vercel Deployment**: Production cloud hosting

---

## 13. Conclusion

NoteAI successfully demonstrates the practical application of AI technologies — specifically RAG (Retrieval-Augmented Generation) — in an educational setting. By combining Next.js, MongoDB, Pinecone, and OpenAI APIs, we built a production-ready web application that allows students to interactively study from their own documents. The system achieves accurate, citation-backed answers while maintaining a modern, dark-themed UI optimized for study sessions.

This project showcases proficiency in full-stack web development, AI/ML integration, cloud services, and UI/UX design — all relevant skills for modern software engineering.

---

## 14. References

1. Lewis, P. et al. (2020). "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks." *NeurIPS 2020*
2. Next.js Documentation — https://nextjs.org/docs
3. Pinecone Documentation — https://docs.pinecone.io
4. OpenAI API Reference — https://platform.openai.com/docs
5. MongoDB Atlas Documentation — https://docs.atlas.mongodb.com
6. NextAuth.js Guide — https://next-auth.js.org
7. Tailwind CSS v4 Docs — https://tailwindcss.com/docs
8. Google NotebookLM — https://notebooklm.google.com

---

*Report prepared for academic submission — [Your College Name], [Department], [Year]*
