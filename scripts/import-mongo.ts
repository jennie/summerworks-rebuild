// Usage: npx tsx scripts/import-mongo.ts /path/to/sw_stories.json /path/to/sw_shows.json

import { readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

interface MongoStoryDoc {
  _id: { $oid: string } | string
  generation?: number
  round?: number
  room?: string
  flags?: string | string[]
  image?: string
  logemo?: number
  coopcomp?: number
  text?: string
  options?: Array<{
    text?: string
    reqFlags?: string[]
    reqLogemo?: number
    reqCoopcomp?: number
    setFlags?: string[]
    setLogemo?: number
    setCoopcomp?: number
    end?: boolean
  }>
  tally?: Record<string, number>
}

interface MongoShowDoc {
  _id: { $oid: string } | string
  name?: string
  description?: string
  room?: string
  key?: string
  days?: number[]
  valid?: boolean
}

function extractMongoId(id: { $oid: string } | string): string {
  return typeof id === 'string' ? id : id.$oid
}

function normalizeFlags(flags: string | string[] | undefined): string[] {
  if (!flags) return []
  if (typeof flags === 'string') return flags ? [flags] : []
  return flags
}

async function main() {
  const [storiesPath, showsPath] = process.argv.slice(2)

  if (!storiesPath || !showsPath) {
    console.error('Usage: npx tsx scripts/import-mongo.ts <stories.json> <shows.json>')
    process.exit(1)
  }

  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error('DATABASE_URL is not set. Provide it via environment or .env file.')
    process.exit(1)
  }

  const sql = neon(databaseUrl)

  const storiesRaw: MongoStoryDoc[] = JSON.parse(readFileSync(storiesPath, 'utf-8'))
  const showsRaw: MongoShowDoc[] = JSON.parse(readFileSync(showsPath, 'utf-8'))

  let storyCount = 0
  for (const doc of storiesRaw) {
    const mongoId = extractMongoId(doc._id)
    const flags = normalizeFlags(doc.flags)
    const options = JSON.stringify(doc.options ?? [])
    const tally = JSON.stringify(doc.tally ?? {})

    await sql`
      INSERT INTO stories (mongo_id, generation, round, room, flags, image, logemo, coopcomp, text, options, tally)
      VALUES (
        ${mongoId},
        ${doc.generation ?? 0},
        ${doc.round ?? 0},
        ${doc.room ?? ''},
        ${flags},
        ${doc.image ?? 'img_tbd'},
        ${doc.logemo ?? 0},
        ${doc.coopcomp ?? 0},
        ${doc.text ?? 'PLACEHOLDER'},
        ${options}::jsonb,
        ${tally}::jsonb
      )
      ON CONFLICT (mongo_id) DO NOTHING
    `
    storyCount++
  }

  let showCount = 0
  for (const doc of showsRaw) {
    const mongoId = extractMongoId(doc._id)

    await sql`
      INSERT INTO shows (mongo_id, name, description, room, key, days, valid)
      VALUES (
        ${mongoId},
        ${doc.name ?? ''},
        ${doc.description ?? ''},
        ${doc.room ?? ''},
        ${doc.key ?? null},
        ${doc.days ?? []},
        ${doc.valid ?? false}
      )
      ON CONFLICT (mongo_id) DO NOTHING
    `
    showCount++
  }

  console.log(`Imported ${storyCount} stories, ${showCount} shows`)
}

main().catch((err) => {
  console.error('Import failed:', err)
  process.exit(1)
})
