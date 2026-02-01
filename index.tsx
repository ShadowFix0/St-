
import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- Types ---
interface Streak {
  id: string;
  name: string;
  emoji: string;
  count: number;
  lastUpdateDate: string;
  history: string[];
  createdAt: string;
}

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

interface WaterData {
  current: number;
  goal: number;
  lastUpdated: string;
}

type ThemeType = 'classic' | 'ocean' | 'midnight' | 'luxury' | 'neon-mix';

interface ThemeConfig {
  id: ThemeType;
  name: string;
  bg: string;
  cardBg: string;
  accentText: string;
  border: string;
  button: string;
  buttonText: string;
}

// --- Constants & Config ---
const THEMES: Record<ThemeType, ThemeConfig> = {
  classic: { id: 'classic', name: 'كلاسيك ذهبي', bg: 'bg-gray-950', cardBg: 'bg-gray-900/60 backdrop-blur-xl', accentText: 'text-yellow-500', border: 'border-white/10', button: 'bg-yellow-500 shadow-lg shadow-yellow-500/20', buttonText: 'text-black' },
  ocean: { id: 'ocean', name: 'أزرق المحيط', bg: 'bg-[#020617]', cardBg: 'bg-slate-900/60 backdrop-blur-xl', accentText: 'text-blue-400', border: 'border-blue-500/20', button: 'bg-blue-600 shadow-lg shadow-blue-600/20', buttonText: 'text-white' },
  midnight: { id: 'midnight', name: 'فضاء غامض', bg: 'bg-black', cardBg: 'bg-zinc-900/60 backdrop-blur-xl', accentText: 'text-purple-400', border: 'border-purple-500/20', button: 'bg-purple-600 shadow-lg shadow-purple-600/20', buttonText: 'text-white' },
  luxury: { id: 'luxury', name: 'ذهبي فاخر', bg: 'bg-[#0c0a09]', cardBg: 'bg-stone-900/60 backdrop-blur-xl', accentText: 'text-amber-500', border: 'border-amber-500/10', button: 'bg-amber-600 shadow-lg shadow-amber-600/20', buttonText: 'text-white' },
  'neon-mix': { id: 'neon-mix', name: 'نيون مستقبلي', bg: 'bg-black', cardBg: 'bg-gray-900/40 backdrop-blur-2xl', accentText: 'text-cyan-400', border: 'border-white/10', button: 'bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500', buttonText: 'text-white' }
};

const COMMON_EMOJIS = ['🔥', '💪', '📖', '💧', '🍎', '🕌', '🧘', '💻', '🏃', '🛌', '🎨', '🧠', '💰', '🌱', '⚽', '⚙️', '✨', '🎯', '⚡', '🌈'];

// --- Utils ---
const getTodayStr = () => new Date().toISOString().split('T')[0];
const getYesterdayStr = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

// --- Components ---

