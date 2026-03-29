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

interface DecidingScreenProps {
  game: Game
  onSelectOption: (option: number) => void
  loading: boolean
}

export function DecidingScreen({ game, onSelectOption, loading }: DecidingScreenProps) {
  const { play, stop } = useAudio()

  useEffect(() => {
    play('/music/bossanova2.mp3', true)
    return () => stop()
  }, [play, stop])

  const roomClass = game.room ?? ''
  const roomLabel = game.room ? ROOM_LABELS[game.room] ?? game.room : ''

  return (
    <div className={`viewport deciding ${roomClass}`}>
      <ProgressBar game={game} />
      <div className="wayfinder">
        <h3 className="location">{roomLabel}</h3>
      </div>
      {game.story && (
        <>
          <div className="story-text deciding">
            <p>{game.story.text}</p>
          </div>
          {game.resultBlurb && (
            <div className="result-blurb">{game.resultBlurb}</div>
          )}
          {!game.resultBlurb && (
            <ul className="options">
              {game.story.options.map((opt, i) => (
                <li
                  key={i}
                  className="option"
                  onClick={() => !loading && onSelectOption(i)}
                  style={{ cursor: loading ? 'wait' : 'pointer' }}
                >
                  <div className="option-number">{i + 1}</div>
                  {opt.text}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className="spacer" />
    </div>
  )
}
