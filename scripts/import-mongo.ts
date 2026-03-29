/**
 * Import stories and shows from JSON files (converted from BSON) into MongoDB.
 *
 * Usage:
 *   MONGODB_URI=mongodb+srv://... npx tsx scripts/import-mongo.ts /path/to/stories.json /path/to/shows.json
 *
 * The JSON files should be arrays of documents as produced by:
 *   python3 -c "import bson,json; ..."
 */

import { MongoClient } from 'mongodb'
import { readFileSync } from 'fs'

async function main() {
  const [storiesPath, showsPath] = process.argv.slice(2)

  if (!storiesPath) {
    console.error('Usage: npx tsx scripts/import-mongo.ts <stories.json> [shows.json]')
    process.exit(1)
  }

  const uri = process.env.MONGODB_URI
  if (!uri) {
    console.error('MONGODB_URI environment variable is required')
    process.exit(1)
  }

  const client = new MongoClient(uri)
  await client.connect()
  const db = client.db()

  // Import stories
  const storiesRaw = JSON.parse(readFileSync(storiesPath, 'utf-8'))
  const stories = Array.isArray(storiesRaw) ? storiesRaw : [storiesRaw]

  for (const story of stories) {
    // Normalize flags: string -> array
    if (typeof story.flags === 'string') {
      story.flags = story.flags ? [story.flags] : []
    }

    // Normalize option keys from legacy set_flag -> setFlags etc.
    if (Array.isArray(story.options)) {
      story.options = story.options.filter(Boolean).map((opt: Record<string, unknown>) => ({
        text: opt.text ?? '',
        reqFlags: normalizeStringOrArray(opt.req_flags ?? opt.reqFlags),
        reqLogemo: asNumber(opt.req_logemo ?? opt.reqLogemo),
        reqCoopcomp: asNumber(opt.req_coopcomp ?? opt.reqCoopcomp),
        setFlags: normalizeStringOrArray(opt.set_flags ?? opt.setFlags ?? opt.set_flag),
        setLogemo: asNumber(opt.set_logemo ?? opt.setLogemo),
        setCoopcomp: asNumber(opt.set_coopcomp ?? opt.setCoopcomp),
        end: opt.end ?? undefined,
      }))
    }

    story.generation = asNumber(story.generation) ?? 0
    story.round = asNumber(story.round) ?? 0
    story.logemo = asNumber(story.logemo) ?? 0
    story.coopcomp = asNumber(story.coopcomp) ?? 0
  }

  const storiesResult = await db.collection('stories').insertMany(stories, { ordered: false }).catch(handleBulkError)
  console.log(`Imported ${storiesResult?.insertedCount ?? 0} stories`)

  // Import shows
  if (showsPath) {
    const showsRaw = JSON.parse(readFileSync(showsPath, 'utf-8'))
    const shows = Array.isArray(showsRaw) ? showsRaw : [showsRaw]

    for (const show of shows) {
      if (!show.valid && show.name && show.room && show.description) {
        show.valid = true
      }
    }

    const showsResult = await db.collection('shows').insertMany(shows, { ordered: false }).catch(handleBulkError)
    console.log(`Imported ${showsResult?.insertedCount ?? 0} shows`)
  }

  await client.close()
  console.log('Done.')
}

function normalizeStringOrArray(val: unknown): string[] | undefined {
  if (Array.isArray(val)) return val as string[]
  if (typeof val === 'string' && val) return [val]
  return undefined
}

function asNumber(val: unknown): number | undefined {
  if (val == null) return undefined
  const n = Number(val)
  return isNaN(n) ? undefined : n
}

function handleBulkError(err: unknown) {
  if (err && typeof err === 'object' && 'insertedCount' in err) {
    return err as { insertedCount: number }
  }
  throw err
}

main()