const App: React.FC = () => {
  const [view, setView] = useState<'streaks' | 'todos' | 'water'>('streaks');
  const [streaks, setStreaks] = useState<Streak[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [water, setWater] = useState<WaterData>({ current: 0, goal: 2000, lastUpdated: getTodayStr() });
  const [currentTheme, setCurrentTheme] = useState<ThemeType>('classic');
  const [showModal, setShowModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newStreakName, setNewStreakName] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🔥');
  const [motivation, setMotivation] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeTheme = THEMES[currentTheme];
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Persistence
  useEffect(() => {
    const s = localStorage.getItem('s_data');
    if (s) {
      const parsed = JSON.parse(s);
      setStreaks(parsed.streaks || []);
      setTodos(parsed.todos || []);
      setWater(parsed.water?.lastUpdated === getTodayStr() ? parsed.water : { ...parsed.water, current: 0, lastUpdated: getTodayStr() });
      if (parsed.theme) setCurrentTheme(parsed.theme);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('s_data', JSON.stringify({ streaks, todos, water, theme: currentTheme }));
  }, [streaks, todos, water, currentTheme]);

  const addStreak = () => {
    if (!newStreakName.trim()) return;
    setStreaks([{ id: Date.now().toString(), name: newStreakName, emoji: selectedEmoji, count: 0, lastUpdateDate: '1970-01-01', history: [], createdAt: new Date().toLocaleDateString('ar-SA') }, ...streaks]);
    setNewStreakName(''); setShowModal(false);
  };

  const updateStreak = async (id: string) => {
    const today = getTodayStr();
    setStreaks(prev => prev.map(s => {
      if (s.id === id && s.lastUpdateDate !== today) {
        const newCount = s.count + 1;
        triggerMotivation(s.name, newCount);
        return { ...s, count: newCount, lastUpdateDate: today, history: [...s.history, today] };
      }
      return s;
    }));
  };

  const triggerMotivation = async (name: string, count: number) => {
    try {
      const res = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `اكتب رسالة تحفيزية سعودية قصيرة جداً (أقل من 10 كلمات) لشخص كمل ${count} أيام في ${name}.`,
      });
      setMotivation(res.text);
      setTimeout(() => setMotivation(null), 4000);
    } catch { setMotivation("كفو استمر يا بطل! 🔥"); setTimeout(() => setMotivation(null), 3000); }
  };

  const exportData = () => {
    const blob = new Blob([localStorage.getItem('s_data') || ''], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `backup-${getTodayStr()}.json`;
    a.click();
  };

  return (
    <div className={`min-h-screen pb-32 px-4 pt-10 max-w-lg mx-auto transition-all duration-700 ${activeTheme.bg} relative overflow-hidden`}>
      {/* Background Orbs */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/10 blur-[100px] animate-pulse" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 blur-[100px] animate-pulse" />

      {/* Header */}
      <header className="relative z-10 flex justify-between items-center mb-10">
        <div>
          <h1 className="text-3xl font-[900] text-white flex items-center gap-2">
            {view === 'streaks' ? 'ستريك' : view === 'todos' ? 'مهامي' : 'ارتواء'}
            <span className={activeTheme.accentText}>🔥</span>
          </h1>
        </div>
        <button onClick={() => setShowSettings(true)} className="p-3 bg-white/5 rounded-2xl border border-white/10 text-white">⚙️</button>
      </header>

      {/* Content */}
      <main className="relative z-10 space-y-6">
        {view === 'streaks' && (
          <div className="space-y-4">
            {streaks.map(s => (
              <div key={s.id} className={`${activeTheme.cardBg} border ${activeTheme.border} p-6 rounded-[2rem] flex justify-between items-center`}>
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${s.lastUpdateDate === getTodayStr() ? 'bg-white/10' : 'bg-black/40 grayscale opacity-40'}`}>
                    {s.emoji}
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-lg">{s.name}</h3>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white">{s.count}</span>
                      <span className={`text-sm font-bold ${activeTheme.accentText}`}>شعلة</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => updateStreak(s.id)}
                  disabled={s.lastUpdateDate === getTodayStr()}
                  className={`px-6 py-3 rounded-2xl font-black ${s.lastUpdateDate === getTodayStr() ? 'bg-white/5 text-gray-500' : activeTheme.button + ' ' + activeTheme.buttonText}`}
                >
                  {s.lastUpdateDate === getTodayStr() ? 'تم ✅' : 'شعلها!'}
                </button>
              </div>
            ))}
            <button onClick={() => setShowModal(true)} className={`w-full py-5 rounded-[2rem] font-black text-lg ${activeTheme.button} ${activeTheme.buttonText}`}>+ إضافة ستريك جديد</button>
          </div>
        )}

        {view === 'todos' && (
          <div className="space-y-4">
            <div className="relative">
              <input 
                type="text" 
                placeholder="وش تبي تخلص اليوم؟" 
                className={`w-full p-5 pr-14 rounded-2xl ${activeTheme.cardBg} border ${activeTheme.border} text-white font-bold outline-none focus:border-white/30`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const text = e.currentTarget.value.trim();
                    if (text) {
                      setTodos([{ id: Date.now().toString(), text, completed: false }, ...todos]);
                      e.currentTarget.value = '';
                    }
                  }
                }}
              />
              <span className="absolute right-5 top-1/2 -translate-y-1/2 text-xl">🎯</span>
            </div>
            {todos.map(t => (
              <div key={t.id} className={`${activeTheme.cardBg} border ${activeTheme.border} p-4 rounded-2xl flex items-center justify-between`}>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setTodos(prev => prev.map(item => item.id === t.id ? { ...item, completed: !item.completed } : item))}
                    className={`w-6 h-6 rounded-full border-2 ${t.completed ? 'bg-green-500 border-transparent' : 'border-gray-600'}`}
                  />
                  <span className={`text-white font-bold ${t.completed ? 'line-through opacity-40' : ''}`}>{t.text}</span>
                </div>
                <button onClick={() => setTodos(prev => prev.filter(item => item.id !== t.id))} className="text-red-500/50 hover:text-red-500">🗑️</button>
              </div>
            ))}
          </div>
        )}

        {view === 'water' && (
          <div className="text-center py-10">
            <div className="relative w-48 h-48 mx-auto mb-10">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-white/5" />
                <circle cx="96" cy="96" r="80" stroke="currentColor" strokeWidth="12" fill="transparent" className={activeTheme.accentText.replace('text-', 'text-')} strokeDasharray={502.4} strokeDashoffset={502.4 - (502.4 * Math.min(water.current / water.goal, 1))} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-5xl font-black text-white">{Math.round((water.current / water.goal) * 100)}%</span>
                <span className="text-[10px] text-gray-500 font-bold uppercase">الارتواء</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-8">
              {[250, 500, 750].map(amt => (
                <button key={amt} onClick={() => setWater({ ...water, current: water.current + amt })} className={`${activeTheme.cardBg} border ${activeTheme.border} py-4 rounded-2xl text-white font-black hover:scale-95 transition-all`}>+{amt}مل</button>
              ))}
            </div>
            <div className="text-gray-500 font-bold">شربت {water.current} مل من هدف {water.goal} مل</div>
          </div>
        )}
      </main>

      {/* Navigation */}
      <nav className={`fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-sm ${activeTheme.cardBg} border ${activeTheme.border} rounded-full p-2 flex justify-between z-50 shadow-2xl backdrop-blur-3xl`}>
        {['streaks', 'todos', 'water'].map((v) => (
          <button 
            key={v}
            onClick={() => setView(v as any)}
            className={`flex-1 py-3 rounded-full flex flex-col items-center gap-1 transition-all ${view === v ? 'bg-white/10 ' + activeTheme.accentText : 'text-gray-500'}`}
          >
            <span className="text-xl">{v === 'streaks' ? '🔥' : v === 'todos' ? '✅' : '💧'}</span>
            <span className="text-[9px] font-black uppercase">{v === 'streaks' ? 'ستريك' : v === 'todos' ? 'مهام' : 'ماء'}</span>
          </button>
        ))}
      </nav>

      {/* Motivation Toast */}
      {motivation && (
        <div className="fixed top-10 left-4 right-4 z-[100] animate-bounce">
          <div className="bg-white text-black p-4 rounded-2xl shadow-2xl flex items-center gap-3 border-b-4 border-yellow-500">
            <span className="text-2xl">🥳</span>
            <p className="font-black text-sm">{motivation}</p>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[60] flex items-center justify-center p-6">
          <div className={`${activeTheme.cardBg} w-full rounded-[2.5rem] p-8 border ${activeTheme.border}`}>
            <h2 className="text-xl font-black text-white mb-6 text-center">الإعدادات ⚙️</h2>
            <div className="space-y-3 mb-8">
              {Object.values(THEMES).map(t => (
                <button key={t.id} onClick={() => setCurrentTheme(t.id)} className={`w-full p-4 rounded-xl flex justify-between border-2 transition-all ${currentTheme === t.id ? 'border-white bg-white/5' : 'border-transparent bg-black/20'}`}>
                  <span className="text-white font-bold">{t.name}</span>
                  <div className={`w-5 h-5 rounded-full ${t.button}`} />
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button onClick={exportData} className="bg-white/5 p-4 rounded-xl text-white font-bold text-xs border border-white/10">📥 حفظ نسخة</button>
              <button onClick={() => setStreaks([])} className="bg-red-500/10 p-4 rounded-xl text-red-500 font-bold text-xs border border-red-500/20">🗑️ مسح الكل</button>
            </div>
            <button onClick={() => setShowSettings(false)} className={`w-full py-4 rounded-xl font-black ${activeTheme.button} ${activeTheme.buttonText}`}>إغلاق</button>
          </div>
        </div>
      )}

      {/* Add Streak Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-6">
          <div className={`${activeTheme.cardBg} w-full rounded-[2.5rem] p-8 border ${activeTheme.border}`}>
            <input 
              type="text" 
              placeholder="اسم التحدي..." 
              className="w-full p-4 rounded-xl bg-black/40 border border-white/10 text-white font-bold mb-6 text-center outline-none focus:border-white/30"
              value={newStreakName}
              onChange={(e) => setNewStreakName(e.target.value)}
            />
            <div className="grid grid-cols-5 gap-2 mb-8 max-h-40 overflow-y-auto p-2">
              {COMMON_EMOJIS.map(e => (
                <button key={e} onClick={() => setSelectedEmoji(e)} className={`text-2xl p-2 rounded-lg ${selectedEmoji === e ? 'bg-white/20' : ''}`}>{e}</button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={addStreak} className={`flex-2 py-4 rounded-xl font-black ${activeTheme.button} ${activeTheme.buttonText} flex-[2]`}>إضافة 🚀</button>
              <button onClick={() => setShowModal(false)} className="flex-1 py-4 rounded-xl bg-white/5 text-white font-bold">تراجع</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
