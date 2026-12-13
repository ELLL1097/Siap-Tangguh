import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Droplets,
  Filter,
  Flame,
  Layers,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Shield,
  ThumbsUp,
  Trash2,
  Trees,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_MAP_ZOOM, PONTIANAK_CENTER } from '../data/seedData';
import type {
  EmergencyReport,
  EvacuationPost,
  HazardZone,
  MapFilter,
} from '../types/disaster';
import {
  formatRelativeTime,
  getEvacuationStatusBadgeClass,
  getEvacuationStatusLabel,
  getHazardCategoryLabel,
  getHazardSeverityBadgeClass,
  getHazardSeverityLabel,
  getReportCategoryLabel,
  getReportSeverityLabel,
  getReportStatusBadgeClass,
  getReportStatusLabel,
} from '../utils/formatters';
import {
  createEvacuationPostIcon,
  createHazardMarkerIcon,
  createReportMarkerIcon,
} from './LeafletIcons';

interface MapViewProps {
  hazardZones: HazardZone[];
  evacuationPosts: EvacuationPost[];
  emergencyReports: EmergencyReport[];
  onConfirmReport: (reportId: string) => Promise<void>;
  onResolveReport: (reportId: string) => Promise<void>;
  onNavigateToReport: () => void;
  focusTarget: { lat: number; lng: number; key: number } | null;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onSavePoint: (kind: PointKind, id: string | null, values: PointEditorValues) => Promise<void>;
  onDeletePoint: (kind: PointKind, id: string) => Promise<void>;
  onMovePoint: (kind: PointKind, id: string, latitude: number, longitude: number) => Promise<void>;
}

export type PointKind = 'hazard' | 'post' | 'report';

export interface PointEditorValues {
  name: string;
  category: string;
  severity: string;
  latitude: string;
  longitude: string;
  water_level_cm: string;
  description: string;
  address: string;
  capacity_total: string;
  capacity_used: string;
  status: string;
  contact_phone: string;
  location_note: string;
}

interface PointEditorState {
  kind: PointKind;
  id: string | null;
  values: PointEditorValues;
}

const emptyEditorValues = (latitude: number, longitude: number): PointEditorValues => ({
  name: '',
  category: 'banjir',
  severity: 'normal',
  latitude: latitude.toFixed(6),
  longitude: longitude.toFixed(6),
  water_level_cm: '0',
  description: '',
  address: '',
  capacity_total: '100',
  capacity_used: '0',
  status: 'buka',
  contact_phone: '',
  location_note: '',
});

