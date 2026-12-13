export type HazardCategory = 'banjir' | 'karhutla_asap' | 'angin_kencang' | 'pasang_rob';
export type HazardSeverity = 'normal' | 'waspada' | 'siaga' | 'awas';

export interface HazardZone {
  id: string;
  name: string;
  category: HazardCategory;
  severity: HazardSeverity;
  latitude: number;
  longitude: number;
  water_level_cm: number;
  description: string;
  updated_at: string;
}

export type EvacuationStatus = 'buka' | 'penuh' | 'siaga';

export interface EvacuationPost {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  category?: HazardCategory;
  severity?: HazardSeverity;
  water_level_cm?: number;
  description?: string;
  capacity_total: number;
  capacity_used: number;
  status: EvacuationStatus;
  contact_phone: string;
}

export type ReportCategory = 'banjir' | 'kebakaran' | 'kabut_asap' | 'pohon_tumbang';
export type ReportSeverity = 'ringan' | 'sedang' | 'parah';
export type ReportStatus = 'aktif' | 'terverifikasi' | 'selesai';

export interface EmergencyReport {
  id: string;
  user_id?: string | null;
  reporter_name: string;
  title: string;
  category: ReportCategory;
  severity: ReportSeverity;
  latitude: number;
  longitude: number;
  water_level_cm?: number;
  location_note: string;
  description: string;
  status: ReportStatus;
  confirmations_count: number;
  created_at: string;
}

export interface NewEmergencyReportInput {
  title: string;
  category: ReportCategory;
  severity: ReportSeverity;
  latitude: number;
  longitude: number;
  location_note: string;
  description: string;
}

export type ChecklistScenario = 'banjir' | 'kabut_asap';

export interface ChecklistItem {
  key: string;
  scenario: ChecklistScenario;
  label: string;
  detail: string;
  priority: 'wajib' | 'penting';
}

export interface UserChecklistRow {
  id?: string;
  user_id: string;
  item_key: string;
  is_checked: boolean;
  updated_at?: string;
}

export type AppTab = 'map' | 'dashboard' | 'report' | 'kit-ai';

export type MapFilter = 'all' | 'banjir_rob' | 'karhutla_asap' | 'pohon_tumbang' | 'posko';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'offline-fallback';
}
