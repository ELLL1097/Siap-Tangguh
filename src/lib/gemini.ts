import { GoogleGenerativeAI } from '@google/generative-ai';
import type { EvacuationPost, HazardZone } from '../types/disaster';

const geminiApiKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? '';

export const isGeminiConfigured =
  geminiApiKey.length > 15 && !geminiApiKey.includes('xxxx');

function buildEvacuationContext(posts: EvacuationPost[], hazards: HazardZone[]): string {
  const openPosts = posts
    .map((p) => {
      const remaining = Math.max(0, p.capacity_total - p.capacity_used);
      return `- ${p.name} | Alamat: ${p.address} | Status: ${p.status.toUpperCase()} | Sisa Kapasitas: ${remaining} dari ${p.capacity_total} jiwa | Telp: ${p.contact_phone}`;
    })
    .join('\n');

  const activeHazards = hazards
    .filter((h) => h.severity !== 'normal')
    .map(
      (h) =>
        `- ${h.name} [${h.category}] Status: ${h.severity.toUpperCase()}${
          h.water_level_cm > 0 ? ` (tinggi air ~${h.water_level_cm} cm)` : ''
        }`
    )
    .join('\n');

  return `DAFTAR POSKO EVAKUASI TERKINI (DATABASE SIAGATANGGUH):
${openPosts || '- Belum ada data posko.'}

TITIK RAWAN BENCANA AKTIF SAAT INI (PONTIANAK & KUBU RAYA):
${activeHazards || '- Semua titik pantauan dalam kondisi normal.'}`;
}

function generateOfflineFallback(
  question: string,
  posts: EvacuationPost[],
  hazards: HazardZone[]
): string {
  const q = question.toLowerCase();
  const availablePosts = posts
    .filter((p) => p.status !== 'penuh' && p.capacity_total - p.capacity_used > 0)
    .sort((a, b) => (b.capacity_total - b.capacity_used) - (a.capacity_total - a.capacity_used));

  const topPostsText =
    availablePosts.length > 0
      ? availablePosts
          .slice(0, 3)
          .map(
            (p, idx) =>
              `${idx + 1}. **${p.name}** — ${p.address} (Sisa kapasitas: **${Math.max(
                0,
                p.capacity_total - p.capacity_used
              )} jiwa**, Status: ${p.status.toUpperCase()}, Kontak: ${p.contact_phone})`
          )
          .join('\n')
      : 'Saat ini seluruh posko tercatat penuh; hubungi Posko BPBD Kalbar di (0561) 721-119 atau panggilan darurat 112.';

  if (q.includes('asap') || q.includes('karhutla') || q.includes('motor') || q.includes('berkendara')) {
    return `**Panduan Darurat Kabut Asap Pekat (Pontianak & Kubu Raya)**

1. **Prioritas Keselamatan Berkendara:**
   - Nyalakan lampu utama dan lampu kabut (hindari lampu hazard sambil berjalan kecuali berhenti darurat di bahu jalan).
   - Kurangi kecepatan di bawah 30 km/jam, terutama di koridor gambut seperti Jl. Ahmad Yani 2 / Arteri Supadio.
2. **Lindungi Saluran Napas & Mata:**
   - Gunakan masker **N95/KN95** (lapisi kain lembap hanya sebagai darurat sementara jika tidak ada N95) dan tutup visor helm/kacamata pelindung.
   - Jika jarak pandang di bawah 20 meter atau napas mulai sesak, **menepi ke bangunan tertutup ber-AC/minimarket** terdekat dan bilas mata dengan air bersih/tetes mata steril.
3. **Posko Evakuasi & Bantuan Medis Terdekat:**
${topPostsText}

_Catatan: Mode Panduan Offline Aktif (lengkapi VITE_GEMINI_API_KEY untuk respon AI dinamis penuh). Hubungi **112** atau BPBD **(0561) 721-119** bila kondisi memburuk._`;
  }

  if (q.includes('dokumen') || q.includes('listrik') || q.includes('kelistrikan') || q.includes('sebelum mengungsi')) {
    return `**Protokol Mengamankan Rumah, Dokumen & Kelistrikan Sebelum Evakuasi**

1. **Amankan Kelistrikan & Gas (Paling Pertama):**
   - Matikan **MCB utama (sekring PLN)** di meteran rumah bila air mulai mendekati stopkontak lantai.
   - Cabut seluruh perangkat elektronik dari colokan dan pindahkan ke meja/lemari tertinggi.
   - Lepaskan regulator tabung gas LPG dan tutup keran air utama.
2. **Selamatkan Dokumen & Tas Siaga:**
   - Masukkan KTP, KK, sertifikat, ijazah, BPKB, dan uang tunai ke dalam **plastik ziplock/map kedap air**, lalu simpan di tas punggung (Tas Siaga).
   - Simpan foto digital dokumen penting ke ponsel/cloud sebelum baterai habis.
3. **Tujuan Posko Evakuasi Tersedia:**
${topPostsText}

_Mode Panduan Offline Aktif — Pastikan seluruh anggota keluarga berkumpul sebelum mengunci pintu rumah._`;
  }

  if (q.includes('lansia') || q.includes('anak') || q.includes('badai') || q.includes('hujan')) {
    return `**Protokol Evakuasi Lansia & Anak Saat Cuaca Ekstrem**

1. **Siapkan Mobilitas & Obat Khusus:**
   - Dahulukan membawa **obat rutin lansia**, inhaler, popok/susu anak, dan kartu identitas masing-masing anggota keluarga di saku pakaian.
   - Pakaikan jaket/jas hujan berwarna cerah agar mudah terlihat saat hujan lebat atau mati lampu.
2. **Jalur Aman Evakuasi:**
   - Hindari berjalan di bawah pohon besar (rawan tumbang), tiang listrik/kabel terjuntai, atau parit dalam yang arusnya tidak terlihat.
   - Gunakan tongkat/penopang untuk mengecek kedalaman jalan sebelum melangkah bersama lansia dan anak-anak.
3. **Posko Aman Dengan Ruang & Kapasitas Tersedia:**
${topPostsText}

_Segera hubungi **112** / **PMI & BPBD (0561) 721-119** jika membutuhkan perahu karet atau ambulans evakuasi lansia._`;
  }

  // Default / banjir malam hari / tanya lokasi spesifik (misal Jl. Reformasi)
  const reformasiHint = q.includes('reformasi')
    ? '\n- **Konteks Jl. Reformasi:** Jalur Jl. Reformasi kerap tergenang saat parit primer meluap. Posko terdekat dan paling strategis dari area Untan/Reformasi adalah **GOR Pangsuma Pontianak** atau **Aula Kantor Camat Pontianak Tenggara**.\n'
    : '';

  const siagaCount = hazards.filter((h) => h.severity === 'siaga' || h.severity === 'awas').length;

  return `**Panduan Evakuasi Cepat Banjir & Kondisi Darurat (${siagaCount} Zona Siaga Terpantau)**
${reformasiHint}
1. **Tindakan Menit Pertama:**
   - Segera matikan aliran listrik dari **MCB utama** jika air mulai masuk lantai rumah untuk mencegah sengatan listrik.
   - Jangan menerobos arus deras atau genangan di atas lutut orang dewasa dengan sepeda motor.
2. **Barang Wajib Dibawa (Tas Siaga):**
   - Dokumen dalam plastik kedap air, ponsel + powerbank penuh, senter tahan air, obat-obatan pribadi, air minum, dan peluit darurat.
3. **Rekomendasi Posko Evakuasi Nyata Saat Ini:**
${topPostsText}

_Mode Panduan Offline Aktif — Untuk keadaan mengancam jiwa, segera hubungi **112** atau **BPBD Kalbar (0561) 721-119**._`;
}

