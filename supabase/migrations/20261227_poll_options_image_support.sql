-- Add image_url column to poll_options table for image support
ALTER TABLE poll_options
ADD COLUMN IF NOT EXISTS image_url TEXT;