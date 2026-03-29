import { useRef, useState, useCallback } from 'react'

export function useAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    setIsPlaying(false)
  }, [])

  const play = useCallback((src: string, loop = false) => {
    stop()
    const audio = new Audio(src)
    audio.loop = loop
    audioRef.current = audio
    audio.play().then(() => {
      setIsPlaying(true)
    }).catch(() => {
      setIsPlaying(false)
    })
    audio.addEventListener('ended', () => {
      if (!loop) setIsPlaying(false)
    })
  }, [stop])

  return { play, stop, isPlaying }
}
