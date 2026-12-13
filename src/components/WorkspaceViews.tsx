import { useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowUpRight,
  Backpack,
  Check,
  CheckCircle2,
  Clock3,
  Droplets,
  Flame,
  LoaderCircle,
  MapPin,
  Navigation,
  Phone,
  Send,
  Shield,
  ShieldCheck,
  ThumbsUp,
  Wind,
} from 'lucide-react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import { PONTIANAK_CENTER } from '../data/seedData';
import { askEvacuationAssistant } from '../lib/gemini';
import type {
  ChecklistItem,
  ChecklistScenario,
  EmergencyReport,
  EvacuationPost,
  HazardZone,
  NewEmergencyReportInput,
  ReportCategory,
  ReportSeverity,
} from '../types/disaster';
import {
  formatRelativeTime,
  getReportCategoryLabel,
  getReportSeverityLabel,
  getReportStatusBadgeClass,
  getReportStatusLabel,
} from '../utils/formatters';
import { createLocationPickerIcon } from './LeafletIcons';

const cardClass =
  'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900';
const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white';
const emergencyScenarios = [
  'Air banjir mulai masuk rumah di malam hari',
  'Terjebak kabut asap tebal saat berkendara motor di Pontianak',
  'Evakuasi lansia & anak saat hujan badai ekstrem',
  'Cara mengamankan dokumen & kelistrikan sebelum mengungsi',
];

