import type { Context } from '@netlify/functions'
import {
  getSql,
  loadGame,
  loadStories,
  loadShows,
  saveGame,
  insertGame,
  corsJson,
  corsError,
  corsOptions,
} from './_shared/db-helpers'
import { createGame, setRooms, selectOption, promote, VALID_ROOMS } from '../../src/engine/engine'

export default async function handler(req: Request, _context: Context) {
  if (req.method === 'OPTIONS') return corsOptions()

  const url = new URL(req.url)
  const gameId = url.searchParams.get('id')
  const action = url.searchParams.get('action')

  try {
    if (req.method === 'POST' && !gameId && !action) {
      return await handleCreate(req)
    }

    if (!gameId) {
      return corsError('Missing game id', 400)
    }

    if (req.method === 'GET' && !action) {
      return await handleGet(gameId)
    }

    if (req.method === 'GET' && action === 'venues') {
      return await handleVenues(gameId)
    }

    if (req.method === 'POST' && action === 'rooms') {
      return await handleRooms(req, gameId)
    }

    if (req.method === 'POST' && action === 'select') {
      return await handleSelect(req, gameId)
    }

    if (req.method === 'POST' && action === 'promote') {
      return await handlePromote(gameId)
    }

    return corsError('Not found', 404)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    const status = message === 'Game not found' ? 404 : 400
    return corsError(message, status)
  }
}

async function handleCreate(req: Request): Promise<Response> {
  const body = await req.json()
  const players = Number(body.players)

  if (!players || players < 1 || players > 4) {
    return corsError('players must be 1-4', 400)
  }

  const sql = getSql()
  const game = createGame(players)
  await insertGame(sql, game)
  return corsJson(game, 201)
}

async function handleGet(gameId: string): Promise<Response> {
  const sql = getSql()
  const game = await loadGame(sql, gameId)
  return corsJson(game)
}

async function handleRooms(req: Request, gameId: string): Promise<Response> {
  const body = await req.json()
  const rooms: string[] = body.rooms

  if (!Array.isArray(rooms)) {
    return corsError('rooms must be an array of strings', 400)
  }

  const sql = getSql()
  const [game, stories, shows] = await Promise.all([
    loadGame(sql, gameId),
    loadStories(sql),
    loadShows(sql),
  ])

  const updated = setRooms(game, rooms, stories, shows)
  await saveGame(sql, updated)
  return corsJson(updated)
}

async function handleSelect(req: Request, gameId: string): Promise<Response> {
  const body = await req.json()
  const option = Number(body.option)

  if (option == null || !Number.isInteger(option) || option < 1) {
    return corsError('option must be a positive integer (1-based)', 400)
  }

  const sql = getSql()
  const [game, stories, shows] = await Promise.all([
    loadGame(sql, gameId),
    loadStories(sql),
    loadShows(sql),
  ])

  const updated = selectOption(game, option - 1, stories, shows)
  await saveGame(sql, updated)
  return corsJson(updated)
}

async function handlePromote(gameId: string): Promise<Response> {
  const sql = getSql()
  const [game, stories, shows] = await Promise.all([
    loadGame(sql, gameId),
    loadStories(sql),
    loadShows(sql),
  ])

  const updated = promote(game, stories, shows)
  await saveGame(sql, updated)
  return corsJson(updated)
}

async function handleVenues(gameId: string): Promise<Response> {
  const sql = getSql()
  const [game, shows] = await Promise.all([
    loadGame(sql, gameId),
    loadShows(sql),
  ])

  const available = shows.filter(
    (s) => s.days.includes(game.generation) && s.valid,
  )
  const showRooms = Array.from(new Set(available.map((s) => s.room)))
  const venues = showRooms.length > 0 ? showRooms : [...VALID_ROOMS]

  return corsJson({ venues, generation: game.generation })
}
