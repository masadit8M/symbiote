-- Add test posts with unique_id to timeline_posts table
-- Run this in the Supabase SQL Editor

-- Insert test helper post
INSERT INTO timeline_posts (
  user_id,
  user_name,
  user_avatar,
  type,
  content,
  subject,
  location,
  price,
  price_type,
  unique_id,
  created_at
) VALUES (
  'test-helper-1',
  'Sari Wijaya',
  '',
  'helper_available',
  'Ahli dalam kalkulus dan aljabar linear. Tersedia untuk sesi bimbingan.',
  'Mathematics',
  'Jakarta, Indonesia',
  50000,
  'hourly',
  'HMATUSER1ABC123',
  NOW()
);

-- Insert test requester post
INSERT INTO timeline_posts (
  user_id,
  user_name,
  user_avatar,
  type,
  content,
  subject,
  location,
  price,
  price_type,
  unique_id,
  created_at
) VALUES (
  'test-requester-1',
  'Ahmad Rahman',
  '',
  'requester_needs_help',
  'Butuh bantuan dengan proyek React. Mencari seseorang yang dapat menjelaskan konsep dengan jelas.',
  'Programming',
  'Bandung, Indonesia',
  75000,
  'hourly',
  'RPROUSER2DEF456',
  NOW()
);

-- Verify the posts were added
SELECT id, user_name, type, unique_id, subject FROM timeline_posts WHERE unique_id IS NOT NULL; 