function StatCard({
  icon: Icon,
  label,
  value,
  subtext,
  tone,
}: {
  icon: typeof Shield;
  label: string;
  value: string | number;
  subtext: string;
  tone: 'red' | 'orange' | 'blue' | 'green';
}) {
  const tones = {
    red: 'bg-red-500/10 text-red-600 dark:text-red-400',
    orange: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    green: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  };
  return (
    <article className={`${cardClass} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white">{value}</p>
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>
    </article>
  );
}

export function DashboardView({
  hazardZones,
  evacuationPosts,
  emergencyReports,
  onConfirmReport,
  onResolveReport,
}: {
  hazardZones: HazardZone[];
  evacuationPosts: EvacuationPost[];
  emergencyReports: EmergencyReport[];
  onConfirmReport: (id: string) => Promise<void>;
  onResolveReport: (id: string) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<'semua' | EmergencyReport['status']>('semua');
  const [busyId, setBusyId] = useState<string | null>(null);
  const activeToday = emergencyReports.filter(
    (report) =>
      report.status !== 'selesai' &&
      new Date(report.created_at).toDateString() === new Date().toDateString()
  ).length;
  const remainingCapacity = evacuationPosts.reduce(
    (total, post) => total + Math.max(0, post.capacity_total - post.capacity_used),
    0
  );
  const overallStatus = hazardZones.some((zone) => zone.severity === 'awas')
    ? 'AWAS'
    : hazardZones.some((zone) => zone.severity === 'siaga')
      ? 'SIAGA'
      : hazardZones.some((zone) => zone.severity === 'waspada')
        ? 'WASPADA'
        : 'NORMAL';
  const categoryData: Array<{ label: string; category: ReportCategory; color: string }> = [
    { label: 'Banjir', category: 'banjir', color: 'bg-blue-500' },
    { label: 'Kebakaran', category: 'kebakaran', color: 'bg-red-500' },
    { label: 'Kabut asap', category: 'kabut_asap', color: 'bg-slate-500' },
    { label: 'Pohon tumbang', category: 'pohon_tumbang', color: 'bg-emerald-500' },
  ];
  const maxCategory = Math.max(1, ...categoryData.map(({ category }) =>
    emergencyReports.filter((report) => report.category === category).length
  ));
  const filteredReports = [...emergencyReports]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .filter((report) => statusFilter === 'semua' || report.status === statusFilter);
  const changeReport = async (id: string, action: 'confirm' | 'resolve') => {
    setBusyId(id);
    try {
      await (action === 'confirm' ? onConfirmReport(id) : onResolveReport(id));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-3 py-5 sm:px-6 sm:py-7">
      <header className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">Command Center • Pontianak & Kubu Raya</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">Dashboard Status Siaga Wilayah</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ringkasan pantauan zona, laporan warga, dan kesiapan posko.</p>
        </div>
        <div className={`inline-flex w-fit items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold ${
          overallStatus === 'AWAS'
            ? 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
            : overallStatus === 'SIAGA'
              ? 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
        }`}>
          <span className="h-2 w-2 animate-pulse rounded-full bg-current" />
          Status umum: {overallStatus}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShieldCheck} label="Titik Rawan Dipantau" value={hazardZones.length} subtext="Zona pantauan tetap di dua wilayah" tone="orange" />
        <StatCard icon={AlertTriangle} label="Laporan Aktif Hari Ini" value={activeToday} subtext={`${emergencyReports.length} laporan tercatat pada radar`} tone="red" />
        <StatCard icon={Backpack} label="Sisa Kapasitas Posko" value={remainingCapacity.toLocaleString('id-ID')} subtext={`Tersebar di ${evacuationPosts.filter((post) => post.status !== 'penuh').length} posko belum penuh`} tone="green" />
        <StatCard icon={Navigation} label="Posko Evakuasi" value={evacuationPosts.length} subtext="Titik kumpul yang terdata" tone="blue" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${cardClass} p-4 sm:p-5`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Distribusi Laporan</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Menurut kategori kejadian</p>
            </div>
            <span className="rounded-lg bg-slate-100 p-2 text-slate-500 dark:bg-slate-800"><Wind className="h-4 w-4" /></span>
          </div>
          <div className="space-y-4">
            {categoryData.map(({ label, category, color }) => {
              const count = emergencyReports.filter((report) => report.category === category).length;
              return (
                <div key={category}>
                  <div className="mb-1.5 flex justify-between text-xs font-semibold">
                    <span className="text-slate-700 dark:text-slate-300">{label}</span>
                    <span className="text-slate-500 dark:text-slate-400">{count} laporan</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${(count / maxCategory) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section className={`${cardClass} p-4 sm:p-5`}>
          <div className="mb-4">
            <h2 className="font-bold text-slate-900 dark:text-white">Okupansi Posko Evakuasi</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Terisi dibandingkan kapasitas total</p>
          </div>
          <div className="space-y-4">
            {evacuationPosts.map((post) => {
              const percent = Math.min(100, Math.round((post.capacity_used / post.capacity_total) * 100));
              return (
                <div key={post.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-700 dark:text-slate-300">{post.name}</span>
                    <span className="shrink-0 text-slate-500 dark:text-slate-400">{percent}% • {Math.max(0, post.capacity_total - post.capacity_used)} sisa</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={`h-full rounded-full transition-all ${percent >= 85 ? 'bg-red-500' : percent >= 65 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className={`${cardClass} overflow-hidden`}>
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:px-5">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Laporan Warga Terbaru</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pantau perkembangan dan konfirmasi kondisi lapangan.</p>
          </div>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className={`${inputClass} sm:w-48`}>
            <option value="semua">Semua status</option>
            <option value="aktif">Aktif</option>
            <option value="terverifikasi">Terverifikasi</option>
            <option value="selesai">Selesai</option>
          </select>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredReports.length ? filteredReports.map((report) => (
            <article key={report.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getReportStatusBadgeClass(report.status)}`}>{getReportStatusLabel(report.status)}</span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{getReportCategoryLabel(report.category)} • {getReportSeverityLabel(report.severity)}</span>
                </div>
                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">{report.title}</h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><MapPin className="h-3.5 w-3.5 shrink-0" />{report.location_note}</p>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><Clock3 className="h-3.5 w-3.5" />{formatRelativeTime(report.created_at)}</span>
                {report.status !== 'selesai' && (
                  <div className="flex gap-1.5">
                    <button type="button" disabled={busyId === report.id} onClick={() => void changeReport(report.id, 'confirm')} className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-2 text-[11px] font-bold text-white hover:bg-orange-700 disabled:opacity-50"><ThumbsUp className="h-3.5 w-3.5" /><span>{report.confirmations_count}</span></button>
                    <button type="button" disabled={busyId === report.id} onClick={() => void changeReport(report.id, 'resolve')} aria-label="Tandai selesai" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"><CheckCircle2 className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
            </article>
          )) : (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">Belum ada laporan untuk filter ini.</p>
          )}
        </div>
      </section>
    </section>
  );
}

function LocationClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (event) => onPick(event.latlng.lat, event.latlng.lng) });
  return null;
}

export function ReportFormView({
  user,
  onOpenAuth,
  onSubmit,
}: {
  user: User | null;
  onOpenAuth: () => void;
  onSubmit: (input: NewEmergencyReportInput) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [locationNote, setLocationNote] = useState('');
  const [category, setCategory] = useState<ReportCategory>('banjir');
  const [severity, setSeverity] = useState<ReportSeverity>('sedang');
  const [description, setDescription] = useState('');
  const [position, setPosition] = useState<[number, number]>(PONTIANAK_CENTER);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const useGps = () => {
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung fitur lokasi GPS.');
      return;
    }
    setGpsBusy(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition([coords.latitude, coords.longitude]);
        setGpsBusy(false);
      },
      (geoError) => {
        setError(`Lokasi tidak dapat diakses: ${geoError.message}`);
        setGpsBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!user) {
      setError('Masuk atau daftar terlebih dahulu untuk mengirim laporan darurat.');
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        category,
        severity,
        latitude: position[0],
        longitude: position[1],
        location_note: locationNote.trim(),
        description: description.trim(),
      });
      setTitle('');
      setLocationNote('');
      setDescription('');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Laporan gagal dikirim. Coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto grid w-full max-w-7xl gap-5 px-3 py-5 sm:px-6 sm:py-7 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-600 dark:text-red-400">Radar warga • Pontianak & Kubu Raya</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">Laporkan Kejadian Darurat</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">Bantu warga dan relawan menemukan kejadian lebih cepat. Pastikan laporan akurat dan utamakan keselamatan diri.</p>
        {!user && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-blue-500/25 bg-blue-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-700 dark:text-slate-300">Laporan hanya dapat dikirim oleh pengguna yang sudah masuk.</p>
            <button type="button" onClick={onOpenAuth} className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700">Masuk / Daftar</button>
          </div>
        )}
        <form onSubmit={(event) => void handleSubmit(event)} className={`${cardClass} mt-4 space-y-4 p-4 sm:p-5`}>
          {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">{error}</p>}
          <div>
            <label htmlFor="report-title" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Judul singkat</label>
            <input id="report-title" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Contoh: Genangan tinggi menutup akses jalan" className={inputClass} />
          </div>
          <div>
            <label htmlFor="report-location" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Nama jalan / patokan lokasi</label>
            <input id="report-location" required maxLength={180} value={locationNote} onChange={(event) => setLocationNote(event.target.value)} placeholder="Depan Jl. Reformasi dekat bundaran" className={inputClass} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="report-category" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Kategori kejadian</label>
              <select id="report-category" value={category} onChange={(event) => setCategory(event.target.value as ReportCategory)} className={inputClass}>
                <option value="banjir">Banjir / genangan</option><option value="kebakaran">Kebakaran</option><option value="kabut_asap">Kabut asap</option><option value="pohon_tumbang">Pohon tumbang</option>
              </select>
            </div>
            <div>
              <label htmlFor="report-severity" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Tingkat keparahan</label>
              <select id="report-severity" value={severity} onChange={(event) => setSeverity(event.target.value as ReportSeverity)} className={inputClass}>
                <option value="ringan">Ringan</option><option value="sedang">Sedang</option><option value="parah">Parah</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="report-description" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Deskripsi kondisi lapangan</label>
            <textarea id="report-description" required maxLength={1200} rows={4} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Jelaskan kondisi, tinggi genangan, jarak pandang, akses jalan, atau kebutuhan bantuan." className={`${inputClass} resize-y`} />
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div><p className="text-xs font-bold text-slate-800 dark:text-white">Titik lokasi kejadian</p><p className="text-[11px] text-slate-500 dark:text-slate-400">{position[0].toFixed(5)}, {position[1].toFixed(5)}</p></div>
              <button type="button" onClick={useGps} disabled={gpsBusy} className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/5 px-2.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-500/10 disabled:opacity-60 dark:text-blue-300">
                {gpsBusy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Navigation className="h-3.5 w-3.5" />} Gunakan Lokasi GPS Saya
              </button>
            </div>
            <div className="h-52 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
              <MapContainer center={position} zoom={14} scrollWheelZoom className="h-full w-full">
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <LocationClickHandler onPick={(lat, lng) => setPosition([lat, lng])} />
                <Marker position={position} icon={createLocationPickerIcon()} />
              </MapContainer>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">Klik peta untuk memindahkan penanda ke titik kejadian yang tepat.</p>
          </div>
          <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Kirim Laporan Darurat
          </button>
        </form>
      </div>
      <aside className="space-y-4">
        <div className={`${cardClass} overflow-hidden`}>
          <div className="bg-gradient-to-br from-red-600 to-orange-500 p-5 text-white">
            <span className="inline-flex rounded-lg bg-white/15 p-2"><AlertTriangle className="h-5 w-5" /></span>
            <h2 className="mt-3 text-lg font-extrabold">Keselamatan adalah prioritas</h2>
            <p className="mt-1 text-sm leading-relaxed text-white/85">Jangan mendekati kabel jatuh, arus banjir deras, kebakaran, atau lokasi berbahaya hanya untuk mengambil foto.</p>
          </div>
          <div className="space-y-3 p-5 text-sm text-slate-600 dark:text-slate-300">
            <p className="flex gap-2"><Droplets className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />Sebutkan kondisi terbaru dan waktu kejadian jika diketahui.</p>
            <p className="flex gap-2"><Flame className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />Sertakan patokan lokasi yang mudah ditemukan petugas.</p>
            <p className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />Keadaan darurat yang mengancam nyawa: hubungi 112 / BPBD.</p>
          </div>
        </div>
        <div className={`${cardClass} p-5`}>
          <h2 className="font-bold text-slate-900 dark:text-white">Panduan keakuratan laporan</h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <li>• Laporan tampil pada radar warga, hindari menyertakan data pribadi sensitif.</li>
            <li>• Gunakan GPS atau klik peta agar koordinat sesuai lokasi kejadian.</li>
            <li>• Laporan ini membantu informasi warga dan bukan pengganti kanal resmi darurat.</li>
          </ul>
        </div>
      </aside>
    </section>
  );
}

export function KitAiView({
  items,
  checklistValues,
  onToggleChecklist,
  user,
  onOpenAuth,
  evacuationPosts,
  hazardZones,
}: {
  items: ChecklistItem[];
  checklistValues: Record<string, boolean>;
  onToggleChecklist: (key: string, checked: boolean) => void;
  user: User | null;
  onOpenAuth: () => void;
  evacuationPosts: EvacuationPost[];
  hazardZones: HazardZone[];
}) {
  const [scenario, setScenario] = useState<ChecklistScenario>('banjir');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [answerSource, setAnswerSource] = useState<'gemini' | 'offline-fallback' | null>(null);
  const [asking, setAsking] = useState(false);
  const visibleItems = items.filter((item) => item.scenario === scenario);
  const checkedCount = visibleItems.filter((item) => checklistValues[item.key]).length;
  const progress = visibleItems.length ? Math.round((checkedCount / visibleItems.length) * 100) : 0;
  const handleAsk = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || asking) return;
    setQuestion(trimmed);
    setAsking(true);
    setAnswer('');
    try {
      const result = await askEvacuationAssistant(trimmed, evacuationPosts, hazardZones);
      setAnswer(result.text);
      setAnswerSource(result.source);
    } finally {
      setAsking(false);
    }
  };
  return (
    <section className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-7">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">Kesiapsiagaan keluarga</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">Tas Siaga & AI Asisten Evakuasi</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Persiapkan perlengkapan penting dan dapatkan panduan awal sesuai situasi Pontianak–Kubu Raya.</p>
      </header>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex items-center gap-3 border-b border-slate-200 p-4 sm:p-5 dark:border-slate-800">
            <span className="rounded-xl bg-blue-500/10 p-2.5 text-blue-600 dark:text-blue-400"><Backpack className="h-5 w-5" /></span>
            <div><h2 className="font-bold text-slate-900 dark:text-white">Checklist Tas Siaga Darurat</h2><p className="text-xs text-slate-500 dark:text-slate-400">Pilih skenario yang ingin dipersiapkan.</p></div>
          </div>
          <div className="grid grid-cols-2 gap-2 p-3 sm:p-4">
            <button type="button" onClick={() => setScenario('banjir')} className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${scenario === 'banjir' ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>Siaga Banjir & Cuaca Ekstrem</button>
            <button type="button" onClick={() => setScenario('kabut_asap')} className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${scenario === 'kabut_asap' ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>Siaga Kabut Asap & Karhutla</button>
          </div>
          <div className="px-4 pb-4 sm:px-5">
            <div className="mb-3 flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600 dark:text-slate-300">Kesiapan perlengkapan</span><span className="text-blue-600 dark:text-blue-400">{progress}% ({checkedCount}/{visibleItems.length})</span>
            </div>
            <div className="mb-4 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all" style={{ width: `${progress}%` }} /></div>
            <div className="space-y-2">
              {visibleItems.map((item) => {
                const isChecked = Boolean(checklistValues[item.key]);
                return (
                  <label key={item.key} className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${isChecked ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-blue-700'}`}>
                    <input type="checkbox" checked={isChecked} onChange={(event) => onToggleChecklist(item.key, event.target.checked)} className="peer sr-only" />
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${isChecked ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 dark:border-slate-600'}`}>{isChecked && <Check className="h-3.5 w-3.5" />}</span>
                    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">{item.label}<span className={`rounded-full px-1.5 py-0.5 text-[9px] uppercase ${item.priority === 'wajib' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}>{item.priority}</span></span><span className="mt-1 block text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{item.detail}</span></span>
                  </label>
                );
              })}
            </div>
            {user ? (
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />Progress tersinkronisasi dengan akun Anda.</p>
            ) : (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p className="text-[11px] text-slate-500 dark:text-slate-400">Tersimpan di perangkat ini. Masuk untuk sinkronisasi akun.</p><button type="button" onClick={onOpenAuth} className="shrink-0 text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">Masuk</button></div>
            )}
          </div>
        </section>

        <section className={`${cardClass} flex min-h-[620px] flex-col overflow-hidden`}>
          <div className="flex items-center gap-3 border-b border-slate-200 p-4 sm:p-5 dark:border-slate-800">
            <span className="rounded-xl bg-orange-500/10 p-2.5 text-orange-600 dark:text-orange-400"><Shield className="h-5 w-5" /></span>
            <div><h2 className="font-bold text-slate-900 dark:text-white">AI Panduan Evakuasi Cepat</h2><p className="text-xs text-slate-500 dark:text-slate-400">Panduan awal dengan konteks posko dan zona pantauan.</p></div>
          </div>
          <div className="flex-1 space-y-4 p-4 sm:p-5">
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">AI memberi panduan awal, bukan pengganti arahan petugas. Untuk kondisi mengancam nyawa, hubungi 112 atau BPBD setempat.</div>
            <div>
              <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">Pilih skenario cepat</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {emergencyScenarios.map((text, index) => (
                  <button type="button" key={text} disabled={asking} onClick={() => void handleAsk(text)} className="group flex min-h-14 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:bg-blue-950/30"><span>{index + 1}. {text}</span><ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-500" /></button>
                ))}
              </div>
            </div>
            {(question || answer || asking) && (
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                {question && <p className="mb-3 text-xs font-bold text-blue-800 dark:text-blue-200">Anda: {question}</p>}
                {asking ? <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><LoaderCircle className="h-4 w-4 animate-spin" />Menyiapkan panduan evakuasi…</p> : <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">{answer}</div>}
                {answerSource && !asking && <p className="mt-3 border-t border-blue-500/15 pt-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400">Sumber: {answerSource === 'gemini' ? 'Gemini AI' : 'Panduan offline terstruktur'}</p>}
              </div>
            )}
          </div>
          <form onSubmit={(event) => { event.preventDefault(); void handleAsk(question); }} className="flex items-end gap-2 border-t border-slate-200 p-3 sm:p-4 dark:border-slate-800">
            <label htmlFor="evacuation-question" className="sr-only">Tanyakan kondisi spesifik</label>
            <textarea id="evacuation-question" rows={2} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Contoh: Saya di Jl. Reformasi air sudah selutut, harus ke posko mana?" className={`${inputClass} resize-none`} />
            <button type="submit" disabled={!question.trim() || asking} aria-label="Kirim pertanyaan" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
        </section>
      </div>
    </section>
  );
}
