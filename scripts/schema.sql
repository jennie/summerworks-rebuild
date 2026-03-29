-- SummerWorks Adventure - Neon Postgres Schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mongo_id TEXT UNIQUE,
  generation INTEGER NOT NULL DEFAULT 0,
  round INTEGER NOT NULL DEFAULT 0,
  room TEXT NOT NULL DEFAULT '',
  flags TEXT[] NOT NULL DEFAULT '{}',
  image TEXT NOT NULL DEFAULT 'img_tbd',
  logemo INTEGER NOT NULL DEFAULT 0 CHECK (logemo BETWEEN -100 AND 100),
  coopcomp INTEGER NOT NULL DEFAULT 0 CHECK (coopcomp BETWEEN -100 AND 100),
  text TEXT NOT NULL DEFAULT 'PLACEHOLDER',
  options JSONB NOT NULL DEFAULT '[]',
  tally JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE shows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mongo_id TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  room TEXT NOT NULL DEFAULT '',
  key TEXT,
  days INTEGER[] NOT NULL DEFAULT '{}',
  valid BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  players INTEGER NOT NULL CHECK (players BETWEEN 1 AND 4),
  names TEXT[] NOT NULL DEFAULT ARRAY['Player 1','Player 2','Player 3','Player 4'],
  generation INTEGER NOT NULL DEFAULT 1,
  round INTEGER NOT NULL DEFAULT 1,
  turn INTEGER NOT NULL DEFAULT 1,
  square TEXT NOT NULL DEFAULT 'new_round'
    CHECK (square IN ('new_round','watching','deciding','new_generation','done')),
  rooms TEXT[] NOT NULL DEFAULT '{}',
  room TEXT,
  room_history JSONB NOT NULL DEFAULT '[]',
  story_snapshot JSONB,
  show_snapshot JSONB,
  seen_show_ids UUID[] NOT NULL DEFAULT '{}',
  decisions JSONB NOT NULL DEFAULT '[]',
  logemo INTEGER NOT NULL DEFAULT 0,
  coopcomp INTEGER NOT NULL DEFAULT 0,
  flags TEXT[] NOT NULL DEFAULT '{}',
  result_blurb TEXT,
  roles JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_stories_generation ON stories(generation);
CREATE INDEX idx_stories_room ON stories(room);
CREATE INDEX idx_shows_room ON shows(room);
CREATE INDEX idx_shows_valid ON shows(valid);
CREATE INDEX idx_games_square ON games(square);
