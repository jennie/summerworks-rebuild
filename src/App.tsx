import { useEffect, useCallback } from 'react'
import { useGame } from './hooks/useGame'
import { HomeScreen } from './screens/HomeScreen'
import { NewRoundScreen } from './screens/NewRoundScreen'
import { WatchingScreen } from './screens/WatchingScreen'
import { DecidingScreen } from './screens/DecidingScreen'
import { NewGenerationScreen } from './screens/NewGenerationScreen'
import { DoneScreen } from './screens/DoneScreen'

function getGameIdFromHash(): string | null {
  const match = window.location.hash.match(/^#\/game\/(.+)$/)
  return match ? match[1] : null
}

function App() {
  const { game, loading, error, createGame, loadGame, submitRooms, selectOption, advanceGame } = useGame()

  useEffect(() => {
    const id = getGameIdFromHash()
    if (id && !game) {
      loadGame(id)
    }
  }, [game, loadGame])

  useEffect(() => {
    if (game) {
      window.location.hash = `/game/${game.id}`
    }
  }, [game])

  const handleStart = useCallback(async () => {
    await createGame(1)
  }, [createGame])

  const handlePlayAgain = useCallback(() => {
    window.location.hash = ''
    window.location.reload()
  }, [])

  if (error) {
    return (
      <div className="home-screen">
        <p style={{ color: 'red' }}>Error: {error}</p>
        <button onClick={handlePlayAgain} className="play-again">Try again</button>
      </div>
    )
  }

  if (!game) {
    return <HomeScreen onStart={handleStart} />
  }

  switch (game.square) {
    case 'new_round':
      return (
        <NewRoundScreen
          game={game}
          onSubmitRooms={submitRooms}
          loading={loading}
        />
      )
    case 'watching':
      return (
        <WatchingScreen
          game={game}
          onContinue={advanceGame}
          loading={loading}
        />
      )
    case 'deciding':
      return (
        <DecidingScreen
          game={game}
          onSelectOption={selectOption}
          loading={loading}
        />
      )
    case 'new_generation':
      return (
        <NewGenerationScreen
          game={game}
          onContinue={advanceGame}
          loading={loading}
        />
      )
    case 'done':
      return (
        <DoneScreen
          game={game}
          onPlayAgain={handlePlayAgain}
        />
      )
  }
}

export default App
