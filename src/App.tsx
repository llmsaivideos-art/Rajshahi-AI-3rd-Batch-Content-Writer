import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { SidebarLayout } from './components/SidebarLayout';
import { ToolWorkspaceView } from './components/ToolWorkspaceView';
import { ToolsLibraryView } from './components/ToolsLibraryView';
import { useAuth } from './contexts/AuthContext';
import { AI_TOOLS, type AIToolDefinition, type ToolCategoryId } from './data/toolsCatalog';
import { OperationType, db, handleFirestoreError, sanitizeId } from './lib/firebase';
import type {
  AppView,
  DailyUsageMetric,
  GenerationDocument,
  ToolConfigOverride,
} from './types/studio';

export default function App() {
  const { authReady, firebaseUser, profile, loadingProfile } = useAuth();

  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [selectedTool, setSelectedTool] = useState<AIToolDefinition>(AI_TOOLS[0]);
  const [libraryInitialCategory, setLibraryInitialCategory] = useState<ToolCategoryId | 'all'>('all');
  const [selectedHistoryDocId, setSelectedHistoryDocId] = useState<string | null>(null);

  const [documents, setDocuments] = useState<GenerationDocument[]>([]);
  const [usageMetrics, setUsageMetrics] = useState<DailyUsageMetric[]>([]);
  const [toolConfigs, setToolConfigs] = useState<Record<string, ToolConfigOverride>>({});
  const [loadingData, setLoadingData] = useState(false);

  const fetchUserWorkspaceData = useCallback(async () => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    const uid = sanitizeId(firebaseUser.uid);
    setLoadingData(true);

    try {
      const gensQuery = query(
        collection(db, 'generations'),
        where('userId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50),
      );
      const usageQuery = query(
        collection(db, 'usageDaily'),
        where('userId', '==', uid),
        limit(30),
      );
      const toolConfigQuery = query(collection(db, 'toolConfigs'), limit(100));

      const [gensSnap, usageSnap, cfgSnap] = await Promise.all([
        getDocs(gensQuery),
        getDocs(usageQuery),
        getDocs(toolConfigQuery),
      ]);

      setDocuments(gensSnap.docs.map((d) => d.data() as GenerationDocument));
      setUsageMetrics(
        usageSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DailyUsageMetric, 'id'>),
        })),
      );

      const cfgMap: Record<string, ToolConfigOverride> = {};
      for (const d of cfgSnap.docs) {
        const data = d.data() as ToolConfigOverride;
        cfgMap[data.toolId] = data;
      }
      setToolConfigs(cfgMap);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'workspace-data');
    } finally {
      setLoadingData(false);
    }
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (authReady && firebaseUser && firebaseUser.emailVerified && profile) {
      void fetchUserWorkspaceData();
    }
  }, [authReady, fetchUserWorkspaceData, firebaseUser, profile]);

  if (!authReady || (firebaseUser && firebaseUser.emailVerified && loadingProfile && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Loading AI Content Studio...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !firebaseUser.emailVerified) {
    return <AuthGate />;
  }

  if (profile?.status === 'suspended') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
            Account Suspended
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your workspace access has been temporarily suspended by an administrator. Please contact your organization admin.
          </p>
        </div>
      </div>
    );
  }

  const handleSelectTool = (tool: AIToolDefinition) => {
    setSelectedTool(tool);
    setCurrentView('tool-workspace');
  };

  const handleOpenVideoStudio = () => {
    const videoTool = AI_TOOLS.find((t) => t.isVideoTool) || AI_TOOLS[0];
    setSelectedTool(videoTool);
    setCurrentView('tool-workspace');
  };

  const getBreadcrumb = (): string => {
    switch (currentView) {
      case 'dashboard':
        return 'Dashboard';
      case 'tools':
        return 'AI Tools Library';
      case 'tool-workspace':
        return selectedTool.name;
      case 'history':
        return 'History & Documents';
      case 'profile':
        return 'Profile & Preferences';
      case 'admin':
        return 'Admin Console';
      default:
        return 'Dashboard';
    }
  };

  return (
    <SidebarLayout
      currentView={currentView}
      breadcrumbLabel={getBreadcrumb()}
      onNavigate={(view) => {
        if (view === 'tools') setLibraryInitialCategory('all');
        setCurrentView(view);
      }}
      onOpenVideoStudio={handleOpenVideoStudio}
      onQuickCreate={() => {
        setLibraryInitialCategory('all');
        setCurrentView('tools');
      }}
    >
      {currentView === 'dashboard' && (
        <DashboardView
          documents={documents}
          usageMetrics={usageMetrics}
          toolConfigs={toolConfigs}
          loadingData={loadingData}
          onSelectTool={handleSelectTool}
          onNavigate={(view) => setCurrentView(view)}
          onOpenDocument={(doc) => {
            setSelectedHistoryDocId(doc.id);
            setCurrentView('history');
          }}
        />
      )}

      {currentView === 'tools' && (
        <ToolsLibraryView
          toolConfigs={toolConfigs}
          initialCategory={libraryInitialCategory}
          onSelectTool={handleSelectTool}
        />
      )}

      {currentView === 'tool-workspace' && (
        <ToolWorkspaceView
          tool={selectedTool}
          onBack={() => setCurrentView('tools')}
          onDocumentSaved={() => void fetchUserWorkspaceData()}
        />
      )}

      {currentView === 'history' && (
        <HistoryView
          documents={documents}
          loading={loadingData}
          initialSelectedDocId={selectedHistoryDocId}
          onRefresh={() => void fetchUserWorkspaceData()}
          onOpenTools={() => setCurrentView('tools')}
        />
      )}

      {currentView === 'profile' && <ProfileView />}

      {currentView === 'admin' && (
        <AdminDashboardView
          toolConfigs={toolConfigs}
          onToolConfigsUpdated={() => void fetchUserWorkspaceData()}
        />
      )}
    </SidebarLayout>
  );
}
