import { MongoClient, ObjectId } from 'mongodb'
import type { Game, Story, Show, Square } from '../../../src/engine/types'

let cachedClient: MongoClient | null = null

async function getDb() {
  if (!cachedClient) {
    cachedClient = new MongoClient(process.env.MONGODB_URI!)
    await cachedClient.connect()
  }
  return cachedClient.db()
}

export async function loadGame(gameId: string): Promise<Game> {
  const db = await getDb()
  const row = await db.collection('games').findOne({ _id: gameId as unknown as ObjectId })
  if (!row) throw new Error('Game not found')
  return docToGame(row)
}

export async function loadStories(): Promise<Story[]> {
  const db = await getDb()
  const rows = await db.collection('stories').find().toArray()
  return rows.map(docToStory)
}

export async function loadShows(): Promise<Show[]> {
  const db = await getDb()
  const rows = await db.collection('shows').find({ valid: true }).toArray()
  return rows.map(docToShow)
}

export async function saveGame(game: Game): Promise<void> {
  const db = await getDb()
  const { id, ...rest } = gameToDoc(game)
  await db.collection('games').updateOne(
    { _id: id as unknown as ObjectId },
    { $set: rest },
  )
}

export async function insertGame(game: Game): Promise<void> {
  const db = await getDb()
  const doc = gameToDoc(game)
  await db.collection('games').insertOne({ _id: doc.id as unknown as ObjectId, ...doc })
}

function gameToDoc(game: Game) {
  return {
    id: game.id,
    players: game.players,
    names: game.names,
    generation: game.generation,
    round: game.round,
    turn: game.turn,
    square: game.square,
    rooms: game.rooms,
    room: game.room,
    roomHistory: game.roomHistory,
    storySnapshot: game.story,
    showSnapshot: game.show,
    seenShowIds: game.seenShowIds,
    decisions: game.decisions,
    logemo: game.logemo,
    coopcomp: game.coopcomp,
    flags: game.flags,
    resultBlurb: game.resultBlurb,
    roles: game.roles,
    createdAt: game.createdAt,
  }
}

function docToGame(doc: Record<string, unknown>): Game {
  return {
    id: String(doc._id ?? doc.id),
    players: doc.players as number,
    names: (doc.names ?? []) as string[],
    generation: doc.generation as number,
    round: doc.round as number,
    turn: doc.turn as number,
    square: doc.square as Square,
    rooms: (doc.rooms ?? []) as string[],
    room: (doc.room as string) ?? null,
    roomHistory: (doc.roomHistory ?? []) as string[][],
    story: (doc.storySnapshot as Story) ?? null,
    show: (doc.showSnapshot as Show) ?? null,
    seenShowIds: (doc.seenShowIds ?? []) as string[],
    decisions: (doc.decisions ?? []) as Game['decisions'],
    logemo: doc.logemo as number,
    coopcomp: doc.coopcomp as number,
    flags: (doc.flags ?? []) as string[],
    resultBlurb: (doc.resultBlurb as string) ?? null,
    roles: (doc.roles as Game['roles']) ?? null,
    createdAt: String(doc.createdAt ?? new Date().toISOString()),
  }
}

function docToStory(doc: Record<string, unknown>): Story {
  const flags = doc.flags
  let flagsArr: string[]
  if (Array.isArray(flags)) {
    flagsArr = flags as string[]
  } else if (typeof flags === 'string' && flags) {
    flagsArr = [flags]
  } else {
    flagsArr = []
  }

  return {
    id: String(doc._id),
    generation: (doc.generation as number) ?? 0,
    round: (doc.round as number) ?? 0,
    room: (doc.room as string) ?? '',
    flags: flagsArr,
    image: (doc.image as string) ?? 'img_tbd',
    logemo: (doc.logemo as number) ?? 0,
    coopcomp: (doc.coopcomp as number) ?? 0,
    text: (doc.text as string) ?? '',
    options: (doc.options ?? []) as Story['options'],
    tally: (doc.tally ?? {}) as Record<string, number>,
  }
}

function docToShow(doc: Record<string, unknown>): Show {
  return {
    id: String(doc._id),
    name: (doc.name as string) ?? '',
    description: (doc.description as string) ?? '',
    room: (doc.room as string) ?? '',
    key: (doc.key as string) ?? undefined,
    days: (doc.days ?? []) as number[],
    valid: (doc.valid as boolean) ?? false,
  }
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export function corsJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

export function corsError(message: string, status: number): Response {
  return corsJson({ error: message }, status)
}

export function corsOptions(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}
