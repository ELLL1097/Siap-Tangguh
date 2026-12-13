import type {
  EvacuationStatus,
  HazardCategory,
  HazardSeverity,
  ReportCategory,
  ReportSeverity,
  ReportStatus,
} from '../types/disaster';

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs)) return 'Baru saja';
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} hari lalu`;
}

export function getHazardCategoryLabel(category: HazardCategory): string {
  switch (category) {
    case 'banjir':
      return 'Rawan Banjir';
    case 'karhutla_asap':
      return 'Karhutla & Asap';
    case 'angin_kencang':
      return 'Angin Kencang';
    case 'pasang_rob':
      return 'Pasang Rob Kapuas';
  }
}

export function getHazardSeverityLabel(severity: HazardSeverity): string {
  switch (severity) {
    case 'normal':
      return 'Normal';
    case 'waspada':
      return 'Waspada';
    case 'siaga':
      return 'Siaga';
    case 'awas':
      return 'Awas';
  }
}

export function getHazardSeverityBadgeClass(severity: HazardSeverity): string {
  switch (severity) {
    case 'normal':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'waspada':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 'siaga':
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30';
    case 'awas':
      return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
  }
}

export function getReportCategoryLabel(category: ReportCategory): string {
  switch (category) {
    case 'banjir':
      return 'Banjir / Genangan';
    case 'kebakaran':
      return 'Kebakaran Lahan / Bangunan';
    case 'kabut_asap':
      return 'Kabut Asap Pekat';
    case 'pohon_tumbang':
      return 'Pohon Tumbang / Angin';
  }
}

export function getReportSeverityLabel(severity: ReportSeverity): string {
  switch (severity) {
    case 'ringan':
      return 'Ringan';
    case 'sedang':
      return 'Sedang';
    case 'parah':
      return 'Parah';
  }
}

export function getReportStatusLabel(status: ReportStatus): string {
  switch (status) {
    case 'aktif':
      return 'Aktif';
    case 'terverifikasi':
      return 'Terverifikasi';
    case 'selesai':
      return 'Sudah Surut / Selesai';
  }
}

export function getReportStatusBadgeClass(status: ReportStatus): string {
  switch (status) {
    case 'aktif':
      return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35';
    case 'terverifikasi':
      return 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35';
    case 'selesai':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35';
  }
}

export function getEvacuationStatusLabel(status: EvacuationStatus): string {
  switch (status) {
    case 'buka':
      return 'Buka / Tersedia';
    case 'siaga':
      return 'Siaga (Hampir Penuh)';
    case 'penuh':
      return 'Penuh';
  }
}

export function getEvacuationStatusBadgeClass(status: EvacuationStatus): string {
  switch (status) {
    case 'buka':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'siaga':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    case 'penuh':
      return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
  }
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
