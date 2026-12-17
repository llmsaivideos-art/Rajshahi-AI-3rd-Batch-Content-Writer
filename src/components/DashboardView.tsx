import { useMemo } from 'react';
import {
  ArrowRight,
  Clock,
  FileText,
  FolderClock,
  Layers,
  TrendingUp,
  Type,
  Video,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { AI_TOOLS, getToolById, type AIToolDefinition } from '../data/toolsCatalog';
import type {
  AppView,
  DailyUsageMetric,
  GenerationDocument,
  ToolConfigOverride,
} from '../types/studio';
import { ToolIcon } from './ToolIcon';

interface DashboardViewProps {
  documents: GenerationDocument[];
  usageMetrics: DailyUsageMetric[];
  toolConfigs: Record<string, ToolConfigOverride>;
  loadingData: boolean;
  onSelectTool: (tool: AIToolDefinition) => void;
  onNavigate: (view: AppView) => void;
  onOpenDocument: (doc: GenerationDocument) => void;
}

export function DashboardView({
  documents,
  usageMetrics,
  toolConfigs,
  loadingData,
  onSelectTool,
  onNavigate,
  onOpenDocument,
}: DashboardViewProps) {
  const { profile, theme } = useAuth();

  const availableTools = useMemo(() => {
    return AI_TOOLS.filter((tool) => toolConfigs[tool.id]?.enabled ?? true);
  }, [toolConfigs]);

  const recentlyUsedTools = useMemo(() => {
    const seen = new Set<string>();
    const list: AIToolDefinition[] = [];
    for (const docItem of documents) {
      if (seen.has(docItem.toolId)) continue;
      const tool = getToolById(docItem.toolId);
      if (tool && (toolConfigs[tool.id]?.enabled ?? true)) {
        seen.add(tool.id);
        list.push(tool);
      }
      if (list.length >= 6) break;
    }
    if (list.length > 0) return list;
    return availableTools
      .filter((tool) => toolConfigs[tool.id]?.featured ?? tool.popular)
      .slice(0, 6);
  }, [availableTools, documents, toolConfigs]);

  const chartData = useMemo(() => {
    if (usageMetrics.length === 0) return [];
    return [...usageMetrics]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((item) => ({
        date: item.date.slice(5),
        generations: item.generationsCount,
        words: item.wordsGenerated,
      }));
  }, [usageMetrics]);

  const totalGenerated = profile?.totalGenerations ?? documents.length;
  const totalWords = profile?.totalWordsGenerated ?? 0;

  const formatDate = (docItem: GenerationDocument) => {
    if (!docItem.createdAt?.toDate) return 'Just now';
    return docItem.createdAt.toDate().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome back, {profile?.displayName?.split(' ')[0] || 'Creator'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Unlimited access to all writing, SEO, social media, marketing, business, productivity, and video tools.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const videoTool = AI_TOOLS.find((t) => t.isVideoTool);
              if (videoTool) onSelectTool(videoTool);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Video className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            Video Studio
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            Explore All Tools
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Generated Content</span>
            <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {totalGenerated.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Completed AI runs in studio
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Documents</span>
            <FolderClock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {documents.length.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Saved in searchable history
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Available AI Tools</span>
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {availableTools.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Unlimited access across 7 categories
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Words Generated</span>
            <Type className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {totalWords.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Across {usageMetrics.length} active days
          </p>
        </div>
      </div>

      {/* Activity Chart + Recent Activities Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Generation Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily AI content runs across your workspace
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Last 14 days
            </span>
          </div>

          {loadingData ? (
            <div className="h-64 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          ) : chartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-6">
              <TrendingUp className="h-8 w-8 text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No generation activity yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                Run any AI writing, SEO, or marketing tool to track daily creative output.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('tools')}
                className="mt-4 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                Open Tools Library
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="acsIndigoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: theme === 'dark' ? '#94a3b8' : '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
                      borderColor: theme === 'dark' ? '#1e293b' : '#e2e8f0',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="generations"
                    name="Generations"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#acsIndigoGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent Activities
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Latest saved documents across your workspace
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              View all
            </button>
          </div>

          {loadingData ? (
            <div className="space-y-3 flex-1">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse"
                />
              ))}
            </div>
          ) : documents.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-6">
              <Clock className="h-7 w-7 text-slate-400 mb-2.5" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No recent activity yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Generated content saved to history will appear here for quick editing.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.slice(0, 5).map((docItem) => (
                <button
                  key={docItem.id}
                  type="button"
                  onClick={() => onOpenDocument(docItem)}
                  className="w-full py-3 text-left flex items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {docItem.toolName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {docItem.promptSummary}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                      {docItem.language} · {docItem.wordCount} words · {formatDate(docItem)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Used Tools / Quick Launch */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              {documents.length > 0 ? 'Recently Used Tools' : 'Popular Tools'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {documents.length > 0
                ? 'Jump right back into the tools you used most recently'
                : 'Frequently used workflows ready with unlimited access'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tools')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
          >
            Browse all {availableTools.length} tools
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {recentlyUsedTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool)}
              className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <ToolIcon name={tool.iconName} className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {tool.name}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {tool.description}
                </p>
              </div>
              <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                {tool.categoryLabel} · Unlimited access
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
