import type { Game } from '../engine/types'

const DAY_LABELS: Record<number, string> = {
  1: 'Day 1', 2: 'Day 2', 3: 'Day 3', 4: 'Day 4',
  5: 'Day 5', 6: 'Day 6', 7: 'Day 7', 8: 'Day 8',
  9: 'Day 9', 10: 'Day 10', 11: 'Day 11', 12: 'Final Day',
}

interface NewGenerationScreenProps {
  game: Game
  onContinue: () => void
  loading: boolean
}

export function NewGenerationScreen({ game, onContinue, loading }: NewGenerationScreenProps) {
  const gen = game.generation
  const dayLabel = DAY_LABELS[gen] ?? `Day ${gen}`
  const dateLabel = `August ${gen + 7}`

  if (gen === 1) {
    return (
      <div className="viewport">
        <div className="gen-transition">
          <img className="gen-image" src="/img/backgrounds/blankstage_v1.png" alt="" />
          <h1 className="gen-name">Welcome to SummerWorks!</h1>
          <p className="gen-subtitle">{dateLabel}</p>
          <div className="text-block">
            <p>Ten days of performance. Where will you go first?</p>
          </div>
        </div>
        <div className="hud">
          <button className="proceed" onClick={onContinue} disabled={loading}>
            {loading ? 'Loading…' : 'Continue'}
          </button>
        </div>
      </div>
    )
  }

  if (gen >= 12) {
    return (
      <div className="viewport">
        <div className="gen-transition">
          <img className="gen-image" src="/img/backgrounds/blankstage_v1.png" alt="" />
          <h1 className="gen-name">The festival is almost over...</h1>
          <p className="gen-subtitle">{dateLabel}</p>
          <div className="text-block">
            <p>Last chance to catch something extraordinary.</p>
          </div>
        </div>
        <div className="hud">
          <button className="proceed" onClick={onContinue} disabled={loading}>
            {loading ? 'Loading…' : 'Continue'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="viewport">
      <div className="gen-transition">
        <img className="gen-image" src="/img/backgrounds/blankstage_v1.png" alt="" />
        <h1 className="gen-name">{dayLabel}</h1>
        <p className="gen-subtitle">{dateLabel}</p>
        <div className="text-block">
          <p>Another day of SummerWorks awaits.</p>
        </div>
      </div>
      <div className="hud">
        <button className="proceed" onClick={onContinue} disabled={loading}>
          {loading ? 'Loading…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
