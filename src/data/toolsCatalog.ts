export type ToolCategoryId =
  | 'writing'
  | 'seo'
  | 'social'
  | 'marketing'
  | 'business'
  | 'productivity'
  | 'video';

export interface ToolField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: string[];
  defaultValue?: string;
  maxLength?: number;
}

export interface AIToolDefinition {
  id: string;
  name: string;
  category: ToolCategoryId;
  categoryLabel: string;
  description: string;
  iconName: string;
  popular?: boolean;
  supportsAudience?: boolean;
  isVideoTool?: boolean;
  fields: ToolField[];
  systemDirective: string;
}

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  description: string;
}

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  { id: 'writing', label: 'AI Writing', description: 'Long-form blogs, articles, rewrites, and editorial polish.' },
  { id: 'seo', label: 'SEO Tools', description: 'Rank-ready titles, meta tags, keywords, briefs, and schema.' },
  { id: 'social', label: 'Social Media', description: 'Platform-native posts, hooks, scripts, and content calendars.' },
  { id: 'marketing', label: 'Digital Marketing', description: 'High-converting ad copy, funnels, AIDA/PAS, and campaigns.' },
  { id: 'business', label: 'Business', description: 'Proposals, plans, resumes, executive emails, and hiring docs.' },
  { id: 'productivity', label: 'AI Productivity', description: 'Translation, research briefs, meeting notes, and prompt craft.' },
  { id: 'video', label: 'AI Video Studio', description: 'Text-to-video generation powered by Omni Flash.' },
];

export const TONE_OPTIONS = [
  'Professional',
  'Conversational',
  'Persuasive',
  'Authoritative',
  'Friendly',
  'Witty & Creative',
  'Empathetic',
  'Minimalist & Direct',
];

export const LENGTH_OPTIONS = ['Short', 'Medium', 'Long'] as const;

export const LANGUAGE_OPTIONS = ['English', 'Bangla'] as const;

