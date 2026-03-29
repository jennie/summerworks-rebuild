import { useEffect } from 'react'
import type { Game } from '../engine/types'
import { useAudio } from '../hooks/useAudio'

interface DoneScreenProps {
  game: Game
  onPlayAgain: () => void
}

export function DoneScreen({ game, onPlayAgain }: DoneScreenProps) {
  const { play, stop } = useAudio()

  useEffect(() => {
    play('/music/summerworkstheme.mp3', true)
    return () => stop()
  }, [play, stop])

  const isWin = game.story?.flags.includes('win') ?? false

  return (
    <div className="viewport done-screen">
      {game.story?.image && (
        <img className="ending-image" src={game.story.image} alt="" />
      )}
      <div className="show-review">
        {game.story && <p>{game.story.text}</p>}
      </div>
      {isWin && game.roles && (
        <div className="role-review">
          <h4>During SummerWorks, you wound up taking in…</h4>
          <ul className="show-list">
            {Object.entries(game.roles).map(([name, scores]) => (
              <li key={name}>
                <strong>{name}</strong>: logemo {scores.logemo}, coopcomp {scores.coopcomp}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="spacer" />
      <div className="hud">
        <button className="play-again" onClick={onPlayAgain}>
          Experience <img src="/img/logo_timeline.png" alt="SummerWorks" /> again
        </button>
      </div>
    </div>
  )
}
