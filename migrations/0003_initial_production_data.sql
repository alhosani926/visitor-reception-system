-- Initial production data: reception screens and access cards only.
-- Safe for production. This file does NOT create demo users.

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
  ('A006', 'Access Card A006', 'available'),
  ('A007', 'Access Card A007', 'available'),
  ('A008', 'Access Card A008', 'available'),
  ('A009', 'Access Card A009', 'available'),
  ('A010', 'Access Card A010', 'available'),
  ('B001', 'Access Card B001', 'available'),
  ('B002', 'Access Card B002', 'available'),
  ('B003', 'Access Card B003', 'available'),
  ('B004', 'Access Card B004', 'available'),
  ('B005', 'Access Card B005', 'available'),
  ('B006', 'Access Card B006', 'available'),
  ('B007', 'Access Card B007', 'available'),
  ('B008', 'Access Card B008', 'available'),
  ('B009', 'Access Card B009', 'available'),
  ('B010', 'Access Card B010', 'available');
