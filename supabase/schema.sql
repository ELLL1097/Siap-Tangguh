-- =============================================================================
-- SiagaTangguh — Skema Database Supabase (PostgreSQL + RLS + Realtime)
-- Fokus Wilayah: Kota Pontianak & Kabupaten Kubu Raya, Kalimantan Barat
-- Kerangka Strategis: KITA TANGGUH 2026–2029 & Kesiapsiagaan Cuaca Ekstrem
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- A. Tabel hazard_zones (Titik Rawan Bencana Tetap)
-- -----------------------------------------------------------------------------
create table if not exists public.hazard_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('banjir', 'karhutla_asap', 'angin_kencang', 'pasang_rob')),
  severity text not null check (severity in ('normal', 'waspada', 'siaga', 'awas')),
  latitude double precision not null,
  longitude double precision not null,
  water_level_cm int not null default 0,
  description text not null,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- B. Tabel evacuation_posts (Posko Evakuasi & Titik Kumpul)
-- -----------------------------------------------------------------------------
create table if not exists public.evacuation_posts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  latitude double precision not null,
  longitude double precision not null,
  category text not null default 'banjir' check (category in ('banjir', 'karhutla_asap', 'angin_kencang', 'pasang_rob')),
  severity text not null default 'normal' check (severity in ('normal', 'waspada', 'siaga', 'awas')),
  water_level_cm int not null default 0,
  description text not null default '',
  capacity_total int not null check (capacity_total > 0),
  capacity_used int not null default 0 check (capacity_used >= 0),
  status text not null check (status in ('buka', 'penuh', 'siaga')),
  contact_phone text not null
);

-- -----------------------------------------------------------------------------
-- C. Tabel emergency_reports (Laporan Kejadian Darurat Warga Real-time)
-- -----------------------------------------------------------------------------
create table if not exists public.emergency_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  reporter_name text not null,
  title text not null,
  category text not null check (category in ('banjir', 'kebakaran', 'kabut_asap', 'pohon_tumbang')),
  severity text not null check (severity in ('ringan', 'sedang', 'parah')),
  latitude double precision not null,
  longitude double precision not null,
  water_level_cm int not null default 0,
  location_note text not null,
  description text not null,
  status text not null default 'aktif' check (status in ('aktif', 'terverifikasi', 'selesai')),
  confirmations_count int not null default 1 check (confirmations_count >= 1),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- D. Tabel user_checklists (Progres Checklist Tas Siaga per User)
-- -----------------------------------------------------------------------------
create table if not exists public.user_checklists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  item_key text not null,
  is_checked boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint user_checklists_user_item_unique unique (user_id, item_key)
);

-- Index untuk performa query
create index if not exists idx_emergency_reports_created_at on public.emergency_reports (created_at desc);
create index if not exists idx_emergency_reports_status on public.emergency_reports (status);
create index if not exists idx_user_checklists_user_id on public.user_checklists (user_id);

-- -----------------------------------------------------------------------------
-- E. Row Level Security (RLS) & Kebijakan Akses
-- -----------------------------------------------------------------------------
alter table public.hazard_zones enable row level security;
alter table public.evacuation_posts enable row level security;
alter table public.emergency_reports enable row level security;
alter table public.user_checklists enable row level security;

-- Public/anon & authenticated dapat membaca data peta dan posko
drop policy if exists "Public can read hazard_zones" on public.hazard_zones;
create policy "Public can read hazard_zones"
  on public.hazard_zones for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read evacuation_posts" on public.evacuation_posts;
create policy "Public can read evacuation_posts"
  on public.evacuation_posts for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read emergency_reports" on public.emergency_reports;
create policy "Public can read emergency_reports"
  on public.emergency_reports for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can manage hazard_zones" on public.hazard_zones;
create policy "Authenticated users can manage hazard_zones"
  on public.hazard_zones for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can manage evacuation_posts" on public.evacuation_posts;
create policy "Authenticated users can manage evacuation_posts"
  on public.evacuation_posts for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can insert emergency_reports" on public.emergency_reports;
