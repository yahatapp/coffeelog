-- Run in the preview seed transaction after migrations. Keep the app tables
-- explicit so a foreign key from an unlisted table blocks the reset.
TRUNCATE TABLE
  brewlog.brew_pours,
  brewlog.brew_logs,
  brewlog.beans,
  brewlog.drippers,
  brewlog.grinders,
  brewlog.profiles,
  brewlog.households,
  cafelog.cafe_log_links,
  cafelog.cafe_log_images,
  cafelog.cafe_logs,
  cafelog.profiles,
  coffeelog.stores
RESTRICT;

-- The first two stores share a name so the prefecture distinguishes them.
INSERT INTO coffeelog.stores (id, name, prefecture, links)
VALUES
  ('00000000-0000-4000-8000-000000000101', '試飲室 はる', '東京都', '["https://example.com/tokyo"]'),
  ('00000000-0000-4000-8000-000000000102', '試飲室 はる', '京都府', '[]'),
  ('00000000-0000-4000-8000-000000000103', 'オンライン焙煎室', NULL, '["https://example.com/shop"]'),
  ('00000000-0000-4000-8000-000000000104', '記録のない店', '福岡県', '[]');

INSERT INTO brewlog.households (id, name)
VALUES
  ('00000000-0000-4000-8000-000000000201', '検証用の家'),
  ('00000000-0000-4000-8000-000000000202', '別世帯の検証用');

INSERT INTO brewlog.profiles (line_user_id, household_id, display_name)
VALUES
  (current_setting('coffeelog.preview_brewlog_line_user_id'), '00000000-0000-4000-8000-000000000201', '検証ユーザー'),
  ('preview-partner', '00000000-0000-4000-8000-000000000201', '同じ世帯のメンバー'),
  ('preview-other', '00000000-0000-4000-8000-000000000202', '別世帯のメンバー');

INSERT INTO cafelog.profiles (line_user_id, display_name)
VALUES
  (current_setting('coffeelog.preview_cafelog_line_user_id'), '検証ユーザー'),
  ('preview-other', '別ユーザー');

INSERT INTO brewlog.drippers (id, household_id, name, is_default, created_at)
VALUES
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000201', '円すい型', true, '2026-10-03T01:00:00'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000201', '平底型', false, '2026-10-03T02:00:00');

