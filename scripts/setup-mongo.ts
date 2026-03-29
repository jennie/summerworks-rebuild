/**
 * Create MongoDB collections and indexes for SummerWorks Adventure.
 *
 * Usage:
 *   MONGODB_URI=mongodb+srv://... npx tsx scripts/setup-mongo.ts
 */

import { MongoClient } from 'mongodb'

async function main() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    console.error('MONGODB_URI environment variable is required')
    process.exit(1)
  }

  const client = new MongoClient(uri)
  await client.connect()
  const db = client.db()

  // Create collections
  const collections = await db.listCollections().toArray()
  const names = collections.map((c) => c.name)

  if (!names.includes('games')) {
    await db.createCollection('games')
    console.log('Created collection: games')
  }

  if (!names.includes('stories')) {
    await db.createCollection('stories')
    console.log('Created collection: stories')
  }

  if (!names.includes('shows')) {
    await db.createCollection('shows')
    console.log('Created collection: shows')
  }

  // Create indexes
  await db.collection('stories').createIndex({ generation: 1 })
  await db.collection('stories').createIndex({ room: 1 })
  await db.collection('shows').createIndex({ room: 1 })
  await db.collection('shows').createIndex({ valid: 1 })
  await db.collection('games').createIndex({ square: 1 })
  console.log('Created indexes')

  await client.close()
  console.log('Done.')
}

main()
