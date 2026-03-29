import type { Game } from '../engine/types'

interface ProgressBarProps {
  game: Game
}

export function ProgressBar({ game }: ProgressBarProps) {
  const totalSteps = 12 * 3
  const currentStep = (game.generation - 1) * 3 + game.round
  const percentage = Math.min((currentStep / totalSteps) * 100, 100)
  const dateLabel = `Aug ${game.generation + 7}`

  return (
    <div className="progress-bar">
      <div className="mini-ship" style={{ marginLeft: `${percentage}%` }}>
        <span className="day">{dateLabel}</span>
        <img src="/img/logo_timeline.png" alt="" />
      </div>
    </div>
  )
}