INSERT INTO brewlog.grinders (
  id, household_id, name, fine_max, medium_fine_max, medium_max, medium_coarse_max, is_default, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000201', '手挽きミル', 6, 9, 15, 22, true, '2026-10-03T01:00:00'),
  ('00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000201', '電動ミル', 4, 8, 14, 24, false, '2026-10-03T02:00:00');

INSERT INTO brewlog.beans (
  id, household_id, name, coffee_type, origin, region, variety, farm, producer,
  store_id, roast_level, roast_date, purchase_date, process_method, note, is_archived, deleted_at, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000201', 'シダマ ウォッシュド', 'specialty',
   'エチオピア', 'シダマ', '在来種', '朝霧農園', '検証用生産者', '00000000-0000-4000-8000-000000000101',
   1, '2026-10-02', '2026-10-05', 'ウォッシュド', '紅茶の香りと柑橘の余韻。', false, NULL, '2026-10-05T01:00:00'),
  ('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000201', '毎日のブレンド', 'regular',
   NULL, NULL, NULL, NULL, NULL, '00000000-0000-4000-8000-000000000102',
   4, NULL, '2026-10-06', NULL, NULL, false, NULL, '2026-10-06T01:00:00'),
  ('00000000-0000-4000-8000-000000000503', '00000000-0000-4000-8000-000000000201', '飲み切ったケニア', 'specialty',
   'ケニア', NULL, NULL, NULL, NULL, '00000000-0000-4000-8000-000000000103',
   2, NULL, NULL, 'ナチュラル', NULL, true, NULL, '2026-10-04T01:00:00'),
  ('00000000-0000-4000-8000-000000000504', '00000000-0000-4000-8000-000000000201', '削除済みの豆', 'regular',
   NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, '2026-10-08T04:00:00', '2026-10-04T02:00:00'),
  ('00000000-0000-4000-8000-000000000505', '00000000-0000-4000-8000-000000000202', '別世帯の豆', 'regular',
   NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, '2026-10-06T02:00:00');

INSERT INTO brewlog.beans (
  id, parent_bean_id, version, household_id, name, coffee_type, origin, region, store_id, roast_level, roast_date, process_method, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000506', '00000000-0000-4000-8000-000000000501', '10月の再購入',
   '00000000-0000-4000-8000-000000000201', 'シダマ ウォッシュド', 'specialty', 'エチオピア', 'シダマ',
   '00000000-0000-4000-8000-000000000101', 2, '2026-10-16', 'ウォッシュド', '2026-10-18T01:00:00');

INSERT INTO brewlog.brew_logs (
  id, bean_id, user_id, household_id, method, grind_size, water_temp, bean_amount, water_amount,
  rating, brew_comment, note, brew_date, dripper_id, grinder_id, temp_type, ice_amount,
  yield_amount, drawdown_time, has_rinse, has_bypass, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000501',
   current_setting('coffeelog.preview_brewlog_line_user_id'), '00000000-0000-4000-8000-000000000201',
   'ハンドドリップ', 13, 92, 15, 240, 4.5, '柑橘と紅茶', '温度が下がると甘みが出た。', '2026-10-07',
   '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000401',
   'hot', NULL, 208, 175, true, false, '2026-10-07T01:00:00'),
  ('00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000502',
   'preview-partner', '00000000-0000-4000-8000-000000000201',
   '急冷式', 9, 88, 18, 145, 3.5, 'カカオ', NULL, '2026-10-09',
   '00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000402',
   'ice', 95, 213, 150, false, true, '2026-10-09T03:00:00'),
  ('00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-000000000506',
   current_setting('coffeelog.preview_brewlog_line_user_id'), '00000000-0000-4000-8000-000000000201',
   NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL,
   'hot', NULL, NULL, NULL, NULL, false, '2026-10-20T01:00:00'),
  ('00000000-0000-4000-8000-000000000604', '00000000-0000-4000-8000-000000000505',
   'preview-other', '00000000-0000-4000-8000-000000000202',
   NULL, NULL, NULL, NULL, NULL, NULL, NULL, '別世帯の非表示確認用', '2026-10-21', NULL, NULL,
   'hot', NULL, NULL, NULL, NULL, false, '2026-10-21T01:00:00');

INSERT INTO brewlog.brew_pours (id, brew_log_id, pour_number, water_amount, duration, pour_type)
VALUES
  ('00000000-0000-4000-8000-000000000901', '00000000-0000-4000-8000-000000000601', 1, 40, 30, 'all'),
  ('00000000-0000-4000-8000-000000000902', '00000000-0000-4000-8000-000000000601', 2, 110, 45, 'center_around'),
  ('00000000-0000-4000-8000-000000000903', '00000000-0000-4000-8000-000000000601', 3, 90, 40, 'center_only'),
  ('00000000-0000-4000-8000-000000000904', '00000000-0000-4000-8000-000000000602', 1, 35, 30, 'all'),
  ('00000000-0000-4000-8000-000000000905', '00000000-0000-4000-8000-000000000602', 2, 110, 55, 'center_only');

INSERT INTO cafelog.cafe_logs (
  id, user_id, store_id, origin, region, variety, farm, producer, process, roast,
  is_blend, serving_style, flavor_notes, rating, price, note, visit_date, created_at
)
VALUES
  ('00000000-0000-4000-8000-000000000701', current_setting('coffeelog.preview_cafelog_line_user_id'),
   '00000000-0000-4000-8000-000000000101', 'エチオピア', 'シダマ', '在来種', '朝霧農園', '検証用生産者',
   'ウォッシュド', '浅煎り', false, 'hot', ARRAY['レモン', '紅茶', 'はちみつ'],
   4.5, 850, '抽出直後はレモン。冷めると紅茶のような香り。', '2026-10-07', '2026-10-07T04:00:00'),
  ('00000000-0000-4000-8000-000000000702', current_setting('coffeelog.preview_cafelog_line_user_id'),
   '00000000-0000-4000-8000-000000000102', NULL, NULL, NULL, NULL, NULL,
   NULL, '深煎り', true, 'iced', ARRAY['カカオ'], 3, 550, NULL, '2026-10-09', '2026-10-09T05:00:00'),
  ('00000000-0000-4000-8000-000000000703', current_setting('coffeelog.preview_cafelog_line_user_id'),
   '00000000-0000-4000-8000-000000000101', NULL, NULL, NULL, NULL, NULL,
   NULL, NULL, NULL, NULL, ARRAY[]::text[], NULL, NULL, NULL, NULL, '2026-10-20T05:00:00'),
  ('00000000-0000-4000-8000-000000000704', 'preview-other',
   '00000000-0000-4000-8000-000000000101', NULL, NULL, NULL, NULL, NULL,
   NULL, NULL, NULL, 'hot', ARRAY[]::text[], NULL, NULL, '別ユーザーの非表示確認用', '2026-10-21', '2026-10-21T05:00:00');

INSERT INTO cafelog.cafe_log_links (id, cafe_log_id, url, type, position)
VALUES
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000000701', 'https://example.com/menu', 'website', 0),
  ('00000000-0000-4000-8000-000000001002', '00000000-0000-4000-8000-000000000701', 'https://www.google.com/maps/search/?api=1&query=Tokyo%20Station', 'google_maps', 1),
  ('00000000-0000-4000-8000-000000001003', '00000000-0000-4000-8000-000000000702', 'https://example.com/iced-menu', 'website', 0);

-- Upload the matching JPEG files to the Preview R2 bucket before photo checks.
INSERT INTO cafelog.cafe_log_images (id, cafe_log_id, object_key, position, content_type, byte_size)
VALUES
  ('00000000-0000-4000-8000-000000000801', '00000000-0000-4000-8000-000000000701', 'preview-seed/hot.jpg', 0, 'image/jpeg', 10463),
  ('00000000-0000-4000-8000-000000000802', '00000000-0000-4000-8000-000000000701', 'preview-seed/iced.jpg', 1, 'image/jpeg', 9936);
