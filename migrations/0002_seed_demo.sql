-- Optional demo seed for local testing or staging only.
-- Demo users and passwords:
--   admin / Admin12345!
--   reception / Reception123!
--   security / Security123!
-- Do not use these accounts in production.

INSERT OR IGNORE INTO users(name, username, password_hash, role, is_active) VALUES
  ('System Administrator', 'admin', 'pbkdf2_sha256$310000$1P8BXI6zw8KTkE1fO6Xoog$PjV5kxOmrkbRAvt0AcoGlz5RRtNUxNgyDkgaQiuP5kY', 'admin', 1),
  ('Reception Desk', 'reception', 'pbkdf2_sha256$310000$xxboK3MkOjMwMbdIk4t-OA$2z-wfJW5NTWq3UpZ8PGCImY6Ac3BhdRo2omd6uY8aSs', 'receptionist', 1),
  ('Security Desk', 'security', 'pbkdf2_sha256$310000$cv1kBOgpCq3qL3QnYeKbaA$6frzZjOsF-bbMuEEvRBa0T5DGZ66YzOLMaJdWtdaF5k', 'security', 1);

INSERT OR IGNORE INTO reception_screens(code, name_en, name_ar, reception_area, screen_number) VALUES
  ('R1S1', 'Reception 1 - Screen 1', 'الاستقبال 1 - الشاشة 1', 'Reception 1', 1),
  ('R1S2', 'Reception 1 - Screen 2', 'الاستقبال 1 - الشاشة 2', 'Reception 1', 2),
  ('R1S3', 'Reception 1 - Screen 3', 'الاستقبال 1 - الشاشة 3', 'Reception 1', 3),
  ('R2S1', 'Reception 2 - Screen 1', 'الاستقبال 2 - الشاشة 1', 'Reception 2', 1),
  ('R2S2', 'Reception 2 - Screen 2', 'الاستقبال 2 - الشاشة 2', 'Reception 2', 2),
  ('R2S3', 'Reception 2 - Screen 3', 'الاستقبال 2 - الشاشة 3', 'Reception 2', 3);

INSERT OR IGNORE INTO access_cards(card_number, label, status) VALUES
  ('A001', 'Access Card A001', 'available'),
  ('A002', 'Access Card A002', 'available'),
  ('A003', 'Access Card A003', 'available'),
  ('A004', 'Access Card A004', 'available'),
  ('A005', 'Access Card A005', 'available'),
  ('B001', 'Access Card B001', 'available'),
  ('B002', 'Access Card B002', 'available'),
  ('B003', 'Access Card B003', 'available'),
  ('B004', 'Access Card B004', 'available'),
  ('B005', 'Access Card B005', 'available');

INSERT OR IGNORE INTO hosts(name, department, email, phone) VALUES
  ('Ahmed Al Mansoori', 'Administration', 'ahmed@example.local', '+971500000001'),
  ('Fatima Al Hammadi', 'Human Resources', 'fatima@example.local', '+971500000002'),
  ('Mohammed Al Ali', 'Operations', 'mohammed@example.local', '+971500000003');
