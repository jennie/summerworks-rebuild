import { describe, it, expect } from 'vitest'
import type { Game, Story, Show, Decision } from '../types'
import {
  createGame,
  setRooms,
  promote,
  selectOption,
  getNextStory,
  getNextShow,
  activateEnding,
  buildResultBlurb,
  ROUNDS_PER_GEN,
  MAX_GENERATION,
} from '../engine'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 'test-game',
    players: 2,
    names: ['Player 1', 'Player 2'],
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
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function makeStory(overrides: Partial<Story> = {}): Story {
  return {
    id: 'default-story',
    generation: 0,
    round: 0,
    room: '',
    flags: [],
    image: 'default.png',
    logemo: 0,
    coopcomp: 0,
    text: 'Default story text',
    options: [
      { text: 'Option A', setLogemo: 5, setCoopcomp: -3 },
      { text: 'Option B', setLogemo: -5, setCoopcomp: 3 },
    ],
    tally: {},
    ...overrides,
  }
}

function makeShow(overrides: Partial<Show> = {}): Show {
  return {
    id: 'default-show',
    name: 'Default Show',
    description: 'A default show',
    room: 'factory',
    days: [1],
    valid: true,
    ...overrides,
  }
}

function makeDecision(overrides: Partial<Decision> = {}): Decision {
  return {
    storyId: 'default-story',
    option: 0,
    turn: 1,
    round: 1,
    generation: 1,
    logemo: 5,
    coopcomp: -3,
    ...overrides,
  }
}

const storyGeneric: Story = makeStory({
  id: 'story-generic',
})

const storyWithEnding: Story = makeStory({
  id: 'story-with-ending',
  options: [
    { text: 'End it', end: 'game_over', setLogemo: 10, setCoopcomp: -10 },
    { text: 'Continue', setLogemo: 1, setCoopcomp: 1 },
  ],
})

const endingStory: Story = makeStory({
  id: 'game_over',
  flags: ['game_over'],
  text: 'The game is over.',
  options: [{ text: 'Final option' }],
})

const winStory: Story = makeStory({
  id: 'win-ending',
  flags: ['win'],
  text: 'You win!',
  options: [],
})

const showFactory: Show = makeShow({
  id: 'show-factory',
  room: 'factory',
  days: [1, 2, 3],
})

const showInvalid: Show = makeShow({
  id: 'show-invalid',
  room: 'factory',
  days: [1],
  valid: false,
})

// ---------------------------------------------------------------------------
// 1. createGame
// ---------------------------------------------------------------------------

describe('createGame', () => {
  it.each([1, 2, 3, 4])('creates game with %i player(s)', (n) => {
    const game = createGame(n)
    expect(game.players).toBe(n)
    expect(game.names).toHaveLength(n)
    game.names.forEach((name, i) => {
      expect(name).toBe(`Player ${i + 1}`)
    })
  })

  it.each([0, 5, -1, 1.5])('throws for invalid count %d', (n) => {
    expect(() => createGame(n)).toThrow('Invalid player count')
  })

  it('sets correct defaults', () => {
    const game = createGame(2)
    expect(game.square).toBe('new_round')
    expect(game.generation).toBe(1)
    expect(game.round).toBe(1)
    expect(game.turn).toBe(1)
    expect(game.rooms).toEqual([])
    expect(game.room).toBeNull()
    expect(game.roomHistory).toEqual([])
    expect(game.decisions).toEqual([])
    expect(game.logemo).toBe(0)
    expect(game.coopcomp).toBe(0)
    expect(game.flags).toEqual([])
    expect(game.resultBlurb).toBeNull()
    expect(game.roles).toBeNull()
  })

  it('generates a UUID id', () => {
    const game = createGame(1)
    expect(game.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    )
  })
})

// ---------------------------------------------------------------------------
// 2. setRooms
// ---------------------------------------------------------------------------

