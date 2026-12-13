import L from 'leaflet';
import type {
  EvacuationPost,
  HazardSeverity,
  HazardZone,
  ReportCategory,
  ReportStatus,
} from '../types/disaster';

function getHazardColors(severity: HazardSeverity): { bg: string; border: string; ring: string } {
  switch (severity) {
    case 'normal':
      return { bg: '#10b981', border: '#ecfdf5', ring: 'rgba(16,185,129,0.28)' };
    case 'waspada':
      return { bg: '#f59e0b', border: '#fffbeb', ring: 'rgba(245,158,11,0.3)' };
    case 'siaga':
      return { bg: '#f97316', border: '#fff7ed', ring: 'rgba(249,115,22,0.35)' };
    case 'awas':
      return { bg: '#ef4444', border: '#fef2f2', ring: 'rgba(239,68,68,0.4)' };
  }
}

function getHazardCategorySvg(category: HazardZone['category']): string {
  switch (category) {
    case 'banjir':
    case 'pasang_rob':
      return `<path d="M4 15c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M4 10.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    case 'karhutla_asap':
      return `<path d="M12 4c1.8 2.4 3.5 4.2 3.5 6.8a3.5 3.5 0 1 1-7 0c0-1.6.7-3 1.8-4.3.2 1.2 1 1.9 1.7 2 .2-1.5 0-3 0-4.5z" fill="white"/>`;
    case 'angin_kencang':
      return `<path d="M4 10h10a2 2 0 1 0-2-2M4 14h12a2 2 0 1 1-2 2" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/>`;
  }
}

export function createHazardMarkerIcon(zone: HazardZone): L.DivIcon {
  const { bg, border, ring } = getHazardColors(zone.severity);
  const svgInner = getHazardCategorySvg(zone.category);

  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;inset:0;border-radius:9999px;background:${ring};"></div>
        <div style="position:relative;width:28px;height:28px;border-radius:9999px;background:${bg};border:2px solid ${border};box-shadow:0 4px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;">
          <svg width="16" height="16" viewBox="0 0 22 22" fill="none">${svgInner}</svg>
        </div>
      </div>
    `,
  });
}

function getReportGlyph(category: ReportCategory): string {
  switch (category) {
    case 'banjir':
      return `<path d="M4 14c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    case 'kebakaran':
    case 'kabut_asap':
      return `<path d="M11 4c1.8 2.2 3.3 3.9 3.3 6.3a3.3 3.3 0 1 1-6.6 0c0-1.4.6-2.7 1.6-3.9.2 1.1.9 1.7 1.7 1.8.2-1.4 0-2.8 0-4.2z" fill="white"/>`;
    case 'pohon_tumbang':
      return `<path d="M11 4l-4.5 6h2.8L7 14h8l-2.3-4h2.8L11 4zM11 14v4" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  }
}

export function createReportMarkerIcon(
  category: ReportCategory,
  status: ReportStatus
): L.DivIcon {
  const isPulse = status === 'aktif';
  const color =
    status === 'selesai'
      ? '#10b981'
      : status === 'terverifikasi'
      ? '#f97316'
      : '#dc2626';

  const pulseRing = isPulse
    ? `<div class="marker-pulse-ring" style="position:absolute;inset:2px;border-radius:9999px;background:rgba(220,38,38,0.45);"></div>`
    : '';

  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
    html: `
      <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
        ${pulseRing}
        <div style="position:relative;width:30px;height:30px;border-radius:10px;transform:rotate(45deg);background:${color};border:2px solid #ffffff;box-shadow:0 5px 12px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
          <div style="transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;">
            <svg width="16" height="16" viewBox="0 0 22 22" fill="none">${getReportGlyph(category)}</svg>
          </div>
        </div>
      </div>
    `,
  });
}

export function createEvacuationPostIcon(post: EvacuationPost): L.DivIcon {
  const remaining = Math.max(0, post.capacity_total - post.capacity_used);
  const bg =
    post.status === 'penuh'
      ? '#dc2626'
      : post.status === 'siaga'
      ? '#d97706'
      : '#0284c7';

  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [54, 42],
    iconAnchor: [27, 21],
    popupAnchor: [0, -22],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
        <div style="width:32px;height:32px;border-radius:10px;background:${bg};border:2px solid #ffffff;box-shadow:0 4px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <path d="M12 8v6M9 11h6"/>
          </svg>
        </div>
        <span style="background:#0f172a;color:#f8fafc;border:1px solid rgba(255,255,255,0.25);font-size:10px;font-weight:700;padding:1px 5px;border-radius:9999px;line-height:1.1;white-space:nowrap;box-shadow:0 2px 5px rgba(0,0,0,0.35);">
          +${remaining}
        </span>
      </div>
    `,
  });
}

export function createLocationPickerIcon(): L.DivIcon {
  return L.divIcon({
    className: 'custom-div-icon',
    iconSize: [38, 44],
    iconAnchor: [19, 40],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="width:32px;height:32px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#ef4444;border:3px solid #ffffff;box-shadow:0 6px 14px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
          <div style="width:10px;height:10px;border-radius:9999px;background:white;transform:rotate(45deg);"></div>
        </div>
      </div>
    `,
  });
}
