/**
 * Seed admin user for NoteAI.
 * Run: npx tsx --env-file=.env.local scripts/seed-admin.ts
 *
 * Creates:
 *   Email:    admin@noteai.com
 *   Password: Admin@123
 *   Role:     admin
 */
import { config } from 'dotenv'
config({ path: '.env.local' })

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const ADMIN_EMAIL = 'admin@noteai.com'
const ADMIN_PASSWORD = 'Admin@123'
const ADMIN_NAME = 'Admin'

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri || uri.includes('REPLACE_ME')) {
    console.error('ERROR: MONGODB_URI is not set in .env.local')
    process.exit(1)
  }

  await mongoose.connect(uri)
  console.log('Connected to MongoDB')

  const db = mongoose.connection.db!

  const existing = await db.collection('users').findOne({ email: ADMIN_EMAIL })
  if (existing) {
    console.log(`Admin user already exists: ${ADMIN_EMAIL}`)
    await mongoose.disconnect()
    return
  }

  const hashed = await bcrypt.hash(ADMIN_PASSWORD, 10)
  await db.collection('users').insertOne({
    email: ADMIN_EMAIL,
    name: ADMIN_NAME,
    password: hashed,
    role: 'admin',
    createdAt: new Date(),
    updatedAt: new Date(),
  })

  console.log('✓ Admin user created successfully!')
  console.log(`  Email:    ${ADMIN_EMAIL}`)
  console.log(`  Password: ${ADMIN_PASSWORD}`)
  console.log(`  Role:     admin`)

  await mongoose.disconnect()
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
