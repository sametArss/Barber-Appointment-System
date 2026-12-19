import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Pause,
  Play,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Button, Card, CardContent, Skeleton } from '@/components/ui';
import { getApiErrorMessage } from '@/lib/utils';
import { superAdminService } from '@/services/superAdminService';
import type { LogFileInfo, SystemLogEntry } from '@/types/superAdmin';

const LEVEL_OPTIONS = ['ALL', 'INF', 'WRN', 'ERR', 'FTL'] as const;
const LIMIT_OPTIONS = [50, 100, 200, 500] as const;

function levelBadgeClass(level: string): string {
  switch (level.toUpperCase()) {
    case 'ERR':
    case 'FTL':
      return 'bg-red-500/20 text-red-300 border-red-500/40';
    case 'WRN':
      return 'bg-[#C87D55]/20 text-[#D9956F] border-[#C87D55]/40';
    case 'INF':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    default:
      return 'bg-[#FAF9F6]0/20 text-zinc-300 border-slate-500/40';
  }
}

function formatLogTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatFileDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const SuperAdminLogsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'live' | 'archive'>('live');

  // Live tail state
  const [liveLogs, setLiveLogs] = useState<SystemLogEntry[]>([]);
  const [liveLoading, setLiveLoading] = useState(true);
  const [isStreaming, setIsStreaming] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const [liveLimit, setLiveLimit] = useState<number>(200);
  const [liveLevel, setLiveLevel] = useState<string>('ALL');
  const [liveSearch, setLiveSearch] = useState('');
  const [bufferInfo, setBufferInfo] = useState({ total: 0, capacity: 500 });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const lastIdRef = useRef<number>(0);
  const terminalRef = useRef<HTMLDivElement | null>(null);

  // Archive state
  const [files, setFiles] = useState<LogFileInfo[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [archiveLogs, setArchiveLogs] = useState<SystemLogEntry[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveLevel, setArchiveLevel] = useState<string>('ALL');
  const [archiveSearch, setArchiveSearch] = useState('');
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);

  // Initial / filter reset load for live logs
  const fetchInitialLive = useCallback(async () => {
    setLiveLoading(true);
    try {
      const res = await superAdminService.getLiveLogs({
        limit: liveLimit,
        level: liveLevel === 'ALL' ? undefined : liveLevel,
        search: liveSearch.trim() || undefined,
      });
      if (res.success && res.data) {
        lastIdRef.current = res.data.lastId;
        setBufferInfo({
          total: res.data.totalBuffered,
          capacity: res.data.bufferCapacity,
        });
        setLiveLogs(res.data.items);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Canlı loglar yüklenemedi.'));
    } finally {
      setLiveLoading(false);
    }
  }, [liveLimit, liveLevel, liveSearch]);

  useEffect(() => {
    if (activeTab === 'live') {
      void fetchInitialLive();
    }
  }, [activeTab, fetchInitialLive]);

  // Incremental 2-second polling when streaming is active
  useEffect(() => {
    if (activeTab !== 'live' || !isStreaming) return;

    const timer = window.setInterval(async () => {
      try {
        const res = await superAdminService.getLiveLogs({
          sinceId: lastIdRef.current || undefined,
          limit: liveLimit,
          level: liveLevel === 'ALL' ? undefined : liveLevel,
          search: liveSearch.trim() || undefined,
        });
        if (res.success && res.data) {
          lastIdRef.current = res.data.lastId;
          setBufferInfo({
            total: res.data.totalBuffered,
            capacity: res.data.bufferCapacity,
          });
          if (res.data.items.length > 0) {
            setLiveLogs((prev) => {
              const merged = [...prev, ...res.data!.items];
              return merged.length > liveLimit
                ? merged.slice(merged.length - liveLimit)
                : merged;
            });
          }
        }
      } catch {
        // Polling sırasında geçici ağ hatasını sessiz geç
      }
    }, 2000);

    return () => window.clearInterval(timer);
  }, [activeTab, isStreaming, liveLimit, liveLevel, liveSearch]);

  // Auto-scroll to bottom on new logs
  useEffect(() => {
    if (activeTab === 'live' && autoScroll && terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [liveLogs, activeTab, autoScroll]);

  // Load archive file list
  const loadFiles = useCallback(async () => {
    setFilesLoading(true);
    try {
      const res = await superAdminService.getLogFiles();
      if (res.success && res.data) {
        setFiles(res.data);
        if (res.data.length > 0 && !selectedFile) {
          setSelectedFile(res.data[0].fileName);
        }
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Log dosyaları listelenemedi.'));
    } finally {
      setFilesLoading(false);
    }
  }, [selectedFile]);

  useEffect(() => {
    if (activeTab === 'archive') {
      void loadFiles();
    }
  }, [activeTab, loadFiles]);

  // Load selected archive file content
  const loadArchiveContent = useCallback(async () => {
    if (!selectedFile) return;
    setArchiveLoading(true);
    try {
      const res = await superAdminService.readLogFile(selectedFile, {
        limit: 200,
        level: archiveLevel === 'ALL' ? undefined : archiveLevel,
        search: archiveSearch.trim() || undefined,
      });
      if (res.success && res.data) {
        setArchiveLogs(res.data.items);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Arşiv dosyası okunamadı.'));
    } finally {
      setArchiveLoading(false);
    }
  }, [selectedFile, archiveLevel, archiveSearch]);

  useEffect(() => {
    if (activeTab === 'archive' && selectedFile) {
      void loadArchiveContent();
    }
  }, [activeTab, selectedFile, loadArchiveContent]);

  const handleDownload = async (fileName: string) => {
    setDownloadingFile(fileName);
    try {
      const blob = await superAdminService.downloadLogFile(fileName);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`${fileName} indirildi.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Dosya indirilemedi.'));
    } finally {
      setDownloadingFile(null);
    }
  };

  const renderLogRow = (entry: SystemLogEntry, keyPrefix: string) => {
    const rowKey = `${keyPrefix}-${entry.id}`;
    const isExpanded = expandedId === rowKey;
    const hasDetails = Boolean(
      entry.exception || entry.userEmail || entry.tenantId || entry.traceId || entry.sourceContext,
    );

    return (
      <div
        key={rowKey}
        className="border-b border-slate-800/80 transition hover:bg-zinc-800/40"
      >
        <button
          type="button"
          onClick={() => hasDetails && setExpandedId(isExpanded ? null : rowKey)}
          className="flex w-full cursor-pointer items-start gap-2.5 px-3 py-2 text-left font-mono text-xs leading-relaxed"
        >
          <span className="mt-0.5 text-[#71717A]">
            {hasDetails ? (
              isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )
            ) : (
              <span className="inline-block w-3.5" />
            )}
          </span>

          <span className="shrink-0 text-[#71717A]">{formatLogTime(entry.timestamp)}</span>

          <span
            className={`shrink-0 rounded border px-1.5 py-0.2 text-[10px] font-bold ${levelBadgeClass(entry.level)}`}
          >
            {entry.level}
          </span>

          <span className="min-w-0 flex-1 break-words text-zinc-200">{entry.message}</span>

          {entry.elapsedMs != null && (
            <span className="hidden shrink-0 text-[11px] text-zinc-400 sm:inline">
              {entry.elapsedMs} ms
            </span>
          )}
        </button>

        {isExpanded && hasDetails && (
          <div className="space-y-1.5 bg-[#0C0C0E]/80 px-9 pb-3 pt-1 font-mono text-[11px] text-zinc-400">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {entry.userEmail && (
                <span>
                  <strong className="text-zinc-300">Kullanıcı:</strong> {entry.userEmail}
                </span>
              )}
              {entry.tenantId && (
                <span>
                  <strong className="text-zinc-300">TenantId:</strong> {entry.tenantId}
                </span>
              )}
              {entry.traceId && (
                <span>
                  <strong className="text-zinc-300">TraceId:</strong> {entry.traceId}
                </span>
              )}
              {entry.sourceContext && (
                <span>
                  <strong className="text-zinc-300">Kaynak:</strong> {entry.sourceContext}
                </span>
              )}
            </div>
            {entry.exception && (
              <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded-lg border border-red-500/30 bg-red-950/30 p-2.5 text-[11px] text-red-200">
                {entry.exception}
              </pre>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#18181B] dark:text-[#FAF8F5]">
            Sistem Logları
          </h1>
          <p className="mt-1 text-sm text-[#71717A] dark:text-zinc-400">
            Canlı akan sistem olaylarını izleyin ve günlük 100 MB rolling arşiv dosyalarını inceleyin.
          </p>
        </div>

        <div className="flex rounded-xl border border-[#E4E4E7] bg-white p-1 dark:border-white/10 dark:bg-[#141417]">
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'live'
                ? 'bg-[#C87D55] text-white dark:bg-[#C87D55] dark:text-[#18181B]'
                : 'text-[#71717A] dark:text-zinc-300'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            Canlı Kayan Log
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'archive'
                ? 'bg-[#C87D55] text-white dark:bg-[#C87D55] dark:text-[#18181B]'
                : 'text-[#71717A] dark:text-zinc-300'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Günlük Arşiv (100 MB)
          </button>
        </div>
      </div>

      {activeTab === 'live' ? (
        <div className="space-y-4">
          {/* Canlı Log Kontrol Çubuğu */}
          <Card className="rounded-2xl border-[#E4E4E7] bg-[#FFFFFF] dark:border-zinc-800 dark:bg-[#141417]">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={isStreaming ? 'primary' : 'outline'}
                  onClick={() => setIsStreaming((prev) => !prev)}
                  className="gap-1.5 rounded-xl"
                >
                  {isStreaming ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Canlı Akışı Duraklat
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Canlı Akışı Başlat
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={() => setAutoScroll((prev) => !prev)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    autoScroll
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[#E4E4E7] text-[#71717A] dark:border-white/10 dark:text-zinc-300'
                  }`}
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                  Otomatik Kaydır: {autoScroll ? 'Açık' : 'Kapalı'}
                </button>

                <select
                  value={liveLimit}
                  onChange={(e) => setLiveLimit(Number(e.target.value))}
                  aria-label="Gösterilecek log sayısı"
                  className="h-9 rounded-xl border border-[#E4E4E7] bg-white px-2.5 text-xs font-semibold text-zinc-700 dark:border-white/10 dark:bg-[#0C0C0E] dark:text-zinc-200"
                >
                  {LIMIT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      Son {opt} log
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex gap-1">
                  {LEVEL_OPTIONS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLiveLevel(lvl)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        liveLevel === lvl
                          ? 'border-[#C87D55] bg-[#C87D55] text-white dark:border-[#C87D55] dark:bg-[#C87D55] dark:text-[#18181B]'
                          : 'border-[#E4E4E7] text-[#71717A] dark:border-white/10 dark:text-zinc-300'
                      }`}
                    >
                      {lvl === 'ALL' ? 'Tümü' : lvl}
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[200px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={liveSearch}
                    onChange={(e) => setLiveSearch(e.target.value)}
                    placeholder="Endpoint, e-posta, hata ara..."
                    className="h-9 w-full rounded-xl border border-[#E4E4E7] bg-white pl-8 pr-3 text-xs dark:border-white/10 dark:bg-[#0C0C0E]"
                  />
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setLiveLogs([])}
                  className="gap-1 rounded-xl"
                  title="Ekranı Temizle"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Terminal Görünümü */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#18181B]/90 px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    isStreaming ? 'animate-pulse bg-emerald-400' : 'bg-[#FAF9F6]0'
                  }`}
                />
                <span className="font-mono text-xs font-semibold text-zinc-200">
                  {isStreaming ? 'CANLI AKIŞ (2 sn)' : 'DURAKLATILDI'}
                </span>
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                Gösterilen: {liveLogs.length} / {liveLimit} • RAM Tampon: {bufferInfo.total}/
                {bufferInfo.capacity}
              </span>
            </div>

            <div
              ref={terminalRef}
              className="h-[540px] overflow-y-auto scroll-smooth bg-[#070B14]"
            >
              {liveLoading ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-6 rounded bg-zinc-800/70" />
                  ))}
                </div>
              ) : liveLogs.length === 0 ? (
                <div className="flex h-full items-center justify-center font-mono text-xs text-[#71717A]">
                  Kriterlere uygun canlı log kaydı bulunmuyor.
                </div>
              ) : (
                liveLogs.map((entry) => renderLogRow(entry, 'live'))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Sol: Günlük Dosya Listesi */}
          <Card className="rounded-2xl border-[#E4E4E7] bg-[#FFFFFF] dark:border-zinc-800 dark:bg-[#141417] lg:col-span-4">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-base font-semibold text-[#18181B] dark:text-white">
                  Günlük Log Dosyaları
                </h2>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void loadFiles()}
                  className="h-8 gap-1 rounded-lg px-2 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
              <p className="text-[11px] text-[#71717A] dark:text-zinc-400">
                Günlük otomatik bölünür • Maks. 100 MB / dosya • Son 30 dosya saklanır.
              </p>

              {filesLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 rounded-xl" />
                  ))}
                </div>
              ) : files.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#71717A]">
                  Henüz arşiv log dosyası oluşmadı.
                </p>
              ) : (
                <div className="space-y-2">
                  {files.map((f) => {
                    const active = selectedFile === f.fileName;
                    return (
                      <div
                        key={f.fileName}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                          active
                            ? 'border-[#C87D55] bg-[#C87D55]/10 dark:border-[#C87D55]/60'
                            : 'border-[#E4E4E7] bg-[#FAF9F6]/70 hover:border-[#C87D55]/40 dark:border-white/10 dark:bg-[#0C0C0E]/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedFile(f.fileName)}
                          className="min-w-0 flex-1 cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-mono text-xs font-semibold text-[#18181B] dark:text-white">
                              {f.fileName}
                            </span>
                            {f.isToday && <Badge variant="success">Bugün</Badge>}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#71717A] dark:text-zinc-400">
                            {f.sizeMb.toFixed(2)} MB • {formatFileDate(f.lastModified)}
                          </p>
                        </button>

                        <Button
                          size="sm"
                          variant="outline"
                          isLoading={downloadingFile === f.fileName}
                          onClick={() => void handleDownload(f.fileName)}
                          className="h-8 shrink-0 rounded-lg px-2"
                          title="Dosyayı İndir"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sağ: Seçilen Dosya İçeriği */}
          <div className="space-y-3 lg:col-span-8">
            <Card className="rounded-2xl border-[#E4E4E7] bg-[#FFFFFF] dark:border-zinc-800 dark:bg-[#141417]">
              <CardContent className="flex flex-wrap items-center justify-between gap-2.5 p-3.5">
                <div className="flex gap-1">
                  {LEVEL_OPTIONS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setArchiveLevel(lvl)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        archiveLevel === lvl
                          ? 'border-[#C87D55] bg-[#C87D55] text-white dark:border-[#C87D55] dark:bg-[#C87D55] dark:text-[#18181B]'
                          : 'border-[#E4E4E7] text-[#71717A] dark:border-white/10 dark:text-zinc-300'
                      }`}
                    >
                      {lvl === 'ALL' ? 'Tümü' : lvl}
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={archiveSearch}
                    onChange={(e) => setArchiveSearch(e.target.value)}
                    placeholder="Dosya içinde ara..."
                    className="h-9 w-full rounded-xl border border-[#E4E4E7] bg-white pl-8 pr-3 text-xs dark:border-white/10 dark:bg-[#0C0C0E]"
                  />
                </div>
              </CardContent>
            </Card>

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 bg-[#18181B]/90 px-4 py-2.5">
                <span className="font-mono text-xs font-semibold text-zinc-200">
                  {selectedFile || 'Dosya seçilmedi'}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  Son {archiveLogs.length} eşleşen satır
                </span>
              </div>

              <div className="h-[500px] overflow-y-auto bg-[#070B14]">
                {archiveLoading ? (
                  <div className="space-y-2 p-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <Skeleton key={i} className="h-6 rounded bg-zinc-800/70" />
                    ))}
                  </div>
                ) : archiveLogs.length === 0 ? (
                  <div className="flex h-full items-center justify-center font-mono text-xs text-[#71717A]">
                    Seçili dosyada eşleşen kayıt bulunamadı.
                  </div>
                ) : (
                  archiveLogs.map((entry) => renderLogRow(entry, 'archive'))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