describe('setRooms', () => {
  it('throws if not in new_round square', () => {
    const game = makeGame({ square: 'deciding' })
    expect(() => setRooms(game, ['factory', 'bar'], [], [])).toThrow(
      'Cannot set rooms',
    )
  })

  it('throws if rooms count does not match player count', () => {
    const game = makeGame({ players: 2 })
    expect(() => setRooms(game, ['factory'], [storyGeneric], [])).toThrow(
      'Expected 2 rooms, got 1',
    )
  })

  it('stores rooms and appends to roomHistory', () => {
    const rooms = ['factory', 'bar']
    const result = setRooms(makeGame(), rooms, [storyGeneric], [])
    expect(result.rooms).toEqual(rooms)
    expect(result.roomHistory).toEqual([rooms])
  })

  it('accumulates roomHistory across calls', () => {
    const stories = [storyGeneric, makeStory({ id: 'extra' })]
    const first = setRooms(makeGame(), ['factory', 'bar'], stories, [])

    const readyForRooms = makeGame({
      ...first,
      square: 'new_round',
      rooms: [],
      room: null,
    })
    const second = setRooms(
      readyForRooms,
      ['scotiabank', 'greathall'],
      stories,
      [],
    )
    expect(second.roomHistory).toHaveLength(2)
    expect(second.roomHistory[0]).toEqual(['factory', 'bar'])
    expect(second.roomHistory[1]).toEqual(['scotiabank', 'greathall'])
  })

  it('auto-promotes to deciding when no show available', () => {
    const result = setRooms(makeGame(), ['factory', 'bar'], [storyGeneric], [])
    expect(result.square).toBe('deciding')
    expect(result.turn).toBe(1)
    expect(result.room).toBe('factory')
  })

  it('auto-promotes to watching when show available', () => {
    const result = setRooms(
      makeGame(),
      ['factory', 'bar'],
      [storyGeneric],
      [showFactory],
    )
    expect(result.square).toBe('watching')
    expect(result.show).not.toBeNull()
    expect(result.show!.id).toBe('show-factory')
  })
})

// ---------------------------------------------------------------------------
// 3. promote — state transitions
// ---------------------------------------------------------------------------

