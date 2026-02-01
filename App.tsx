
import React, { useState, useEffect, useRef } from 'react';
import { Streak, Todo, WaterData, ThemeType, ThemeConfig, ViewType } from './types';
import { getTodayStr, checkStreakStatus } from './utils/dateUtils';
import StreakCard from './components/StreakCard';
import TodoCard from './components/TodoCard';
import WaterTracker from './components/WaterTracker';
import GamesView from './components/GamesView';
import { getMotivationalMessage } from './services/geminiService';
import { initOneSignal } from './services/oneSignalService';

const ONESIGNAL_APP_ID = "YOUR_ONESIGNAL_APP_ID";
const COMMON_EMOJIS = ['🔥', '💪', '📖', '💧', '🍎', '🕌', '🧘', '💻', '🏃', '🛌', '🎨', '🧠', '💰', '🌱', '⚽', '⚙️', '✨', '🎯', '⚡', '🌈'];

const THEMES: Record<ThemeType, ThemeConfig> = {
  classic: { id: 'classic', name: 'كلاسيك ذهبي', bg: 'bg-gray-950', cardBg: 'bg-gray-900/60 backdrop-blur-xl', accent: 'text-yellow-500', accentText: 'text-yellow-500', border: 'border-white/10', button: 'bg-yellow-500 shadow-lg shadow-yellow-500/20', buttonText: 'text-black' },
  ocean: { id: 'ocean', name: 'أزرق المحيط', bg: 'bg-[#020617]', cardBg: 'bg-slate-900/60 backdrop-blur-xl', accent: 'text-blue-400', accentText: 'text-blue-400', border: 'border-blue-500/20', button: 'bg-blue-600 shadow-lg shadow-blue-600/20', buttonText: 'text-white' },
  midnight: { id: 'midnight', name: 'فضاء غامض', bg: 'bg-black', cardBg: 'bg-zinc-900/60 backdrop-blur-xl', accent: 'text-purple-500', accentText: 'text-purple-400', border: 'border-purple-500/20', button: 'bg-purple-600 shadow-lg shadow-purple-600/20', buttonText: 'text-white' },
  luxury: { id: 'luxury', name: 'ذهبي فاخر', bg: 'bg-[#0c0a09]', cardBg: 'bg-stone-900/60 backdrop-blur-xl', accent: 'text-amber-500', accentText: 'text-amber-500', border: 'border-amber-500/10', button: 'bg-amber-600 shadow-lg shadow-amber-600/20', buttonText: 'text-white' },
  'neon-mix': { id: 'neon-mix', name: 'نيون مستقبلي', bg: 'bg-black', cardBg: 'bg-gray-900/40 backdrop-blur-2xl', accent: 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400', accentText: 'text-cyan-400', border: 'border-white/10', button: 'bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500', buttonText: 'text-white' }
};

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewType>('streaks');
  const [streaks, setStreaks] = useState<Streak[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [water, setWater] = useState<WaterData>({ current: 0, goal: 2000, lastUpdated: getTodayStr() });
  
  const [newStreakName, setNewStreakName] = useState('');
  const [newTodoText, setNewTodoText] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState('🔥');
  const [showModal, setShowModal] = useState(false);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [motivation, setMotivation] = useState<string | null>(null);
  const [currentTheme, setCurrentTheme] = useState<ThemeType>('classic');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedStreaks = localStorage.getItem('my_streaks');
    const savedTodos = localStorage.getItem('my_todos');
    const savedWater = localStorage.getItem('my_water');
    const savedTheme = localStorage.getItem('app_theme') as ThemeType;
    
    if (savedTheme && THEMES[savedTheme]) setCurrentTheme(savedTheme);
    if (savedStreaks) {
      try {
        const parsed = JSON.parse(savedStreaks) as Streak[];
        setStreaks(parsed.map(s => checkStreakStatus(s.lastUpdateDate) === 'BROKEN' ? { ...s, count: 0 } : s));
      } catch (e) { console.error(e); }
    }
    if (savedTodos) try { setTodos(JSON.parse(savedTodos)); } catch (e) { console.error(e); }
    if (savedWater) {
      try {
        const parsed = JSON.parse(savedWater) as WaterData;
        const today = getTodayStr();
        setWater(parsed.lastUpdated !== today ? { ...parsed, current: 0, lastUpdated: today } : parsed);
      } catch (e) { console.error(e); }
    }
    initOneSignal(ONESIGNAL_APP_ID);
  }, []);

  useEffect(() => { localStorage.setItem('my_streaks', JSON.stringify(streaks)); }, [streaks]);
  useEffect(() => { localStorage.setItem('my_todos', JSON.stringify(todos)); }, [todos]);
  useEffect(() => { localStorage.setItem('my_water', JSON.stringify(water)); }, [water]);
  useEffect(() => { localStorage.setItem('app_theme', currentTheme); }, [currentTheme]);

  const activeTheme = THEMES[currentTheme];

  const exportData = () => {
    const data = { streaks, todos, water, theme: currentTheme };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `streak-master-backup-${getTodayStr()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.streaks) setStreaks(json.streaks);
        if (json.todos) setTodos(json.todos);
        if (json.water) setWater(json.water);
        if (json.theme && THEMES[json.theme]) setCurrentTheme(json.theme);
        alert('تم استعادة البيانات بنجاح! 🎉');
        setShowThemeModal(false);
      } catch (err) {
        alert('فشل استيراد الملف. تأكد أنه ملف نسخة احتياطية صحيح.');
      }
    };
    reader.readAsText(file);
  };

  const deleteAllStreaks = () => {
    if (window.confirm('🚨 هل أنت متأكد من حذف جميع الستريكات؟ هذا الإجراء لا يمكن التراجع عنه!')) {
      setStreaks([]);
      alert('تم مسح جميع الستريكات بنجاح.');
      setShowThemeModal(false);
    }
  };

  const addStreak = () => {
    if (!newStreakName.trim()) return;
    const newStreak: Streak = {
      id: Date.now().toString(),
      name: newStreakName,
      emoji: selectedEmoji,
      count: 0,
      lastUpdateDate: '1970-01-01',
      history: [],
      createdAt: new Date().toLocaleDateString('ar-SA')
    };
    setStreaks(prev => [newStreak, ...prev]);
    setNewStreakName('');
    setSelectedEmoji('🔥');
    setShowModal(false);
  };

  const updateStreak = async (id: string) => {
    const today = getTodayStr();
    const streak = streaks.find(s => s.id === id);
    if (!streak || streak.lastUpdateDate === today) return;
    const updatedCount = streak.count + 1;
    setStreaks(prev => prev.map(s => s.id === id ? { ...s, count: updatedCount, lastUpdateDate: today, history: [...s.history, today] } : s));
    const msg = await getMotivationalMessage(streak.name, updatedCount);
    setMotivation(msg);
    setTimeout(() => setMotivation(null), 5000);
  };

  return (
    <div className={`min-h-screen pb-40 px-4 pt-12 max-w-lg mx-auto relative overflow-hidden transition-all duration-700 ${activeTheme.bg}`}>
      
      {/* Dynamic Background Effects */}
      <div className={`absolute top-[-10%] right-[-10%] w-[300px] h-[300px] bg-orb ${activeTheme.id === 'ocean' ? 'bg-blue-600' : activeTheme.id === 'midnight' ? 'bg-purple-600' : 'bg-yellow-500'}`} />
      <div className={`absolute bottom-[10%] left-[-10%] w-[250px] h-[250px] bg-orb ${activeTheme.id === 'ocean' ? 'bg-cyan-600' : activeTheme.id === 'midnight' ? 'bg-pink-600' : 'bg-orange-500'}`} style={{ animationDelay: '-5s' }} />

      {/* Header */}
      <header className="relative z-10 flex justify-between items-center mb-12 px-2 animate-fade-in-up">
        <div className="text-right">
          <h1 className="text-4xl font-[900] text-white tracking-tight flex items-center gap-3">
            {activeView === 'streaks' && 'ستريك'}
            {activeView === 'todos' && 'مهامي'}
            {activeView === 'water' && 'ارتواء'}
            {activeView === 'games' && 'تسلية'}
            <span className={`${activeTheme.accentText} animate-pulse`}>
              {activeView === 'streaks' ? '🔥' : activeView === 'todos' ? '🎯' : activeView === 'water' ? '💧' : '🎮'}
            </span>
          </h1>
          <p className="text-gray-400 font-bold text-xs mt-2 opacity-70">
            {activeView === 'streaks' ? 'التزم بجمالك اليومي' : activeView === 'todos' ? 'اليوم يوم الإنجاز' : activeView === 'water' ? 'صحتك تبدأ بكأس' : 'اربح طاقة لليوم!'}
          </p>
        </div>
        <button 
          onClick={() => setShowThemeModal(true)} 
          className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${activeTheme.border} ${activeTheme.cardBg} shadow-2xl active:scale-90 transition-all hover:rotate-12`}
        >
          <svg className={`w-6 h-6 ${activeTheme.accentText}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </header>

      {/* Main Container */}
      <main className="relative z-10 transition-all duration-500">
        <div key={activeView} className="animate-fade-in-up">
          {activeView === 'streaks' && (
            <div className="space-y-5">
              {streaks.length === 0 ? (
                <div className={`py-24 text-center ${activeTheme.cardBg} border-2 border-dashed ${activeTheme.border} rounded-[3rem] opacity-60`}>
                  <div className="text-8xl mb-6">🏜️</div>
                  <p className="font-bold text-gray-400">ما فيه ستريك حالياً؟</p>
                </div>
              ) : (
                streaks.map((s, idx) => (
                  <div key={s.id} style={{ animationDelay: `${idx * 0.1}s` }} className="animate-fade-in-up">
                    <StreakCard streak={s} onUpdate={updateStreak} onDelete={(id) => setStreaks(prev => prev.filter(st => st.id !== id))} theme={activeTheme} />
                  </div>
                ))
              )}
              <button 
                onClick={() => setShowModal(true)} 
                className={`w-full mt-8 ${activeTheme.button} ${activeTheme.buttonText} py-6 rounded-[2.5rem] font-[900] text-xl active:scale-[0.97] transition-all hover:brightness-110 flex items-center justify-center gap-3`}
              >
                <span className="text-2xl">+</span> أنشئ تحدي جديد
              </button>
            </div>
          )}

          {activeView === 'todos' && (
            <div className="space-y-6">
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!newTodoText.trim()) return;
                setTodos(prev => [{ id: Date.now().toString(), text: newTodoText, completed: false, createdAt: new Date().toISOString() }, ...prev]);
                setNewTodoText('');
              }} className="relative group">
                <input type="text" placeholder="وش تبي تخلص؟" value={newTodoText} onChange={(e) => setNewTodoText(e.target.value)} className={`w-full ${activeTheme.cardBg} border-2 ${activeTheme.border} rounded-[2rem] p-6 pr-16 text-lg focus:outline-none focus:border-white transition-all text-white placeholder:text-gray-600 text-right font-bold`} />
                <button type="submit" className={`absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl ${activeTheme.button} ${activeTheme.buttonText} flex items-center justify-center font-black text-2xl active:scale-90 transition-all`}>+</button>
              </form>
              <div className="space-y-3">
                {todos.map((t, idx) => (
                  <div key={t.id} style={{ animationDelay: `${idx * 0.05}s` }} className="animate-fade-in-up">
                    <TodoCard todo={t} onToggle={(id) => setTodos(prev => prev.map(todo => todo.id === id ? { ...todo, completed: !todo.completed } : todo))} onDelete={(id) => setTodos(prev => prev.filter(todo => todo.id !== id))} theme={activeTheme} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeView === 'water' && (
            <WaterTracker current={water.current} goal={water.goal} onAdd={(amt) => setWater(prev => ({ ...prev, current: Math.max(0, prev.current + amt) }))} onSetGoal={(g) => setWater(prev => ({ ...prev, goal: g }))} theme={activeTheme} />
          )}

          {activeView === 'games' && (
            <GamesView theme={activeTheme} />
          )}
        </div>
      </main>

      {/* Navigation */}
      <nav className={`fixed bottom-8 left-1/2 -translate-x-1/2 w-[95%] max-w-md ${activeTheme.cardBg} border ${activeTheme.border} rounded-[2.5rem] p-2 flex items-center justify-around shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 transition-all duration-500`}>
        {[
          { id: 'streaks', icon: '🔥', label: 'الشعلة' },
          { id: 'todos', icon: '✅', label: 'المهام' },
          { id: 'water', icon: '💧', label: 'الماء' },
          { id: 'games', icon: '🎮', label: 'الألعاب' }
        ].map(item => (
          <button 
            key={item.id} 
            onClick={() => setActiveView(item.id as ViewType)} 
            className={`flex-1 py-4 flex flex-col items-center gap-2 rounded-3xl transition-all relative ${activeView === item.id ? `bg-white/10 ${activeTheme.accentText} scale-110` : 'text-gray-500 opacity-60'}`}
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-[9px] font-black uppercase tracking-[0.1em]">{item.label}</span>
            {activeView === item.id && <div className={`absolute -bottom-1 w-1 h-1 rounded-full ${activeTheme.id === 'neon-mix' ? 'bg-cyan-400' : activeTheme.button.replace('bg-', 'bg-')}`} />}
          </button>
        ))}
      </nav>

      {/* Motivation Toast */}
      {motivation && (
        <div className="fixed top-8 left-4 right-4 z-[100] animate-fade-in-up">
          <div className={`bg-white text-black p-5 rounded-3xl shadow-[0_20px_40px_rgba(255,255,255,0.1)] flex items-center gap-4 border-b-8 ${activeTheme.id === 'neon-mix' ? 'border-purple-500' : activeTheme.button.replace('bg-', 'border-')}`}>
            <span className="text-3xl">🥳</span>
            <p className="font-black text-base leading-tight">{motivation}</p>
          </div>
        </div>
      )}

      {/* Settings & Themes Modal */}
      {showThemeModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[60] flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className={`${activeTheme.cardBg} w-full max-w-md rounded-[3.5rem] p-8 border ${activeTheme.border} shadow-2xl max-h-[90vh] overflow-y-auto`}>
            <h2 className="text-2xl font-[900] mb-6 text-center text-white">الإعدادات والثيمات ⚙️</h2>
            
            {/* Theme Selection */}
            <div className="mb-8">
              <p className="text-gray-500 font-black text-xs uppercase mb-4 pr-2">اختر الستايل:</p>
              <div className="grid gap-3">
                {(Object.values(THEMES) as ThemeConfig[]).map((t) => (
                  <button key={t.id} onClick={() => setCurrentTheme(t.id)} className={`group w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${currentTheme === t.id ? 'border-white bg-white/10' : `${t.border} bg-black/30 opacity-60`}`}>
                    <span className="font-black text-white">{t.name}</span>
                    <div className={`w-6 h-6 rounded-full ${t.button} ring-2 ring-white/10`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Data Management Section */}
            <div className="mb-8 pt-6 border-t border-white/5">
              <p className="text-gray-500 font-black text-xs uppercase mb-4 pr-2">إدارة البيانات:</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={exportData} className="bg-white/5 hover:bg-white/10 text-white p-4 rounded-2xl flex flex-col items-center gap-2 transition-all active:scale-95 border border-white/5">
                  <span className="text-2xl">📥</span>
                  <span className="text-[10px] font-black">حفظ نسخة</span>
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="bg-white/5 hover:bg-white/10 text-white p-4 rounded-2xl flex flex-col items-center gap-2 transition-all active:scale-95 border border-white/5">
                  <span className="text-2xl">📤</span>
                  <span className="text-[10px] font-black">استعادة نسخة</span>
                </button>
                <button onClick={deleteAllStreaks} className="col-span-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 p-4 rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-95 border border-red-500/20">
                  <span className="text-xl">🗑️</span>
                  <span className="text-xs font-black">حذف جميع الستريكات</span>
                </button>
                <input type="file" ref={fileInputRef} onChange={importData} accept=".json" className="hidden" />
              </div>
            </div>

            <button onClick={() => setShowThemeModal(false)} className={`w-full ${activeTheme.button} ${activeTheme.buttonText} py-5 rounded-2xl font-black text-lg transition-all shadow-xl`}>إغلاق</button>
          </div>
        </div>
      )}

      {/* Add New Streak Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl z-[60] flex items-end sm:items-center justify-center p-6">
          <div className={`${activeTheme.cardBg} w-full max-w-md rounded-[3.5rem] p-10 border ${activeTheme.border} shadow-2xl animate-fade-in-up`}>
            <h2 className="text-3xl font-[900] mb-8 text-center text-white">هدف جديد ✨</h2>
            <input type="text" placeholder="اسم الستريك (الجيم، الصلاة...)" value={newStreakName} onChange={(e) => setNewStreakName(e.target.value)} className={`w-full bg-black/40 border-2 ${activeTheme.border} rounded-3xl p-6 text-xl focus:outline-none focus:border-white transition-all mb-6 text-right text-white placeholder:text-gray-700 font-bold`} autoFocus />
            <div className="mb-10">
              <label className="block text-gray-500 text-sm font-black mb-4 text-right pr-2">اختر الأيقونة:</label>
              <div className="grid grid-cols-5 gap-3 max-h-48 overflow-y-auto p-4 bg-black/40 rounded-3xl border border-white/5">
                {COMMON_EMOJIS.map(emoji => (
                  <button key={emoji} onClick={() => setSelectedEmoji(emoji)} className={`text-3xl p-3 rounded-2xl transition-all ${selectedEmoji === emoji ? 'bg-white/20 scale-110 border border-white/30' : 'hover:bg-white/5 opacity-40'}`}>{emoji}</button>
                ))}
              </div>
            </div>
            <div className="flex gap-4">
              <button onClick={addStreak} className={`flex-[2] ${activeTheme.button} ${activeTheme.buttonText} py-6 rounded-3xl font-black text-xl active:scale-95 transition-all shadow-xl`}>إضافة الستريك 🚀</button>
              <button onClick={() => setShowModal(false)} className="flex-1 bg-white/5 text-white py-6 rounded-3xl font-bold active:scale-95 transition-all">تراجع</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
