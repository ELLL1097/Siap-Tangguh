import type {
  ChecklistItem,
  EmergencyReport,
  EvacuationPost,
  HazardZone,
} from '../types/disaster';

export const PONTIANAK_CENTER: [number, number] = [-0.0263, 109.3425];
export const DEFAULT_MAP_ZOOM = 13;

export const SEED_HAZARD_ZONES: HazardZone[] = [
  {
    id: 'hz-reformasi',
    name: 'Jalan Reformasi (Pontianak Tenggara)',
    category: 'banjir',
    severity: 'siaga',
    latitude: -0.0566,
    longitude: 109.3490,
    water_level_cm: 35,
    description:
      'Rawan genangan cepat saat hujan deras disertai drainase parit primer penuh. Pengendara motor diimbau mencari jalur alternatif melalui Jl. Ahmad Yani.',
    updated_at: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'hz-kotabaru',
    name: 'Kawasan Kota Baru / Jl. Prof. M. Yamin (Pontianak Selatan)',
    category: 'banjir',
    severity: 'waspada',
    latitude: -0.0448,
    longitude: 109.3228,
    water_level_cm: 20,
    description:
      'Genangan rutin di titik cekungan jalan dan persimpangan pasar saat intensitas hujan tinggi lebih dari 2 jam.',
    updated_at: new Date(Date.now() - 50 * 60 * 1000).toISOString(),
  },
  {
    id: 'hz-pasartengah',
    name: 'Bantaran Sungai Kapuas / Pasar Tengah (Pontianak Kota)',
    category: 'pasang_rob',
    severity: 'waspada',
    latitude: -0.0218,
    longitude: 109.3365,
    water_level_cm: 25,
    description:
      'Kenaikan muka air pasang Sungai Kapuas meluap ke area dermaga dan jalan pesisir pasar saat fase pasang maksimum.',
    updated_at: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
  },
  {
    id: 'hz-arteri-supadio',
    name: 'Kawasan Gambut Jl. Ahmad Yani 2 / Arteri Supadio (Kubu Raya)',
    category: 'karhutla_asap',
    severity: 'siaga',
    latitude: -0.0915,
    longitude: 109.3832,
    water_level_cm: 0,
    description:
      'Lahan gambut kering rentan titik panas (hotspot). Jarak pandang menurun akibat kepulan asap pada pagi dan sore hari saat angin kering.',
    updated_at: new Date(Date.now() - 95 * 60 * 1000).toISOString(),
  },
  {
    id: 'hz-siantan',
    name: 'Wilayah Siantan / Pontianak Utara (Kawasan Pesisir & Sungai)',
    category: 'pasang_rob',
    severity: 'normal',
    latitude: -0.0025,
    longitude: 109.3475,
    water_level_cm: 5,
    description:
      'Pantauan pasang surut muara Sungai Kapuas Kecil dalam batas normal. Tetap pantau informasi pasang purnama.',
    updated_at: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
  {
    id: 'hz-serdam',
    name: 'Perbatasan Sungai Raya Dalam (Pontianak - Kubu Raya)',
    category: 'banjir',
    severity: 'waspada',
    latitude: -0.0725,
    longitude: 109.3545,
    water_level_cm: 15,
    description:
      'Titik pertemuan limpasan air permukiman dan parit penghubung perbatasan Pontianak–Kubu Raya berpotensi menggenang saat hujan malam.',
    updated_at: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
  },
  {
    id: 'hz-kapuas2',
    name: 'Koridor Jembatan Kapuas II / Tanjung Hulu (Pontianak Timur)',
    category: 'angin_kencang',
    severity: 'waspada',
    latitude: -0.0278,
    longitude: 109.3822,
    water_level_cm: 0,
    description:
      'Terpaan angin kencang lintas sungai dan potensi hujan badai konvektif yang berisiko menumbangkan baliho atau dahan pohon.',
    updated_at: new Date(Date.now() - 65 * 60 * 1000).toISOString(),
  },
];

export const SEED_EVACUATION_POSTS: EvacuationPost[] = [
  {
    id: 'ep-pangsuma',
    name: 'GOR Pangsuma Pontianak',
    address: 'Jl. Ahmad Yani, Bangka Belitung Laut, Kec. Pontianak Tenggara, Kota Pontianak',
    latitude: -0.0442,
    longitude: 109.3422,
    capacity_total: 500,
    capacity_used: 115,
    status: 'buka',
    contact_phone: '(0561) 734-112',
  },
  {
    id: 'ep-camat-ptk-tenggara',
    name: 'Aula Kantor Camat Pontianak Tenggara',
    address: 'Jl. Parit H. Husin II, Bangka Belitung Darat, Kec. Pontianak Tenggara, Kota Pontianak',
    latitude: -0.0628,
    longitude: 109.3585,
    capacity_total: 200,
    capacity_used: 48,
    status: 'buka',
    contact_phone: '(0561) 712-409',
  },
  {
    id: 'ep-pcc',
    name: 'Gedung Pontianak Convention Center (PCC)',
    address: 'Jl. Sultan Abdurrahman, Akcaya, Kec. Pontianak Selatan, Kota Pontianak',
    latitude: -0.0366,
    longitude: 109.3338,
    capacity_total: 800,
    capacity_used: 210,
    status: 'buka',
    contact_phone: '(0561) 768-900',
  },
  {
    id: 'ep-bpbd-kalbar',
    name: 'Posko Utama BPBD Kalbar / Kubu Raya',
    address: 'Jl. Adi Sucipto Km. 6, Sungai Raya, Kec. Sungai Raya, Kab. Kubu Raya',
    latitude: -0.0680,
    longitude: 109.3810,
    capacity_total: 350,
    capacity_used: 310,
    status: 'siaga',
    contact_phone: '(0561) 721-119',
  },
];

export const SEED_EMERGENCY_REPORTS: EmergencyReport[] = [
  {
    id: 'er-1',
    reporter_name: 'Rizky Pratama (Relawan KITA TANGGUH)',
    title: 'Genangan 40 cm di Simpang Jl. Reformasi - Untan',
    category: 'banjir',
    severity: 'sedang',
    latitude: -0.0558,
    longitude: 109.3484,
    location_note: 'Depan Jl. Reformasi dekat bundaran & kampus Untan',
    description:
      'Air parit meluap setelah hujan deras 90 menit. Motor matic diimbau tidak menerobos jalur kiri karena arus saluran cukup kuat.',
    status: 'aktif',
    confirmations_count: 7,
    created_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
  },
  {
    id: 'er-2',
    reporter_name: 'Siti Rahmawati',
    title: 'Kabut Asap Tebal di Koridor Arteri Supadio',
    category: 'kabut_asap',
    severity: 'parah',
    latitude: -0.0885,
    longitude: 109.3790,
    location_note: 'Jl. Ahmad Yani 2 arah Bundaran Gaforaya, Kubu Raya',
    description:
      'Asap pembakaran lahan gambut terbawa angin ke badan jalan, jarak pandang tersisa sekitar 40 meter. Pengguna jalan harap menyalakan lampu kabut dan memakai masker N95.',
    status: 'terverifikasi',
    confirmations_count: 12,
    created_at: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
  },
  {
    id: 'er-3',
    reporter_name: 'Hendra Wijaya',
    title: 'Dahan Pohon Trembesi Tumbang Menutup Sebagian Jalan',
    category: 'pohon_tumbang',
    severity: 'sedang',
    latitude: -0.0315,
    longitude: 109.3408,
    location_note: 'Jl. Gajah Mada dekat simpang Jl. Budi Karya, Pontianak Selatan',
    description:
      'Terpaan angin kencang mematahkan dahan besar dan menimpa kabel penerangan jalan. Satu lajur arah Sungai Kapuas tersendat, tim DLH sudah dihubungi.',
    status: 'aktif',
    confirmations_count: 4,
    created_at: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
  },
];

export const EMERGENCY_CHECKLIST_ITEMS: ChecklistItem[] = [
  // Siaga Banjir & Cuaca Ekstrem
  {
    key: 'banjir_dokumen_kedap_air',
    scenario: 'banjir',
    label: 'Dokumen Penting dalam Plastik Kedap Air',
    detail: 'KTP, KK, ijazah, polis asuransi, sertifikat, dan uang tunai dalam map ziplock.',
    priority: 'wajib',
  },
  {
    key: 'banjir_senter_tahan_air',
    scenario: 'banjir',
    label: 'Senter Tahan Air & Baterai Cadangan',
    detail: 'Pastikan daya baterai penuh untuk penerangan saat listrik dipadamkan PLN.',
    priority: 'wajib',
  },
  {
    key: 'banjir_powerbank',
    scenario: 'banjir',
    label: 'Powerbank Terisi Penuh + Kabel Data',
    detail: 'Minimal kapasitas 10.000 mAh agar ponsel tetap aktif memantau peringatan dini.',
    priority: 'wajib',
  },
  {
    key: 'banjir_pakaian_ganti',
    scenario: 'banjir',
    label: 'Pakaian Ganti & Jas Hujan / Selimut Tipis',
    detail: 'Simpan 2–3 setel pakaian kering, kaus kaki, dan sarung/selimut darurat.',
    priority: 'penting',
  },
  {
    key: 'banjir_obat_p3k',
    scenario: 'banjir',
    label: 'Obat Pribadi & Kotak P3K Dasar',
    detail: 'Antiseptik, perban, obat diare, parasetamol, serta obat rutin keluarga.',
    priority: 'wajib',
  },
  {
    key: 'banjir_makanan_siap_saji',
    scenario: 'banjir',
    label: 'Makanan Siap Saji & Air Minum Kemasan',
    detail: 'Biskuit energi, makanan kaleng buka-mudah, dan air minum untuk minimal 72 jam.',
    priority: 'wajib',
  },
  {
    key: 'banjir_peluit',
    scenario: 'banjir',
    label: 'Peluit Darurat (Sinyal Pertolongan)',
    detail: 'Membantu tim SAR / BPBD mendeteksi posisi Anda saat malam atau listrik padam.',
    priority: 'penting',
  },

  // Siaga Kabut Asap & Karhutla
  {
    key: 'asap_masker_n95',
    scenario: 'kabut_asap',
    label: 'Masker N95 / KN95 (Minimal 5 Buah/Orang)',
    detail: 'Masker medis biasa tidak cukup menyaring partikulat halus PM2.5 asap gambut.',
    priority: 'wajib',
  },
  {
    key: 'asap_obat_tetes_mata',
    scenario: 'kabut_asap',
    label: 'Obat Tetes Mata / Cairan Pembilas Steril',
    detail: 'Mengatasi iritasi mata perih dan kering akibat paparan kabut asap pekat.',
    priority: 'penting',
  },
  {
    key: 'asap_inhaler_pernapasan',
    scenario: 'kabut_asap',
    label: 'Inhaler / Obat Pernapasan & Asma',
    detail: 'Sangat krusial untuk lansia, anak-anak, dan penderita riwayat ISPA/asma.',
    priority: 'wajib',
  },
  {
    key: 'asap_air_mineral_ekstra',
    scenario: 'kabut_asap',
    label: 'Air Mineral Ekstra (Minimal 2 Liter/Orang)',
    detail: 'Menjaga hidrasi tenggorokan dan mengurangi risiko dehidrasi saat suhu panas kering.',
    priority: 'wajib',
  },
  {
    key: 'asap_kacamata_pelindung',
    scenario: 'kabut_asap',
    label: 'Kacamata Pelindung (Safety Goggles / Helm Visor)',
    detail: 'Melindungi mata dari partikel abu dan asap saat terpaksa berkendara di luar.',
    priority: 'penting',
  },
];