describe('promote', () => {
  describe('new_generation', () => {
    it('transitions to new_round when generation < MAX_GENERATION', () => {
      const game = makeGame({ square: 'new_generation', generation: 5 })
      const result = promote(game, [], [])
      expect(result.square).toBe('new_round')
      expect(result.resultBlurb).toBeNull()
    })

    it('transitions to done (win ending) when generation >= MAX_GENERATION', () => {
      const game = makeGame({ square: 'new_generation', generation: MAX_GENERATION })
      const result = promote(game, [], [])
      expect(result.square).toBe('done')
    })

    it('calculates roles on win ending', () => {
      const game = makeGame({
        square: 'new_generation',
        generation: MAX_GENERATION,
        decisions: [
          makeDecision({ turn: 1, logemo: 10, coopcomp: -5 }),
          makeDecision({ turn: 2, logemo: -3, coopcomp: 8 }),
        ],
      })
      const result = promote(game, [], [])
      expect(result.roles).not.toBeNull()
      expect(result.roles!['Player 1']).toEqual({ logemo: 10, coopcomp: -5 })
      expect(result.roles!['Player 2']).toEqual({ logemo: -3, coopcomp: 8 })
    })
  })

  describe('new_round', () => {
    it('throws when rooms are empty', () => {
      const game = makeGame({ square: 'new_round', rooms: [] })
      expect(() => promote(game, [], [])).toThrow(
        'Rooms must be set before promoting',
      )
    })

    it('transitions to watching when show available', () => {
      const game = makeGame({
        square: 'new_round',
        rooms: ['factory', 'bar'],
        room: null,
      })
      const result = promote(game, [storyGeneric], [showFactory])
      expect(result.square).toBe('watching')
      expect(result.show!.id).toBe('show-factory')
      expect(result.seenShowIds).toContain('show-factory')
    })

    it('transitions to deciding when no show available', () => {
      const game = makeGame({
        square: 'new_round',
        rooms: ['factory', 'bar'],
      })
      const result = promote(game, [storyGeneric], [])
      expect(result.square).toBe('deciding')
      expect(result.show).toBeNull()
      expect(result.story).not.toBeNull()
      expect(result.turn).toBe(1)
      expect(result.room).toBe('factory')
    })
  })

  describe('watching', () => {
    it('transitions to deciding', () => {
      const game = makeGame({
        square: 'watching',
        rooms: ['factory', 'bar'],
        room: 'factory',
        show: showFactory,
      })
      const result = promote(game, [storyGeneric], [])
      expect(result.square).toBe('deciding')
      expect(result.story).not.toBeNull()
    })
  })

  describe('deciding', () => {
    it('throws when no matching decision for the current turn', () => {
      const game = makeGame({
        square: 'deciding',
        rooms: ['factory', 'bar'],
        room: 'factory',
        turn: 1,
      })
      expect(() => promote(game, [storyGeneric], [])).toThrow(
        'Cannot promote from deciding without a matching decision',
      )
    })

    it('advances to next turn when more players remain', () => {
      const game = makeGame({
        square: 'deciding',
        rooms: ['factory', 'bar'],
        room: 'factory',
        turn: 1,
        players: 2,
        decisions: [makeDecision({ turn: 1, round: 1, generation: 1 })],
        story: storyGeneric,
      })
      const result = promote(game, [storyGeneric], [])
      expect(result.square).toBe('deciding')
      expect(result.turn).toBe(2)
      expect(result.room).toBe('bar')
    })

    it('transitions to new_generation when last player finishes (ROUNDS_PER_GEN=1)', () => {
      const game = makeGame({
        square: 'deciding',
        rooms: ['factory', 'bar'],
        room: 'bar',
        turn: 2,
        players: 2,
        decisions: [
          makeDecision({ turn: 1, round: 1, generation: 1, logemo: 5, coopcomp: -3 }),
          makeDecision({ turn: 2, round: 1, generation: 1, logemo: -5, coopcomp: 3 }),
        ],
        story: storyGeneric,
      })
      const result = promote(game, [], [])
      expect(result.square).toBe('new_generation')
      expect(result.generation).toBe(2)
      expect(result.round).toBe(1)
      expect(result.rooms).toEqual([])
      expect(result.room).toBeNull()
    })

    it('aggregates logemo and coopcomp from round decisions', () => {
      const game = makeGame({
        square: 'deciding',
        rooms: ['factory', 'bar'],
        room: 'bar',
        turn: 2,
        players: 2,
        logemo: 10,
        coopcomp: -10,
        decisions: [
          makeDecision({ turn: 1, round: 1, generation: 1, logemo: 20, coopcomp: -15 }),
          makeDecision({ turn: 2, round: 1, generation: 1, logemo: 10, coopcomp: 5 }),
        ],
        story: storyGeneric,
      })
      const result = promote(game, [], [])
      expect(result.logemo).toBe(40)
      expect(result.coopcomp).toBe(-20)
    })

    it('clamps logemo and coopcomp to [-100, 100]', () => {
      const game = makeGame({
        square: 'deciding',
        rooms: ['factory'],
        room: 'factory',
        turn: 1,
        players: 1,
        names: ['Player 1'],
        logemo: 90,
        coopcomp: -90,
        decisions: [
          makeDecision({ turn: 1, round: 1, generation: 1, logemo: 50, coopcomp: -50 }),
        ],
        story: storyGeneric,
      })
      const result = promote(game, [], [])
      expect(result.logemo).toBe(100)
      expect(result.coopcomp).toBe(-100)
    })

    it('collects new flags from round decisions', () => {
      const game = makeGame({
        square: 'deciding',
        rooms: ['factory'],
        room: 'factory',
        turn: 1,
        players: 1,
        names: ['Player 1'],
        flags: ['existing'],
        decisions: [
          makeDecision({
            turn: 1,
            round: 1,
            generation: 1,
            flags: ['new_flag', 'existing'],
          }),
        ],
        story: storyGeneric,
      })
      const result = promote(game, [], [])
      expect(result.flags).toContain('existing')
      expect(result.flags).toContain('new_flag')
      expect(result.flags.filter((f) => f === 'existing')).toHaveLength(1)
    })

    it('BUG FIX: round < ROUNDS_PER_GEN correctly evaluates (ROUNDS_PER_GEN=1, round=1 → new_generation)', () => {
      expect(ROUNDS_PER_GEN).toBe(1)

      const game = makeGame({
        square: 'deciding',
        rooms: ['factory'],
        room: 'factory',
        turn: 1,
        players: 1,
        names: ['Player 1'],
        round: 1,
        generation: 1,
        decisions: [makeDecision({ turn: 1, round: 1, generation: 1 })],
        story: storyGeneric,
      })
      const result = promote(game, [], [])
      expect(result.square).toBe('new_generation')
      expect(result.generation).toBe(2)
      expect(result.round).toBe(1)
    })
  })

  describe('done', () => {
    it('returns the game unchanged', () => {
      const game = makeGame({ square: 'done' })
      const result = promote(game, [], [])
      expect(result.square).toBe('done')
    })
  })
})

