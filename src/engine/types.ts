export type Square = 'new_round' | 'watching' | 'deciding' | 'new_generation' | 'done'

export type Room =
  | 'factory'
  | 'scotiabank'
  | 'passemuraille'
  | 'greathall'
  | 'theatrecentre'
  | 'lowerossington'
  | 'bar'

export interface StoryOption {
  text: string
  reqFlags?: string[]
  reqLogemo?: number
  reqCoopcomp?: number
  setFlags?: string[]
  setLogemo?: number
  setCoopcomp?: number
  end?: string
}

export interface Story {
  id: string
  generation: number
  round: number
  room: string
  flags: string[]
  image: string
  logemo: number
  coopcomp: number
  text: string
  options: StoryOption[]
  tally: Record<string, number>
}

export interface Show {
  id: string
  name: string
  description: string
  room: string
  key?: string
  days: number[]
  valid: boolean
}

export interface Decision {
  storyId: string
  option: number
  turn: number
  round: number
  generation: number
  flags?: string[]
  logemo?: number
  coopcomp?: number
}

export interface Game {
  id: string
  players: number
  names: string[]
  generation: number
  round: number
  turn: number
  square: Square
  rooms: string[]
  room: string | null
  roomHistory: string[][]
  story: Story | null
  show: Show | null
  seenShowIds: string[]
  decisions: Decision[]
  logemo: number
  coopcomp: number
  flags: string[]
  resultBlurb: string | null
  roles: Record<string, { logemo: number; coopcomp: number }> | null
  createdAt: string
}
