
export interface Streak {
  id: string;
  name: string;
  emoji: string;
  count: number;
  lastUpdateDate: string; // ISO format YYYY-MM-DD
  history: string[]; // List of dates completed
  createdAt: string;
}

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface WaterData {
  current: number; // ml
  goal: number; // ml
  lastUpdated: string; // YYYY-MM-DD
}

export interface UserProfile {
  name: string;
  totalStreaks: number;
}

export type ViewType = 'streaks' | 'todos' | 'water' | 'games';

export type ThemeType = 'classic' | 'ocean' | 'midnight' | 'luxury' | 'neon-mix';

export interface ThemeConfig {
  id: ThemeType;
  name: string;
  bg: string;
  cardBg: string;
  accent: string;
  accentText: string;
  border: string;
  button: string;
  buttonText: string;
}
