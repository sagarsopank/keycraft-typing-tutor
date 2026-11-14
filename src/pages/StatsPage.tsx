import React, { useId, useMemo, useState } from 'react';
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
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { TypingStats, PracticeSession } from '../types';
import { getPerformanceRating } from '../utils/typingLogic';
import { cn } from '@/src/lib/utils';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Separator } from '@/src/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/src/components/ui/table';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/src/components/ui/chart';

interface StatsPageProps {
  stats: TypingStats;
  practiceHistory: PracticeSession[];
  onPracticeWeakKeys: () => void;
  onNavigateToPractice: () => void;
  onClearHistory?: () => void;
}

const PROGRESS_CHART_CONFIG = {
  wpm: {
    label: 'Speed (WPM)',
    color: 'var(--chart-1)'
  },
  accuracy: {
    label: 'Accuracy (%)',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig;

export const StatsPage: React.FC<StatsPageProps> = ({
  stats,
  practiceHistory,
  onPracticeWeakKeys,
  onNavigateToPractice,
  onClearHistory
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const rawUid = useId().replace(/:/g, '');
  const fillWpmId = `fill-wpm-${rawUid}`;
  const fillAccuracyId = `fill-acc-${rawUid}`;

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
        latestWpm: 0,
        avgAccuracy: 0,
        totalTimeMinutes: 0,
        totalTests: 0,
        bestWpm: stats.wpm
      };
    }
    const sortedNewestFirst = [...practiceHistory].sort((a, b) => b.timestamp - a.timestamp);
    const totalWpm = practiceHistory.reduce((acc, s) => acc + s.wpm, 0);
    const totalAcc = practiceHistory.reduce((acc, s) => acc + s.accuracy, 0);
    const totalTimeSec = practiceHistory.reduce((acc, s) => acc + s.elapsedSeconds, 0);
    const maxWpm = practiceHistory.reduce((best, s) => Math.max(best, s.wpm), stats.wpm);

    return {
      avgWpm: Math.round(totalWpm / practiceHistory.length),
      latestWpm: sortedNewestFirst[0]?.wpm ?? 0,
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

  // Chart data strictly ascending oldest -> newest across recent sessions
  const chartSessions = useMemo(() => {
    return [...practiceHistory]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-10);
  }, [practiceHistory]);

  const progressChartData = useMemo(
    () =>
      chartSessions.map((session, idx) => ({
        sessionOrder: `#${idx + 1}`,
        dateLabel: Number.isFinite(session.timestamp)
          ? new Date(session.timestamp).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric'
            })
          : `#${idx + 1}`,
        lessonTitle: session.lessonTitle,
        wpm: session.wpm,
        accuracy: session.accuracy
      })),
    [chartSessions]
  );

  const isLiveDrill = stats.elapsedSeconds > 0 || stats.typedCount > 0;

  return (
    <div className="kc-stats-page w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-6 pb-24 animate-fadeIn flex flex-col gap-6">
      {/* Top Breadcrumb & Return to Practice Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onNavigateToPractice}
          className="rounded-[10px] border border-border bg-card text-foreground hover:bg-accent font-semibold"
        >
          <ArrowLeft data-icon="inline-start" className="text-muted-foreground" />
          Return to Practice
        </Button>

        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <Activity className="size-4 text-foreground" />
          <span>Live Typing Analytics</span>
          <span>•</span>
          <span>Updated Real-Time</span>
        </div>
      </div>

      {/* Hero Header Section with Level & XP */}
      <Card className="bg-[var(--kc-surface-sand)] border border-[var(--kc-border-firm)] rounded-[22px] py-6 shadow-none">
        <CardContent className="px-6 sm:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl flex flex-col gap-2">
            <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1 rounded-[10px] bg-card border border-border text-foreground">
              <Trophy className="size-3.5 fill-current" />
              <span>Typing Mastery Dashboard</span>
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--kc-color-1)] tracking-tight">
              Performance &amp; Detailed Analytics
            </h1>
            <p className="text-sm sm:text-base text-[var(--kc-color-2)] leading-relaxed">
              Track your speed milestones, accuracy consistency, keystroke cadence, and identify
              troubled keys to achieve effortless touch-typing speed.
            </p>
          </div>

          {/* Gamified Level Card */}
          <Card className="w-full lg:w-72 border border-[var(--kc-border-firm)] bg-card rounded-[16px] py-4 gap-2.5 shrink-0 shadow-none">
            <CardContent className="px-5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="size-5 text-foreground" />
                  <span className="font-extrabold text-base text-foreground">
                    Level {userLevel} Typist
                  </span>
                </div>
                <Badge variant="outline" className="font-extrabold text-xs rounded-[6px] tabular-nums">
                  {stats.xp} XP
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground font-medium">
                {100 - xpIntoCurrentLevel} XP until Level {userLevel + 1}
              </div>
              <div className="w-full h-2.5 bg-background rounded-full overflow-hidden border border-border">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${currentLevelProgress}%` }}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Rating:</span>
                <span className="font-bold text-foreground">{rating.title}</span>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>

      {/* 6 Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <Card className="bg-card border border-border rounded-[16px] py-4 shadow-none">
          <CardContent className="px-4 flex flex-col justify-between gap-1 h-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Zap className="size-4 text-foreground shrink-0" />
              <span>{isLiveDrill ? 'Net Speed' : 'Avg Speed'}</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
              {isLiveDrill ? stats.wpm : historyStats.avgWpm}
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isLiveDrill ? (
                <>
                  Raw: <span className="font-bold text-foreground">{stats.rawWpm}</span> WPM
                </>
              ) : (
                <>
                  Latest: <span className="font-bold text-foreground">{historyStats.latestWpm}</span>{' '}
                  WPM
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-[16px] py-4 shadow-none">
          <CardContent className="px-4 flex flex-col justify-between gap-1 h-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Target className="size-4 text-[var(--kc-success)] shrink-0" />
              <span>{isLiveDrill ? 'Accuracy' : 'Avg Accuracy'}</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight text-[var(--kc-success)] tabular-nums">
              {isLiveDrill ? stats.accuracy : historyStats.avgAccuracy}%
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isLiveDrill
                ? `${stats.errorCount} ${stats.errorCount === 1 ? 'error' : 'errors'}`
                : `${historyStats.totalTests} ${historyStats.totalTests === 1 ? 'session' : 'sessions'}`}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-[16px] py-4 shadow-none">
          <CardContent className="px-4 flex flex-col justify-between gap-1 h-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <TrendingUp className="size-4 text-foreground shrink-0" />
              <span>Best Speed</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
              {historyStats.bestWpm}
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">Peak session WPM</div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-[16px] py-4 shadow-none">
          <CardContent className="px-4 flex flex-col justify-between gap-1 h-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Flame className="size-4 text-foreground fill-current shrink-0" />
              <span>{isLiveDrill ? 'Max Streak' : 'Active Streak'}</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
              {isLiveDrill ? stats.maxStreak : `${weeklyActivity.streakDays}d`}
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isLiveDrill ? 'Flawless keystrokes' : 'Consecutive active days'}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-[16px] py-4 shadow-none">
          <CardContent className="px-4 flex flex-col justify-between gap-1 h-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Clock className="size-4 text-foreground shrink-0" />
              <span>{isLiveDrill ? 'Time Typed' : 'Total Time'}</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
              {isLiveDrill
                ? `${Math.max(1, Math.round(stats.elapsedSeconds))}s`
                : `${historyStats.totalTimeMinutes}m`}
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">
              {isLiveDrill ? `Total: ${historyStats.totalTimeMinutes}m` : 'Cumulative practice'}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border border-border rounded-[16px] py-4 shadow-none">
          <CardContent className="px-4 flex flex-col justify-between gap-1 h-full">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <CheckCircle2 className="size-4 text-[var(--kc-success)] shrink-0" />
              <span>Tests Taken</span>
            </div>
            <div className="text-3xl font-extrabold tracking-tight text-foreground tabular-nums">
              {historyStats.totalTests}
            </div>
            <div className="text-[11px] text-muted-foreground font-medium">Drills recorded</div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts & Troubled Keys 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* WPM & Accuracy Progress Chart (2 columns) */}
        <Card className="lg:col-span-2 bg-card border border-border rounded-[16px] py-5 shadow-none">
          <CardHeader className="px-6 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="size-5 kc-accent-text shrink-0" />
              <CardTitle className="text-base font-bold text-foreground">
                WPM & Accuracy Progress
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Touch-typing velocity (WPM) and accuracy (%) across your recent sessions
            </CardDescription>
            <CardAction>
              <Badge variant="secondary" className="font-bold text-xs tabular-nums">
                Avg: {historyStats.avgWpm} WPM • {historyStats.avgAccuracy}%
              </Badge>
            </CardAction>
          </CardHeader>

          <CardContent className="px-6">
            <div className="w-full rounded-2xl p-3 sm:p-4 border border-border bg-muted/45">
              {progressChartData.length >= 2 ? (
                <ChartContainer
                  config={PROGRESS_CHART_CONFIG}
                  aria-label={`WPM and accuracy progression across ${progressChartData.length} recent sessions`}
                  className="aspect-auto h-[230px] sm:h-[250px] w-full"
                >
                  <AreaChart
                    data={progressChartData}
                    margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id={fillWpmId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-wpm)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--color-wpm)" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id={fillAccuracyId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--color-accuracy)" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="var(--color-accuracy)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="4 4" />
                    <XAxis
                      dataKey="dateLabel"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      yAxisId="wpm"
                      tickLine={false}
                      axisLine={false}
                      width={34}
                      domain={[0, 'auto']}
                    />
                    <YAxis
                      yAxisId="accuracy"
                      orientation="right"
                      domain={[0, 100]}
                      tickLine={false}
                      axisLine={false}
                      width={38}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <ChartTooltip
                      cursor={false}
                      content={
                        <ChartTooltipContent
                          indicator="dot"
                          labelFormatter={(_value, payload) => {
                            const row = payload?.[0]?.payload as
                              | { lessonTitle?: string; dateLabel?: string }
                              | undefined;
                            return row?.lessonTitle
                              ? `${row.lessonTitle} (${row.dateLabel ?? ''})`
                              : String(_value ?? '');
                          }}
                        />
                      }
                    />
                    <Area
                      yAxisId="wpm"
                      dataKey="wpm"
                      type="monotone"
                      isAnimationActive={false}
                      fill={`url(#${fillWpmId})`}
                      stroke="var(--color-wpm)"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      yAxisId="accuracy"
                      dataKey="accuracy"
                      type="monotone"
                      isAnimationActive={false}
                      fill={`url(#${fillAccuracyId})`}
                      stroke="var(--color-accuracy)"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                  </AreaChart>
                </ChartContainer>
              ) : (
                <div className="py-10 px-4 text-center flex flex-col items-center gap-3">
                  <p className="text-sm text-muted-foreground max-w-md">
                    Complete at least two practice drills to plot your WPM (solid) and accuracy (dashed) progress over time.
                  </p>
                  <Button type="button" size="sm" onClick={onNavigateToPractice} className="rounded-lg min-h-10 px-4 font-semibold">
                    Start Practicing
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Troubled Keys & Accuracy Heatmap (1 column) */}
        <Card className="bg-card border border-border rounded-[16px] py-5 flex flex-col justify-between shadow-none">
          <CardHeader className="px-6 pb-2">
            <div className="flex items-center gap-2">
              <Target className="size-5 text-[var(--kc-danger)] shrink-0" />
              <CardTitle className="text-base font-bold text-foreground">
                Troubled Keys Matrix
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Characters where typos or pauses occurred during practice sessions
            </CardDescription>
            <CardAction>
              <Badge variant="destructive" className="font-bold text-xs tabular-nums rounded-[6px]">
                {troubledKeysList.length} {troubledKeysList.length === 1 ? 'Key' : 'Keys'}
              </Badge>
            </CardAction>
          </CardHeader>

          <CardContent className="px-6 flex flex-col gap-4 flex-1 justify-between">
            {troubledKeysList.length === 0 ? (
              <div className="p-6 rounded-[16px] border border-border bg-accent/50 text-center my-2 flex flex-col items-center gap-1.5">
                <CheckCircle2 className="size-8 text-[var(--kc-success)]" />
                <div className="text-sm font-bold text-foreground">Zero Error Hotspots!</div>
                <div className="text-xs text-muted-foreground">
                  Your tactile keystroke accuracy is currently near flawless. Keep it up!
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {troubledKeysList.slice(0, 5).map(([key, count]) => {
                  const maxErrors = troubledKeysList[0][1] || 1;
                  const percent = Math.min(100, Math.round((count / maxErrors) * 100));
                  return (
                    <div
                      key={key}
                      className="p-2.5 rounded-[10px] border border-border bg-muted/45 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge
                          variant="outline"
                          className="size-7 rounded-[8px] font-mono font-extrabold text-sm justify-center border-destructive/40 text-destructive bg-destructive/10 p-0"
                        >
                          {key === ' ' ? '␣' : key === '\n' ? '↵' : key.toUpperCase()}
                        </Badge>
                        <div>
                          <span className="text-xs font-bold text-foreground">
                            Key &apos;{key === ' ' ? 'Space' : key === '\n' ? 'Enter' : key}&apos;
                          </span>
                          <span className="text-[10px] text-muted-foreground block">
                            {count} {count === 1 ? 'mistake' : 'mistakes'}
                          </span>
                        </div>
                      </div>

                      <div className="w-20 h-2 rounded-full overflow-hidden bg-muted border border-border">
                        <div
                          className="h-full bg-destructive rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {troubledKeysList.length > 0 && (
              <Button
                type="button"
                onClick={onPracticeWeakKeys}
                size="lg"
                className="w-full rounded-[10px] font-bold"
              >
                <Sparkles data-icon="inline-start" />
                Launch Targeted Drill For Weak Keys
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily & Weekly Summary + Recent History Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Activity Summary (1 col) */}
        <Card className="bg-card border border-border rounded-[16px] py-5 shadow-none">
          <CardHeader className="px-6 pb-2">
            <div className="flex items-center gap-2">
              <Calendar className="size-5 text-foreground shrink-0" />
              <CardTitle className="text-base font-bold text-foreground">
                Practice Streak & Activity
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Daily consistency ensures muscle memory permanence
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 flex flex-col gap-5">
            <div className="grid grid-cols-7 gap-2 text-center">
              {weeklyActivity.days.map((day) => (
                <div key={day.key} className="flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-bold text-muted-foreground">{day.label}</span>
                  <div
                    title={day.key}
                    className={cn(
                      'size-9 rounded-[10px] flex items-center justify-center font-bold text-xs border transition',
                      day.isToday && day.hasActivity
                        ? 'bg-primary text-primary-foreground border-primary shadow-none'
                        : day.hasActivity
                          ? 'bg-accent text-accent-foreground border-border'
                          : day.isToday
                            ? 'bg-secondary text-foreground border-primary/50'
                            : 'bg-muted/60 text-muted-foreground border-border'
                    )}
                  >
                    {day.hasActivity ? <CheckCircle2 className="size-4" /> : '•'}
                  </div>
                </div>
              ))}
            </div>

            <Separator />

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Weekly Average Speed:</span>
                <span className="font-extrabold text-foreground tabular-nums">
                  {historyStats.avgWpm} WPM
                </span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Average Accuracy:</span>
                <span className="font-extrabold text-[var(--kc-success)] tabular-nums">
                  {historyStats.avgAccuracy}%
                </span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Active Streak:</span>
                <span className="font-extrabold text-foreground tabular-nums">
                  {weeklyActivity.streakDays}{' '}
                  {weeklyActivity.streakDays === 1 ? 'Day' : 'Days'} Active
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Practice History Table (2 cols) */}
        <Card className="lg:col-span-2 bg-card border border-border rounded-[16px] py-5 shadow-none">
          <CardHeader className="px-6 pb-3">
            <div className="flex items-center gap-2">
              <Keyboard className="size-5 kc-accent-text shrink-0" />
              <CardTitle className="text-base font-bold text-foreground">
                Recent Practice Log
              </CardTitle>
            </div>
            <CardDescription className="text-xs">
              Detailed log of completed touch-typing curriculum screens
            </CardDescription>
            {onClearHistory && (
              <CardAction>
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      onClick={() => {
                        setConfirmClear(false);
                        onClearHistory();
                      }}
                    >
                      Confirm Reset
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setConfirmClear(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setConfirmClear(true)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <RotateCcw data-icon="inline-start" />
                    Reset History
                  </Button>
                )}
              </CardAction>
            )}
          </CardHeader>

          <CardContent className="px-6">
            <Table className="text-xs">
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground font-bold">Lesson Drill</TableHead>
                  <TableHead className="text-center text-muted-foreground font-bold">
                    Net WPM
                  </TableHead>
                  <TableHead className="text-center text-muted-foreground font-bold">
                    Accuracy
                  </TableHead>
                  <TableHead className="text-center text-muted-foreground font-bold">
                    Duration
                  </TableHead>
                  <TableHead className="text-right text-muted-foreground font-bold">
                    XP Earned
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {practiceHistory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                      No practice sessions recorded yet. Complete a drill to track your history.
                    </TableCell>
                  </TableRow>
                ) : (
                  practiceHistory.slice(0, 6).map((session) => (
                    <TableRow key={session.id} className="border-border">
                      <TableCell className="py-2.5 pr-2">
                        <div className="font-bold text-foreground">{session.lessonTitle}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {session.lessonId === 999
                            ? 'Custom Drill'
                            : session.levelNumber
                              ? `Lesson ${session.lessonId} • Level ${session.levelNumber}`
                              : `Lesson ${session.lessonId}`}
                        </div>
                      </TableCell>
                      <TableCell className="py-2.5 text-center font-extrabold kc-accent-text tabular-nums">
                        {session.wpm}
                      </TableCell>
                      <TableCell className="py-2.5 text-center font-bold kc-text-success tabular-nums">
                        {session.accuracy}%
                      </TableCell>
                      <TableCell className="py-2.5 text-center text-muted-foreground font-medium tabular-nums">
                        {session.elapsedSeconds}s
                      </TableCell>
                      <TableCell className="py-2.5 text-right font-extrabold kc-text-xp tabular-nums">
                        +{session.xpEarned} XP
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