drop policy if exists "Authenticated users can update emergency_reports" on public.emergency_reports;
drop policy if exists "Authenticated users can manage emergency_reports" on public.emergency_reports;
create policy "Authenticated users can manage emergency_reports"
  on public.emergency_reports for all to authenticated using (true) with check (true);

-- User hanya dapat membaca, menambah, dan mengubah checklist miliknya sendiri
drop policy if exists "Users can view own checklists" on public.user_checklists;
create policy "Users can view own checklists"
  on public.user_checklists for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own checklists" on public.user_checklists;
create policy "Users can insert own checklists"
  on public.user_checklists for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own checklists" on public.user_checklists;
create policy "Users can update own checklists"
  on public.user_checklists for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- F. Supabase Realtime Publication
-- -----------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array['emergency_reports', 'hazard_zones', 'evacuation_posts']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end
$$;

-- -----------------------------------------------------------------------------
-- G. Seed Data Kontekstual Kota Pontianak & Kabupaten Kubu Raya
-- -----------------------------------------------------------------------------
insert into public.hazard_zones (name, category, severity, latitude, longitude, water_level_cm, description)
values
  (
    'Jalan Reformasi (Pontianak Tenggara)',
    'banjir',
    'siaga',
    -0.0566,
    109.3490,
    35,
    'Rawan genangan cepat saat hujan deras disertai drainase parit primer penuh. Pengendara motor diimbau mencari jalur alternatif melalui Jl. Ahmad Yani.'
  ),
  (
    'Kawasan Kota Baru / Jl. Prof. M. Yamin (Pontianak Selatan)',
    'banjir',
    'waspada',
    -0.0448,
    109.3228,
    20,
    'Genangan rutin di titik cekungan jalan dan persimpangan pasar saat intensitas hujan tinggi lebih dari 2 jam.'
  ),
  (
    'Bantaran Sungai Kapuas / Pasar Tengah (Pontianak Kota)',
    'pasang_rob',
    'waspada',
    -0.0218,
    109.3365,
    25,
    'Kenaikan muka air pasang Sungai Kapuas meluap ke area dermaga dan jalan pesisir pasar saat fase pasang maksimum.'
  ),
  (
    'Kawasan Gambut Jl. Ahmad Yani 2 / Arteri Supadio (Kubu Raya)',
    'karhutla_asap',
    'siaga',
    -0.0915,
    109.3832,
    0,
    'Lahan gambut kering rentan titik panas (hotspot). Jarak pandang menurun akibat kepulan asap pada pagi dan sore hari saat angin kering.'
  ),
  (
    'Wilayah Siantan / Pontianak Utara (Kawasan Pesisir & Sungai)',
    'pasang_rob',
    'normal',
    -0.0025,
    109.3475,
    5,
    'Pantauan pasang surut muara Sungai Kapuas Kecil dalam batas normal. Tetap pantau informasi pasang purnama.'
  ),
  (
    'Perbatasan Sungai Raya Dalam (Pontianak - Kubu Raya)',
    'banjir',
    'waspada',
    -0.0725,
    109.3545,
    15,
    'Titik pertemuan limpasan air permukiman dan parit penghubung perbatasan Pontianak–Kubu Raya berpotensi menggenang saat hujan malam.'
  ),
  (
    'Koridor Jembatan Kapuas II / Tanjung Hulu (Pontianak Timur)',
    'angin_kencang',
    'waspada',
    -0.0278,
    109.3822,
    0,
    'Terpaan angin kencang lintas sungai dan potensi hujan badai konvektif yang berisiko menumbangkan baliho atau dahan pohon.'
  );

insert into public.evacuation_posts (name, address, latitude, longitude, capacity_total, capacity_used, status, contact_phone)
values
  (
    'GOR Pangsuma Pontianak',
    'Jl. Ahmad Yani, Bangka Belitung Laut, Kec. Pontianak Tenggara, Kota Pontianak',
    -0.0442,
    109.3422,
    500,
    115,
    'buka',
    '(0561) 734-112'
  ),
  (
    'Aula Kantor Camat Pontianak Tenggara',
    'Jl. Parit H. Husin II, Bangka Belitung Darat, Kec. Pontianak Tenggara, Kota Pontianak',
    -0.0628,
    109.3585,
    200,
    48,
    'buka',
    '(0561) 712-409'
  ),
  (
    'Gedung Pontianak Convention Center (PCC)',
    'Jl. Sultan Abdurrahman, Akcaya, Kec. Pontianak Selatan, Kota Pontianak',
    -0.0366,
    109.3338,
    800,
    210,
    'buka',
    '(0561) 768-900'
  ),
  (
    'Posko Utama BPBD Kalbar / Kubu Raya',
    'Jl. Adi Sucipto Km. 6, Sungai Raya, Kec. Sungai Raya, Kab. Kubu Raya',
    -0.0680,
    109.3810,
    350,
    310,
    'siaga',
    '(0561) 721-119'
  );