export async function askEvacuationAssistant(
  question: string,
  posts: EvacuationPost[],
  hazards: HazardZone[]
): Promise<{ text: string; source: 'gemini' | 'offline-fallback' }> {
  if (!isGeminiConfigured) {
    return {
      text: generateOfflineFallback(question, posts, hazards),
      source: 'offline-fallback',
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const contextBlock = buildEvacuationContext(posts, hazards);

    const systemInstruction = `Anda adalah "Asisten Evakuasi SiagaTangguh", asisten AI resmi mitigasi bencana dan peringatan dini untuk wilayah Kota Pontianak dan Kabupaten Kubu Raya, Kalimantan Barat (mendukung kerangka strategis KITA TANGGUH 2026–2029).

Aturan Jawaban:
1. Jawab dalam Bahasa Indonesia yang jelas, tenang, tegas, terstruktur (gunakan poin bernomor dan penekanan singkat), dan langsung dapat dipraktikkan warga dalam situasi darurat.
2. Selalu prioritaskan keselamatan nyawa terlebih dahulu (matikan listrik/MCB saat banjir masuk rumah, hindari kabel/pohon tumbang, pakai masker N95 saat kabut asap, jangan menerobos banjir berarus).
3. Apabila pengguna menyebut lokasi (misal Jl. Reformasi, Kota Baru, Sungai Raya Dalam, Arteri Supadio, Pasar Tengah, Siantan) atau membutuhkan tempat mengungsi, WAJIB rekomendasikan posko evakuasi nyata dari daftar database di bawah yang statusnya BUKA atau SIAGA dan masih memiliki sisa kapasitas (sebutkan nama posko, alamat, sisa kapasitas jiwa, dan nomor teleponnya).
4. Sertakan pengingat nomor darurat lokal: Panggilan Darurat Nasional 112 dan BPBD Kalbar (0561) 721-119.
5. Jangan mengarang nama posko atau kapasitas di luar data yang diberikan.

${contextBlock}`;

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction,
    });

    const result = await model.generateContent(question);
    const responseText = result.response.text().trim();

    if (!responseText) {
      return {
        text: generateOfflineFallback(question, posts, hazards),
        source: 'offline-fallback',
      };
    }

    return {
      text: responseText,
      source: 'gemini',
    };
  } catch (err) {
    console.warn('Gemini API fallback triggered:', err);
    return {
      text: generateOfflineFallback(question, posts, hazards),
      source: 'offline-fallback',
    };
  }
}
