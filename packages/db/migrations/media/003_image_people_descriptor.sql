-- Persist Human face embeddings per tag for fast match without re-detect.
ALTER TABLE image_people
  ADD COLUMN IF NOT EXISTS descriptor TEXT;