insert into public.emergency_reports (reporter_name, title, category, severity, latitude, longitude, location_note, description, status, confirmations_count, created_at)
values
  (
    'Rizky Pratama (Relawan KITA TANGGUH)',
    'Genangan 40 cm di Simpang Jl. Reformasi - Untan',
    'banjir',
    'sedang',
    -0.0558,
    109.3484,
    'Depan Jl. Reformasi dekat bundaran & kampus Untan',
    'Air parit meluap setelah hujan deras 90 menit. Motor matic diimbau tidak menerobos jalur kiri karena arus saluran cukup kuat.',
    'aktif',
    7,
    now() - interval '35 minutes'
  ),
  (
    'Siti Rahmawati',
    'Kabut Asap Tebal di Koridor Arteri Supadio',
    'kabut_asap',
    'parah',
    -0.0885,
    109.3790,
    'Jl. Ahmad Yani 2 arah Bundaran Gaforaya, Kubu Raya',
    'Asap pembakaran lahan gambut terbawa angin ke badan jalan, jarak pandang tersisa sekitar 40 meter. Pengguna jalan harap menyalakan lampu kabut dan memakai masker N95.',
    'terverifikasi',
    12,
    now() - interval '2 hours'
  ),
  (
    'Hendra Wijaya',
    'Dahan Pohon Trembesi Tumbang Menutup Sebagian Jalan',
    'pohon_tumbang',
    'sedang',
    -0.0315,
    109.3408,
    'Jl. Gajah Mada dekat simpang Jl. Budi Karya, Pontianak Selatan',
    'Terpaan angin kencang mematahkan dahan besar dan menimpa kabel penerangan jalan. Satu lajur arah Sungai Kapuas tersendat, tim DLH sudah dihubungi.',
    'aktif',
    4,
    now() - interval '1 hour 15 minutes'
  );

-- JALANKAN BAGIAN INI DI SQL EDITOR SUPABASE UNTUK MENGAKTIFKAN EDIT/HAPUS
alter table public.hazard_zones enable row level security;
alter table public.evacuation_posts enable row level security;
alter table public.emergency_reports enable row level security;

alter table public.evacuation_posts
  add column if not exists category text not null default 'banjir',
  add column if not exists severity text not null default 'normal',
  add column if not exists water_level_cm int not null default 0,
  add column if not exists description text not null default '';

alter table public.evacuation_posts
  drop constraint if exists evacuation_posts_category_check,
  add constraint evacuation_posts_category_check check (category in ('banjir', 'karhutla_asap', 'angin_kencang', 'pasang_rob')),
  drop constraint if exists evacuation_posts_severity_check,
  add constraint evacuation_posts_severity_check check (severity in ('normal', 'waspada', 'siaga', 'awas'));

alter table public.emergency_reports
  add column if not exists water_level_cm int not null default 0;

drop policy if exists "Authenticated users can manage hazard_zones" on public.hazard_zones;
create policy "Authenticated users can manage hazard_zones"
  on public.hazard_zones for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can manage evacuation_posts" on public.evacuation_posts;
create policy "Authenticated users can manage evacuation_posts"
  on public.evacuation_posts for all to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can insert emergency_reports" on public.emergency_reports;
drop policy if exists "Authenticated users can update emergency_reports" on public.emergency_reports;
drop policy if exists "Authenticated users can manage emergency_reports" on public.emergency_reports;
create policy "Authenticated users can manage emergency_reports"
  on public.emergency_reports for all to authenticated using (true) with check (true);
