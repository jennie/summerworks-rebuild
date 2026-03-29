import { useState, useCallback } from 'react'
import type { Game } from '../engine/types'

const API_BASE = '/api/games'

export function useGame() {
  const [game, setGame] = useState<Game | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createGame = useCallback(async (players: number) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ players }),
      })
      if (!res.ok) throw new Error(`Create failed: ${res.status}`)
      const data: Game = await res.json()
      setGame(data)
      return data
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setError(msg)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const loadGame = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}?id=${id}`)
      if (!res.ok) throw new Error(`Load failed: ${res.status}`)
      const data: Game = await res.json()
      setGame(data)
      return data
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setError(msg)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const submitRooms = useCallback(async (rooms: string[]) => {
    if (!game) return null
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}?id=${game.id}&action=rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rooms }),
      })
      if (!res.ok) throw new Error(`Submit rooms failed: ${res.status}`)
      const data: Game = await res.json()
      setGame(data)
      return data
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setError(msg)
      return null
    } finally {
      setLoading(false)
    }
  }, [game])

  const selectOption = useCallback(async (optionIndex: number) => {
    if (!game) return null
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}?id=${game.id}&action=select`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ option: optionIndex + 1 }),
      })
      if (!res.ok) throw new Error(`Select option failed: ${res.status}`)
      const data: Game = await res.json()
      setGame(data)
      return data
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setError(msg)
      return null
    } finally {
      setLoading(false)
    }
  }, [game])

  const advanceGame = useCallback(async () => {
    if (!game) return null
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}?id=${game.id}&action=promote`, {
        method: 'POST',
      })
      if (!res.ok) throw new Error(`Advance failed: ${res.status}`)
      const data: Game = await res.json()
      setGame(data)
      return data
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error'
      setError(msg)
      return null
    } finally {
      setLoading(false)
    }
  }, [game])

  return { game, loading, error, createGame, loadGame, submitRooms, selectOption, advanceGame }
}