// ---------------------------------------------------------------------------
// 4. selectOption
// ---------------------------------------------------------------------------

describe('selectOption', () => {
  function decidingGame(overrides: Partial<Game> = {}): Game {
    return makeGame({
      square: 'deciding',
      rooms: ['factory', 'bar'],
      room: 'factory',
      turn: 1,
      story: storyGeneric,
      ...overrides,
    })
  }

  it('throws if not in deciding', () => {
    const game = makeGame({ square: 'new_round' })
    expect(() => selectOption(game, 0, [], [])).toThrow('Must be "deciding"')
  })

  it('throws if no active story', () => {
    const game = decidingGame({ story: null })
    expect(() => selectOption(game, 0, [], [])).toThrow('No active story')
  })

  it('throws for negative option index', () => {
    const game = decidingGame()
    expect(() => selectOption(game, -1, [], [])).toThrow('Invalid option index')
  })

  it('throws for option index beyond available options', () => {
    const game = decidingGame()
    expect(() => selectOption(game, 99, [], [])).toThrow('Invalid option index')
  })

  it('records decision with correct fields', () => {
    const game = decidingGame({ generation: 3, round: 1, turn: 1 })
    const stories = [makeStory({ id: 'next' })]
    const result = selectOption(game, 0, stories, [])
    const dec = result.decisions[result.decisions.length - 1]
    expect(dec.storyId).toBe('story-generic')
    expect(dec.option).toBe(0)
    expect(dec.turn).toBe(1)
    expect(dec.round).toBe(1)
    expect(dec.generation).toBe(3)
    expect(dec.logemo).toBe(5)
    expect(dec.coopcomp).toBe(-3)
  })

  it('builds result blurb based on option setLogemo / setCoopcomp', () => {
    const story = makeStory({
      id: 'blurb-story',
      options: [{ text: 'Go', end: 'win', setLogemo: 30, setCoopcomp: -60 }],
    })
    const game = decidingGame({ story })
    const result = selectOption(game, 0, [winStory], [])
    expect(result.resultBlurb).toBe('+1 Social! +2 Safe!')
  })

  it('triggers ending when option has end', () => {
    const game = decidingGame({ story: storyWithEnding })
    const result = selectOption(game, 0, [endingStory], [])
    expect(result.square).toBe('done')
    expect(result.story!.id).toBe('game_over')
  })

  it('auto-promotes to next turn when no ending', () => {
    const stories = [storyGeneric, makeStory({ id: 'another' })]
    const game = decidingGame({ players: 2 })
    const result = selectOption(game, 1, stories, [])
    expect(result.turn).toBe(2)
    expect(result.room).toBe('bar')
    expect(result.square).toBe('deciding')
  })
})

// ---------------------------------------------------------------------------
// 5. getNextStory
// ---------------------------------------------------------------------------

