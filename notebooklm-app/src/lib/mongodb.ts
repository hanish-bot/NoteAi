import mongoose from 'mongoose'

interface Cached {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

declare global {
  var mongoose: Cached
}

const cached: Cached = global.mongoose || { conn: null, promise: null }
global.mongoose = cached

export async function connectDB(): Promise<typeof mongoose> {
  const MONGODB_URI = process.env.MONGODB_URI
  if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable')
  }

  // If we have a live connection, reuse it
  if (cached.conn) {
    const state = cached.conn.connection.readyState
    if (state === 1) return cached.conn   // 1 = connected
    // Connection dropped — clear cache and reconnect
    cached.conn = null
    cached.promise = null
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 15000,
      maxPoolSize: 10,
      minPoolSize: 1,
      heartbeatFrequencyMS: 10000,
      retryWrites: true,
      retryReads: true,
    })
  }
  try {
    cached.conn = await cached.promise
  } catch (err) {
    cached.promise = null  // reset so next call retries
    cached.conn = null
    throw err
  }
  return cached.conn
}