export const AI_TOOLS: AIToolDefinition[] = [
  // A. AI Writing Tools (12)
  {
    id: 'blog-post-generator',
    name: 'AI Blog Post Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Create structured, publication-ready blog posts with clear headings and actionable takeaways.',
    iconName: 'FileText',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Blog Topic or Working Title', type: 'text', placeholder: 'e.g., How B2B SaaS teams reduce churn in 90 days', required: true, maxLength: 300 },
      { key: 'keywords', label: 'Focus Keywords', type: 'text', placeholder: 'e.g., SaaS retention, customer onboarding, churn reduction', maxLength: 300 },
      { key: 'keyPoints', label: 'Key Points to Cover', type: 'textarea', placeholder: 'List main arguments, examples, or sections to include...', maxLength: 1200 },
    ],
    systemDirective: 'You are a senior editorial writer. Produce a well-structured blog post with an engaging hook, clear H2/H3 Markdown subheadings, practical insights, and a concise conclusion.',
  },
  {
    id: 'article-writer',
    name: 'Article Writer',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Draft authoritative long-form articles tailored for publications, newsletters, and thought leadership.',
    iconName: 'Newspaper',
    supportsAudience: true,
    fields: [
      { key: 'headline', label: 'Article Subject / Angle', type: 'text', placeholder: 'e.g., The future of remote creative collaboration in 2026', required: true, maxLength: 300 },
      { key: 'context', label: 'Supporting Facts or Perspective', type: 'textarea', placeholder: 'Share research points, thesis, or editorial stance...', maxLength: 1500 },
    ],
    systemDirective: 'You are an editorial journalist. Write a cohesive, well-paced feature article with strong transitions, evidence-backed framing, and authoritative prose.',
  },
  {
    id: 'paragraph-generator',
    name: 'Paragraph Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Generate focused, cohesive paragraphs around any topic or thesis statement.',
    iconName: 'AlignLeft',
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Topic or Main Idea', type: 'textarea', placeholder: 'Describe the concept or argument for the paragraph...', required: true, maxLength: 800 },
      { key: 'keywords', label: 'Keywords to Include', type: 'text', placeholder: 'Optional phrases to weave naturally', maxLength: 250 },
    ],
    systemDirective: 'Write crisp, high-clarity paragraphs with strong topic sentences, logical flow, and zero filler.',
  },
  {
    id: 'blog-intro-generator',
    name: 'Blog Introduction Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Hook readers in the first three sentences and transition smoothly into your article.',
    iconName: 'Sparkles',
    supportsAudience: true,
    fields: [
      { key: 'title', label: 'Blog Title', type: 'text', placeholder: 'e.g., 7 Technical SEO Fixes That Move Rankings Fast', required: true, maxLength: 300 },
      { key: 'summary', label: 'What the Post Covers', type: 'textarea', placeholder: 'Briefly describe the core takeaway of the post...', maxLength: 800 },
    ],
    systemDirective: 'Craft compelling blog introductions using a sharp hook (surprising insight, relatable pain point, or bold question) followed by a clear promise of value.',
  },
  {
    id: 'blog-conclusion-generator',
    name: 'Blog Conclusion Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Wrap up articles with memorable takeaways and a natural next step for readers.',
    iconName: 'CheckCircle2',
    supportsAudience: true,
    fields: [
      { key: 'title', label: 'Article Title or Theme', type: 'text', placeholder: 'e.g., Building a Resilient Content Calendar', required: true, maxLength: 300 },
      { key: 'keyTakeaways', label: 'Key Takeaways & Desired CTA', type: 'textarea', placeholder: 'Summarize the main points and what the reader should do next...', maxLength: 800 },
    ],
    systemDirective: 'Write a memorable closing section that synthesizes the core message without repeating verbatim, ending with an actionable call to action.',
  },
  {
    id: 'product-description-generator',
    name: 'Product Description Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Transform product specs into persuasive, benefit-led e-commerce copy.',
    iconName: 'ShoppingBag',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'productName', label: 'Product Name', type: 'text', placeholder: 'e.g., AeroDesk Standing Frame Pro', required: true, maxLength: 200 },
      { key: 'features', label: 'Features & Specifications', type: 'textarea', placeholder: 'Dual motors, whisper-quiet lift, bamboo top, 10-year warranty...', required: true, maxLength: 1000 },
    ],
    systemDirective: 'You are an e-commerce conversion copywriter. Turn technical features into tangible customer benefits with scannable bullet points and a persuasive overview.',
  },
  {
    id: 'content-rewriter',
    name: 'Content Rewriter',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Refresh and rephrase existing drafts for sharper clarity, originality, and tone.',
    iconName: 'RefreshCw',
    supportsAudience: true,
    fields: [
      { key: 'sourceText', label: 'Original Text to Rewrite', type: 'textarea', placeholder: 'Paste the paragraph or draft you want rewritten...', required: true, maxLength: 3000 },
      { key: 'goal', label: 'Rewrite Focus', type: 'text', placeholder: 'e.g., Make more concise, modernize phrasing, improve flow', maxLength: 250 },
    ],
    systemDirective: 'Rewrite the provided text preserving core facts and meaning while improving cadence, vocabulary, and readability.',
  },
  {
    id: 'text-summarizer',
    name: 'Text Summarizer',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Distill long passages into executive bullet points and concise takeaways.',
    iconName: 'ListCollapse',
    fields: [
      { key: 'sourceText', label: 'Text to Summarize', type: 'textarea', placeholder: 'Paste the article, notes, or passage...', required: true, maxLength: 5000 },
      { key: 'format', label: 'Preferred Format', type: 'select', options: ['Executive Summary + Bullets', 'One-Paragraph TL;DR', 'Actionable Takeaways'], defaultValue: 'Executive Summary + Bullets' },
    ],
    systemDirective: 'Distill the source text accurately without inventing facts. Surface the main thesis, supporting points, and conclusions cleanly.',
  },
  {
    id: 'grammar-checker',
    name: 'Grammar Checker',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Fix grammar, punctuation, syntax, and awkward phrasing with an explanation of edits.',
    iconName: 'SpellCheck',
    fields: [
      { key: 'sourceText', label: 'Draft Text to Proofread', type: 'textarea', placeholder: 'Paste text to inspect for grammar, punctuation, and clarity...', required: true, maxLength: 4000 },
    ],
    systemDirective: 'Provide (1) a fully corrected version of the text and (2) a brief bulleted list of the key grammatical or stylistic improvements made.',
  },
  {
    id: 'sentence-expander',
    name: 'Sentence Expander',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Expand brief notes or single sentences into rich, descriptive, well-developed prose.',
    iconName: 'Maximize2',
    supportsAudience: true,
    fields: [
      { key: 'sentence', label: 'Short Sentence or Bullet', type: 'textarea', placeholder: 'e.g., Automation saves marketing teams hours every week.', required: true, maxLength: 800 },
      { key: 'direction', label: 'Expansion Angle', type: 'text', placeholder: 'e.g., Add concrete examples and ROI framing', maxLength: 250 },
    ],
    systemDirective: 'Expand the core idea into nuanced, engaging prose with supporting detail and concrete illustration.',
  },
  {
    id: 'headline-generator',
    name: 'Headline Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Generate punchy, click-worthy headlines for blogs, newsletters, and landing pages.',
    iconName: 'Heading',
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Topic or Offer', type: 'text', placeholder: 'e.g., AI workflow automation guide for agency owners', required: true, maxLength: 300 },
      { key: 'angle', label: 'Preferred Angles', type: 'text', placeholder: 'e.g., How-to, data-driven, contrarian, curiosity', maxLength: 250 },
    ],
    systemDirective: 'Produce diverse, high-performing headline options across different psychological hooks (specificity, curiosity, outcome, urgency).',
  },
  {
    id: 'faq-generator',
    name: 'FAQ Generator',
    category: 'writing',
    categoryLabel: 'AI Writing',
    description: 'Anticipate customer objections and build clear Q&A sections for product or help pages.',
    iconName: 'HelpCircle',
    supportsAudience: true,
    fields: [
      { key: 'subject', label: 'Product, Service, or Topic', type: 'text', placeholder: 'e.g., Annual enterprise SaaS subscription & onboarding', required: true, maxLength: 300 },
      { key: 'details', label: 'Key Policies or Facts', type: 'textarea', placeholder: 'Include pricing rules, timelines, guarantees, or common questions...', maxLength: 1200 },
    ],
    systemDirective: 'Generate clear, customer-friendly Frequently Asked Questions with direct, trustworthy answers formatted in Markdown.',
  },

  // B. SEO Tools (10)
  {
    id: 'seo-title-generator',
    name: 'SEO Title Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Craft search-optimized title tags under 60 characters that maximize organic CTR.',
    iconName: 'Search',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'keyword', label: 'Primary Target Keyword', type: 'text', placeholder: 'e.g., project management software for agencies', required: true, maxLength: 200 },
      { key: 'pageTopic', label: 'Page Content Summary', type: 'textarea', placeholder: 'Describe what the page delivers...', maxLength: 800 },
    ],
    systemDirective: 'Generate SEO title tags strictly between 45–60 characters each, front-loading the primary keyword naturally while maximizing click appeal. Include character counts.',
  },
  {
    id: 'meta-description-generator',
    name: 'Meta Description Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Write crisp 140–155 character meta descriptions engineered to boost search click-through.',
    iconName: 'Tags',
    fields: [
      { key: 'pageTitle', label: 'Page Title', type: 'text', placeholder: 'e.g., Complete Guide to Technical SEO Audits', required: true, maxLength: 250 },
      { key: 'keyword', label: 'Target Keyword', type: 'text', placeholder: 'e.g., technical SEO audit checklist', required: true, maxLength: 200 },
      { key: 'summary', label: 'Page Value Proposition', type: 'textarea', placeholder: 'What will the searcher get on this page?', maxLength: 600 },
    ],
    systemDirective: 'Write compelling meta descriptions between 135 and 155 characters with active verbs, keyword inclusion, and exact character count labels.',
  },
  {
    id: 'keyword-generator',
    name: 'Keyword Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Discover high-intent primary, semantic, and topical cluster keywords around a seed topic.',
    iconName: 'KeyRound',
    supportsAudience: true,
    fields: [
      { key: 'seedTopic', label: 'Seed Topic or Niche', type: 'text', placeholder: 'e.g., B2B email deliverability', required: true, maxLength: 250 },
      { key: 'industry', label: 'Industry / Market', type: 'text', placeholder: 'e.g., SaaS, E-commerce, Healthcare', maxLength: 200 },
    ],
    systemDirective: 'Generate organized keyword clusters grouped by Informational, Commercial, and Transactional intent, including semantic LSI terms.',
  },
  {
    id: 'long-tail-keyword-generator',
    name: 'Long-Tail Keyword Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Uncover low-competition, high-conversion 4+ word long-tail queries and question phrases.',
    iconName: 'GitBranch',
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Core Product or Topic', type: 'text', placeholder: 'e.g., ergonomic office chair', required: true, maxLength: 250 },
      { key: 'modifierFocus', label: 'Buyer Context or Modifiers', type: 'text', placeholder: 'e.g., back pain, home office, under $500, comparison', maxLength: 250 },
    ],
    systemDirective: 'Generate high-specificity long-tail keywords and People-Also-Ask style queries organized by buyer journey stage.',
  },
  {
    id: 'search-intent-analyzer',
    name: 'Search Intent Analyzer',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Classify target keywords by search intent and prescribe the winning content format.',
    iconName: 'Compass',
    fields: [
      { key: 'keywords', label: 'Keywords to Analyze (one per line or comma-separated)', type: 'textarea', placeholder: 'e.g., best crm for startups\nhow to set up crm pipeline\nhubspot pricing', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Analyze each keyword for primary and secondary search intent (Informational, Navigational, Commercial Investigation, Transactional), expected SERP features, and recommended page format.',
  },
  {
    id: 'seo-content-brief-generator',
    name: 'SEO Content Brief Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Produce comprehensive writer-ready SEO briefs with H2/H3 structure, entities, and FAQs.',
    iconName: 'ClipboardList',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'keyword', label: 'Primary Keyword', type: 'text', placeholder: 'e.g., programmatic SEO strategy', required: true, maxLength: 250 },
      { key: 'secondaryKeywords', label: 'Secondary Keywords', type: 'text', placeholder: 'e.g., dynamic landing pages, SEO templates', maxLength: 400 },
      { key: 'notes', label: 'Brand Angle or Product Tie-in', type: 'textarea', placeholder: 'Any specific angle, CTA, or internal links to emphasize...', maxLength: 800 },
    ],
    systemDirective: 'Generate a complete SEO Content Brief including Recommended Title, Meta Description, Search Intent, Target Word Count, Detailed H2/H3 Outline, Key Entities/Topics to Cover, and FAQ Questions.',
  },
  {
    id: 'blog-outline-generator',
    name: 'Blog Outline Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Map out logical H1, H2, and H3 outlines before drafting so every post covers the topic deeply.',
    iconName: 'ListTree',
    supportsAudience: true,
    fields: [
      { key: 'title', label: 'Blog Topic or Working Title', type: 'text', placeholder: 'e.g., Complete Guide to Core Web Vitals Optimization', required: true, maxLength: 300 },
      { key: 'angle', label: 'Focus or Goal', type: 'text', placeholder: 'e.g., Step-by-step tutorial for developers', maxLength: 250 },
    ],
    systemDirective: 'Create a detailed, logical Markdown outline with H1, H2, H3 headings and bullet notes explaining what each section should cover.',
  },
  {
    id: 'seo-url-generator',
    name: 'SEO-Friendly URL Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Convert messy page titles into clean, concise, hyphenated URL slugs.',
    iconName: 'Link2',
    fields: [
      { key: 'titles', label: 'Page Title(s) or Topic', type: 'textarea', placeholder: 'e.g., The Ultimate 2026 Guide to Choosing a Cloud Database for Startups', required: true, maxLength: 800 },
      { key: 'prefix', label: 'Optional Folder Prefix', type: 'text', placeholder: 'e.g., /blog/ or /guides/', maxLength: 100 },
    ],
    systemDirective: 'Generate clean, lowercase, stop-word-trimmed SEO URL slugs along with brief rationale for each option.',
  },
  {
    id: 'competitor-content-analysis',
    name: 'Competitor Content Analysis',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Audit competitor copy or topic positioning to find content gaps and differentiation angles.',
    iconName: 'Radar',
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Target Keyword or Market', type: 'text', placeholder: 'e.g., AI copywriting tools for agencies', required: true, maxLength: 250 },
      { key: 'competitorExcerpt', label: 'Competitor Page Outline or Copy', type: 'textarea', placeholder: 'Paste competitor headings, copy, or describe their positioning...', required: true, maxLength: 3000 },
    ],
    systemDirective: 'Evaluate the competitor content for strengths, blind spots, missing subtopics, depth gaps, and concrete ways to create a superior 10x resource.',
  },
  {
    id: 'schema-markup-generator',
    name: 'Schema Markup Generator',
    category: 'seo',
    categoryLabel: 'SEO Tools',
    description: 'Generate valid JSON-LD structured data for Articles, FAQs, Products, or Organizations.',
    iconName: 'Code2',
    fields: [
      { key: 'schemaType', label: 'Schema Type', type: 'select', options: ['Article', 'FAQPage', 'Product', 'Organization', 'HowTo', 'LocalBusiness'], defaultValue: 'Article' },
      { key: 'details', label: 'Page Details (Title, URL, Author, Price, Q&A, etc.)', type: 'textarea', placeholder: 'Provide headline, URL, description, author/brand name, and relevant fields...', required: true, maxLength: 1500 },
    ],
    systemDirective: 'Generate clean, valid Schema.org JSON-LD markup wrapped in a ```json code block, plus brief placement instructions.',
  },

  // C. Social Media Tools (10)
  {
    id: 'facebook-post-generator',
    name: 'Facebook Post Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Write engaging Facebook posts designed to spark comments, shares, and link clicks.',
    iconName: 'Share2',
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Post Topic or Announcement', type: 'textarea', placeholder: 'What are you sharing with your community or page followers?', required: true, maxLength: 1000 },
      { key: 'cta', label: 'Desired Call to Action', type: 'text', placeholder: 'e.g., Comment below, Visit link, Register today', maxLength: 200 },
    ],
    systemDirective: 'Write conversational, community-oriented Facebook posts with a strong opening line, scannable spacing, and a conversation-starting CTA.',
  },
  {
    id: 'instagram-caption-generator',
    name: 'Instagram Caption Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Create thumb-stopping Instagram captions paired with relevant niche hashtags.',
    iconName: 'Instagram',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'visualDescription', label: 'Photo / Reel Subject', type: 'textarea', placeholder: 'Describe the visual post, carousel, or behind-the-scenes moment...', required: true, maxLength: 1000 },
      { key: 'cta', label: 'Engagement Goal', type: 'text', placeholder: 'e.g., Save for later, Tag a teammate, Link in bio', maxLength: 200 },
    ],
    systemDirective: 'Write punchy Instagram captions with an attention-grabbing first line (before the fold), authentic storytelling, a clear engagement prompt, and 8–12 curated hashtags.',
  },
  {
    id: 'linkedin-post-generator',
    name: 'LinkedIn Post Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Turn insights and milestones into high-reach LinkedIn thought-leadership posts.',
    iconName: 'Briefcase',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'insight', label: 'Core Lesson, Story, or Insight', type: 'textarea', placeholder: 'Share a project outcome, lesson learned, or industry perspective...', required: true, maxLength: 1500 },
      { key: 'roleContext', label: 'Author Perspective', type: 'text', placeholder: 'e.g., SaaS Founder, Product Lead, Growth Marketer', maxLength: 200 },
    ],
    systemDirective: 'Write authentic LinkedIn posts with a crisp two-line hook, airy single-sentence rhythm, substantive takeaway, and a thoughtful discussion question.',
  },
  {
    id: 'twitter-post-generator',
    name: 'Twitter/X Post Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Draft sharp single posts or multi-tweet threads built for retweets and bookmarks.',
    iconName: 'MessageSquare',
    supportsAudience: true,
    fields: [
      { key: 'topic', label: 'Topic or Idea', type: 'textarea', placeholder: 'What point, breakdown, or opinion do you want to share?', required: true, maxLength: 1000 },
      { key: 'format', label: 'Format', type: 'select', options: ['Single Post (<280 chars)', '5-Part Thread'], defaultValue: 'Single Post (<280 chars)' },
    ],
    systemDirective: 'Write concise, high-signal posts for X/Twitter respecting the 280-character limit per tweet. No corporate fluff.',
  },
  {
    id: 'tiktok-script-generator',
    name: 'TikTok Video Script Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Script fast-paced short-form vertical videos with 3-second hooks and visual cues.',
    iconName: 'Clapperboard',
    supportsAudience: true,
    fields: [
      { key: 'concept', label: 'Video Concept or Topic', type: 'textarea', placeholder: 'e.g., 3 AI workflows that cut client reporting in half', required: true, maxLength: 1000 },
      { key: 'duration', label: 'Target Clip Length', type: 'select', options: ['15 seconds', '30 seconds', '60 seconds'], defaultValue: '30 seconds' },
    ],
    systemDirective: 'Write a short-form TikTok/Reels script broken down into [0-3s Hook], [Visual/B-Roll Cues], [Spoken Script], [On-Screen Text], and [Closing CTA].',
  },
  {
    id: 'youtube-title-generator',
    name: 'YouTube Title Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Create curiosity-driven, searchable YouTube video titles that lift browse & search CTR.',
    iconName: 'PlaySquare',
    supportsAudience: true,
    fields: [
      { key: 'videoTopic', label: 'Video Topic & Core Hook', type: 'text', placeholder: 'e.g., How I built a profitable newsletter from scratch', required: true, maxLength: 300 },
      { key: 'keyword', label: 'Main Search Keyword', type: 'text', placeholder: 'e.g., start a newsletter', maxLength: 200 },
    ],
    systemDirective: 'Generate clickable, honest YouTube titles under 65 characters paired with thumbnail text pairing ideas.',
  },
  {
    id: 'youtube-description-generator',
    name: 'YouTube Description Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Build structured YouTube descriptions with keyword-rich intros, timestamps, and links.',
    iconName: 'FileVideo',
    fields: [
      { key: 'videoTitle', label: 'Video Title', type: 'text', placeholder: 'e.g., Complete Notion Workspace Setup for Teams', required: true, maxLength: 250 },
      { key: 'summary', label: 'Topics & Chapters Covered', type: 'textarea', placeholder: 'List key segments, resources, and keywords...', required: true, maxLength: 1200 },
    ],
    systemDirective: 'Write a complete YouTube description with a compelling 2-line above-the-fold summary, chapter timestamp placeholders, resource block, and relevant tags.',
  },
  {
    id: 'youtube-tags-generator',
    name: 'YouTube Tags Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Generate targeted broad, mid-tail, and exact-match YouTube video tags.',
    iconName: 'Hash',
    fields: [
      { key: 'videoTitle', label: 'Video Title or Subject', type: 'text', placeholder: 'e.g., React Performance Optimization Tips', required: true, maxLength: 250 },
      { key: 'niche', label: 'Channel Niche', type: 'text', placeholder: 'e.g., Web Development / Tech Tutorials', maxLength: 200 },
    ],
    systemDirective: 'Output a comma-separated list of 20–25 high-relevance YouTube tags plus a categorized breakdown (Exact Match, Topic Broad, Related Queries).',
  },
  {
    id: 'hashtag-generator',
    name: 'Social Media Hashtag Generator',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Generate balanced mixes of high-volume, niche, and branded hashtags by platform.',
    iconName: 'AtSign',
    fields: [
      { key: 'topic', label: 'Post Topic', type: 'text', placeholder: 'e.g., Sustainable packaging launch for skincare brand', required: true, maxLength: 300 },
      { key: 'platform', label: 'Platform', type: 'select', options: ['Instagram', 'LinkedIn', 'TikTok', 'YouTube', 'X / Twitter'], defaultValue: 'Instagram' },
    ],
    systemDirective: 'Provide tiered hashtag sets (High-Reach, Niche-Specific, Community/Branded) tailored to the selected platform best practices.',
  },
  {
    id: 'social-calendar-generator',
    name: 'Social Media Content Calendar',
    category: 'social',
    categoryLabel: 'Social Media',
    description: 'Plan a multi-day or weekly cross-channel social posting schedule with post hooks.',
    iconName: 'CalendarDays',
    supportsAudience: true,
    fields: [
      { key: 'brand', label: 'Brand / Product & Goal', type: 'text', placeholder: 'e.g., CloudMetrics — Drive signups for Q2 analytics launch', required: true, maxLength: 300 },
      { key: 'channels', label: 'Channels & Cadence', type: 'text', placeholder: 'e.g., LinkedIn, Instagram, X — 7-day launch week', required: true, maxLength: 300 },
    ],
    systemDirective: 'Build a structured Markdown table content calendar specifying Day, Channel, Content Pillar, Format, Hook/Copy Angle, and CTA.',
  },

  // D. Digital Marketing Tools (10)
  {
    id: 'facebook-ad-copy',
    name: 'Facebook Ad Copy Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Write high-converting Meta primary text, headlines, and link descriptions.',
    iconName: 'Megaphone',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'product', label: 'Product / Offer', type: 'text', placeholder: 'e.g., 14-day free trial of FlowTrack CRM', required: true, maxLength: 250 },
      { key: 'benefits', label: 'Pain Points Solved & Proof', type: 'textarea', placeholder: 'Key benefits, social proof, guarantee, or promo code...', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Create complete Meta/Facebook Ad variations containing Primary Text, Headline (<40 chars), Link Description, and Recommended Visual Cue.',
  },
  {
    id: 'google-ads-copy',
    name: 'Google Ads Copy Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Generate Responsive Search Ad headlines (<=30 chars) and descriptions (<=90 chars).',
    iconName: 'MousePointerClick',
    supportsAudience: true,
    fields: [
      { key: 'keyword', label: 'Ad Group Keyword', type: 'text', placeholder: 'e.g., automated payroll software', required: true, maxLength: 200 },
      { key: 'offer', label: 'Offer & Differentiators', type: 'textarea', placeholder: 'Setup in 5 minutes, automated tax filings, 24/7 support...', required: true, maxLength: 800 },
    ],
    systemDirective: 'Generate Google Responsive Search Ad assets strictly honoring character limits: 10 Headlines (<=30 characters each) and 4 Descriptions (<=90 characters each), showing character counts.',
  },
  {
    id: 'marketing-campaign-ideas',
    name: 'Marketing Campaign Ideas',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Brainstorm creative multi-channel campaign concepts with mechanics and KPIs.',
    iconName: 'Lightbulb',
    supportsAudience: true,
    fields: [
      { key: 'product', label: 'Product or Brand', type: 'text', placeholder: 'e.g., Eco-friendly smart thermostat', required: true, maxLength: 250 },
      { key: 'objective', label: 'Campaign Objective & Budget Tier', type: 'textarea', placeholder: 'e.g., Increase qualified demos by 30% in Q3', required: true, maxLength: 800 },
    ],
    systemDirective: 'Propose distinct, actionable marketing campaign concepts detailing Big Idea, Channel Mix, Activation Hook, Assets Needed, and Success Metrics.',
  },
  {
    id: 'email-marketing-copy',
    name: 'Email Marketing Copy',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Craft persuasive promotional, onboarding, or lifecycle emails with subject line tests.',
    iconName: 'Mail',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'purpose', label: 'Email Goal', type: 'text', placeholder: 'e.g., Product launch announcement & early-bird offer', required: true, maxLength: 250 },
      { key: 'details', label: 'Key Offer Details', type: 'textarea', placeholder: 'What is the offer, deadline, and single desired action?', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Write a high-converting marketing email including 3 Subject Line options, Preview Text, Scannable Body Copy, and Clear CTA Button label.',
  },
  {
    id: 'sales-copy-generator',
    name: 'Sales Copy Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Write persuasive long- or medium-form sales copy addressing objections and ROI.',
    iconName: 'TrendingUp',
    supportsAudience: true,
    fields: [
      { key: 'offer', label: 'Product / Service Offer', type: 'text', placeholder: 'e.g., Annual SEO Retainer Package', required: true, maxLength: 250 },
      { key: 'valueProps', label: 'Transformation, Proof & Guarantee', type: 'textarea', placeholder: 'Before/after outcomes, case study metrics, risk reversal...', required: true, maxLength: 1200 },
    ],
    systemDirective: 'Write persuasive sales copy structured around buyer desire, objection handling, social proof, value stack, and decisive CTA.',
  },
  {
    id: 'landing-page-copy',
    name: 'Landing Page Copy Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Generate full wireframe-ready landing page copy: Hero, Value Props, Social Proof, FAQ, CTA.',
    iconName: 'LayoutTemplate',
    popular: true,
    supportsAudience: true,
    fields: [
      { key: 'productName', label: 'Product / Brand Name', type: 'text', placeholder: 'e.g., PulseBoard Analytics', required: true, maxLength: 200 },
      { key: 'description', label: 'What It Does & Key Outcomes', type: 'textarea', placeholder: 'Explain core features, target problem solved, and CTA goal...', required: true, maxLength: 1200 },
    ],
    systemDirective: 'Produce structured landing page copy organized by section: [Hero Headline & Subheadline], [Primary CTA], [3 Core Benefit Blocks], [How It Works], [Objection Busting FAQ], and [Closing Banner].',
  },
  {
    id: 'cta-generator',
    name: 'Call-to-Action Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Create action-oriented button labels and micro-copy that remove friction.',
    iconName: 'ArrowRightCircle',
    supportsAudience: true,
    fields: [
      { key: 'action', label: 'What Happens When Clicked?', type: 'text', placeholder: 'e.g., Start 14-day free trial with no credit card', required: true, maxLength: 300 },
      { key: 'context', label: 'Placement Context', type: 'select', options: ['Hero Button', 'Pricing Card', 'Newsletter Form', 'Exit Intent Modal', 'Email Link'], defaultValue: 'Hero Button' },
    ],
    systemDirective: 'Generate crisp CTA button labels (2–5 words) paired with reassuring micro-copy underneath to maximize click confidence.',
  },
  {
    id: 'aida-copywriting',
    name: 'AIDA Copywriting Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Structure persuasive messaging using the classic Attention, Interest, Desire, Action framework.',
    iconName: 'Layers',
    supportsAudience: true,
    fields: [
      { key: 'product', label: 'Product or Service', type: 'text', placeholder: 'e.g., CloudMetrics Analytics Platform', required: true, maxLength: 250 },
      { key: 'details', label: 'Key Benefits & Offer', type: 'textarea', placeholder: 'Describe core value and what action the prospect should take...', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Write conversion copy clearly labeled by Attention, Interest, Desire, and Action stages.',
  },
  {
    id: 'pas-copywriting',
    name: 'PAS Copywriting Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Apply Problem, Agitate, Solution copywriting to turn customer friction into conversions.',
    iconName: 'Target',
    supportsAudience: true,
    fields: [
      { key: 'product', label: 'Product or Solution', type: 'text', placeholder: 'e.g., Automated Invoice Reconciliation Tool', required: true, maxLength: 250 },
      { key: 'painPoint', label: 'Primary Customer Pain Point', type: 'textarea', placeholder: 'What frustrates your buyer today and how do you solve it?', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Write sharp copy explicitly structured into Problem, Agitate, and Solution sections.',
  },
  {
    id: 'marketing-strategy',
    name: 'Marketing Strategy Generator',
    category: 'marketing',
    categoryLabel: 'Digital Marketing',
    description: 'Draft a comprehensive go-to-market strategy covering ICP, channels, messaging, and KPIs.',
    iconName: 'Compass',
    supportsAudience: true,
    fields: [
      { key: 'business', label: 'Business / Product Overview', type: 'textarea', placeholder: 'Describe your product, price point, and current traction...', required: true, maxLength: 1200 },
      { key: 'goal', label: '90-Day Growth Objective', type: 'text', placeholder: 'e.g., Acquire first 100 paying B2B customers', required: true, maxLength: 300 },
    ],
    systemDirective: 'Create a practical go-to-market strategy covering Ideal Customer Profile, Positioning & Messaging Pillars, Top 3 Acquisition Channels, 30/60/90-Day Roadmap, and Core KPIs.',
  },

  // E. Business Tools (8)
  {
    id: 'business-name-generator',
    name: 'Business Name Generator',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Brainstorm memorable, brandable company and product names with positioning rationale.',
    iconName: 'Building2',
    supportsAudience: true,
    fields: [
      { key: 'industry', label: 'Industry & What You Build', type: 'textarea', placeholder: 'e.g., Clean-tech logistics platform optimizing urban EV fleets', required: true, maxLength: 600 },
      { key: 'keywords', label: 'Root Words or Vibe', type: 'text', placeholder: 'e.g., swift, grid, nordic, minimal, modern', maxLength: 250 },
    ],
    systemDirective: 'Generate original, pronounceable business names grouped by style (Descriptive, Metaphorical, Invented/Modern, Compound), with a one-line positioning note for each.',
  },
  {
    id: 'business-description-generator',
    name: 'Business Description Generator',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Write polished About Us, pitch deck blurbs, and directory company descriptions.',
    iconName: 'FileCheck2',
    supportsAudience: true,
    fields: [
      { key: 'companyName', label: 'Company Name', type: 'text', placeholder: 'e.g., Northstar Supply Co.', required: true, maxLength: 200 },
      { key: 'mission', label: 'Services, Mission & Differentiators', type: 'textarea', placeholder: 'Who do you serve, what do you deliver, and why trust you?', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Write a crisp company description suitable for LinkedIn, About pages, and investor overviews, balancing clarity with credibility.',
  },
  {
    id: 'professional-email-writer',
    name: 'Professional Email Writer',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Draft clear, polite, executive-ready emails for clients, partners, and leadership.',
    iconName: 'Send',
    fields: [
      { key: 'recipient', label: 'Recipient & Context', type: 'text', placeholder: 'e.g., Enterprise client awaiting Q3 project timeline update', required: true, maxLength: 250 },
      { key: 'keyPoints', label: 'Key Message & Action Requested', type: 'textarea', placeholder: 'Outline the facts, dates, and next steps...', required: true, maxLength: 1000 },
    ],
    systemDirective: 'Write a polished professional email with a clear Subject line, respectful opening, concise body, and unambiguous next steps.',
  },
  {
    id: 'proposal-generator',
    name: 'Proposal Generator',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Generate structured client project proposals with scope, deliverables, timeline, and pricing structure.',
    iconName: 'BriefcaseBusiness',
    supportsAudience: true,
    fields: [
      { key: 'clientProject', label: 'Client & Project Title', type: 'text', placeholder: 'e.g., Website Redesign & SEO Migration for Acme Health', required: true, maxLength: 250 },
      { key: 'scope', label: 'Scope, Deliverables & Timeline', type: 'textarea', placeholder: 'Describe goals, deliverables, duration, and budget frame...', required: true, maxLength: 1500 },
    ],
    systemDirective: 'Produce a formal client proposal with Executive Summary, Problem Statement, Proposed Solution & Deliverables, Timeline Phases, Investment Summary, and Next Steps.',
  },
  {
    id: 'business-plan-generator',
    name: 'Business Plan Generator',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Outline investor-ready business plans covering market opportunity, revenue model, and operations.',
    iconName: 'Landmark',
    supportsAudience: true,
    fields: [
      { key: 'ventureName', label: 'Venture Name & Concept', type: 'text', placeholder: 'e.g., VerveCare — Subscription preventative diagnostics for clinics', required: true, maxLength: 250 },
      { key: 'details', label: 'Market, Revenue Model & Traction', type: 'textarea', placeholder: 'Target customers, pricing, competitive edge, and milestones...', required: true, maxLength: 1500 },
    ],
    systemDirective: 'Draft a structured business plan including Executive Summary, Market Opportunity, Product/Service Offering, Business & Revenue Model, Go-to-Market Plan, Operations, and Financial Milestones.',
  },
  {
    id: 'resume-builder',
    name: 'Resume Builder',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Transform raw career history into impact-driven, ATS-friendly resume sections and bullets.',
    iconName: 'UserCheck',
    fields: [
      { key: 'targetRole', label: 'Target Role & Seniority', type: 'text', placeholder: 'e.g., Senior Product Designer — FinTech', required: true, maxLength: 200 },
      { key: 'experience', label: 'Experience, Skills & Achievements', type: 'textarea', placeholder: 'List past roles, metrics, tools, and projects...', required: true, maxLength: 2000 },
    ],
    systemDirective: 'Create an ATS-optimized resume draft featuring a strong Professional Summary, Core Skills, and action-verb Experience bullet points highlighting measurable impact.',
  },
  {
    id: 'cover-letter-generator',
    name: 'Cover Letter Generator',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Write tailored, persuasive cover letters connecting your achievements to the job requirements.',
    iconName: 'MailOpen',
    fields: [
      { key: 'roleCompany', label: 'Role & Company Name', type: 'text', placeholder: 'e.g., Growth Marketing Manager at Stripe', required: true, maxLength: 250 },
      { key: 'highlights', label: 'Your Key Qualifications & Job Fit', type: 'textarea', placeholder: 'Share 2–3 relevant achievements and why this company...', required: true, maxLength: 1500 },
    ],
    systemDirective: 'Write a concise, genuine cover letter avoiding clichés, directly linking the candidate’s achievements to the company’s goals.',
  },
  {
    id: 'job-description-generator',
    name: 'Job Description Generator',
    category: 'business',
    categoryLabel: 'Business',
    description: 'Create clear, inclusive job postings with role mission, responsibilities, and qualifications.',
    iconName: 'Users',
    fields: [
      { key: 'jobTitle', label: 'Job Title & Department', type: 'text', placeholder: 'e.g., Full-Stack TypeScript Engineer — Platform Team', required: true, maxLength: 200 },
      { key: 'requirements', label: 'Key Responsibilities, Stack & Perks', type: 'textarea', placeholder: 'Remote/hybrid policy, core skills, years experience, culture...', required: true, maxLength: 1200 },
    ],
    systemDirective: 'Draft an inviting, structured job description with Role Overview, Key Responsibilities, Must-Have Qualifications, Nice-to-Haves, and Benefits.',
  },

  // F. AI Productivity Tools (6)
  {
    id: 'ai-translator',
    name: 'AI Translator',
    category: 'productivity',
    categoryLabel: 'AI Productivity',
    description: 'Translate content fluently between English, Bangla, and major global languages with nuance.',
    iconName: 'Languages',
    popular: true,
    fields: [
      { key: 'sourceText', label: 'Text to Translate', type: 'textarea', placeholder: 'Paste content in English, Bangla, or another language...', required: true, maxLength: 4000 },
      { key: 'targetLanguage', label: 'Translate Into', type: 'select', options: ['Bangla', 'English', 'Spanish', 'French', 'German', 'Arabic', 'Japanese'], defaultValue: 'Bangla' },
    ],
    systemDirective: 'Translate the provided text naturally and idiomatically into the requested target language, preserving formatting, tone, and technical accuracy.',
  },
  {
    id: 'ai-research-assistant',
    name: 'AI Research Assistant',
    category: 'productivity',
    categoryLabel: 'AI Productivity',
    description: 'Synthesize structured briefings, pros/cons matrices, and key questions on any subject.',
    iconName: 'BookOpenCheck',
    supportsAudience: true,
    fields: [
      { key: 'question', label: 'Research Topic or Question', type: 'textarea', placeholder: 'e.g., Compare usage-based vs seat-based SaaS pricing models in 2026', required: true, maxLength: 1200 },
      { key: 'depth', label: 'Briefing Focus', type: 'select', options: ['Executive Brief', 'Comparative Matrix', 'Deep Technical Breakdown'], defaultValue: 'Executive Brief' },
    ],
    systemDirective: 'Act as a senior research analyst. Deliver an objective, structured briefing with key findings, trade-offs, frameworks, and open questions to investigate.',
  },
  {
    id: 'meeting-summary-generator',
    name: 'Meeting Summary Generator',
    category: 'productivity',
    categoryLabel: 'AI Productivity',
    description: 'Turn messy meeting transcripts or notes into clean decisions, owners, and action items.',
    iconName: 'NotebookPen',
    fields: [
      { key: 'notes', label: 'Meeting Notes or Transcript', type: 'textarea', placeholder: 'Paste raw discussion notes, attendee comments, or transcript...', required: true, maxLength: 5000 },
    ],
    systemDirective: 'Transform raw meeting notes into a structured summary: [Meeting Purpose], [Key Decisions Made], [Action Items with Owners & Deadlines], and [Open Risks/Questions].',
  },
  {
    id: 'document-summarizer',
    name: 'Document Summarizer',
    category: 'productivity',
    categoryLabel: 'AI Productivity',
    description: 'Extract executive highlights, metrics, and critical clauses from long documents.',
    iconName: 'FileSpreadsheet',
    fields: [
      { key: 'documentText', label: 'Document Content', type: 'textarea', placeholder: 'Paste report, policy, or memo text here...', required: true, maxLength: 6000 },
    ],
    systemDirective: 'Provide an accurate, structured summary with Headline Summary, Key Figures/Facts, Critical Takeaways, and Recommended Follow-up.',
  },
  {
    id: 'email-reply-generator',
    name: 'Email Reply Generator',
    category: 'productivity',
    categoryLabel: 'AI Productivity',
    description: 'Draft thoughtful replies to incoming messages based on your desired outcome.',
    iconName: 'Reply',
    fields: [
      { key: 'receivedEmail', label: 'Email You Received', type: 'textarea', placeholder: 'Paste the incoming email you need to respond to...', required: true, maxLength: 2500 },
      { key: 'intent', label: 'Your Reply Goal', type: 'text', placeholder: 'e.g., Politely decline timeline, propose Thursday call instead', required: true, maxLength: 400 },
    ],
    systemDirective: 'Draft a clear, natural email reply addressing every question in the received message while achieving the user’s stated goal.',
  },
  {
    id: 'prompt-generator',
    name: 'Prompt Generator',
    category: 'productivity',
    categoryLabel: 'AI Productivity',
    description: 'Engineer reusable, high-precision system and task prompts for any AI workflow.',
    iconName: 'Terminal',
    fields: [
      { key: 'goal', label: 'What Should the Prompt Accomplish?', type: 'textarea', placeholder: 'e.g., Act as a senior UX researcher analyzing user interview transcripts', required: true, maxLength: 1000 },
      { key: 'constraints', label: 'Output Format & Guardrails', type: 'text', placeholder: 'e.g., Markdown table, cite quotes verbatim, no speculation', maxLength: 400 },
    ],
    systemDirective: 'Design a well-engineered prompt template with Role, Context, Task Instructions, Constraints, and Output Format sections.',
  },

  // G. AI Video Studio (1 - Required Gemini Omni 1.2 Flash Text-to-Video)
  {
    id: 'video-from-text-generator',
    name: 'Generate Video from Text',
    category: 'video',
    categoryLabel: 'AI Video Studio',
    description: 'Generate cinematic 16:9 landscape or 9:16 portrait video clips directly from text descriptions.',
    iconName: 'Video',
    popular: true,
    isVideoTool: true,
    fields: [
      { key: 'prompt', label: 'Scene & Motion Description', type: 'textarea', placeholder: 'e.g., A sunlit architectural studio where coffee steam drifts gently beside a minimalist desk...', required: true, maxLength: 1200 },
      { key: 'style', label: 'Visual Direction', type: 'select', options: ['Cinematic Realism', 'Clean Product Commercial', 'Editorial Documentary', '3D Architectural Render', 'Minimalist Studio'], defaultValue: 'Cinematic Realism' },
    ],
    systemDirective: 'Generate high-fidelity video matching the user prompt and selected aspect ratio.',
  },
];

export function getToolById(toolId: string): AIToolDefinition | undefined {
  return AI_TOOLS.find((t) => t.id === toolId);
}
