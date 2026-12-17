import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import {
  AI_TOOLS,
  TOOL_CATEGORIES,
  type AIToolDefinition,
  type ToolCategoryId,
} from '../data/toolsCatalog';
import type { ToolConfigOverride } from '../types/studio';
import { ToolIcon } from './ToolIcon';

interface ToolsLibraryViewProps {
  toolConfigs: Record<string, ToolConfigOverride>;
  initialCategory?: ToolCategoryId | 'all';
  onSelectTool: (tool: AIToolDefinition) => void;
}

export function ToolsLibraryView({
  toolConfigs,
  initialCategory = 'all',
  onSelectTool,
}: ToolsLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ToolCategoryId | 'all'>(initialCategory);

  const filteredTools = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return AI_TOOLS.filter((tool) => {
      const enabled = toolConfigs[tool.id]?.enabled ?? true;
      if (!enabled) return false;
      if (activeCategory !== 'all' && tool.category !== activeCategory) return false;
      if (!query) return true;
      return (
        tool.name.toLowerCase().includes(query) ||
        tool.description.toLowerCase().includes(query) ||
        tool.categoryLabel.toLowerCase().includes(query)
      );
    });
  }, [activeCategory, searchQuery, toolConfigs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Tools Library
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Unlimited access to {AI_TOOLS.length} specialized writing, SEO, social, marketing, business, productivity, and video tools.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools (e.g., Blog, SEO, Video, Bangla)..."
            aria-label="Search AI tools"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Category segmented filter bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeCategory === 'all'
              ? 'bg-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          All Tools ({AI_TOOLS.filter((t) => toolConfigs[t.id]?.enabled ?? true).length})
        </button>
        {TOOL_CATEGORIES.map((cat) => {
          const count = AI_TOOLS.filter(
            (t) => t.category === cat.id && (toolConfigs[t.id]?.enabled ?? true),
          ).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {cat.label} ({count})
            </button>
          );
        })}
      </div>

      {filteredTools.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No matching tools found
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try clearing your search query or switching to All Tools.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('all');
            }}
            className="mt-4 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTools.map((tool) => (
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
                <h2 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {tool.name}
                </h2>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {tool.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{tool.categoryLabel}</span>
                <span>Unlimited access</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
