import { useState, useEffect, useCallback } from 'react'
import type { Game, Room } from '../engine/types'
import { ProgressBar } from '../components/ProgressBar'

const VALID_ROOMS: Room[] = [
  'factory',
  'scotiabank',
  'passemuraille',
  'greathall',
  'theatrecentre',
  'lowerossington',
  'bar',
]

const ROOM_LABELS: Record<Room, string> = {
  factory: 'Factory Theatre',
  scotiabank: 'Scotiabank',
  passemuraille: 'Theatre Passe Muraille',
  greathall: 'The Great Hall',
  theatrecentre: 'Theatre Centre',
  lowerossington: 'Lower Ossington Theatre',
  bar: 'Performance Bar',
}

interface NewRoundScreenProps {
  game: Game
  onSubmitRooms: (rooms: string[]) => void
  loading: boolean
}

export function NewRoundScreen({ game, onSubmitRooms, loading }: NewRoundScreenProps) {
  const [roomIndices, setRoomIndices] = useState<number[]>(() => {
    const indices: number[] = []
    const remaining = [...Array(VALID_ROOMS.length).keys()]
    for (let i = 0; i < game.players; i++) {
      const pick = Math.floor(Math.random() * remaining.length)
      indices.push(remaining[pick])
      remaining.splice(pick, 1)
    }
    return indices
  })
  const [activePlayer, setActivePlayer] = useState(0)
  const [confirmed, setConfirmed] = useState<boolean[]>(() =>
    Array(game.players).fill(false)
  )

  const cycleRoom = useCallback((player: number, direction: 1 | -1) => {
    if (confirmed[player]) return
    setRoomIndices(prev => {
      const next = [...prev]
      const current = next[player]
      for (let i = 1; i < VALID_ROOMS.length; i++) {
        const test = ((current + direction * i) % VALID_ROOMS.length + VALID_ROOMS.length) % VALID_ROOMS.length
        if (!next.includes(test) || next.indexOf(test) === player) {
          next[player] = test
          break
        }
      }
      return next
    })
  }, [confirmed])

  const confirmPlayer = useCallback((player: number) => {
    setConfirmed(prev => {
      const next = [...prev]
      next[player] = true
      return next
    })
    if (activePlayer < game.players - 1) {
      setActivePlayer(activePlayer + 1)
    }
  }, [activePlayer, game.players])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') {
        cycleRoom(activePlayer, -1)
      } else if (e.key === 'ArrowRight') {
        cycleRoom(activePlayer, 1)
      } else if (e.key === 'Enter') {
        confirmPlayer(activePlayer)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activePlayer, cycleRoom, confirmPlayer])

  const allConfirmed = confirmed.every(Boolean)

  function handleSubmit() {
    const rooms = roomIndices.map(i => VALID_ROOMS[i])
    onSubmitRooms(rooms)
  }

  return (
    <div className="viewport">
      <ProgressBar game={game} />
      <div className="map-screen">
        <div className="map-container">
          <img src="/img/backgrounds/maps_base.png" alt="Map" />
        </div>
        <div className="map-prompt">
          <h3>Where do you want to go?</h3>
        </div>
        <div className="spacer" />
        {Array.from({ length: game.players }, (_, p) => {
          const room = VALID_ROOMS[roomIndices[p]]
          const isActive = p === activePlayer
          return (
            <div
              key={p}
              className="venue-selector"
              style={{
                opacity: confirmed[p] ? 0.5 : 1,
                borderLeft: isActive ? '4px solid var(--accent-orange)' : '4px solid transparent',
              }}
            >
              <button
                className="venue-arrow"
                onClick={() => cycleRoom(p, -1)}
                disabled={confirmed[p]}
              >
                ◀
              </button>
              <div className="venue-display">
                <div className={`venue-name player-${p + 1}`}>
                  {game.players > 1 && <small>Player {p + 1}: </small>}
                  {ROOM_LABELS[room]}
                </div>
                <img
                  className="venue-thumb"
                  src={`/img/venues/${room}.png`}
                  alt={ROOM_LABELS[room]}
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              </div>
              <button
                className="venue-arrow"
                onClick={() => cycleRoom(p, 1)}
                disabled={confirmed[p]}
              >
                ▶
              </button>
              {!confirmed[p] && isActive && (
                <button
                  className="submit-rooms"
                  style={{ fontSize: '16px', padding: '8px 20px' }}
                  onClick={() => confirmPlayer(p)}
                >
                  Lock in
                </button>
              )}
            </div>
          )
        })}
        {allConfirmed && (
          <button className="submit-rooms" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Loading…' : 'Go!'}
          </button>
        )}
      </div>
    </div>
  )
}
