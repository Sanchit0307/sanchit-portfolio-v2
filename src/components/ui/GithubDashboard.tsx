import React, { useEffect, useState } from 'react';
import { initScrollAnimations } from '../../scripts/scrollAnimations';

interface Repo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  updated_at: string;
  fork: boolean;
}

interface UserProfile {
  login: string;
  name: string;
  avatar_url: string;
  html_url: string;
  public_repos: number;
  followers: number;
  following: number;
  bio: string | null;
}

interface ContributionDay {
  date: string;
  contributionCount: number;
  color: string;
  weekday: number;
}

interface ContributionWeek {
  contributionDays: ContributionDay[];
}

interface ContributionMonth {
  name: string;
  year: number;
  firstDay: string;
  totalWeeks: number;
}

interface ContributionCalendar {
  totalContributions: number;
  weeks: ContributionWeek[];
  months: ContributionMonth[];
}

export default function GithubDashboard() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [languages, setLanguages] = useState<{ name: string; count: number; percentage: number }[]>([]);
  const [totalStars, setTotalStars] = useState(0);
  const [totalForks, setTotalForks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Contributions state
  const [calendar, setCalendar] = useState<ContributionCalendar | null>(null);
  const [contributionsConfigured, setContributionsConfigured] = useState<boolean | null>(null);
  const [contributionsError, setContributionsError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number } | null>(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function fetchDashboardData() {
      const cacheKey = 'gh_data_Sanchit0307_v3';
      const cached = sessionStorage.getItem(cacheKey);
      let cachedData: any = null;

      if (cached) {
        try {
          cachedData = JSON.parse(cached);
          const isFresh = cachedData?.timestamp && Date.now() - cachedData.timestamp < 1000 * 60 * 5;

          // Hydrate immediately with cached data so the UI remains fluid
          if (cachedData.profile && cachedData.repos) {
            setProfile(cachedData.profile);
            setRepos(cachedData.repos);
            setLanguages(cachedData.languages || []);
            setTotalStars(cachedData.totalStars || 0);
            setTotalForks(cachedData.totalForks || 0);
            setCalendar(cachedData.calendar || null);
            setContributionsConfigured(cachedData.contributionsConfigured ?? null);
            setLoading(false);
            setTimeout(() => initScrollAnimations(), 60);
          }

          // If still fresh (< 5 minutes), do not trigger an unnecessary network request
          if (isFresh) {
            return;
          }
        } catch {
          sessionStorage.removeItem(cacheKey);
          cachedData = null;
        }
      }

      try {
        // Fetch Public GitHub REST data & Server Contributions API in parallel
        const [userRes, reposRes, contribRes] = await Promise.all([
          fetch('https://api.github.com/users/Sanchit0307', {
            headers: { Accept: 'application/vnd.github.v3+json' },
            signal: controller.signal,
          }),
          fetch('https://api.github.com/users/Sanchit0307/repos?sort=updated&per_page=30', {
            headers: { Accept: 'application/vnd.github.v3+json' },
            signal: controller.signal,
          }),
          fetch('/api/contributions.json', {
            signal: controller.signal,
          }),
        ]);

        if (userRes.status === 403 || reposRes.status === 403) {
          throw new Error('GitHub API rate limit reached (60 req/hr). Please visit the GitHub profile directly.');
        }

        if (!userRes.ok || !reposRes.ok) {
          throw new Error(`Failed to load GitHub data (HTTP ${userRes.status}/${reposRes.status})`);
        }

        const userData: UserProfile = await userRes.json();
        const reposData: Repo[] = await reposRes.json();

        // Parse contribution response, preserving cached calendar if upstream has transient error
        let calendarData: ContributionCalendar | null = cachedData?.calendar || null;
        let isConfigured: boolean = cachedData?.contributionsConfigured ?? false;

        if (contribRes.ok) {
          const contribJson = await contribRes.json();
          if (contribJson.configured && contribJson.calendar) {
            calendarData = contribJson.calendar;
            isConfigured = true;
          } else if (contribJson.configured === false) {
            if (!calendarData) {
              isConfigured = false;
            }
          } else if (contribJson.error) {
            setContributionsError(contribJson.error);
          }
        }

        // Calculate language distribution
        const langCounts: Record<string, number> = {};
        let totalLangRepos = 0;
        let stars = 0;
        let forks = 0;

        reposData.forEach((repo) => {
          stars += repo.stargazers_count;
          forks += repo.forks_count;
          if (repo.language) {
            langCounts[repo.language] = (langCounts[repo.language] || 0) + 1;
            totalLangRepos++;
          }
        });

        const langArray = Object.entries(langCounts)
          .map(([name, count]) => ({
            name,
            count,
            percentage: Math.round((count / (totalLangRepos || 1)) * 100),
          }))
          .sort((a, b) => b.count - a.count);

        if (!isMounted) return;

        setProfile(userData);
        setRepos(reposData);
        setLanguages(langArray);
        setTotalStars(stars);
        setTotalForks(forks);
        setCalendar(calendarData);
        setContributionsConfigured(isConfigured);
        setLoading(false);
        setTimeout(() => initScrollAnimations(), 60);

        // Cache in session storage with fresh timestamp
        sessionStorage.setItem(
          cacheKey,
          JSON.stringify({
            timestamp: Date.now(),
            profile: userData,
            repos: reposData,
            languages: langArray,
            totalStars: stars,
            totalForks: forks,
            calendar: calendarData,
            contributionsConfigured: isConfigured,
          })
        );
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        if (!cachedData) {
          setError(err.message || 'Unable to fetch engineering data.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchDashboardData();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const getIntensityClass = (count: number) => {
    if (count === 0) return 'bg-[#ebedf0] dark:bg-[#161b22] border border-[var(--color-border)]/40';
    if (count <= 2) return 'bg-[#9be9a8] dark:bg-[#0e4429]';
    if (count <= 5) return 'bg-[#40c463] dark:bg-[#006d32]';
    if (count <= 9) return 'bg-[#30a14e] dark:bg-[#26a641]';
    return 'bg-[#216e39] dark:bg-[#39d353]';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="space-y-12 sm:space-y-14 animate-pulse" aria-busy="true" aria-label="Loading GitHub dashboard">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-[var(--color-border)] pb-10 sm:pb-12 border-b border-[var(--color-border)]">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="lg:px-8 lg:first:pl-0 lg:last:pr-0 space-y-3">
              <div className="h-3 w-28 rounded bg-[var(--color-muted)]" />
              <div className="h-10 w-16 rounded bg-[var(--color-muted)]" />
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="h-6 w-64 rounded bg-[var(--color-muted)]" />
          <div className="h-56 rounded-2xl border border-[var(--color-border)] bg-[var(--color-muted)]" />
        </div>
        <div className="space-y-4 pt-8 border-t border-[var(--color-border)]">
          <div className="h-5 w-48 rounded bg-[var(--color-muted)]" />
          <div className="h-2.5 w-full rounded-full bg-[var(--color-muted)]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10 pt-8 border-t border-[var(--color-border)]">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="pt-5 border-t border-[var(--color-border)] space-y-3">
              <div className="h-4 w-36 rounded bg-[var(--color-muted)]" />
              <div className="h-10 w-full rounded bg-[var(--color-muted)]" />
              <div className="h-3 w-2/3 rounded bg-[var(--color-muted)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 sm:p-8 rounded-2xl border border-[var(--color-border)] border-l-2 border-l-amber-500 bg-[var(--color-surface)] space-y-4 max-w-2xl">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-primary)]">
          <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true"></span>
          <span>GitHub API Notice</span>
        </div>
        <p className="text-sm sm:text-[15px] text-[var(--color-secondary)] leading-[1.65]">
          {error}
        </p>
        <div className="pt-1">
          <a
            href="https://github.com/Sanchit0307"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary arrow-shift arrow-shift-ne text-xs"
          >
            <span>View Profile Directly on GitHub</span>
            <span className="arrow-glyph" aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Section A: Overview Repository Statistics (Open architectural hairline strip) */}
      <section className="pb-10 sm:pb-12 border-b border-[var(--color-border)]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 lg:gap-0 lg:divide-x lg:divide-[var(--color-border)]">
          <div className="lg:pr-8">
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.1em] text-[var(--color-secondary)] block">
              Public Repositories
            </span>
            <span className="tabular-nums-ui text-4xl sm:text-5xl font-medium tracking-[-0.035em] text-[var(--color-primary)] mt-2 block leading-none">
              {profile?.public_repos ?? repos.length}
            </span>
          </div>

          <div className="lg:px-8">
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.1em] text-[var(--color-secondary)] block">
              Total Stars
            </span>
            <span className="tabular-nums-ui text-4xl sm:text-5xl font-medium tracking-[-0.035em] text-[var(--color-primary)] mt-2 block leading-none">
              {totalStars}
            </span>
          </div>

          <div className="lg:px-8">
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.1em] text-[var(--color-secondary)] block">
              Total Forks
            </span>
            <span className="tabular-nums-ui text-4xl sm:text-5xl font-medium tracking-[-0.035em] text-[var(--color-primary)] mt-2 block leading-none">
              {totalForks}
            </span>
          </div>

          <div className="lg:pl-8">
            <span className="text-[11px] sm:text-xs font-mono uppercase tracking-[0.1em] text-[var(--color-secondary)] block">
              Languages Used
            </span>
            <span className="tabular-nums-ui text-4xl sm:text-5xl font-medium tracking-[-0.035em] text-[var(--color-primary)] mt-2 block leading-none">
              {languages.length}
            </span>
          </div>
        </div>
      </section>

      {/* Section B: Genuine GitHub Contribution Heatmap */}
      <section className="py-12 sm:py-16 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <span className="font-mono tabular-nums-ui font-medium text-[var(--color-accent)]" aria-hidden="true">
                / 01
              </span>
              <span className="font-sans font-medium text-[var(--color-primary)] tracking-tight">
                Contribution Activity
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-[var(--color-primary)] leading-tight">
                Contribution Calendar
              </h2>
              {calendar && (
                <span className="tabular-nums-ui text-xs font-mono font-medium px-3 py-1 rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] border border-[var(--color-accent)]/30">
                  {calendar.totalContributions} contributions in the last 12 months
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--color-secondary)]">
              Refreshed periodically via official GitHub GraphQL API.
            </p>
          </div>

          <a
            href="https://github.com/Sanchit0307"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary arrow-shift arrow-shift-ne text-xs sm:text-sm shrink-0 self-start sm:self-auto"
          >
            <span>GitHub Profile</span>
            <span className="arrow-glyph text-xs" aria-hidden="true">↗</span>
          </a>
        </div>

        {contributionsConfigured && calendar ? (
          <div className="p-5 sm:p-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] space-y-4">
            {/* Heatmap Tooltip readout */}
            <div className="min-h-5 text-xs font-mono text-[var(--color-secondary)] flex flex-wrap items-center justify-between gap-2">
              <span className="tabular-nums-ui">
                {hoveredDay ? (
                  <strong className="text-[var(--color-primary)] font-medium">
                    {hoveredDay.count} contribution{hoveredDay.count === 1 ? '' : 's'} on {formatDate(hoveredDay.date)}
                  </strong>
                ) : (
                  'Hover over any day to inspect contribution counts.'
                )}
              </span>

              {/* Legend */}
              <div className="flex items-center gap-1.5 text-[11px] shrink-0">
                <span>Less</span>
                <span className="w-3 h-3 rounded-[2px] bg-[#ebedf0] dark:bg-[#161b22] border border-[var(--color-border)]/50" />
                <span className="w-3 h-3 rounded-[2px] bg-[#9be9a8] dark:bg-[#0e4429]" />
                <span className="w-3 h-3 rounded-[2px] bg-[#40c463] dark:bg-[#006d32]" />
                <span className="w-3 h-3 rounded-[2px] bg-[#30a14e] dark:bg-[#26a641]" />
                <span className="w-3 h-3 rounded-[2px] bg-[#216e39] dark:bg-[#39d353]" />
                <span>More</span>
              </div>
            </div>

            {/* Scrollable Heatmap Grid (scrolls strictly inside its own container) */}
            <div className="overflow-x-auto pb-2 pt-1 max-w-full">
              <div className="min-w-[760px] select-none">
                {/* Month labels */}
                <div className="flex text-[11px] font-mono text-[var(--color-secondary)] pl-11 mb-1.5 gap-[12px]">
                  {calendar.months.map((m, idx) => (
                    <span key={idx} style={{ width: `${Math.max(m.totalWeeks * 14, 28)}px` }} className="truncate">
                      {m.name}
                    </span>
                  ))}
                </div>

                {/* Day Grid with Weekday Labels */}
                <div className="flex gap-1 items-start">
                  {/* Weekday indicators (Mon, Wed, Fri) aligned 1:1 with grid rows */}
                  <div className="flex flex-col gap-[3.5px] pr-2 text-[10px] font-mono text-[var(--color-secondary)]/70 text-right w-9 shrink-0 select-none">
                    <span className="w-full h-3 sm:h-3.5 invisible" aria-hidden="true">Sun</span>
                    <span className="w-full h-3 sm:h-3.5 flex items-center justify-end">Mon</span>
                    <span className="w-full h-3 sm:h-3.5 invisible" aria-hidden="true">Tue</span>
                    <span className="w-full h-3 sm:h-3.5 flex items-center justify-end">Wed</span>
                    <span className="w-full h-3 sm:h-3.5 invisible" aria-hidden="true">Thu</span>
                    <span className="w-full h-3 sm:h-3.5 flex items-center justify-end">Fri</span>
                    <span className="w-full h-3 sm:h-3.5 invisible" aria-hidden="true">Sat</span>
                  </div>

                  {/* 53 Columns of Weeks */}
                  <div className="flex gap-[3.5px]">
                    {calendar.weeks.map((week, wIdx) => (
                      <div key={wIdx} className="flex flex-col gap-[3.5px]">
                        {week.contributionDays.map((day, dIdx) => {
                          if (!day.date) {
                            return (
                              <div
                                key={dIdx}
                                className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-[2px] opacity-0 pointer-events-none"
                                aria-hidden="true"
                              />
                            );
                          }
                          return (
                            <div
                              key={dIdx}
                              onMouseEnter={() => setHoveredDay({ date: day.date, count: day.contributionCount })}
                              onMouseLeave={() => setHoveredDay(null)}
                              title={`${day.contributionCount} contributions on ${formatDate(day.date)}`}
                              className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-[2px] cursor-pointer transition-transform hover:scale-125 ${getIntensityClass(
                                day.contributionCount
                              )}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Clear Setup Instructions if no token configured */
          <div className="p-6 sm:p-7 rounded-2xl border border-[var(--color-border)] border-l-2 border-l-[var(--color-accent)] bg-[var(--color-surface)] space-y-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--color-primary)]">
              <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true"></span>
              <span>GitHub Contribution Graph — Server-Side Setup</span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--color-secondary)] leading-relaxed max-w-3xl">
              To render genuine live contribution calendar data over the last 12 months, the GitHub GraphQL API requires an authenticated server-side token.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono pt-1">
              <div className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] space-y-1.5">
                <span className="font-semibold text-[var(--color-primary)] block">Local Development (.env.local)</span>
                <code className="text-[11px] block text-[var(--color-secondary)] select-all">
                  GITHUB_TOKEN=ghp_yourPersonalAccessToken
                </code>
              </div>

              <div className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] space-y-1.5">
                <span className="font-semibold text-[var(--color-primary)] block">Production (Vercel)</span>
                <span className="text-[11px] text-[var(--color-secondary)] block">
                  Project Settings &gt; Environment Variables &gt; Add GITHUB_TOKEN
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <a
                href="https://github.com/Sanchit0307"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary arrow-shift arrow-shift-ne text-xs"
              >
                <span>View Contribution Activity on GitHub</span>
                <span className="arrow-glyph text-[10px]" aria-hidden="true">↗</span>
              </a>
              <span className="text-[11px] text-[var(--color-secondary)] font-mono">
                No simulated data substituted
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Section C: Language Distribution (Open editorial breakdown row) */}
      {languages.length > 0 && (
        <section className="py-10 sm:py-12 border-t border-[var(--color-border)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <span className="font-mono tabular-nums-ui font-medium text-[var(--color-accent)]" aria-hidden="true">
                  / 02
                </span>
                <span className="font-sans font-medium text-[var(--color-primary)] tracking-tight">
                  Language Distribution
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.025em] text-[var(--color-primary)]">
                Primary Languages
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--color-secondary)]">
              Based on active public repositories
            </span>
          </div>

          {/* Stacked Bar */}
          <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-[2px] bg-[var(--color-muted)]">
            {languages.map((l, i) => {
              const colors = ['#3178C6', '#F7DF1E', '#E34F26', '#3572A5', '#61DAFB', '#5FA04E'];
              const color = colors[i % colors.length];
              return (
                <div
                  key={l.name}
                  style={{ width: `${l.percentage}%`, backgroundColor: color }}
                  title={`${l.name}: ${l.percentage}% (${l.count} repos)`}
                  className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                />
              );
            })}
          </div>

          {/* Tabular Legend */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-x-6 gap-y-3 pt-1 text-xs sm:text-sm">
            {languages.map((l, i) => {
              const colors = ['#3178C6', '#F7DF1E', '#E34F26', '#3572A5', '#61DAFB', '#5FA04E'];
              const color = colors[i % colors.length];
              return (
                <div key={l.name} className="flex items-center justify-between sm:justify-start gap-2.5 py-1 border-b border-[var(--color-border)]/60 sm:border-b-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} aria-hidden="true" />
                    <span className="text-[var(--color-primary)] font-medium truncate">{l.name}</span>
                  </div>
                  <span className="tabular-nums-ui text-[var(--color-secondary)] font-mono text-xs shrink-0">
                    {l.percentage}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section D: Featured Public Repositories (Full-bleed --bg-band, flush into dark Footer) */}
      <section className="full-bleed-band border-t border-[var(--color-border)] pt-14 sm:pt-16 pb-20 sm:pb-24 -mb-10 sm:-mb-16 lg:-mb-20 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm">
              <span className="font-mono tabular-nums-ui font-medium text-[var(--color-accent)]" aria-hidden="true">
                / 03
              </span>
              <span className="font-sans font-medium text-[var(--color-primary)] tracking-tight">
                Repositories
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-[var(--color-primary)]">
              Featured Public Repositories
            </h2>
            <p className="text-sm text-[var(--color-secondary)]">
              Live repository metrics synchronized via GitHub API.
            </p>
          </div>

          <a
            href="https://github.com/Sanchit0307?tab=repositories"
            target="_blank"
            rel="noopener noreferrer"
            className="link-underline arrow-shift arrow-shift-ne text-xs sm:text-sm font-medium text-[var(--color-secondary)] hover:text-[var(--color-primary)] transition-colors inline-flex items-center gap-1 py-0.5 self-start sm:self-auto"
          >
            <span>All Repositories</span>
            <span className="arrow-glyph text-xs" aria-hidden="true">↗</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 lg:gap-x-10 gap-y-10">
          {repos.slice(0, 6).map((repo, idx) => (
            <a
              key={repo.id}
              href={repo.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group arrow-shift arrow-shift-ne pt-5 border-t border-[var(--color-border-strong)] hover:border-[var(--color-accent)] transition-colors flex flex-col justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] rounded-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono tabular-nums-ui text-xs font-medium text-[var(--color-accent)]">
                    0{idx + 1}
                  </span>
                  <span className="arrow-glyph text-xs sm:text-sm text-[var(--color-secondary)] group-hover:text-[var(--color-accent)] transition-colors shrink-0" aria-hidden="true">
                    ↗
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-medium tracking-[-0.015em] text-[var(--color-primary)] group-hover:underline truncate">
                  {repo.name}
                </h3>

                <p className="text-sm sm:text-[15px] text-[var(--color-secondary)] line-clamp-2 min-h-[2.75rem] leading-[1.6]">
                  {repo.description || 'Public GitHub repository by Sanchit Marwah.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-[var(--color-secondary)] font-mono tabular-nums-ui mt-5 pt-3 border-t border-[var(--color-border)]/70">
                <div className="flex items-center gap-3">
                  {repo.language && (
                    <span className="flex items-center gap-1.5 text-[var(--color-primary)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-accent)]" aria-hidden="true" />
                      <span>{repo.language}</span>
                    </span>
                  )}
                  <span>★ {repo.stargazers_count}</span>
                  <span>⑂ {repo.forks_count}</span>
                </div>
                <span className="whitespace-nowrap">
                  Updated {new Date(repo.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
