import { useEffect } from 'react'
import type { Game } from '../engine/types'
import { ProgressBar } from '../components/ProgressBar'
import { useAudio } from '../hooks/useAudio'

const ROOM_LABELS: Record<string, string> = {
  factory: 'Factory Theatre',
  scotiabank: 'Scotiabank',
  passemuraille: 'Theatre Passe Muraille',
  greathall: 'The Great Hall',
  theatrecentre: 'Theatre Centre',
  lowerossington: 'Lower Ossington Theatre',
  bar: 'Performance Bar',
}

interface WatchingScreenProps {
  game: Game
  onContinue: () => void
  loading: boolean
}

export function WatchingScreen({ game, onContinue, loading }: WatchingScreenProps) {
  const { play, stop } = useAudio()

  useEffect(() => {
    play('/music/dramatic.mp3', true)
    return () => stop()
  }, [play, stop])

  const roomClass = game.room ?? ''
  const roomLabel = game.room ? ROOM_LABELS[game.room] ?? game.room : ''

  return (
    <div className={`viewport watching ${roomClass}`}>
      <ProgressBar game={game} />
      <div className="wayfinder">
        <small>Gen {game.generation} // {roomLabel}</small>
        {game.show && (
          <>
            <small>You decide to see:</small>
            <h4>{game.show.name}</h4>
          </>
        )}
      </div>
      {game.show && (
        <div className="story-text">
          <p>{game.show.description}</p>
          {game.show.key && (
            <p>
              <a
                href={`http://summerworks.ca/2013/portfolio/${game.show.key}/`}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--accent-orange)' }}
              >
                Read more about <em>{game.show.name}</em>…
              </a>
            </p>
          )}
        </div>
      )}
      <div className="spacer" />
      <div className="hud">
        <button className="proceed" onClick={onContinue} disabled={loading}>
          {loading ? 'Loading…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
