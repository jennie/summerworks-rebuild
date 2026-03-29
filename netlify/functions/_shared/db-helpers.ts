import { neon } from '@neondatabase/serverless'
import type { Game, Story, Show, Square } from '../../../src/engine/types'

export function getSql() {
  return neon(process.env.DATABASE_URL!)
}

export async function loadGame(
  sql: ReturnType<typeof neon>,
  gameId: string,
): Promise<Game> {
  const rows = (await sql`SELECT * FROM games WHERE id = ${gameId}`) as Record<string, unknown>[]
  if (rows.length === 0) throw new Error('Game not found')
  return rowToGame(rows[0])
}

export async function loadStories(
  sql: ReturnType<typeof neon>,
): Promise<Story[]> {
  const rows = (await sql`SELECT * FROM stories`) as Record<string, unknown>[]
  return rows.map(rowToStory)
}

export async function loadShows(
  sql: ReturnType<typeof neon>,
): Promise<Show[]> {
  const rows = (await sql`SELECT * FROM shows WHERE valid = true`) as Record<string, unknown>[]
  return rows.map(rowToShow)
}

export async function saveGame(
  sql: ReturnType<typeof neon>,
  game: Game,
): Promise<void> {
  await sql`UPDATE games SET
    players = ${game.players},
    names = ${game.names},
    generation = ${game.generation},
    round = ${game.round},
    turn = ${game.turn},
    square = ${game.square},
    rooms = ${game.rooms},
    room = ${game.room},
    room_history = ${JSON.stringify(game.roomHistory)},
    story_snapshot = ${game.story ? JSON.stringify(game.story) : null},
    show_snapshot = ${game.show ? JSON.stringify(game.show) : null},
    seen_show_ids = ${game.seenShowIds},
    decisions = ${JSON.stringify(game.decisions)},
    logemo = ${game.logemo},
    coopcomp = ${game.coopcomp},
    flags = ${game.flags},
    result_blurb = ${game.resultBlurb},
    roles = ${game.roles ? JSON.stringify(game.roles) : null}
    WHERE id = ${game.id}`
}

export async function insertGame(
  sql: ReturnType<typeof neon>,
  game: Game,
): Promise<void> {
  await sql`INSERT INTO games (
    id, players, names, generation, round, turn, square,
    rooms, room, room_history, story_snapshot, show_snapshot,
    seen_show_ids, decisions, logemo, coopcomp, flags,
    result_blurb, roles, created_at
  ) VALUES (
    ${game.id}, ${game.players}, ${game.names},
    ${game.generation}, ${game.round}, ${game.turn}, ${game.square},
    ${game.rooms}, ${game.room}, ${JSON.stringify(game.roomHistory)},
    ${game.story ? JSON.stringify(game.story) : null},
    ${game.show ? JSON.stringify(game.show) : null},
    ${game.seenShowIds}, ${JSON.stringify(game.decisions)},
    ${game.logemo}, ${game.coopcomp}, ${game.flags},
    ${game.resultBlurb},
    ${game.roles ? JSON.stringify(game.roles) : null},
    ${game.createdAt}
  )`
}

function rowToGame(row: Record<string, unknown>): Game {
  return {
    id: row.id as string,
    players: row.players as number,
    names: row.names as string[],
    generation: row.generation as number,
    round: row.round as number,
    turn: row.turn as number,
    square: row.square as Square,
    rooms: row.rooms as string[],
    room: (row.room as string) ?? null,
    roomHistory: (row.room_history ?? []) as string[][],
    story: (row.story_snapshot as Story) ?? null,
    show: (row.show_snapshot as Show) ?? null,
    seenShowIds: (row.seen_show_ids ?? []) as string[],
    decisions: (row.decisions ?? []) as Game['decisions'],
    logemo: row.logemo as number,
    coopcomp: row.coopcomp as number,
    flags: (row.flags ?? []) as string[],
    resultBlurb: (row.result_blurb as string) ?? null,
    roles: (row.roles as Game['roles']) ?? null,
    createdAt:
      row.created_at instanceof Date
        ? (row.created_at as Date).toISOString()
        : (row.created_at as string),
  }
}

function rowToStory(row: Record<string, unknown>): Story {
  return {
    id: row.id as string,
    generation: row.generation as number,
    round: row.round as number,
    room: row.room as string,
    flags: (row.flags ?? []) as string[],
    image: row.image as string,
    logemo: row.logemo as number,
    coopcomp: row.coopcomp as number,
    text: row.text as string,
    options: (row.options ?? []) as Story['options'],
    tally: (row.tally ?? {}) as Record<string, number>,
  }
}

function rowToShow(row: Record<string, unknown>): Show {
  return {
    id: row.id as string,
    name: row.name as string,
    description: row.description as string,
    room: row.room as string,
    key: (row.key as string) ?? undefined,
    days: (row.days ?? []) as number[],
    valid: row.valid as boolean,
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
