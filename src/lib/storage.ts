import { createDefaultState, DEFAULT_PROFILE, DEFAULT_SETTINGS } from "./default-data";
import type { ShinneAppState } from "./types";

const STORAGE_KEY = "shinne_assistant_state_v1";

export function loadAppState(): ShinneAppState {
  if (typeof window === "undefined") {
    return createDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<ShinneAppState>;
    const defaults = createDefaultState();

    const mergedProfile = {
      ...DEFAULT_PROFILE,
      ...(parsed.profile ?? {}),
      schedule: {
        ...DEFAULT_PROFILE.schedule,
        ...(parsed.profile?.schedule ?? {}),
      },
    };

    const rawGeminiModel = parsed.settings?.geminiModel;
    const migratedGeminiModel =
      !rawGeminiModel ||
      rawGeminiModel === "gemini-2.5-pro" ||
      rawGeminiModel === "gemini-2.5-flash-lite"
        ? DEFAULT_SETTINGS.geminiModel
        : rawGeminiModel;

    const mergedSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
      geminiModel: migratedGeminiModel,
      voice: {
        ...DEFAULT_SETTINGS.voice,
        ...(parsed.settings?.voice ?? {}),
      },
    };

    const sessions =
      Array.isArray(parsed.sessions) && parsed.sessions.length > 0
        ? parsed.sessions
        : defaults.sessions;

    const activeSessionId =
      parsed.activeSessionId && sessions.some((s) => s.id === parsed.activeSessionId)
        ? parsed.activeSessionId
        : sessions[0].id;

    return {
      version: 1,
      profile: mergedProfile,
      memories: Array.isArray(parsed.memories) ? parsed.memories : defaults.memories,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
      notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
      sessions,
      activeSessionId,
      briefing: parsed.briefing ?? defaults.briefing,
      settings: mergedSettings,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: ShinneAppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or private mode — fail gracefully
  }
}

export function exportAppStateJson(state: ShinneAppState): string {
  // Strip raw API keys when exporting by default? Keep optional safe clone without secrets
  const safeClone: ShinneAppState = {
    ...state,
    settings: {
      ...state.settings,
      geminiApiKey: "",
      openaiApiKey: "",
    },
  };
  return JSON.stringify(safeClone, null, 2);
}

export function importAppStateJson(rawJson: string, current: ShinneAppState): ShinneAppState {
  const parsed = JSON.parse(rawJson) as Partial<ShinneAppState>;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("File sao lưu không hợp lệ");
  }
  const defaults = createDefaultState();
  const sessions =
    Array.isArray(parsed.sessions) && parsed.sessions.length > 0
      ? parsed.sessions
      : current.sessions;

  return {
    version: 1,
    profile: {
      ...defaults.profile,
      ...(parsed.profile ?? current.profile),
      schedule: {
        ...defaults.profile.schedule,
        ...(parsed.profile?.schedule ?? current.profile.schedule),
      },
    },
    memories: Array.isArray(parsed.memories) ? parsed.memories : current.memories,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : current.tasks,
    notes: Array.isArray(parsed.notes) ? parsed.notes : current.notes,
    sessions,
    activeSessionId: sessions[0].id,
    briefing: parsed.briefing ?? current.briefing,
    settings: {
      ...current.settings,
      ...(parsed.settings ?? {}),
      // Preserve current API keys if backup has empty keys
      geminiApiKey: parsed.settings?.geminiApiKey || current.settings.geminiApiKey,
      openaiApiKey: parsed.settings?.openaiApiKey || current.settings.openaiApiKey,
      voice: {
        ...current.settings.voice,
        ...(parsed.settings?.voice ?? {}),
      },
    },
  };
}
