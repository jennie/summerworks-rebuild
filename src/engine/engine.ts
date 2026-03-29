import type { Game, Story, Show, StoryOption, Decision, Room } from './types'

export const ROUNDS_PER_GEN = 1
export const MAX_GENERATION = 12
export const VALID_ROOMS: Room[] = [
  'factory',
  'scotiabank',
  'passemuraille',
  'greathall',
  'theatrecentre',
  'lowerossington',
  'bar',
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function randomPick<T>(items: T[]): T | undefined {
  if (items.length === 0) return undefined
  return items[Math.floor(Math.random() * items.length)]
}

function usedStoryIds(decisions: Decision[]): Set<string> {
  return new Set(decisions.map((d) => d.storyId))
}

function filterOptionsByRequirements(
  options: StoryOption[],
  gameFlags: string[],
  gameLogemo: number,
  gameCoopcomp: number,
): StoryOption[] {
  return options.filter((opt) => {
    if (opt.reqFlags && opt.reqFlags.length > 0) {
      if (!opt.reqFlags.every((f) => gameFlags.includes(f))) return false
    }
    if (opt.reqLogemo != null) {
      if (opt.reqLogemo < 0 && gameLogemo > opt.reqLogemo) return false
      if (opt.reqLogemo > 0 && gameLogemo < opt.reqLogemo) return false
    }
    if (opt.reqCoopcomp != null) {
      if (opt.reqCoopcomp < 0 && gameCoopcomp > opt.reqCoopcomp) return false
      if (opt.reqCoopcomp > 0 && gameCoopcomp < opt.reqCoopcomp) return false
    }
    return true
  })
}

function taxicabDistance(
  storyLogemo: number,
  storyCoopcomp: number,
  gameLogemo: number,
  gameCoopcomp: number,
): number {
  return Math.abs(storyLogemo - gameLogemo) + Math.abs(storyCoopcomp - gameCoopcomp)
}

export function createGame(players: number): Game {
  if (players < 1 || players > 4 || !Number.isInteger(players)) {
    throw new Error(`Invalid player count: ${players}. Must be 1-4.`)
  }

  const names = Array.from({ length: players }, (_, i) => `Player ${i + 1}`)

  return {
    id: crypto.randomUUID(),
    players,
    names,
    generation: 1,
    round: 1,
    turn: 1,
    square: 'new_round',
    rooms: [],
    room: null,
    roomHistory: [],
    story: null,
    show: null,
    seenShowIds: [],
    decisions: [],
    logemo: 0,
    coopcomp: 0,
    flags: [],
    resultBlurb: null,
    roles: null,
    createdAt: new Date().toISOString(),
  }
}

export function setRooms(game: Game, rooms: string[], stories: Story[], shows: Show[]): Game {
  if (game.square !== 'new_round') {
    throw new Error(`Cannot set rooms in square "${game.square}". Must be "new_round".`)
  }
  if (rooms.length !== game.players) {
    throw new Error(`Expected ${game.players} rooms, got ${rooms.length}.`)
  }

  const next: Game = {
    ...structuredClone(game),
    rooms,
    roomHistory: [...game.roomHistory, rooms],
  }

  return promote(next, stories, shows)
}

export function promote(game: Game, stories: Story[], shows: Show[]): Game {
  let next = structuredClone(game)

  switch (next.square) {
    case 'new_generation': {
      if (next.generation >= MAX_GENERATION) {
        return activateEnding(next, 'win', stories)
      }
      next.square = 'new_round'
      next.resultBlurb = null
      return next
    }

    case 'new_round': {
      if (next.rooms.length === 0) {
        throw new Error('Rooms must be set before promoting from new_round.')
      }
      next.turn = 1
      next.room = next.rooms[0]
      next.resultBlurb = null

      const show = getNextShow(next, shows)
      if (show) {
        next.show = show
        next.seenShowIds = [...next.seenShowIds, show.id]
        next.square = 'watching'
      } else {
        next.show = null
        const story = getNextStory(next, stories)
        next.story = story
        next.square = 'deciding'
      }
      return next
    }

    case 'watching': {
      const story = getNextStory(next, stories)
      next.story = story
      next.square = 'deciding'
      return next
    }

    case 'deciding': {
      const lastDecision = next.decisions[next.decisions.length - 1]
      if (
        !lastDecision ||
        lastDecision.turn !== next.turn ||
        lastDecision.round !== next.round ||
        lastDecision.generation !== next.generation
      ) {
        throw new Error('Cannot promote from deciding without a matching decision for the current turn.')
      }

      if (next.turn < next.players) {
        next.turn += 1
        next.room = next.rooms[next.turn - 1]
        next.resultBlurb = null
        const story = getNextStory(next, stories)
        next.story = story
        return next
      }

      const roundDecisions = next.decisions.filter(
        (d) => d.round === next.round && d.generation === next.generation,
      )

      let logemoSum = 0
      let coopcompSum = 0
      const newFlags: string[] = []
      for (const d of roundDecisions) {
        if (d.logemo != null) logemoSum += d.logemo
        if (d.coopcomp != null) coopcompSum += d.coopcomp
        if (d.flags) {
          for (const f of d.flags) {
            if (!newFlags.includes(f) && !next.flags.includes(f)) {
              newFlags.push(f)
            }
          }
        }
      }

      next.logemo = clamp(next.logemo + logemoSum, -100, 100)
      next.coopcomp = clamp(next.coopcomp + coopcompSum, -100, 100)
      next.flags = [...next.flags, ...newFlags]

      if (next.round < ROUNDS_PER_GEN) {
        next.round += 1
        next.rooms = []
        next.room = null
        next.square = 'new_round'
      } else {
        next.generation += 1
        next.round = 1
        next.rooms = []
        next.room = null
        next.square = 'new_generation'
      }

      next.resultBlurb = null
      next.story = null
      next.show = null
      return next
    }

    case 'done': {
      return next
    }
  }
}

export function selectOption(
  game: Game,
  optionIndex: number,
  stories: Story[],
  shows: Show[],
): Game {
  if (game.square !== 'deciding') {
    throw new Error(`Cannot select option in square "${game.square}". Must be "deciding".`)
  }
  if (!game.story) {
    throw new Error('No active story to select an option from.')
  }
  if (optionIndex < 0 || optionIndex >= game.story.options.length) {
    throw new Error(
      `Invalid option index ${optionIndex}. Must be 0-${game.story.options.length - 1}.`,
    )
  }

  const next = structuredClone(game)
  const story = next.story!
  const option = story.options[optionIndex]

  const decision: Decision = {
    storyId: story.id,
    option: optionIndex,
    turn: next.turn,
    round: next.round,
    generation: next.generation,
    flags: option.setFlags,
    logemo: option.setLogemo,
    coopcomp: option.setCoopcomp,
  }

  next.decisions = [...next.decisions, decision]

  next.resultBlurb = buildResultBlurb(option.setLogemo ?? 0, option.setCoopcomp ?? 0)

  const tallyKey = String(optionIndex)
  story.tally = { ...story.tally, [tallyKey]: (story.tally[tallyKey] ?? 0) + 1 }

  if (option.end) {
    return activateEnding(next, option.end, stories)
  }

  return promote(next, stories, shows)
}

export function getNextStory(game: Game, stories: Story[], flag?: string): Story | null {
  const seen = usedStoryIds(game.decisions)

  let candidates = stories.filter((s) => {
    if (seen.has(s.id)) return false

    if (flag) {
      if (!s.flags.includes(flag)) return false
    }

    if (s.room && s.room !== game.room) return false

    if (s.flags.length > 0 && !flag) {
      if (!s.flags.every((f) => game.flags.includes(f))) return false
    }

    if (s.generation > 0 && s.generation > game.generation) return false

    if (s.round > 0 && s.round !== game.round) return false

    return true
  })

  if (candidates.length === 0) {
    candidates = stories.filter((s) => !seen.has(s.id))
  }

  if (candidates.length === 0) return null

  const scored = candidates.map((s) => ({
    story: s,
    distance: taxicabDistance(s.logemo, s.coopcomp, game.logemo, game.coopcomp),
  }))

  const minDistance = Math.min(...scored.map((s) => s.distance))
  const closest = scored.filter((s) => s.distance === minDistance)
  const picked = randomPick(closest)

  if (!picked) return null

  const story = structuredClone(picked.story)
  story.options = filterOptionsByRequirements(
    story.options,
    game.flags,
    game.logemo,
    game.coopcomp,
  )

  return story
}

export function getNextShow(game: Game, shows: Show[]): Show | null {
  const candidates = shows.filter((s) => {
    if (s.room !== game.room) return false
    if (!s.days.includes(game.generation)) return false
    if (game.seenShowIds.includes(s.id)) return false
    if (!s.valid) return false
    return true
  })

  return randomPick(candidates) ?? null
}

export function activateEnding(game: Game, endingRef: string, stories: Story[]): Game {
  const next = structuredClone(game)

  let endingStory =
    stories.find((s) => s.id === endingRef) ??
    stories.find((s) => s.flags.includes(endingRef))

  if (endingStory) {
    const filtered = structuredClone(endingStory)
    filtered.options = filterOptionsByRequirements(
      filtered.options,
      next.flags,
      next.logemo,
      next.coopcomp,
    )
    next.story = filtered
  }

  if (endingRef === 'win' || endingStory?.flags.includes('win')) {
    const playerScores: Record<string, { logemo: number; coopcomp: number }> = {}

    for (let p = 1; p <= next.players; p++) {
      const playerDecisions = next.decisions.filter((d) => d.turn === p)
      let logemoTotal = 0
      let coopcompTotal = 0
      for (const d of playerDecisions) {
        if (d.logemo != null) logemoTotal += d.logemo
        if (d.coopcomp != null) coopcompTotal += d.coopcomp
      }
      playerScores[next.names[p - 1]] = {
        logemo: logemoTotal,
        coopcomp: coopcompTotal,
      }
    }

    next.roles = playerScores
  }

  next.square = 'done'
  return next
}

export function buildResultBlurb(logemo: number, coopcomp: number): string {
  let blurb = ''

  if (logemo < 0 && logemo >= -50) {
    blurb += '+1 Efficient! '
  } else if (logemo < -50) {
    blurb += '+2 Efficient! '
  } else if (logemo > 0 && logemo <= 50) {
    blurb += '+1 Social! '
  } else if (logemo > 50) {
    blurb += '+2 Social! '
  }

  if (coopcomp < 0 && coopcomp >= -50) {
    blurb += '+1 Safe!'
  } else if (coopcomp < -50) {
    blurb += '+2 Safe!'
  } else if (coopcomp > 0 && coopcomp <= 50) {
    blurb += '+1 Adventurous!'
  } else if (coopcomp > 50) {
    blurb += '+2 Adventurous!'
  }

  return blurb
}
