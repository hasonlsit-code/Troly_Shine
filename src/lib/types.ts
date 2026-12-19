export type ProviderId = "gemini" | "openai";

export type ActiveTab = "chat" | "briefing" | "workspace" | "profile" | "settings";

export interface ModelOption {
  id: string;
  label: string;
  provider: ProviderId;
  badge: string;
  description: string;
  supportsSearch: boolean;
}

export interface VoiceSettings {
  ttsEngine: "browser" | "openai" | "gemini";
  openaiVoice: "nova" | "shimmer" | "alloy" | "echo" | "fable" | "onyx";
  geminiVoice: "Kore" | "Aoede" | "Puck" | "Zephyr";
  browserVoiceURI: string;
  speechRate: number;
  autoSpeakInChat: boolean;
  continuousVoice: boolean;
  sttMode: "browser" | "ai";
}

export interface AISettings {
  provider: ProviderId;
  geminiModel: string;
  openaiModel: string;
  geminiApiKey: string;
  openaiApiKey: string;
  enableWebSearch: boolean;
  autoExtractMemory: boolean;
  voice: VoiceSettings;
  theme: "dark" | "light";
}

export interface UserSchedule {
  commuteTime: string;
  weekdayStart: string;
  weekdayEnd: string;
  saturdayStart: string;
  saturdayEnd: string;
  sleepNote: string;
}

export interface UserProfile {
  assistantName: string;
  fullName: string;
  nickname: string;
  callUserAs: string;
  assistantSelfAs: string;
  birthDate: string;
  hometown: string;
  currentCity: string;
  roleSummary: string;
  aboutMeText: string;
  schedule: UserSchedule;
  supportAreas: string[];
  hobbies: string[];
  briefingTopics: string[];
  toneStyle: string;
  updatedAt: string;
}

export type MemoryCategory =
  | "profile"
  | "work"
  | "study"
  | "preference"
  | "habit"
  | "goal"
  | "finance"
  | "health";

export interface MemoryItem {
  id: string;
  content: string;
  category: MemoryCategory;
  source: "seed" | "auto" | "manual";
  pinned: boolean;
  createdAt: string;
}

export type TaskCategory =
  | "ui-ux"
  | "edit-video"
  | "hoc-tap"
  | "tai-chinh"
  | "suc-khoe"
  | "y-tuong"
  | "ca-nhan";

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  priority: "high" | "medium" | "low";
  category: TaskCategory;
  dueLabel?: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  tag: string;
  pinned: boolean;
  updatedAt: string;
}

export interface SourceLink {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  sources?: SourceLink[];
  viaVoice?: boolean;
  actionsApplied?: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export type BriefingCategory = "models" | "deals" | "video-ai" | "skills-dev";

export interface BriefingItem {
  id: string;
  category: BriefingCategory;
  title: string;
  summary: string;
  whyItMatters: string;
  tag: string;
  url?: string;
  sourceName?: string;
}

export interface BriefingSnapshot {
  generatedAt: string;
  greeting: string;
  providerUsed: string;
  isLive: boolean;
  items: BriefingItem[];
}

export interface ShinneAppState {
  version: number;
  profile: UserProfile;
  memories: MemoryItem[];
  tasks: TaskItem[];
  notes: NoteItem[];
  sessions: ChatSession[];
  activeSessionId: string;
  briefing: BriefingSnapshot | null;
  settings: AISettings;
}
