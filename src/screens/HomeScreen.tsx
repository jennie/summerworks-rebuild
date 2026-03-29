import { useAudio } from '../hooks/useAudio'

interface HomeScreenProps {
  onStart: () => void
}

export function HomeScreen({ onStart }: HomeScreenProps) {
  const { play } = useAudio()

  return (
    <div className="home-screen">
      <div className="presents">Dames Making Games presents</div>
      <img src="/img/summerworks_logo.jpg" alt="SummerWorks" className="title-logo" />
      <h1 className="title">SummerWorks Adventure</h1>
      <ul className="title-menu">
        <li>
          <a className="start selected" onClick={onStart}>
            Go to SummerWorks
          </a>
        </li>
        <li className="small">
          <a onClick={() => play('/music/summerworkstheme.mp3')}>
            …stay home
          </a>
        </li>
      </ul>
    </div>
  )
}