function MapClickCapture({ enabled, onMapClick }: { enabled: boolean; onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      if (enabled) onMapClick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function PointEditorModal({
  editor,
  saving,
  onClose,
  onSubmit,
  onChange,
}: {
  editor: PointEditorState;
  saving: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onChange: (field: keyof PointEditorValues, value: string) => void;
}) {
  const isReport = editor.kind === 'report';
  const isPost = editor.kind === 'post';
  const title = editor.id ? 'Edit Titik Peta' : isPost ? 'Tambah Posko Evakuasi' : 'Tambah Titik Rawan Bencana';
  const inputClass = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';
  const labelClass = 'mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300';
  const field = (label: string, name: keyof PointEditorValues, type = 'text', required = false) => (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        className={inputClass}
        type={type}
        value={editor.values[name]}
        onChange={(event) => onChange(name, event.target.value)}
        required={required}
        step={type === 'number' && (name === 'latitude' || name === 'longitude') ? 'any' : type === 'number' ? '1' : undefined}
      />
    </label>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="point-editor-title">
      <form onSubmit={onSubmit} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 id="point-editor-title" className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup formulir" className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-5 w-5" /></button>
        </div>
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
          {field(isReport ? 'Judul laporan' : 'Nama lokasi', 'name', 'text', true)}
          <label className="block">
            <span className={labelClass}>{isReport ? 'Kategori kejadian' : 'Kategori'}</span>
            <select className={inputClass} value={editor.values.category} onChange={(event) => onChange('category', event.target.value)}>
              {(isReport ? [['banjir', 'Banjir'], ['kebakaran', 'Kebakaran'], ['kabut_asap', 'Kabut asap'], ['pohon_tumbang', 'Pohon tumbang']] : [['banjir', 'Banjir'], ['karhutla_asap', 'Karhutla & asap'], ['angin_kencang', 'Angin kencang'], ['pasang_rob', 'Pasang rob']]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>{isReport ? 'Keparahan' : 'Tingkat siaga'}</span>
            <select className={inputClass} value={editor.values.severity} onChange={(event) => onChange('severity', event.target.value)}>
              {(isReport ? [['ringan', 'Ringan'], ['sedang', 'Sedang'], ['parah', 'Parah']] : [['normal', 'Normal'], ['waspada', 'Waspada'], ['siaga', 'Siaga'], ['awas', 'Awas']]).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {field('Latitude', 'latitude', 'number', true)}
          {field('Longitude', 'longitude', 'number', true)}
          {field('Tinggi air (cm)', 'water_level_cm', 'number', true)}
          {isPost && field('Alamat', 'address', 'text', true)}
          {isPost && field('Kapasitas total', 'capacity_total', 'number', true)}
          {isPost && field('Kapasitas terisi', 'capacity_used', 'number', true)}
          {isPost && field('Telepon kontak', 'contact_phone', 'tel', true)}
          {isPost && (
            <label className="block">
              <span className={labelClass}>Status posko</span>
              <select className={inputClass} value={editor.values.status} onChange={(event) => onChange('status', event.target.value)}>
                <option value="buka">Buka</option><option value="penuh">Penuh</option><option value="siaga">Siaga</option>
              </select>
            </label>
          )}
          {isReport && field('Keterangan lokasi', 'location_note', 'text', true)}
          <label className="block sm:col-span-2">
            <span className={labelClass}>{isReport ? 'Deskripsi laporan' : 'Deskripsi / keterangan'}</span>
            <textarea className={`${inputClass} min-h-24 resize-y`} value={editor.values.description} onChange={(event) => onChange('description', event.target.value)} required rows={3} />
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Batal</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </form>
    </div>
  );
}

function PointActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="mt-3 flex gap-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
      <button type="button" onClick={onEdit} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/10 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"><Pencil className="h-3.5 w-3.5" />Edit</button>
      <button type="button" onClick={onDelete} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-500/20 dark:text-red-300"><Trash2 className="h-3.5 w-3.5" />Hapus</button>
    </div>
  );
}

const FILTER_OPTIONS: Array<{
  id: MapFilter;
  label: string;
  icon: typeof Layers;
}> = [
  { id: 'all', label: 'Semua', icon: Layers },
  { id: 'banjir_rob', label: 'Banjir & Rob', icon: Droplets },
  { id: 'karhutla_asap', label: 'Kebakaran & Kabut Asap', icon: Flame },
  { id: 'pohon_tumbang', label: 'Pohon Tumbang', icon: Trees },
  { id: 'posko', label: 'Posko Evakuasi', icon: Shield },
];

function MapController({
  focusTarget,
  resetSignal,
}: {
  focusTarget: { lat: number; lng: number; key: number } | null;
  resetSignal: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (focusTarget) {
      map.flyTo([focusTarget.lat, focusTarget.lng], 15, { duration: 0.9 });
    }
  }, [focusTarget, map]);

  useEffect(() => {
    if (resetSignal > 0) {
      map.flyTo(PONTIANAK_CENTER, DEFAULT_MAP_ZOOM, { duration: 0.7 });
    }
  }, [resetSignal, map]);

  return null;
}

export function MapView({
  hazardZones,
  evacuationPosts,
  emergencyReports,
  onConfirmReport,
  onResolveReport,
  onNavigateToReport,
  focusTarget,
  isAuthenticated,
  onRequireAuth,
  onSavePoint,
  onDeletePoint,
  onMovePoint,
}: MapViewProps) {
  const [activeFilter, setActiveFilter] = useState<MapFilter>('all');
  const [showLegend, setShowLegend] = useState(true);
  const [busyReportId, setBusyReportId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [editor, setEditor] = useState<PointEditorState | null>(null);
  const [savingPoint, setSavingPoint] = useState(false);

  const openNewPoint = (kind: 'hazard' | 'post', latitude = PONTIANAK_CENTER[0], longitude = PONTIANAK_CENTER[1]) => {
    setEditor({ kind, id: null, values: emptyEditorValues(latitude, longitude) });
  };

  const openEditPoint = (kind: PointKind, id: string, values: PointEditorValues) => setEditor({ kind, id, values });

  const requestDelete = (kind: PointKind, id: string) => {
    if (window.confirm('Yakin ingin menghapus titik/laporan ini?')) void onDeletePoint(kind, id);
  };

  const submitEditor = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) return;
    setSavingPoint(true);
    try {
      await onSavePoint(editor.kind, editor.id, editor.values);
      setEditor(null);
    } catch {
      return;
    } finally {
      setSavingPoint(false);
    }
  };

  const updateMarkerPosition = async (event: L.LeafletEvent, kind: PointKind, id: string, latitude: number, longitude: number) => {
    const marker = event.target as L.Marker;
    const next = marker.getLatLng();
    try {
      await onMovePoint(kind, id, next.lat, next.lng);
    } catch {
      marker.setLatLng([latitude, longitude]);
    }
  };

  const filteredHazards = useMemo(() => {
    if (activeFilter === 'all') return hazardZones;
    if (activeFilter === 'banjir_rob') {
      return hazardZones.filter((z) => z.category === 'banjir' || z.category === 'pasang_rob');
    }
    if (activeFilter === 'karhutla_asap') {
      return hazardZones.filter((z) => z.category === 'karhutla_asap');
    }
    if (activeFilter === 'pohon_tumbang') {
      return hazardZones.filter((z) => z.category === 'angin_kencang');
    }
    return [];
  }, [activeFilter, hazardZones]);

  const filteredReports = useMemo(() => {
    if (activeFilter === 'all') return emergencyReports;
    if (activeFilter === 'banjir_rob') {
      return emergencyReports.filter((r) => r.category === 'banjir');
    }
    if (activeFilter === 'karhutla_asap') {
      return emergencyReports.filter(
        (r) => r.category === 'kebakaran' || r.category === 'kabut_asap'
      );
    }
    if (activeFilter === 'pohon_tumbang') {
      return emergencyReports.filter((r) => r.category === 'pohon_tumbang');
    }
    return [];
  }, [activeFilter, emergencyReports]);

  const filteredPosts = useMemo(() => {
    if (activeFilter === 'all' || activeFilter === 'posko') {
      return evacuationPosts;
    }
    return [];
  }, [activeFilter, evacuationPosts]);

  const handleConfirm = async (id: string) => {
    setBusyReportId(id);
    try {
      await onConfirmReport(id);
    } finally {
      setBusyReportId(null);
    }
  };

  const handleResolve = async (id: string) => {
    setBusyReportId(id);
    try {
      await onResolveReport(id);
    } finally {
      setBusyReportId(null);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-3 py-4 sm:px-6">
      {/* Top Filter & Quick Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h1 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
              Peta Mitigasi & Radar Kejadian Warga (Pontianak – Kubu Raya)
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isAuthenticated}
              title={isAuthenticated ? 'Aktifkan pengelolaan titik peta' : 'Masuk untuk mengedit peta'}
              onClick={() => {
                if (!isAuthenticated) {
                  onRequireAuth();
                  return;
                }
                setEditMode((current) => !current);
              }}
              aria-pressed={editMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${editMode ? 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600' : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'}`}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{editMode ? 'Selesai Edit' : 'Mode Edit Peta'}</span>
            </button>
            <button
              type="button"
              onClick={() => setResetSignal((s) => s + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Compass className="h-3.5 w-3.5 text-blue-500" />
              <span>Pusat Pontianak</span>
            </button>
            <button
              type="button"
              onClick={onNavigateToReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Lapor Kejadian</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Map Container + Floating Legend */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-lg dark:border-slate-800 dark:bg-slate-900">
        <div className="h-[62vh] min-h-[430px] w-full lg:h-[68vh]">
          <MapContainer
            center={PONTIANAK_CENTER}
            zoom={DEFAULT_MAP_ZOOM}
            scrollWheelZoom
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController focusTarget={focusTarget} resetSignal={resetSignal} />
            <MapClickCapture
              enabled={editMode}
              onMapClick={(latitude, longitude) => openNewPoint('hazard', latitude, longitude)}
            />

            {/* 1. Titik Rawan Bencana (Hazard Zones) */}
            {filteredHazards.map((zone) => (
              <Marker
                key={zone.id}
                position={[zone.latitude, zone.longitude]}
                icon={createHazardMarkerIcon(zone)}
                draggable={editMode}
                eventHandlers={{ dragend: (event) => void updateMarkerPosition(event, 'hazard', zone.id, zone.latitude, zone.longitude) }}
              >
                <Popup className="siaga-popup">
                  <div className="p-3.5">
                    <div className="mb-2 flex items-center justify-between gap-2 pr-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Titik Rawan • {getHazardCategoryLabel(zone.category)}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${getHazardSeverityBadgeClass(
                          zone.severity
                        )}`}
                      >
                        {getHazardSeverityLabel(zone.severity)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold leading-snug text-slate-900 dark:text-white">
                      {zone.name}
                    </h3>
                    {zone.water_level_cm > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300">
                        <Droplets className="h-3.5 w-3.5" />
                        <span>Tinggi Air: {zone.water_level_cm} cm</span>
                      </div>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {zone.description}
                    </p>
                    <p className="mt-2.5 border-t border-slate-200 pt-2 text-[11px] text-slate-400 dark:border-slate-800">
                      Diperbarui: {formatRelativeTime(zone.updated_at)}
                    </p>
                    {isAuthenticated && <PointActions
                      onEdit={() => openEditPoint('hazard', zone.id, { ...emptyEditorValues(zone.latitude, zone.longitude), name: zone.name, category: zone.category, severity: zone.severity, water_level_cm: String(zone.water_level_cm), description: zone.description })}
                      onDelete={() => requestDelete('hazard', zone.id)}
                    />}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* 2. Laporan Darurat Warga (Emergency Reports) */}
            {filteredReports.map((report) => (
              <Marker
                key={report.id}
                position={[report.latitude, report.longitude]}
                icon={createReportMarkerIcon(report.category, report.status)}
                draggable={editMode}
                eventHandlers={{ dragend: (event) => void updateMarkerPosition(event, 'report', report.id, report.latitude, report.longitude) }}
              >
                <Popup className="siaga-popup">
                  <div className="p-3.5">
                    <div className="mb-2 flex flex-wrap items-center gap-1.5 pr-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${getReportStatusBadgeClass(
                          report.status
                        )}`}
                      >
                        {getReportStatusLabel(report.status)}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {getReportCategoryLabel(report.category)} •{' '}
                        {getReportSeverityLabel(report.severity)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold leading-snug text-slate-900 dark:text-white">
                      {report.title}
                    </h3>

                    <div className="mt-1.5 flex items-start gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                      <span>{report.location_note}</span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {report.description}
                    </p>
                    {!!report.water_level_cm && report.water_level_cm > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300"><Droplets className="h-3.5 w-3.5" />Tinggi Air: {report.water_level_cm} cm</div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate pr-2">Oleh: {report.reporter_name}</span>
                      <span className="shrink-0">{formatRelativeTime(report.created_at)}</span>
                    </div>

                    <div className="mt-3 flex flex-col gap-1.5 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={busyReportId === report.id || report.status === 'selesai'}
                        onClick={() => handleConfirm(report.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span>
                          Konfirmasi Masih Terjadi ({report.confirmations_count})
                        </span>
                      </button>

                      {report.status !== 'selesai' && (
                        <button
                          type="button"
                          disabled={busyReportId === report.id}
                          onClick={() => handleResolve(report.id)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Tandai Sudah Surut</span>
                        </button>
                      )}
                    </div>
                    {isAuthenticated && <PointActions
                      onEdit={() => openEditPoint('report', report.id, { ...emptyEditorValues(report.latitude, report.longitude), name: report.title, category: report.category, severity: report.severity, water_level_cm: String(report.water_level_cm ?? 0), description: report.description, location_note: report.location_note })}
                      onDelete={() => requestDelete('report', report.id)}
                    />}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* 3. Posko Evakuasi (Evacuation Posts) */}
            {filteredPosts.map((post) => {
              const remaining = Math.max(0, post.capacity_total - post.capacity_used);
              const occupancyPct = Math.min(
                100,
                Math.round((post.capacity_used / post.capacity_total) * 100)
              );

              return (
                <Marker
                  key={post.id}
                  position={[post.latitude, post.longitude]}
                  icon={createEvacuationPostIcon(post)}
                  draggable={editMode}
                  eventHandlers={{ dragend: (event) => void updateMarkerPosition(event, 'post', post.id, post.latitude, post.longitude) }}
                >
                  <Popup className="siaga-popup">
                    <div className="p-3.5">
                      <div className="mb-2 flex items-center justify-between gap-2 pr-4">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                          Posko Evakuasi Resmi
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${getEvacuationStatusBadgeClass(
                            post.status
                          )}`}
                        >
                          {getEvacuationStatusLabel(post.status)}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold leading-snug text-slate-900 dark:text-white">
                        {post.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {post.address}
                      </p>

                      <div className="mt-3 rounded-xl bg-slate-100 p-2.5 dark:bg-slate-800/80">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-600 dark:text-slate-300">
                            Sisa Kapasitas
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {remaining} dari {post.capacity_total} jiwa
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className={`h-full rounded-full ${
                              occupancyPct >= 85
                                ? 'bg-red-500'
                                : occupancyPct >= 65
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${occupancyPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <Phone className="h-3.5 w-3.5 text-blue-500" />
                        <span>{post.contact_phone}</span>
                      </div>
                      {post.description && <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{post.description}</p>}
                      {isAuthenticated && <PointActions
                        onEdit={() => openEditPoint('post', post.id, { ...emptyEditorValues(post.latitude, post.longitude), name: post.name, category: post.category ?? 'banjir', severity: post.severity ?? 'normal', water_level_cm: String(post.water_level_cm ?? 0), description: post.description ?? '', address: post.address, capacity_total: String(post.capacity_total), capacity_used: String(post.capacity_used), status: post.status, contact_phone: post.contact_phone })}
                        onDelete={() => requestDelete('post', post.id)}
                      />}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
        {editMode && (
          <div className="absolute right-3 top-3 z-20 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => openNewPoint('hazard')} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white shadow-lg hover:bg-blue-800"><Plus className="h-4 w-4" />Titik Rawan</button>
            <button type="button" onClick={() => openNewPoint('post')} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-bold text-white shadow-lg hover:bg-sky-800"><Plus className="h-4 w-4" />Posko Evakuasi</button>
          </div>
        )}

        {/* Floating Map Legend */}
        <div className="absolute bottom-3 left-3 z-20 max-w-[270px] rounded-xl border border-slate-200/90 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Legenda Peta
            </span>
            <button
              type="button"
              onClick={() => setShowLegend((v) => !v)}
              className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              {showLegend ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>

          {showLegend && (
            <div className="mt-2.5 space-y-2 border-t border-slate-200 pt-2 dark:border-slate-800">
              <div>
                <p className="mb-1 text-[10px] font-bold uppercase text-slate-400">
                  1. Titik Rawan Bencana
                </p>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-700 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Normal
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Waspada
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Siaga
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Awas
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="relative flex h-3 w-3 items-center justify-center">
                  <span className="absolute h-3 w-3 animate-ping rounded-full bg-red-500 opacity-75" />
                  <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-red-600" />
                </span>
                <span>2. Laporan Warga Aktif (Pulse)</span>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-sky-600 text-[9px] font-bold text-white">
                  +
                </span>
                <span>3. Posko Evakuasi (+Sisa Kapasitas)</span>
              </div>
            </div>
          )}
        </div>
      </div>
      {editor && <PointEditorModal
        editor={editor}
        saving={savingPoint}
        onClose={() => setEditor(null)}
        onSubmit={(event) => void submitEditor(event)}
        onChange={(field, value) => setEditor((current) => current ? { ...current, values: { ...current.values, [field]: value } } : current)}
      />}
    </section>
  );
}
