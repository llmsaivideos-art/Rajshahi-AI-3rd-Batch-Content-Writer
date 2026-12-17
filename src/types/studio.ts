import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type ThemeMode = 'light' | 'dark';
export type SupportedLanguage = 'English' | 'Bangla';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  totalGenerations: number;
  totalWordsGenerated: number;
  status: UserStatus;
  defaultLanguage: SupportedLanguage;
  defaultTone: string;
  theme: ThemeMode;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GenerationDocument {
  id: string;
  userId: string;
  toolId: string;
  toolName: string;
  category: string;
  promptSummary: string;
  language: SupportedLanguage;
  tone: string;
  content: string;
  wordCount: number;
  isFavorite: boolean;
  modelUsed: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyUsageMetric {
  id: string;
  userId: string;
  date: string;
  generationsCount: number;
  wordsGenerated: number;
  updatedAt?: Timestamp;
}

export interface ToolConfigOverride {
  toolId: string;
  enabled: boolean;
  featured: boolean;
  updatedBy: string;
  updatedAt?: Timestamp;
}

export type AppView =
  | 'dashboard'
  | 'tools'
  | 'tool-workspace'
  | 'history'
  | 'profile'
  | 'admin';
