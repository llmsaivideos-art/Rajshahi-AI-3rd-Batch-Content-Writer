import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Save,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useToast } from '../contexts/ToastContext';
import { TOOL_CATEGORIES } from '../data/toolsCatalog';
import { OperationType, clampText, db, handleFirestoreError } from '../lib/firebase';
import type { GenerationDocument } from '../types/studio';

interface HistoryViewProps {
  documents: GenerationDocument[];
  loading: boolean;
  initialSelectedDocId?: string | null;
  onRefresh: () => void;
  onOpenTools: () => void;
}

export function HistoryView({
  documents,
  loading,
  initialSelectedDocId,
  onRefresh,
  onOpenTools,
}: HistoryViewProps) {
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedDocId || null);
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((item) => {
      if (favoritesOnly && !item.isFavorite) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.toolName.toLowerCase().includes(q) ||
        item.promptSummary.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, documents, favoritesOnly, searchQuery]);

  const activeDoc = useMemo(() => {
    if (selectedId) {
      const match = filteredDocs.find((d) => d.id === selectedId) || documents.find((d) => d.id === selectedId);
      if (match) return match;
    }
    return filteredDocs[0] || null;
  }, [documents, filteredDocs, selectedId]);

  useEffect(() => {
    if (initialSelectedDocId) {
      setSelectedId(initialSelectedDocId);
    }
  }, [initialSelectedDocId]);

  useEffect(() => {
    if (activeDoc) {
      setEditContent(activeDoc.content);
    } else {
      setEditContent('');
    }
  }, [activeDoc?.id, activeDoc?.content]);

  const handleSaveEdit = async () => {
    if (!activeDoc) return;
    setSaving(true);
    const trimmed = clampText(editContent, 40000);
    const wordCount = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const path = `generations/${activeDoc.id}`;
    try {
      await updateDoc(doc(db, 'generations', activeDoc.id), {
        content: trimmed,
        wordCount,
        isFavorite: activeDoc.isFavorite,
        updatedAt: serverTimestamp(),
      });
      onRefresh();
      showToast('Document updated', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFavorite = async (item: GenerationDocument) => {
    const path = `generations/${item.id}`;
    try {
      await updateDoc(doc(db, 'generations', item.id), {
        content: clampText(item.content, 40000),
        wordCount: item.wordCount,
        isFavorite: !item.isFavorite,
        updatedAt: serverTimestamp(),
      });
      onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDelete = async (id: string) => {
    const path = `generations/${id}`;
    try {
      await deleteDoc(doc(db, 'generations', id));
      setConfirmDeleteId(null);
      if (selectedId === id) {
        setSelectedId(null);
      }
      onRefresh();
      showToast('Document deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Copied to clipboard', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = (item: GenerationDocument, text: string) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${item.toolId}-${item.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const formatTimestamp = (item: GenerationDocument) => {
    if (!item.createdAt?.toDate) return 'Just now';
    return item.createdAt.toDate().toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            History & Saved Documents
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Search, reopen, edit, copy, or export any content saved from your AI tools.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved documents..."
              aria-label="Search saved documents"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Categories</option>
            {TOOL_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.label}>
                {cat.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              favoritesOnly
                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
            Starred
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
          <div className="lg:col-span-7 h-96 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <FileText className="h-9 w-9 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No saved documents match your filters
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Generate content in any AI tool and click Save to build your searchable library.
          </p>
          <button
            type="button"
            onClick={onOpenTools}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 transition-colors"
          >
            Go to AI Tools Library
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Document List */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 max-h-[680px] overflow-y-auto">
            {filteredDocs.map((item) => {
              const isSelected = activeDoc?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.toolName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {item.promptSummary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleToggleFavorite(item);
                      }}
                      aria-label={item.isFavorite ? 'Remove star' : 'Star document'}
                      className="p-1 text-slate-400 hover:text-amber-500 transition-colors shrink-0"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          item.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {item.category} · {item.language} · {item.wordCount} words · {formatTimestamp(item)}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Document Editor */}
          {activeDoc && (
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {activeDoc.category} · {activeDoc.tone} · {activeDoc.language}
                  </p>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeDoc.toolName}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(activeDoc.id, editContent)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    {copiedId === activeDoc.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload(activeDoc, editContent)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSaveEdit()}
                    disabled={saving || editContent === activeDoc.content}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  {confirmDeleteId === activeDoc.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDelete(activeDoc.id)}
                        className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 transition-colors"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeDoc.id)}
                      aria-label="Delete document"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 rounded-lg px-3 py-2 border border-slate-100 dark:border-slate-800">
                  Prompt: {activeDoc.promptSummary}
                </p>
                <textarea
                  rows={18}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  aria-label="Edit saved document content"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y min-h-[420px]"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
