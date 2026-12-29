-- SCHEMA SQL PER D20 AT HAND (SUPABASE)
-- Esegui questo script nello SQL Editor di Supabase per preparare il database.

-- 1. Tabella Roster (Personaggi, NPC, Mostri personalizzati)
CREATE TABLE IF NOT EXISTS roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'pc', -- pc, npc, mob
  level INTEGER,
  hp_max INTEGER NOT NULL DEFAULT 10,
  hp_current INTEGER,
  ac INTEGER,
  abilities JSONB DEFAULT '{"str":10, "dex":10, "con":10, "int":10, "wis":10, "cha":10}',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabella Incontri (Stato del combat tracker)
CREATE TABLE IF NOT EXISTS encounters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  entities JSONB NOT NULL DEFAULT '[]',
  active_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  last_updated TIMESTAMPTZ DEFAULT now()
);

-- 3. Tabella Note di Sessione
CREATE TABLE IF NOT EXISTS session_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT DEFAULT '',
  last_updated TIMESTAMPTZ DEFAULT now()
);

-- Abilita Row Level Security (RLS) per la sicurezza (SaaS mode)
ALTER TABLE roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE encounters ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_notes ENABLE ROW LEVEL SECURITY;

-- Policy: ogni utente può vedere/modificare solo i propri dati
CREATE POLICY "Users can manage their own roster" ON roster
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own encounters" ON encounters
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own notes" ON session_notes
  FOR ALL USING (auth.uid() = user_id);

-- 4. Tabella Template Incontri (Encounter Builder)
CREATE TABLE IF NOT EXISTS encounter_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  entities JSONB NOT NULL DEFAULT '[]',
  difficulty TEXT,
  total_xp INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tabella Mostri Homebrew
CREATE TABLE IF NOT EXISTS homebrew_monsters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT,
  cr FLOAT,
  xp INTEGER,
  ac INTEGER,
  hp_max INTEGER,
  abilities JSONB DEFAULT '{"str":10, "dex":10, "con":10, "int":10, "wis":10, "cha":10}',
  actions JSONB DEFAULT '[]',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE encounter_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE homebrew_monsters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own encounter templates" ON encounter_templates
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own homebrew monsters" ON homebrew_monsters
  FOR ALL USING (auth.uid() = user_id);

