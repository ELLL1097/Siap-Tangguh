import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { MapView, type PointEditorValues, type PointKind } from './components/MapView';
import { Navbar } from './components/Navbar';
import {
  EMERGENCY_CHECKLIST_ITEMS,
  SEED_EMERGENCY_REPORTS,
  SEED_EVACUATION_POSTS,
  SEED_HAZARD_ZONES,
} from './data/seedData';
import { DashboardView, KitAiView, ReportFormView } from './components/WorkspaceViews';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type {
  AppTab,
  EmergencyReport,
  EvacuationPost,
  HazardZone,
  NewEmergencyReportInput,
} from './types/disaster';

type Toast = { id: number; message: string; tone: 'success' | 'error' | 'info' };

function readLocalChecklist(): Record<string, boolean> {
  try {
    const stored = window.localStorage.getItem('siaga-tangguh-checklist');
    return stored ? (JSON.parse(stored) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function ToastStack({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="fixed right-3 top-20 z-[60] flex w-[min(92vw,380px)] flex-col gap-2 sm:right-6">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertTriangle : Info;
        const color =
          toast.tone === 'success'
            ? 'border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-200'
            : toast.tone === 'error'
              ? 'border-red-500/30 bg-red-50 text-red-800 dark:bg-red-950/90 dark:text-red-200'
              : 'border-blue-500/30 bg-blue-50 text-blue-800 dark:bg-blue-950/90 dark:text-blue-200';
        return (
          <div key={toast.id} className={`flex items-start gap-2 rounded-xl border p-3 text-sm shadow-lg ${color}`} role="status">
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="min-w-0 flex-1">{toast.message}</p>
            <button type="button" onClick={() => onDismiss(toast.id)} aria-label="Tutup notifikasi">
              <X className="h-4 w-4 opacity-60 hover:opacity-100" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('map');
  const [user, setUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    const saved = window.localStorage.getItem('siaga-tangguh-theme');
    return saved ? saved === 'dark' : true;
  });
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [hazardZones, setHazardZones] = useState<HazardZone[]>(SEED_HAZARD_ZONES);
  const [evacuationPosts, setEvacuationPosts] = useState<EvacuationPost[]>(SEED_EVACUATION_POSTS);
  const [emergencyReports, setEmergencyReports] = useState<EmergencyReport[]>(SEED_EMERGENCY_REPORTS);
  const [checklistValues, setChecklistValues] = useState<Record<string, boolean>>(readLocalChecklist);
  const [focusTarget, setFocusTarget] = useState<{ lat: number; lng: number; key: number } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current.slice(-3), { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 5000);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    window.localStorage.setItem('siaga-tangguh-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return;
    let active = true;
    void client.auth.getSession().then(({ data, error }) => {
      if (error) {
        showToast(`Tidak dapat memeriksa sesi login: ${error.message}`, 'error');
        return;
      }
      if (active) setUser(data.session?.user ?? null);
    });
    const { data: authListener } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [showToast]);

  useEffect(() => {
    const client = supabase;
    if (!client || !isSupabaseConfigured) return;
    let cancelled = false;
    const loadRows = async () => {
      const [hazardsResult, postsResult, reportsResult] = await Promise.all([
        client.from('hazard_zones').select('*').order('name'),
        client.from('evacuation_posts').select('*').order('name'),
        client.from('emergency_reports').select('*').order('created_at', { ascending: false }),
      ]);
      if (cancelled) return;
      if (hazardsResult.error) showToast(`Data titik rawan gagal dimuat: ${hazardsResult.error.message}`, 'error');
      else if (hazardsResult.data?.length) setHazardZones(hazardsResult.data as HazardZone[]);
      if (postsResult.error) showToast(`Data posko gagal dimuat: ${postsResult.error.message}`, 'error');
      else if (postsResult.data?.length) setEvacuationPosts(postsResult.data as EvacuationPost[]);
      if (reportsResult.error) showToast(`Laporan warga gagal dimuat: ${reportsResult.error.message}`, 'error');
      else if (reportsResult.data?.length) setEmergencyReports(reportsResult.data as EmergencyReport[]);
    };
    void loadRows();
    const channel = client
      .channel('siaga-tangguh-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'emergency_reports' }, (payload) => {
        const row = payload.new as EmergencyReport;
        if (payload.eventType === 'DELETE') {
          const deleted = payload.old as Pick<EmergencyReport, 'id'>;
          setEmergencyReports((current) => current.filter((report) => report.id !== deleted.id));
        } else if (row.id) {
          setEmergencyReports((current) => {
            const exists = current.some((report) => report.id === row.id);
            return exists
              ? current.map((report) => (report.id === row.id ? row : report))
              : [row, ...current];
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hazard_zones' }, (payload) => {
        const row = payload.new as HazardZone;
        if (payload.eventType === 'DELETE') {
          const deleted = payload.old as Pick<HazardZone, 'id'>;
          setHazardZones((current) => current.filter((zone) => zone.id !== deleted.id));
        } else if (row.id) {
          setHazardZones((current) =>
            current.some((zone) => zone.id === row.id)
              ? current.map((zone) => (zone.id === row.id ? row : zone))
              : [...current, row]
          );
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'evacuation_posts' }, (payload) => {
        const row = payload.new as EvacuationPost;
        if (payload.eventType === 'DELETE') {
          const deleted = payload.old as Pick<EvacuationPost, 'id'>;
          setEvacuationPosts((current) => current.filter((post) => post.id !== deleted.id));
        } else if (row.id) {
          setEvacuationPosts((current) =>
            current.some((post) => post.id === row.id)
              ? current.map((post) => (post.id === row.id ? row : post))
              : [...current, row]
          );
        }
      })
      .subscribe((status) => setRealtimeConnected(status === 'SUBSCRIBED'));
    return () => {
      cancelled = true;
      void client.removeChannel(channel);
      setRealtimeConnected(false);
    };
  }, [showToast]);

  useEffect(() => {
    window.localStorage.setItem('siaga-tangguh-checklist', JSON.stringify(checklistValues));
  }, [checklistValues]);

  useEffect(() => {
    if (!user || !supabase) return;
    let cancelled = false;
    void supabase
      .from('user_checklists')
      .select('item_key,is_checked')
      .eq('user_id', user.id)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          showToast(`Checklist tersimpan lokal; sinkronisasi gagal: ${error.message}`, 'error');
          return;
        }
        if (data?.length) {
          setChecklistValues((current) => ({
            ...current,
            ...Object.fromEntries(data.map((row) => [row.item_key, row.is_checked])),
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  const activeReportsCount = useMemo(
    () => emergencyReports.filter((report) => report.status === 'aktif').length,
    [emergencyReports]
  );

  const confirmReport = useCallback(async (reportId: string) => {
    if (!user) {
      setIsAuthOpen(true);
      showToast('Masuk terlebih dahulu untuk mengonfirmasi laporan warga.', 'info');
      return;
    }
    const report = emergencyReports.find((item) => item.id === reportId);
    if (!report) return;
    const updated = { ...report, confirmations_count: report.confirmations_count + 1 };
    if (supabase) {
      const { error } = await supabase
        .from('emergency_reports')
        .update({ confirmations_count: updated.confirmations_count, status: 'terverifikasi' })
        .eq('id', reportId);
      if (error) {
        showToast(`Konfirmasi gagal disimpan: ${error.message}`, 'error');
        return;
      }
      updated.status = 'terverifikasi';
    }
    setEmergencyReports((current) => current.map((item) => (item.id === reportId ? updated : item)));
    showToast('Terima kasih, laporan telah dikonfirmasi.', 'success');
  }, [emergencyReports, showToast, user]);

  const resolveReport = useCallback(async (reportId: string) => {
    if (!user) {
      setIsAuthOpen(true);
      showToast('Masuk terlebih dahulu untuk memperbarui status laporan.', 'info');
      return;
    }
    if (supabase) {
      const { error } = await supabase.from('emergency_reports').update({ status: 'selesai' }).eq('id', reportId);
      if (error) {
        showToast(`Status laporan gagal diperbarui: ${error.message}`, 'error');
        return;
      }
    }
    setEmergencyReports((current) =>
      current.map((report) => (report.id === reportId ? { ...report, status: 'selesai' } : report))
    );
    showToast('Laporan ditandai selesai / sudah surut.', 'success');
  }, [showToast, user]);

  const submitReport = useCallback(async (input: NewEmergencyReportInput) => {
    if (!user) {
      setIsAuthOpen(true);
      throw new Error('Silakan masuk terlebih dahulu untuk mengirim laporan darurat.');
    }
    const row: Omit<EmergencyReport, 'id' | 'created_at'> = {
      ...input,
      user_id: user.id,
      reporter_name: user.user_metadata?.full_name ?? user.email ?? 'Warga Pontianak',
      status: 'aktif',
      confirmations_count: 1,
    };
    if (supabase) {
      const { data, error } = await supabase
        .from('emergency_reports')
        .insert(row)
        .select('*')
        .single();
      if (error) throw new Error(`Laporan gagal dikirim: ${error.message}`);
      const created = data as EmergencyReport;
      setEmergencyReports((current) => [created, ...current.filter((report) => report.id !== created.id)]);
      setFocusTarget({ lat: created.latitude, lng: created.longitude, key: Date.now() });
    } else {
      throw new Error('Supabase belum dikonfigurasi. Isi .env untuk mengirim laporan.');
    }
    setActiveTab('map');
    showToast('Laporan darurat berhasil dikirim dan ditampilkan di peta.', 'success');
  }, [showToast, user]);

  const saveMapPoint = useCallback(async (kind: PointKind, id: string | null, values: PointEditorValues) => {
    if (!user || !supabase) {
      setIsAuthOpen(true);
      throw new Error('Masuk dan hubungkan Supabase untuk mengelola titik peta.');
    }
    const latitude = Number(values.latitude);
    const longitude = Number(values.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      showToast('Koordinat latitude dan longitude harus berupa angka yang valid.', 'error');
      throw new Error('Koordinat tidak valid.');
    }

    try {
      if (kind === 'hazard') {
        const row = {
          name: values.name.trim(),
          category: values.category,
          severity: values.severity,
          latitude,
          longitude,
          water_level_cm: Number(values.water_level_cm),
          description: values.description.trim(),
          updated_at: new Date().toISOString(),
        };
        const query = id
          ? supabase.from('hazard_zones').update(row).eq('id', id)
          : supabase.from('hazard_zones').insert(row);
        const { data, error } = await query.select('*').single();
        if (error) throw error;
        const saved = data as HazardZone;
        setHazardZones((current) => id
          ? current.map((zone) => zone.id === id ? saved : zone)
          : [saved, ...current.filter((zone) => zone.id !== saved.id)]);
      } else if (kind === 'post') {
        const row = {
          name: values.name.trim(),
          address: values.address.trim(),
          latitude,
          longitude,
          category: values.category,
          severity: values.severity,
          water_level_cm: Number(values.water_level_cm),
          description: values.description.trim(),
          capacity_total: Number(values.capacity_total),
          capacity_used: Number(values.capacity_used),
          status: values.status,
          contact_phone: values.contact_phone.trim(),
        };
        const query = id
          ? supabase.from('evacuation_posts').update(row).eq('id', id)
          : supabase.from('evacuation_posts').insert(row);
        const { data, error } = await query.select('*').single();
        if (error) throw error;
        const saved = data as EvacuationPost;
        setEvacuationPosts((current) => id
          ? current.map((post) => post.id === id ? saved : post)
          : [saved, ...current.filter((post) => post.id !== saved.id)]);
      } else {
        const reportFields = {
          title: values.name.trim(),
          category: values.category,
          severity: values.severity,
          latitude,
          longitude,
          water_level_cm: Number(values.water_level_cm),
          location_note: values.location_note.trim(),
          description: values.description.trim(),
        };
        const query = id
          ? supabase.from('emergency_reports').update(reportFields).eq('id', id)
          : supabase.from('emergency_reports').insert({
              ...reportFields,
              user_id: user.id,
              reporter_name: user.user_metadata?.full_name ?? user.email ?? 'Warga Pontianak',
              status: 'aktif',
              confirmations_count: 1,
            });
        const { data, error } = await query.select('*').single();
        if (error) throw error;
        const saved = data as EmergencyReport;
        setEmergencyReports((current) => id
          ? current.map((report) => report.id === id ? saved : report)
          : [saved, ...current.filter((report) => report.id !== saved.id)]);
      }
      setFocusTarget({ lat: latitude, lng: longitude, key: Date.now() });
      showToast(id ? 'Titik peta berhasil diperbarui.' : 'Titik peta berhasil ditambahkan.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Terjadi kesalahan saat menyimpan titik peta.';
      showToast(`Perubahan gagal disimpan: ${message}`, 'error');
      throw error;
    }
  }, [showToast, user]);

  const deleteMapPoint = useCallback(async (kind: PointKind, id: string) => {
    if (!user || !supabase) {
      setIsAuthOpen(true);
      showToast('Masuk dan hubungkan Supabase untuk menghapus titik peta.', 'error');
      return;
    }
    const table = kind === 'hazard' ? 'hazard_zones' : kind === 'post' ? 'evacuation_posts' : 'emergency_reports';
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) {
      showToast(`Titik gagal dihapus: ${error.message}`, 'error');
      return;
    }
    if (kind === 'hazard') setHazardZones((current) => current.filter((zone) => zone.id !== id));
    else if (kind === 'post') setEvacuationPosts((current) => current.filter((post) => post.id !== id));
    else setEmergencyReports((current) => current.filter((report) => report.id !== id));
    showToast('Titik peta berhasil dihapus.', 'success');
  }, [showToast, user]);

  const moveMapPoint = useCallback(async (kind: PointKind, id: string, latitude: number, longitude: number) => {
    if (!user || !supabase) {
      setIsAuthOpen(true);
      throw new Error('Masuk dan hubungkan Supabase untuk menggeser titik peta.');
    }
    const table = kind === 'hazard' ? 'hazard_zones' : kind === 'post' ? 'evacuation_posts' : 'emergency_reports';
    const update = kind === 'hazard' ? { latitude, longitude, updated_at: new Date().toISOString() } : { latitude, longitude };
    const { error } = await supabase.from(table).update(update).eq('id', id);
    if (error) {
      showToast(`Lokasi titik gagal diperbarui: ${error.message}`, 'error');
      throw error;
    }
    if (kind === 'hazard') setHazardZones((current) => current.map((zone) => zone.id === id ? { ...zone, latitude, longitude, updated_at: new Date().toISOString() } : zone));
    else if (kind === 'post') setEvacuationPosts((current) => current.map((post) => post.id === id ? { ...post, latitude, longitude } : post));
    else setEmergencyReports((current) => current.map((report) => report.id === id ? { ...report, latitude, longitude } : report));
    showToast('Lokasi titik berhasil diperbarui', 'success');
  }, [showToast, user]);

  const toggleChecklistItem = useCallback(async (itemKey: string, checked: boolean) => {
    setChecklistValues((current) => ({ ...current, [itemKey]: checked }));
    if (!user || !supabase) return;
    const { error } = await supabase.from('user_checklists').upsert(
      { user_id: user.id, item_key: itemKey, is_checked: checked, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,item_key' }
    );
    if (error) showToast(`Perubahan tetap tersimpan di perangkat, sinkronisasi gagal: ${error.message}`, 'error');
  }, [showToast, user]);

  const signOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) showToast(`Gagal keluar: ${error.message}`, 'error');
    else showToast('Anda telah keluar dari akun.', 'info');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSignOut={() => void signOut()}
        isDark={isDark}
        onToggleTheme={() => setIsDark((current) => !current)}
        realtimeConnected={realtimeConnected}
        isSupabaseReady={isSupabaseConfigured}
        activeReportsCount={activeReportsCount}
      />
      {!isSupabaseConfigured && (
        <div className="border-b border-amber-300/70 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          Mode data contoh aktif. Isi variabel Supabase di <code>.env</code> untuk login, sinkronisasi, dan laporan live.
        </div>
      )}
      <main className="pb-20 md:pb-6">
        {activeTab === 'map' && (
          <MapView
            key={user?.id ?? 'anonymous'}
            hazardZones={hazardZones}
            evacuationPosts={evacuationPosts}
            emergencyReports={emergencyReports}
            onConfirmReport={confirmReport}
            onResolveReport={resolveReport}
            onNavigateToReport={() => setActiveTab('report')}
            focusTarget={focusTarget}
            isAuthenticated={Boolean(user)}
            onRequireAuth={() => setIsAuthOpen(true)}
            onSavePoint={saveMapPoint}
            onDeletePoint={deleteMapPoint}
            onMovePoint={moveMapPoint}
          />
        )}
        {activeTab === 'dashboard' && (
          <DashboardView
            hazardZones={hazardZones}
            evacuationPosts={evacuationPosts}
            emergencyReports={emergencyReports}
            onConfirmReport={confirmReport}
            onResolveReport={resolveReport}
          />
        )}
        {activeTab === 'report' && (
          <ReportFormView
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            onSubmit={submitReport}
          />
        )}
        {activeTab === 'kit-ai' && (
          <KitAiView
            items={EMERGENCY_CHECKLIST_ITEMS}
            checklistValues={checklistValues}
            onToggleChecklist={toggleChecklistItem}
            user={user}
            onOpenAuth={() => setIsAuthOpen(true)}
            evacuationPosts={evacuationPosts}
            hazardZones={hazardZones}
          />
        )}
      </main>
      <footer className="mx-auto hidden max-w-7xl items-center justify-between px-6 py-5 text-xs text-slate-500 md:flex dark:text-slate-500">
        <span>SiagaTangguh • KITA TANGGUH 2026–2029 • Pontianak & Kubu Raya</span>
        <span>Informasi warga bukan pengganti arahan resmi BPBD / BMKG.</span>
      </footer>
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} onSuccessToast={(message) => showToast(message, 'success')} />
      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />
    </div>
  );
}

export default App;
