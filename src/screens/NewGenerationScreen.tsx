import { useEffect } from 'react'
import { useAudio } from '../hooks/useAudio'
import type { Game } from '../engine/types'

const ORDINALS: Record<number, string> = {
  1: 'first', 2: 'second', 3: 'third', 4: 'fourth',
  5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth',
  9: 'ninth', 10: 'tenth', 11: 'eleventh', 12: 'twelfth',
}

interface NewGenerationScreenProps {
  game: Game
  onContinue: () => void
  loading: boolean
}

export function NewGenerationScreen({ game, onContinue, loading }: NewGenerationScreenProps) {
  const { play, stop } = useAudio()
  const gen = game.generation

  useEffect(() => {
    if (gen === 1) {
      play('/music/intro_song.mp3', true)
    } else {
      play('/music/gen_transition.mp3', true)
    }
    return () => stop()
  }, [gen, play, stop])

  if (gen === 1) {
    return (
      <div className="viewport">
        <div className="gen-transition">
          <div className="opening-sequence">
            <div><img src="/img/opening/intro_earth.png" alt="" /></div>
          </div>
          <h1 className="gen-name">You are an Earthborn child.</h1>
          <div className="text-block">
            <p>The Earth is dying. Your generation ship departs.</p>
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
          <img className="gen-image" src="/img/salvation.png" alt="" />
          <h1 className="gen-name">Your destination is in sight…<br />Land ho!</h1>
          <div className="text-block">
            <p>No slurry for dinner tonight.</p>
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

  const ordinal = ORDINALS[gen] ?? `${gen}th`

  return (
    <div className="viewport">
      <div className="gen-transition">
        <img className="gen-image" src="/img/gen_trans_balance.png" alt="" />
        <h1 className="gen-name">Welcome to the {ordinal} generation.</h1>
        <div className="text-block">
          <p>You are a spaceborn child.</p>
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
