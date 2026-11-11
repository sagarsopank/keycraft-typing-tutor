import React, { useMemo } from 'react';
import {
  Trophy,
  Zap,
  Target,
  Flame,
  Clock,
  Sparkles,
  TrendingUp,
  Award,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  BarChart3,
  RotateCcw,
  Activity,
  Keyboard
} from 'lucide-react';
import { TypingStats, PracticeSession } from '../types';
import { getPerformanceRating } from '../utils/typingLogic';
import { useTheme } from '../context/ThemeContext';

interface StatsPageProps {
  stats: TypingStats;
  practiceHistory: PracticeSession[];
  onPracticeWeakKeys: () => void;
  onNavigateToPractice: () => void;
  onClearHistory?: () => void;
}

export const StatsPage: React.FC<StatsPageProps> = ({
  stats,
  practiceHistory,
  onPracticeWeakKeys,
  onNavigateToPractice,
  onClearHistory
}) => {
  const { isDarkNeon, isClay } = useTheme();
  const rating = getPerformanceRating(stats.wpm, stats.accuracy);
  const troubledKeysList = Object.entries(stats.troubledKeys).sort((a, b) => b[1] - a[1]);

  const userLevel = Math.max(1, Math.floor(stats.xp / 100) + 1);
  const xpIntoCurrentLevel = stats.xp % 100;
  const currentLevelProgress = Math.min(100, Math.round((xpIntoCurrentLevel / 100) * 100));

  // Compute summary stats from practice history
  const historyStats = useMemo(() => {
    if (practiceHistory.length === 0) {
      return {
        avgWpm: 0,
        avgAccuracy: 0,
        totalTimeMinutes: 0,
        totalTests: 0,
        bestWpm: stats.wpm
      };
    }
    const totalWpm = practiceHistory.reduce((acc, s) => acc + s.wpm, 0);
    const totalAcc = practiceHistory.reduce((acc, s) => acc + s.accuracy, 0);
    const totalTimeSec = practiceHistory.reduce((acc, s) => acc + s.elapsedSeconds, 0);
    const maxWpm = Math.max(...practiceHistory.map((s) => s.wpm), stats.wpm);

    return {
      avgWpm: Math.round(totalWpm / practiceHistory.length),
      avgAccuracy: Math.round((totalAcc / practiceHistory.length) * 10) / 10,
      totalTimeMinutes: totalTimeSec > 0 ? Math.max(1, Math.round(totalTimeSec / 60)) : 0,
      totalTests: practiceHistory.length,
      bestWpm: maxWpm
    };
  }, [practiceHistory, stats.wpm]);

  // Compute real 7-day activity calendar & consecutive-day streak from session timestamps
  const weeklyActivity = useMemo(() => {
    const toLocalDayKey = (date: Date) =>
      `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

    const activeDayKeys = new Set<string>();
    for (const s of practiceHistory) {
      if (Number.isFinite(s.timestamp)) {
        activeDayKeys.add(toLocalDayKey(new Date(s.timestamp)));
      }
    }

    const weekdayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const now = new Date();
    const todayBase = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const days = Array.from({ length: 7 }, (_, idx) => {
      const offset = 6 - idx;
      const d = new Date(todayBase);
      d.setDate(todayBase.getDate() - offset);
      const key = toLocalDayKey(d);
      return {
        key,
        label: weekdayLetters[d.getDay()],
        isToday: offset === 0,
        hasActivity: activeDayKeys.has(key)
      };
    });

    let streakDays = 0;
    const cursor = new Date(todayBase);
    if (!activeDayKeys.has(toLocalDayKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (activeDayKeys.has(toLocalDayKey(cursor))) {
      streakDays++;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { days, streakDays };
  }, [practiceHistory]);

  // Generate SVG points for WPM Progression chart (oldest to newest)
  const chartSessions = useMemo(() => {
    const list = [...practiceHistory].reverse();
    // take up to 10 latest
    return list.slice(-10);
  }, [practiceHistory]);

  const svgChartData = useMemo(() => {
    if (chartSessions.length < 2) return null;
    const wpmValues = chartSessions.map((s) => s.wpm);
    const minWpm = Math.max(0, Math.min(...wpmValues) - 5);
    const maxWpm = Math.max(...wpmValues) + 10;
    const width = 500;
    const height = 160;
    const padding = 25;

    const points = chartSessions.map((s, idx) => {
      const x = padding + (idx / (chartSessions.length - 1)) * (width - padding * 2);
      const y = height - padding - ((s.wpm - minWpm) / (maxWpm - minWpm || 1)) * (height - padding * 2);
      return { x, y, wpm: s.wpm, acc: s.accuracy, title: s.lessonTitle };
    });

    const pathD = points.reduce((acc, p, idx) => {
      if (idx === 0) return `M ${p.x} ${p.y}`;
      // Smooth cubic curve
      const prev = points[idx - 1];
      const cx1 = prev.x + (p.x - prev.x) / 2;
      const cy1 = prev.y;
      const cx2 = prev.x + (p.x - prev.x) / 2;
      const cy2 = p.y;
      return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p.x} ${p.y}`;
    }, '');

    const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return { points, pathD, areaD, minWpm, maxWpm, width, height, padding };
  }, [chartSessions]);

  return (
    <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-6 pb-24 select-none animate-fadeIn">
      {/* Top Breadcrumb & Return to Practice Button */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onNavigateToPractice}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full kc-btn-secondary text-xs font-semibold shadow-xs border transition-all hover:-translate-x-0.5"
        >
          <ArrowLeft className="w-4 h-4 kc-accent-text" />
          <span>Return to Practice</span>
        </button>

        <div className="flex items-center gap-2 text-xs kc-muted font-medium">
          <Activity className="w-4 h-4 kc-accent-text" />
          <span>Live Typing Analytics</span>
          <span>•</span>
          <span>Updated Real-Time</span>
        </div>
      </div>

      {/* Hero Header Section with Level & XP */}
      <div className="p-6 sm:p-8 rounded-[32px] glass-card border mb-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full kc-badge-accent text-xs font-bold mb-3 border">
              <Trophy className="w-3.5 h-3.5 fill-current" />
              <span>Typing Mastery Dashboard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold kc-title tracking-tight mb-2">
              Performance & Detailed Analytics
            </h1>
            <p className="text-sm sm:text-base kc-muted leading-relaxed">
              Track your speed milestones, accuracy consistency, keystroke cadence, and identify troubled keys
              to achieve effortless touch-typing speed.
            </p>
          </div>

          {/* Gamified Level Card */}
          <div
            className={`w-full lg:w-72 p-5 rounded-2xl shadow-lg border shrink-0 ${
              isDarkNeon
                ? 'text-white bg-gradient-to-br from-[#07132B] via-[#0d2252] to-[#231954] border-[rgba(0,190,255,0.32)] shadow-[0_0_26px_rgba(0,184,255,0.18)]'
                : isClay
                ? 'text-[#1F2937] bg-[#FDBCB4] border-[4px] border-white/75 shadow-[inset_-4px_-4px_8px_rgba(0,0,0,0.1),8px_8px_16px_rgba(0,0,0,0.14)]'
                : 'text-white bg-gradient-to-br from-[#0b2447] to-[#123b70] border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className={`w-5 h-5 ${isClay ? 'text-[#B45309]' : 'text-amber-400'}`} />
                <span className="font-extrabold text-base">Level {userLevel} Typist</span>
              </div>
              <span
                className={`font-extrabold text-xs px-2 py-0.5 rounded-full ${
                  isClay ? 'bg-[#FFD1DC] text-[#831843] border border-white/70' : 'text-amber-300 bg-white/10'
                }`}
              >
                {stats.xp} XP
              </span>
            </div>
            <div className={`text-xs mb-2.5 ${isClay ? 'text-[#374151] font-semibold' : 'text-sky-200'}`}>
              {100 - xpIntoCurrentLevel} XP until Level {userLevel + 1}
            </div>
            {isClay ? (
              <div className="progress">
                <span className="transition-all duration-300" style={{ width: `${currentLevelProgress}%` }} />
              </div>
            ) : (
              <div className="w-full h-2.5 bg-black/40 rounded-full overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 rounded-full transition-all duration-300"
                  style={{ width: `${currentLevelProgress}%` }}
                />
              </div>
            )}
            <div
              className={`mt-3 pt-2.5 border-t flex items-center justify-between text-[11px] ${
                isClay ? 'border-[#6D28D9]/15 text-[#374151]' : 'border-white/10 text-slate-300'
              }`}
            >
              <span>Rating:</span>
              <span className={`font-bold ${isClay ? 'text-[#6D28D9]' : 'text-amber-300'}`}>{rating.title}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-8">
        {/* Net Speed */}
        <div className="p-4 rounded-2xl glass-card border flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold kc-muted mb-1">
            <Zap className={`w-4 h-4 ${isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#6D28D9]' : 'text-[#087bee]'}`} />
            <span>Net Speed</span>
          </div>
          <div className={`text-3xl font-extrabold tracking-tight ${isDarkNeon ? 'text-[#00F0FF]' : isClay ? 'text-[#6D28D9]' : 'text-[#087bee]'}`}>
            {stats.wpm}
          </div>
          <div className="text-[11px] kc-muted mt-1 font-medium">
            Raw: <span className="font-bold kc-title">{stats.rawWpm}</span> WPM
          </div>
        </div>

        {/* Accuracy */}
        <div className="p-4 rounded-2xl glass-card border flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold kc-muted mb-1">
            <Target className={`w-4 h-4 ${isDarkNeon ? 'text-[#00E59B]' : isClay ? 'text-[#047857]' : 'text-emerald-600'}`} />
            <span>Accuracy</span>
          </div>
          <div className={`text-3xl font-extrabold tracking-tight ${isDarkNeon ? 'text-[#00E59B]' : isClay ? 'text-[#047857]' : 'text-emerald-600'}`}>
            {stats.accuracy}%
          </div>
          <div className="text-[11px] kc-muted mt-1 font-medium">
            {stats.errorCount} total errors
          </div>
        </div>

        {/* Best WPM */}
        <div className="p-4 rounded-2xl glass-card border flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold kc-muted mb-1">
            <TrendingUp className={`w-4 h-4 ${isDarkNeon ? 'text-[#c084fc]' : isClay ? 'text-[#BE185D]' : 'text-purple-600'}`} />
            <span>Best Speed</span>
          </div>
          <div className={`text-3xl font-extrabold tracking-tight ${isDarkNeon ? 'text-[#c084fc]' : isClay ? 'text-[#BE185D]' : 'text-purple-600'}`}>
            {historyStats.bestWpm}
          </div>
          <div className="text-[11px] kc-muted mt-1 font-medium">Peak session WPM</div>
        </div>

        {/* Max Streak */}
        <div className="p-4 rounded-2xl glass-card border flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold kc-muted mb-1">
            <Flame className={`w-4 h-4 ${isClay ? 'text-[#B45309] fill-[#F59E0B]' : 'text-amber-400 fill-amber-400'}`} />
            <span>Max Streak</span>
          </div>
          <div className={`text-3xl font-extrabold tracking-tight ${isClay ? 'text-[#B45309]' : 'text-amber-400'}`}>
            {stats.maxStreak}
          </div>
          <div className="text-[11px] kc-muted mt-1 font-medium">Flawless keystrokes</div>
        </div>

        {/* Practice Time */}
        <div className="p-4 rounded-2xl glass-card border flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold kc-muted mb-1">
            <Clock className={`w-4 h-4 ${isDarkNeon ? 'text-[#60a5fa]' : isClay ? 'text-[#1D4ED8]' : 'text-indigo-500'}`} />
            <span>Time Typed</span>
          </div>
          <div className={`text-3xl font-extrabold tracking-tight ${isDarkNeon ? 'text-[#60a5fa]' : isClay ? 'text-[#1D4ED8]' : 'text-indigo-600'}`}>
            {stats.elapsedSeconds > 0 ? Math.max(1, Math.round(stats.elapsedSeconds)) : 0}s
          </div>
          <div className="text-[11px] kc-muted mt-1 font-medium">
            Total: {historyStats.totalTimeMinutes}m
          </div>
        </div>

        {/* Tests Taken */}
        <div className="p-4 rounded-2xl glass-card border flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold kc-muted mb-1">
            <CheckCircle2 className={`w-4 h-4 ${isDarkNeon ? 'text-[#2dd4bf]' : isClay ? 'text-[#0F766E]' : 'text-teal-600'}`} />
            <span>Tests Taken</span>
          </div>
          <div className={`text-3xl font-extrabold tracking-tight ${isDarkNeon ? 'text-[#2dd4bf]' : isClay ? 'text-[#0F766E]' : 'text-teal-600'}`}>
            {historyStats.totalTests}
          </div>
          <div className="text-[11px] kc-muted mt-1 font-medium">Drills recorded</div>
        </div>
      </div>

      {/* Analytics Charts & Troubled Keys 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* WPM Progression Trend Chart (2 columns) */}
        <div className="lg:col-span-2 p-6 rounded-[28px] glass-card border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 kc-accent-text" />
                <h2 className="text-base font-bold kc-title">Speed Progress Over Time (WPM)</h2>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  isDarkNeon
                    ? 'text-[#00F0FF] bg-[#07132B] border border-[rgba(0,190,255,0.28)]'
                    : isClay
                    ? 'text-[#831843] bg-[#FFD1DC] border-2 border-white/75'
                    : 'text-[#71839d] bg-slate-100'
                }`}
              >
                Avg: {historyStats.avgWpm} WPM
              </span>
            </div>
            <p className="text-xs kc-muted mb-4">
              Visualizing touch-typing velocity trajectory across your recent practice sessions
            </p>
          </div>

          {/* Render SVG Line Chart */}
          <div
            className={`w-full rounded-2xl p-4 border relative overflow-hidden ${
              isDarkNeon
                ? 'bg-[#07132B]/90 border-[rgba(0,190,255,0.22)]'
                : isClay
                ? 'kc-subpanel'
                : 'bg-[#f8fbfe] border-blue-100/60'
            }`}
          >
            {svgChartData ? (
              <div className="w-full">
                <svg
                  viewBox={`0 0 ${svgChartData.width} ${svgChartData.height}`}
                  className="w-full h-44 overflow-visible"
                >
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#168bff'} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={isDarkNeon ? '#00B8FF' : isClay ? '#FFD1DC' : '#168bff'} stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal gridlines */}
                  <line
                    x1={svgChartData.padding}
                    y1={svgChartData.padding}
                    x2={svgChartData.width - svgChartData.padding}
                    y2={svgChartData.padding}
                    stroke={isDarkNeon ? 'rgba(0, 190, 255, 0.2)' : isClay ? 'rgba(109, 40, 217, 0.16)' : '#e2e8f0'}
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={svgChartData.padding}
                    y1={svgChartData.height / 2}
                    x2={svgChartData.width - svgChartData.padding}
                    y2={svgChartData.height / 2}
                    stroke={isDarkNeon ? 'rgba(0, 190, 255, 0.2)' : isClay ? 'rgba(109, 40, 217, 0.16)' : '#e2e8f0'}
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={svgChartData.padding}
                    y1={svgChartData.height - svgChartData.padding}
                    x2={svgChartData.width - svgChartData.padding}
                    y2={svgChartData.height - svgChartData.padding}
                    stroke={isDarkNeon ? 'rgba(0, 190, 255, 0.35)' : isClay ? 'rgba(109, 40, 217, 0.25)' : '#cbd5e1'}
                  />

                  {/* Gradient Area Fill */}
                  <path d={svgChartData.areaD} fill="url(#chartGradient)" />

                  {/* Main Line */}
                  <path
                    d={svgChartData.pathD}
                    fill="none"
                    stroke={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#087bee'}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Data Points */}
                  {svgChartData.points.map((pt, idx) => (
                    <g key={idx} className="cursor-pointer group">
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="5"
                        fill={isDarkNeon ? '#07132B' : '#ffffff'}
                        stroke={isDarkNeon ? '#00F0FF' : isClay ? '#EC4899' : '#087bee'}
                        strokeWidth="3"
                        className="transition-all hover:scale-125"
                      />
                      {/* WPM text above point */}
                      <text
                        x={pt.x}
                        y={pt.y - 9}
                        textAnchor="middle"
                        className={`text-[10px] font-extrabold ${
                          isDarkNeon ? 'fill-white' : isClay ? 'fill-[#1F2937]' : 'fill-[#08254B]'
                        }`}
                      >
                        {pt.wpm}
                      </text>
                    </g>
                  ))}
                </svg>
                <div className="flex justify-between text-[11px] kc-muted font-semibold mt-2 px-3">
                  <span>Earlier Sessions</span>
                  <span>Latest Session</span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-xs kc-muted">
                Complete at least two practice drills to generate dynamic trend curves.
              </div>
            )}
          </div>
        </div>

        {/* Troubled Keys & Accuracy Heatmap (1 column) */}
        <div className="p-6 rounded-[28px] glass-card border flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-rose-500" />
                <h2 className="text-base font-bold kc-title">Troubled Keys Matrix</h2>
              </div>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                  isDarkNeon
                    ? 'text-rose-300 bg-rose-500/15 border-rose-400/40'
                    : 'text-rose-600 bg-rose-50 border-rose-200'
                }`}
              >
                {troubledKeysList.length} Keys
              </span>
            </div>
            <p className="text-xs kc-muted mb-4">
              Characters where typos or pauses occurred during practice sessions
            </p>

            {troubledKeysList.length === 0 ? (
              <div
                className={`p-6 rounded-2xl border text-center my-4 ${
                  isDarkNeon
                    ? 'bg-[#00E59B]/12 border-[#00E59B]/35'
                    : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <CheckCircle2
                  className={`w-8 h-8 mx-auto mb-2 ${
                    isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                  }`}
                />
                <div className={`text-sm font-bold ${isDarkNeon ? 'text-white' : 'text-emerald-900'}`}>
                  Zero Error Hotspots!
                </div>
                <div className={`text-xs mt-1 ${isDarkNeon ? 'text-[#9FB2D0]' : 'text-emerald-700'}`}>
                  Your tactile keystroke accuracy is currently near flawless. Keep it up!
                </div>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {troubledKeysList.slice(0, 5).map(([key, count]) => {
                  const maxErrors = troubledKeysList[0][1] || 1;
                  const percent = Math.min(100, Math.round((count / maxErrors) * 100));
                  return (
                    <div
                      key={key}
                      className="p-2.5 rounded-xl kc-subpanel border flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-7 h-7 rounded-lg font-mono font-extrabold text-sm flex items-center justify-center border ${
                            isDarkNeon
                              ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                              : 'bg-rose-100 text-rose-700 border-rose-200'
                          }`}
                        >
                          {key === ' ' ? '␣' : key === '\n' ? '↵' : key.toUpperCase()}
                        </span>
                        <div>
                          <span className="text-xs font-bold kc-title">
                            Key &apos;{key === ' ' ? 'Space' : key === '\n' ? 'Enter' : key}&apos;
                          </span>
                          <span className="text-[10px] kc-muted block">{count} mistake(s)</span>
                        </div>
                      </div>

                      {/* Bar indicator */}
                      <div
                        className={`w-20 h-2 rounded-full overflow-hidden ${
                          isDarkNeon ? 'bg-[#030817]' : 'bg-slate-100'
                        }`}
                      >
                        <div
                          className="h-full bg-rose-500 rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {troubledKeysList.length > 0 && (
            <button
              type="button"
              onClick={onPracticeWeakKeys}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Launch Targeted Drill For Weak Keys</span>
            </button>
          )}
        </div>
      </div>

      {/* Daily & Weekly Summary + Recent History Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Activity Summary (1 col) */}
        <div className="p-6 rounded-[28px] glass-card border">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-5 h-5 kc-accent-text" />
            <h2 className="text-base font-bold kc-title">Practice Streak & Activity</h2>
          </div>
          <p className="text-xs kc-muted mb-4">
            Daily consistency ensures muscle memory permanence
          </p>

          <div className="grid grid-cols-7 gap-2 mb-6 text-center">
            {weeklyActivity.days.map((day) => (
              <div key={day.key} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-bold kc-muted">{day.label}</span>
                <div
                  title={day.key}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs transition ${
                    day.isToday && day.hasActivity
                      ? isDarkNeon
                        ? 'bg-gradient-to-br from-[#00F0FF] to-[#087BFF] text-white shadow-[0_0_16px_rgba(0,240,255,0.45)]'
                        : isClay
                        ? 'bg-[#FDBCB4] text-[#1F2937] border-2 border-white/80 shadow-[inset_-2px_-2px_4px_rgba(0,0,0,0.08)]'
                        : 'bg-[#087bee] text-white shadow-md ring-2 ring-blue-300'
                      : day.hasActivity
                      ? isDarkNeon
                        ? 'bg-[#00B8FF]/20 text-[#00F0FF] border border-[#00F0FF]/40'
                        : isClay
                        ? 'bg-[#98FF98] text-[#065F46] border-2 border-white/80'
                        : 'bg-blue-50 text-[#087bee] border border-blue-200'
                      : day.isToday
                      ? isDarkNeon
                        ? 'bg-[#07132B] text-[#00F0FF] border border-[#00B8FF]/45'
                        : isClay
                        ? 'bg-[#ADD8E6] text-[#1F2937] border-2 border-white/80'
                        : 'bg-slate-100 text-[#087bee] border border-blue-200'
                      : isDarkNeon
                      ? 'bg-[#07132B]/80 text-[#64748b] border border-[rgba(0,190,255,0.14)]'
                      : isClay
                      ? 'bg-white/60 text-[#4B5563] border-2 border-white/75'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {day.hasActivity ? <CheckCircle2 className="w-4 h-4" /> : '•'}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-3 border-t kc-divider text-xs">
            <div className="flex justify-between items-center kc-muted">
              <span>Weekly Average Speed:</span>
              <span className="font-extrabold kc-title">{historyStats.avgWpm} WPM</span>
            </div>
            <div className="flex justify-between items-center kc-muted">
              <span>Average Accuracy:</span>
              <span
                className={`font-extrabold ${isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'}`}
              >
                {historyStats.avgAccuracy}%
              </span>
            </div>
            <div className="flex justify-between items-center kc-muted">
              <span>Active Streak:</span>
              <span className="font-extrabold text-amber-400">
                {weeklyActivity.streakDays} {weeklyActivity.streakDays === 1 ? 'Day' : 'Days'} Active
              </span>
            </div>
          </div>
        </div>

        {/* Recent Practice History Table (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-[28px] glass-card border">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Keyboard className="w-5 h-5 kc-accent-text" />
              <h2 className="text-base font-bold kc-title">Recent Practice Log</h2>
            </div>
            {onClearHistory && (
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs kc-muted hover:text-rose-400 flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset History</span>
              </button>
            )}
          </div>
          <p className="text-xs kc-muted mb-4">
            Detailed log of completed touch-typing curriculum screens
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b kc-divider kc-muted font-bold">
                  <th className="pb-2.5">Lesson Drill</th>
                  <th className="pb-2.5 text-center">Net WPM</th>
                  <th className="pb-2.5 text-center">Accuracy</th>
                  <th className="pb-2.5 text-center">Duration</th>
                  <th className="pb-2.5 text-right">XP Earned</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDarkNeon ? 'divide-[#00B8FF]/15' : 'divide-slate-100'}`}>
                {practiceHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs kc-muted">
                      No practice sessions recorded yet. Complete a drill to track your history.
                    </td>
                  </tr>
                ) : (
                  practiceHistory.slice(0, 6).map((session) => (
                    <tr
                      key={session.id}
                      className={`transition ${
                        isDarkNeon ? 'hover:bg-[#00B8FF]/10' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-2.5 pr-2">
                        <div className="font-bold kc-title">{session.lessonTitle}</div>
                        <div className="text-[10px] kc-muted">
                          {session.lessonId === 999
                            ? 'Custom Drill'
                            : session.levelNumber
                            ? `Lesson ${session.lessonId} • Level ${session.levelNumber}`
                            : `Lesson ${session.lessonId}`}
                        </div>
                      </td>
                      <td className="py-2.5 text-center font-extrabold kc-accent-text">
                        {session.wpm}
                      </td>
                      <td
                        className={`py-2.5 text-center font-bold ${
                          isDarkNeon ? 'text-[#00E59B]' : 'text-emerald-600'
                        }`}
                      >
                        {session.accuracy}%
                      </td>
                      <td className="py-2.5 text-center kc-muted font-medium">
                        {session.elapsedSeconds}s
                      </td>
                      <td className="py-2.5 text-right font-extrabold text-amber-400">
                        +{session.xpEarned} XP
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
