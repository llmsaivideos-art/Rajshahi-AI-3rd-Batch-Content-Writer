import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  FileText,
  Layers,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { AI_TOOLS } from '../data/toolsCatalog';
import { OperationType, db, handleFirestoreError, sanitizeId } from '../lib/firebase';
import type {
  DailyUsageMetric,
  GenerationDocument,
  ToolConfigOverride,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/studio';

interface AdminDashboardViewProps {
  toolConfigs: Record<string, ToolConfigOverride>;
  onToolConfigsUpdated: () => void;
}

type AdminTab = 'analytics' | 'users' | 'tools';

export function AdminDashboardView({
  toolConfigs,
  onToolConfigsUpdated,
}: AdminDashboardViewProps) {
  const { firebaseUser, isAdmin, theme } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [generations, setGenerations] = useState<GenerationDocument[]>([]);
  const [usageDaily, setUsageDaily] = useState<DailyUsageMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [toolSearch, setToolSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [usersSnap, gensSnap, usageSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'generations'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'usageDaily'), limit(100))),
      ]);

      setUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
      setGenerations(gensSnap.docs.map((d) => d.data() as GenerationDocument));
      setUsageDaily(
        usageSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DailyUsageMetric, 'id'>) })),
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-collections');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const metrics = useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((u) => u.status === 'active').length;
    const totalGenerationsCount =
      users.reduce((sum, u) => sum + (u.totalGenerations || 0), 0) || generations.length;
    const savedDocuments = generations.length;
    return { totalUsers, activeUsers, totalGenerationsCount, savedDocuments };
  }, [generations.length, users]);

  const dailyPlatformChart = useMemo(() => {
    const byDate: Record<string, { date: string; generations: number; words: number }> = {};
    for (const row of usageDaily) {
      if (!byDate[row.date]) {
        byDate[row.date] = { date: row.date.slice(5), generations: 0, words: 0 };
      }
      byDate[row.date].generations += row.generationsCount || 0;
      byDate[row.date].words += row.wordsGenerated || 0;
    }
    return Object.entries(byDate)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([, val]) => val);
  }, [usageDaily]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [userSearch, users]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return AI_TOOLS;
    return AI_TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q),
    );
  }, [toolSearch]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <ShieldAlert className="h-10 w-10 text-red-600 dark:text-red-400 mx-auto mb-3" />
        <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This console is restricted to verified platform administrators.
        </p>
      </div>
    );
  }

  const handleUpdateUser = async (
    targetUser: UserProfile,
    updates: { status?: UserStatus; role?: UserRole },
  ) => {
    const uid = sanitizeId(targetUser.uid);
    const path = `users/${uid}`;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status) payload.status = updates.status;
    if (updates.role) payload.role = updates.role;

    try {
      await updateDoc(doc(db, 'users', uid), payload);
      if (updates.role === 'admin') {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          email: targetUser.email,
          createdAt: serverTimestamp(),
        });
      } else if (updates.role === 'user') {
        await deleteDoc(doc(db, 'admins', uid)).catch(() => undefined);
      }
      showToast('User updated', 'success', `${targetUser.displayName} updated.`);
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSaveToolConfig = async (
    toolId: string,
    next: { enabled: boolean; featured: boolean },
  ) => {
    if (!firebaseUser) return;
    const safeId = sanitizeId(toolId, 80);
    const path = `toolConfigs/${safeId}`;
    const exists = Boolean(toolConfigs[toolId]);
    try {
      if (exists) {
        await updateDoc(doc(db, 'toolConfigs', safeId), {
          enabled: next.enabled,
          featured: next.featured,
          updatedBy: sanitizeId(firebaseUser.uid),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'toolConfigs', safeId), {
          toolId: safeId,
          enabled: next.enabled,
          featured: next.featured,
          updatedBy: sanitizeId(firebaseUser.uid),
          updatedAt: serverTimestamp(),
        });
      }
      onToolConfigsUpdated();
      showToast('Tool configuration saved', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Admin Console
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Monitor platform AI generation analytics, manage user accounts, and configure tool availability.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          {(
            [
              { id: 'analytics', label: 'Analytics' },
              { id: 'users', label: 'Users' },
              { id: 'tools', label: 'Tools' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Platform KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Registered Users</span>
            <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {loading ? '—' : metrics.totalUsers.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Active Users</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {loading ? '—' : metrics.activeUsers.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total AI Generations</span>
            <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {loading ? '—' : metrics.totalGenerationsCount.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Saved Documents</span>
            <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">
            {loading ? '—' : metrics.savedDocuments.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Tab Views */}
      {activeTab === 'analytics' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Platform Daily Generation Volume
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6">
            Aggregated AI runs across all registered accounts
          </p>

          {dailyPlatformChart.length === 0 ? (
            <div className="h-64 flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-500">
              No daily platform metrics recorded yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyPlatformChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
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
                  <Bar dataKey="generations" name="Generations" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {activeTab === 'users' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold">User Management</h2>
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter users..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium text-right">Generations</th>
                  <th className="px-4 py-3 font-medium text-right">Words Produced</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{u.displayName}</p>
                      <p className="text-slate-500 dark:text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {(u.totalGenerations || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {(u.totalWordsGenerated || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => void handleUpdateUser(u, { role: e.target.value as UserRole })}
                        className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs capitalize"
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.status}
                        onChange={(e) => void handleUpdateUser(u, { status: e.target.value as UserStatus })}
                        className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs capitalize"
                      >
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'tools' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-display text-base font-semibold">Tool Management ({AI_TOOLS.length})</h2>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={toolSearch}
                onChange={(e) => setToolSearch(e.target.value)}
                placeholder="Search tools..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[560px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium">Tool</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium text-center">Featured</th>
                  <th className="px-4 py-3 font-medium text-right">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {filteredTools.map((tool) => {
                  const cfg = toolConfigs[tool.id];
                  const enabled = cfg?.enabled ?? true;
                  const featured = cfg?.featured ?? Boolean(tool.popular);

                  return (
                    <tr key={tool.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {tool.name}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                        {tool.categoryLabel}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            void handleSaveToolConfig(tool.id, {
                              enabled,
                              featured: !featured,
                            })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                            featured
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {featured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void handleSaveToolConfig(tool.id, {
                              enabled: !enabled,
                              featured,
                            })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                            enabled
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                          }`}
                        >
                          {enabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