describe('getNextStory', () => {
  it('filters by room when story has room set', () => {
    const game = makeGame({ room: 'factory', generation: 5 })
    const scotiaOnly = makeStory({ id: 's1', room: 'scotiabank' })
    const factoryOnly = makeStory({ id: 's2', room: 'factory' })
    const result = getNextStory(game, [scotiaOnly, factoryOnly])
    expect(result).not.toBeNull()
    expect(result!.id).toBe('s2')
  })

  it('includes stories with empty room (matches any)', () => {
    const game = makeGame({ room: 'bar' })
    const noRoom = makeStory({ id: 's1', room: '' })
    const result = getNextStory(game, [noRoom])
    expect(result).not.toBeNull()
    expect(result!.id).toBe('s1')
  })

  it('filters by generation (story.generation <= game.generation)', () => {
    const game = makeGame({ room: 'factory', generation: 3 })
    const tooAdvanced = makeStory({ id: 's1', generation: 5, room: '' })
    const fits = makeStory({ id: 's2', generation: 3, room: '' })
    const result = getNextStory(game, [tooAdvanced, fits])
    expect(result!.id).toBe('s2')
  })

  it('allows generation=0 stories at any generation', () => {
    const game = makeGame({ room: 'factory', generation: 1 })
    const genZero = makeStory({ id: 's1', generation: 0, room: '' })
    const result = getNextStory(game, [genZero])
    expect(result!.id).toBe('s1')
  })

  it('filters by round', () => {
    const game = makeGame({ room: 'factory', round: 1 })
    const wrongRound = makeStory({ id: 's1', round: 2, room: '' })
    const rightRound = makeStory({ id: 's2', round: 1, room: '' })
    const result = getNextStory(game, [wrongRound, rightRound])
    expect(result!.id).toBe('s2')
  })

  it('allows round=0 stories at any round', () => {
    const game = makeGame({ room: 'factory', round: 1 })
    const roundZero = makeStory({ id: 's1', round: 0, room: '' })
    const result = getNextStory(game, [roundZero])
    expect(result!.id).toBe('s1')
  })

  it('filters by flags (all story flags must be in game flags)', () => {
    const game = makeGame({ room: 'factory', flags: ['a'] })
    const needsB = makeStory({ id: 's1', flags: ['b'], room: '' })
    const needsA = makeStory({ id: 's2', flags: ['a'], room: '' })
    const result = getNextStory(game, [needsB, needsA])
    expect(result!.id).toBe('s2')
  })

  it('excludes already-used stories', () => {
    const game = makeGame({
      room: 'factory',
      decisions: [makeDecision({ storyId: 's1' })],
    })
    const used = makeStory({ id: 's1', room: '' })
    const fresh = makeStory({ id: 's2', room: '' })
    const result = getNextStory(game, [used, fresh])
    expect(result!.id).toBe('s2')
  })

  it('BUG FIX: taxicab distance uses abs(a-b) + abs(c-d)', () => {
    const game = makeGame({ room: 'factory', logemo: 10, coopcomp: -10 })
    const close = makeStory({ id: 'close', room: '', logemo: 11, coopcomp: -9 })
    const far = makeStory({ id: 'far', room: '', logemo: 50, coopcomp: 40 })
    const result = getNextStory(game, [close, far])
    expect(result!.id).toBe('close')
  })

  it('picks from closest stories (single closest)', () => {
    const game = makeGame({ room: 'factory', logemo: 0, coopcomp: 0 })
    const d2 = makeStory({ id: 'd2', room: '', logemo: 1, coopcomp: 1 })
    const d10 = makeStory({ id: 'd10', room: '', logemo: 5, coopcomp: 5 })
    const result = getNextStory(game, [d2, d10])
    expect(result!.id).toBe('d2')
  })

  it('picks one of multiple equally-close stories', () => {
    const game = makeGame({ room: 'factory', logemo: 0, coopcomp: 0 })
    const a = makeStory({ id: 'a', room: '', logemo: 1, coopcomp: 0 })
    const b = makeStory({ id: 'b', room: '', logemo: -1, coopcomp: 0 })
    const result = getNextStory(game, [a, b])
    expect(['a', 'b']).toContain(result!.id)
  })

  it('filters options by requirements', () => {
    const restrictedStory = makeStory({
      id: 'restricted',
      room: '',
      options: [
        { text: 'Needs flag', reqFlags: ['secret'] },
        { text: 'Open', setLogemo: 1 },
      ],
    })
    const game = makeGame({ room: 'factory', flags: [] })
    const result = getNextStory(game, [restrictedStory])
    expect(result!.options).toHaveLength(1)
    expect(result!.options[0].text).toBe('Open')
  })

  it('falls back to any unused story when no candidates match filters', () => {
    const game = makeGame({ room: 'factory', generation: 1 })
    const mismatch = makeStory({ id: 'mismatch', room: 'scotiabank', generation: 99 })
    const result = getNextStory(game, [mismatch])
    expect(result).not.toBeNull()
    expect(result!.id).toBe('mismatch')
  })

  it('returns null when no stories at all', () => {
    const game = makeGame({ room: 'factory' })
    expect(getNextStory(game, [])).toBeNull()
  })

  it('returns null when all stories already used', () => {
    const game = makeGame({
      room: 'factory',
      decisions: [makeDecision({ storyId: 'only' })],
    })
    const only = makeStory({ id: 'only', room: '' })
    expect(getNextStory(game, [only])).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// 6. getNextShow
// ---------------------------------------------------------------------------

describe('getNextShow', () => {
  it('returns a show matching room and generation (days)', () => {
    const game = makeGame({ room: 'factory', generation: 2 })
    const result = getNextShow(game, [showFactory])
    expect(result).not.toBeNull()
    expect(result!.id).toBe('show-factory')
  })

  it('filters by room', () => {
    const game = makeGame({ room: 'bar', generation: 1 })
    expect(getNextShow(game, [showFactory])).toBeNull()
  })

  it('filters by days (generation)', () => {
    const game = makeGame({ room: 'factory', generation: 5 })
    expect(getNextShow(game, [showFactory])).toBeNull()
  })

  it('excludes already-seen shows', () => {
    const game = makeGame({
      room: 'factory',
      generation: 1,
      seenShowIds: ['show-factory'],
    })
    expect(getNextShow(game, [showFactory])).toBeNull()
  })

  it('excludes invalid shows', () => {
    const game = makeGame({ room: 'factory', generation: 1 })
    expect(getNextShow(game, [showInvalid])).toBeNull()
  })

  it('returns null when no shows match', () => {
    const game = makeGame({ room: 'factory', generation: 99 })
    expect(getNextShow(game, [showFactory])).toBeNull()
  })
})

// ---------------------------------------------------------------------------
// 7. activateEnding
// ---------------------------------------------------------------------------

describe('activateEnding', () => {
  it('finds ending story by ID', () => {
    const game = makeGame({ square: 'deciding' })
    const result = activateEnding(game, 'game_over', [endingStory])
    expect(result.story!.id).toBe('game_over')
    expect(result.square).toBe('done')
  })

  it('finds ending story by flag', () => {
    const game = makeGame({ square: 'deciding' })
    const flagOnly = makeStory({ id: 'not-matching-id', flags: ['sad_end'] })
    const result = activateEnding(game, 'sad_end', [flagOnly])
    expect(result.story!.id).toBe('not-matching-id')
    expect(result.square).toBe('done')
  })

  it('sets square to done', () => {
    const game = makeGame({ square: 'deciding' })
    const result = activateEnding(game, 'nonexistent', [])
    expect(result.square).toBe('done')
  })

  it('does not set roles for non-win endings', () => {
    const game = makeGame({ square: 'deciding' })
    const result = activateEnding(game, 'game_over', [endingStory])
    expect(result.roles).toBeNull()
  })

  it('BUG FIX: calculates per-player roles on win ending', () => {
    const game = makeGame({
      square: 'deciding',
      players: 2,
      names: ['Alice', 'Bob'],
      decisions: [
        makeDecision({ turn: 1, logemo: 10, coopcomp: -5 }),
        makeDecision({ turn: 1, logemo: 20, coopcomp: 15 }),
        makeDecision({ turn: 2, logemo: -8, coopcomp: 3 }),
        makeDecision({ turn: 2, logemo: -2, coopcomp: 7 }),
      ],
    })
    const result = activateEnding(game, 'win', [winStory])
    expect(result.roles).toEqual({
      Alice: { logemo: 30, coopcomp: 10 },
      Bob: { logemo: -10, coopcomp: 10 },
    })
  })

  it('sets roles when ending story has win flag', () => {
    const game = makeGame({
      square: 'deciding',
      players: 1,
      names: ['Solo'],
      decisions: [makeDecision({ turn: 1, logemo: 7, coopcomp: -4 })],
    })
    const result = activateEnding(game, 'win-ending', [winStory])
    expect(result.roles).toEqual({
      Solo: { logemo: 7, coopcomp: -4 },
    })
  })

  it('filters ending story options by requirements', () => {
    const endWithReqs = makeStory({
      id: 'end-req',
      flags: [],
      options: [
        { text: 'Secret end', reqFlags: ['secret'] },
        { text: 'Normal end' },
      ],
    })
    const game = makeGame({ square: 'deciding', flags: [] })
    const result = activateEnding(game, 'end-req', [endWithReqs])
    expect(result.story!.options).toHaveLength(1)
    expect(result.story!.options[0].text).toBe('Normal end')
  })
})

// ---------------------------------------------------------------------------
// 8. buildResultBlurb
// ---------------------------------------------------------------------------

describe('buildResultBlurb', () => {
  it('returns empty string when both are 0', () => {
    expect(buildResultBlurb(0, 0)).toBe('')
  })

  it('+1 Efficient for logemo in (-50, 0)', () => {
    expect(buildResultBlurb(-25, 0)).toBe('+1 Efficient! ')
  })

  it('+2 Efficient for logemo <= -50', () => {
    expect(buildResultBlurb(-51, 0)).toBe('+2 Efficient! ')
    expect(buildResultBlurb(-100, 0)).toBe('+2 Efficient! ')
  })

  it('+1 Social for logemo in (0, 50]', () => {
    expect(buildResultBlurb(25, 0)).toBe('+1 Social! ')
    expect(buildResultBlurb(50, 0)).toBe('+1 Social! ')
  })

  it('+2 Social for logemo > 50', () => {
    expect(buildResultBlurb(51, 0)).toBe('+2 Social! ')
    expect(buildResultBlurb(100, 0)).toBe('+2 Social! ')
  })

  it('+1 Safe for coopcomp in (-50, 0)', () => {
    expect(buildResultBlurb(0, -25)).toBe('+1 Safe!')
  })

  it('+2 Safe for coopcomp <= -50', () => {
    expect(buildResultBlurb(0, -51)).toBe('+2 Safe!')
  })

  it('+1 Adventurous for coopcomp in (0, 50]', () => {
    expect(buildResultBlurb(0, 25)).toBe('+1 Adventurous!')
    expect(buildResultBlurb(0, 50)).toBe('+1 Adventurous!')
  })

  it('+2 Adventurous for coopcomp > 50', () => {
    expect(buildResultBlurb(0, 51)).toBe('+2 Adventurous!')
  })

  it('combines logemo and coopcomp bands', () => {
    expect(buildResultBlurb(30, -60)).toBe('+1 Social! +2 Safe!')
    expect(buildResultBlurb(-80, 10)).toBe('+2 Efficient! +1 Adventurous!')
  })

  it('boundary: logemo = -50 is +1 Efficient', () => {
    expect(buildResultBlurb(-50, 0)).toBe('+1 Efficient! ')
  })

  it('boundary: coopcomp = -50 is +1 Safe', () => {
    expect(buildResultBlurb(0, -50)).toBe('+1 Safe!')
  })
})
