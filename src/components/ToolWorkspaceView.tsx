import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  Eraser,
  Film,
  Loader2,
  RefreshCw,
  Send,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  LANGUAGE_OPTIONS,
  LENGTH_OPTIONS,
  TONE_OPTIONS,
  type AIToolDefinition,
} from '../data/toolsCatalog';
import {
  OperationType,
  clampText,
  db,
  handleFirestoreError,
  sanitizeId,
} from '../lib/firebase';
import type { SupportedLanguage } from '../types/studio';
import { ToolIcon } from './ToolIcon';

interface ToolWorkspaceViewProps {
  tool: AIToolDefinition;
  onBack: () => void;
  onDocumentSaved: () => void;
}

const VIDEO_PREVIEW_IMAGE = '/src/assets/images/video_studio_preview_1797481297497.jpg';

export function ToolWorkspaceView({
  tool,
  onBack,
  onDocumentSaved,
}: ToolWorkspaceViewProps) {
  const { firebaseUser, profile, recordGenerationUsage } = useAuth();
  const { showToast } = useToast();

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [language, setLanguage] = useState<SupportedLanguage>(
    profile?.defaultLanguage || 'English',
  );
  const [tone, setTone] = useState<string>(profile?.defaultTone || 'Professional');
  const [targetAudience, setTargetAudience] = useState('');
  const [length, setLength] = useState<'Short' | 'Medium' | 'Long'>('Medium');
  const [variants, setVariants] = useState<number>(1);

  // Video-specific controls
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [duration, setDuration] = useState<'5s' | '8s' | '10s'>('8s');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoPreviewFailed, setVideoPreviewFailed] = useState(false);

  const [outputText, setOutputText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const defaults: Record<string, string> = {};
    for (const field of tool.fields) {
      defaults[field.key] = field.defaultValue || '';
    }
    setInputs(defaults);
    setOutputText('');
    setVideoSrc(null);
    setSavedId(null);
    setApiError(null);
  }, [tool]);

  const wordCount = useMemo(() => {
    const trimmed = outputText.trim();
    return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  }, [outputText]);

  const buildPromptSummary = () => {
    const parts = tool.fields
      .map((f) => inputs[f.key]?.trim())
      .filter(Boolean);
    return clampText(parts.join(' · ') || tool.name, 2000);
  };

  const handleGenerateText = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setApiError(null);

    for (const field of tool.fields) {
      if (field.required && !String(inputs[field.key] || '').trim()) {
        const msg = `Please fill in ${field.label}.`;
        setApiError(msg);
        showToast('Missing required input', 'error', msg);
        return;
      }
    }

    setGenerating(true);
    setSavedId(null);

    try {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs,
          language,
          tone,
          targetAudience,
          length,
          variants,
        }),
      });

      const data = (await response.json()) as {
        text?: string;
        wordCount?: number;
        error?: string;
      };

      if (!response.ok || !data.text) {
        const msg = data.error || 'Generation request failed.';
        setApiError(msg);
        showToast('Generation failed', 'error', msg);
        return;
      }

      setOutputText(data.text);
      await recordGenerationUsage(data.wordCount ?? data.text.split(/\s+/).length);
      showToast('Content generated', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during AI generation.';
      setApiError(msg);
      showToast('Request error', 'error', msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateVideo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setApiError(null);

    const promptVal = (inputs.prompt || '').trim();
    if (!promptVal) {
      setApiError('Please enter a scene & motion description.');
      return;
    }

    setGenerating(true);
    setSavedId(null);
    setVideoSrc(null);

    try {
      const response = await fetch('/api/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptVal,
          style: inputs.style || 'Cinematic Realism',
          aspectRatio,
          duration,
          resolution,
        }),
      });

      const data = (await response.json()) as {
        videoBase64?: string | null;
        mimeType?: string;
        uri?: string | null;
        error?: string;
      };

      if (!response.ok) {
        const msg = data.error || 'Video generation failed.';
        setApiError(msg);
        showToast('Video generation error', 'error', msg);
        return;
      }

      if (data.videoBase64) {
        setVideoSrc(`data:${data.mimeType || 'video/mp4'};base64,${data.videoBase64}`);
      } else if (data.uri) {
        setVideoSrc(data.uri);
      }

      const summaryNote = `Generated ${aspectRatio} (${resolution}, ${duration}) video clip.\nPrompt: ${promptVal}\nStyle: ${inputs.style || 'Cinematic Realism'}`;
      setOutputText(summaryNote);
      await recordGenerationUsage(summaryNote.split(/\s+/).length);
      showToast('Video generated', 'success', `${aspectRatio} clip ready.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error during video generation.';
      setApiError(msg);
      showToast('Video error', 'error', msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!outputText) return;
    await navigator.clipboard.writeText(outputText);
    setCopied(true);
    showToast('Copied to clipboard', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (tool.isVideoTool && videoSrc) {
      const link = document.createElement('a');
      link.href = videoSrc;
      link.download = `${tool.id}-${aspectRatio.replace(':', 'x')}.mp4`;
      link.click();
      return;
    }
    if (!outputText) return;
    const blob = new Blob([outputText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tool.id}-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToHistory = async () => {
    if (!firebaseUser || !outputText.trim()) return;
    setSaving(true);
    const genId = sanitizeId(`gen_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    const path = `generations/${genId}`;
    try {
      await setDoc(doc(db, 'generations', genId), {
        id: genId,
        userId: sanitizeId(firebaseUser.uid),
        toolId: sanitizeId(tool.id, 80),
        toolName: clampText(tool.name, 120),
        category: clampText(tool.categoryLabel, 60),
        promptSummary: buildPromptSummary(),
        language,
        tone: clampText(tone, 60),
        content: clampText(outputText, 40000),
        wordCount,
        isFavorite: false,
        modelUsed: tool.isVideoTool ? 'gemini-omni-1.2-flash' : 'gemini-4-hydrogen',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSavedId(genId);
      onDocumentSaved();
      showToast('Saved to History', 'success', 'You can reopen and edit this document anytime.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="mt-0.5 p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            aria-label="Back to tools library"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tool.categoryLabel} · Unlimited generations
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
              <ToolIcon name={tool.iconName} className="h-6 w-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
              {tool.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{tool.description}</p>
          </div>
        </div>
      </div>

      {/* Split Workspace: Inputs (Left) + Editable Output (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <form
          onSubmit={tool.isVideoTool ? handleGenerateVideo : handleGenerateText}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          {tool.fields.map((field) => (
            <div key={field.key}>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {field.label}
                {field.required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
              {field.type === 'textarea' ? (
                <textarea
                  rows={4}
                  value={inputs[field.key] || ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder || ''}
                  required={field.required}
                  maxLength={field.maxLength || 4000}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              ) : field.type === 'select' ? (
                <select
                  value={inputs[field.key] || field.defaultValue || ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={inputs[field.key] || ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder || ''}
                  required={field.required}
                  maxLength={field.maxLength || 300}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              )}
            </div>
          ))}

          {tool.isVideoTool ? (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Aspect Ratio
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['16:9', '9:16'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setAspectRatio(ratio)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        aspectRatio === ratio
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {ratio === '16:9' ? '16:9 Landscape' : '9:16 Portrait'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Duration
                  </label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value as '5s' | '8s' | '10s')}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="5s">5 seconds</option>
                    <option value="8s">8 seconds</option>
                    <option value="10s">10 seconds</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Resolution
                  </label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as '720p' | '1080p')}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="720p">720p HD</option>
                    <option value="1080p">1080p Full HD</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Output Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang === 'Bangla' ? 'Bangla (বাংলা)' : 'English'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Tone of Voice
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {TONE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {tool.supportsAudience && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Audience (Optional)
                  </label>
                  <input
                    type="text"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="e.g., B2B marketing directors, SaaS founders, parents"
                    maxLength={200}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Content Length
                  </label>
                  <select
                    value={length}
                    onChange={(e) => setLength(e.target.value as 'Short' | 'Medium' | 'Long')}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {LENGTH_OPTIONS.map((len) => (
                      <option key={len} value={len}>
                        {len}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Number of Results
                  </label>
                  <select
                    value={variants}
                    onChange={(e) => setVariants(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value={1}>1 Result</option>
                    <option value={2}>2 Variations</option>
                    <option value={3}>3 Variations</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:from-indigo-700 hover:to-blue-700 disabled:opacity-60 transition-all"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {tool.isVideoTool ? 'Rendering Video...' : 'Generating...'}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {tool.isVideoTool ? 'Generate Video' : 'Generate Content'}
              </>
            )}
          </button>
        </form>

        {/* Output / Editor Area */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {tool.isVideoTool ? 'Video Output' : 'Editable Output'}
              </span>
              {outputText && !tool.isVideoTool && (
                <span>
                  {wordCount} words · {outputText.length} chars
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!outputText}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>

              <button
                type="button"
                onClick={() => (tool.isVideoTool ? handleGenerateVideo() : handleGenerateText())}
                disabled={generating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </button>

              <button
                type="button"
                onClick={() => {
                  setOutputText('');
                  setVideoSrc(null);
                  setSavedId(null);
                  setApiError(null);
                }}
                disabled={!outputText && !videoSrc}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!outputText && !videoSrc}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>

              <button
                type="button"
                onClick={handleSaveToHistory}
                disabled={!outputText || saving || Boolean(savedId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40 transition-colors"
              >
                <BookmarkCheck className="h-3.5 w-3.5" />
                {savedId ? 'Saved' : saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>

          {apiError && (
            <div className="m-5 mb-0 flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium">Could not complete request</p>
                <p>{apiError}</p>
              </div>
            </div>
          )}

          <div className="p-5">
            {generating ? (
              <div className="space-y-3 py-6">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-32 w-full rounded-lg bg-slate-100 dark:bg-slate-800/60 animate-pulse mt-4" />
              </div>
            ) : tool.isVideoTool ? (
              <div className="space-y-4">
                {videoSrc ? (
                  <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex justify-center">
                    <video
                      src={videoSrc}
                      controls
                      playsInline
                      className={
                        aspectRatio === '9:16'
                          ? 'max-h-[480px] w-auto aspect-[9/16]'
                          : 'w-full aspect-video'
                      }
                    />
                  </div>
                ) : (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-video bg-slate-900">
                    {!videoPreviewFailed ? (
                      <img
                        src={VIDEO_PREVIEW_IMAGE}
                        alt="Video Studio canvas preview"
                        referrerPolicy="no-referrer"
                        onError={() => setVideoPreviewFailed(true)}
                        className="h-full w-full object-cover opacity-80"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex flex-col justify-end p-6 text-white">
                      <div className="flex items-center gap-2 text-xs text-indigo-300">
                        <Film className="h-4 w-4" />
                        <span>{aspectRatio} · {resolution} · {duration}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium">
                        Enter a scene description on the left and click Generate Video to render with Gemini Omni Flash.
                      </p>
                    </div>
                  </div>
                )}

                {outputText && (
                  <textarea
                    rows={4}
                    value={outputText}
                    onChange={(e) => setOutputText(e.target.value)}
                    aria-label="Video generation notes"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                )}
              </div>
            ) : (
              <textarea
                rows={18}
                value={outputText}
                onChange={(e) => {
                  setOutputText(e.target.value);
                  setSavedId(null);
                }}
                placeholder="Your AI-generated content will appear here. Once generated, you can edit the text directly, copy it, download as Markdown, or save it to your History."
                aria-label="Editable AI output"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y min-h-[420px]"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
