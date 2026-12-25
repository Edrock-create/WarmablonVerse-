import React, { useEffect, useState } from 'react';
import {
  Globe,
  X,
  Search,
  Star,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Clock,
  BookOpen,
  ExternalLink,
  Palette,
  Cpu,
} from 'lucide-react';
import { gameStore, type GameSnapshot } from '../store/gameStore';
import {
  getPagesForInterest,
  getWebPageById,
  INTEREST_LIST,
  INTERESTS,
  searchWebPages,
  WEB_PAGES,
  type InterestId,
  type WebPage,
} from '../mind/interests';
import { computeStageScores } from '../mind/designFramework';
import { soundEngine } from '../audio/soundEngine';
import { sceneTimer } from '../utils/sceneTimer';
import { DesignCorePanel } from './DesignCorePanel';
import { ComputerMemoryPanel } from './ComputerMemoryPanel';

export const ComputerBrowser: React.FC = () => {
  const [snap, setSnap] = useState<GameSnapshot>(() => gameStore.getSnapshot());
  const [query, setQuery] = useState('');
  const [searchHits, setSearchHits] = useState<WebPage[] | null>(null);

  useEffect(() => {
    return gameStore.subscribe(() => {
      setSnap(gameStore.getSnapshot());
    });
  }, []);

  useEffect(() => {
    if (!snap.browser.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        gameStore.closeBrowser();
        soundEngine.playUiClick(460);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap.browser.open]);

  if (!snap.browser.open) return null;

  const activePage = getWebPageById(snap.browser.activeSiteId);
  const interestMeta = INTERESTS[activePage.interest];
  const currentIdx = WEB_PAGES.findIndex((p) => p.id === activePage.id);

  const navigate = (siteId: string) => {
    soundEngine.unlock();
    soundEngine.playKeyClick();
    setSearchHits(null);
    gameStore.browseSite(siteId, true, sceneTimer.getElapsed());
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.unlock();
    soundEngine.playKeyClick();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchHits(null);
      return;
    }
    const hits = searchWebPages(trimmed);
    setSearchHits(hits);
    if (hits.length > 0) {
      gameStore.browseSite(hits[0].id, true, sceneTimer.getElapsed());
    }
  };

  const goPrev = () => {
    const prev = WEB_PAGES[(currentIdx - 1 + WEB_PAGES.length) % WEB_PAGES.length];
    navigate(prev.id);
  };

  const goNext = () => {
    const next = WEB_PAGES[(currentIdx + 1) % WEB_PAGES.length];
    navigate(next.id);
  };

  const goRandomFavorite = () => {
    soundEngine.unlock();
    soundEngine.playUiClick(620);
    setSearchHits(null);
    gameStore.browseNextForInterest(undefined, sceneTimer.getElapsed(), true);
  };

  const pickInterest = (id: InterestId) => {
    soundEngine.unlock();
    soundEngine.playUiClick(580);
    setSearchHits(null);
    const pages = getPagesForInterest(id);
    if (pages.length > 0) {
      const next = pages.find((p) => p.id !== activePage.id) ?? pages[0];
      gameStore.browseSite(next.id, true, sceneTimer.getElapsed());
    }
  };

  const relatedPages = WEB_PAGES.filter((p) => p.id !== activePage.id && p.interest === activePage.interest).concat(
    WEB_PAGES.filter((p) => p.id !== activePage.id && p.interest !== activePage.interest).slice(0, 3)
  );

  const designSummary = computeStageScores(snap.designCore, {
    lightLevel: snap.mind.lightLevel,
    harmony: snap.mind.harmony,
  });
  const isDesignApp = snap.browser.app === 'DESIGN';
  const isMemoryApp = snap.browser.app === 'MEMORY';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-[#070b11]/72 pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-xl border border-white/15 bg-[#0c121a] text-slate-100 shadow-2xl overflow-hidden">
        {/* Studio Computer Chrome: App Switcher + Address Bar */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 py-2 bg-[#121a25] border-b border-white/10">
          <div className="hidden sm:flex items-center gap-1.5 mr-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>

          {/* App Switcher: Memory | Web | Design QA */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#080c12] border border-white/10 shrink-0">
            <button
              onClick={() => {
                soundEngine.playUiClick(600);
                gameStore.setComputerApp('MEMORY');
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                isMemoryApp
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Cpu className="w-3 h-3" />
              <span>Memory</span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick(580);
                gameStore.setComputerApp('WEB');
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                !isDesignApp && !isMemoryApp
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Globe className="w-3 h-3" />
              <span>Web</span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick(620);
                gameStore.setComputerApp('DESIGN');
              }}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                isDesignApp
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Palette className="w-3 h-3" />
              <span>Design QA</span>
              <span
                className="text-[9px] font-bold tabular-nums ml-0.5"
                style={{ color: designSummary.classification.color }}
              >
                {designSummary.overallScore}
              </span>
            </button>
          </div>

          {!isDesignApp && !isMemoryApp ? (
            <>
              <button
                title="Previous page"
                onClick={goPrev}
                className="p-1 rounded hover:bg-white/10 text-slate-300"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                title="Next page"
                onClick={goNext}
                className="p-1 rounded hover:bg-white/10 text-slate-300"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                title="Browse favorite topic"
                onClick={goRandomFavorite}
                className="p-1 rounded hover:bg-white/10 text-cyan-300"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>

              <form onSubmit={handleSearch} className="flex-1 min-w-[140px] flex items-center gap-1.5 bg-[#090e15] border border-white/12 rounded-lg px-2.5 py-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={activePage.url}
                  className="flex-1 min-w-0 bg-transparent text-xs text-slate-100 placeholder:text-slate-400 outline-none"
                />
                <button type="submit" className="text-slate-400 hover:text-white" title="Search studio web">
                  <Search className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded bg-white/5 border border-white/10 text-[10px] text-slate-300 tabular-nums shrink-0">
                <BookOpen className="w-3 h-3 text-cyan-300" />
                <span>{snap.browser.pagesRead} read</span>
              </div>
            </>
          ) : isMemoryApp ? (
            <div className="flex-1 min-w-0 px-2 flex items-center gap-2 text-[11px] text-slate-300 truncate">
              <span className="font-semibold text-emerald-300 truncate">
                computer://memory-core
              </span>
              <span className="hidden md:inline text-slate-500">·</span>
              <span className="hidden md:inline text-slate-400 truncate">
                Player mind, activities, time &amp; weather stored in computer
              </span>
            </div>
          ) : (
            <div className="flex-1 min-w-0 px-2 flex items-center gap-2 text-[11px] text-slate-300 truncate">
              <span className="font-semibold text-amber-300 truncate">
                warmablon://design-core
              </span>
              <span className="hidden md:inline text-slate-500">·</span>
              <span className="hidden md:inline text-slate-400 truncate">
                Stored locally in studio computer
              </span>
            </div>
          )}

          <button
            title="Close Computer (Esc)"
            onClick={() => {
              soundEngine.playUiClick(460);
              gameStore.closeBrowser();
            }}
            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 transition-colors ml-auto sm:ml-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main View: Memory Core | Design Core QA | Studio Web */}
        {isMemoryApp ? (
          <ComputerMemoryPanel snap={snap} />
        ) : isDesignApp ? (
          <DesignCorePanel snap={snap} />
        ) : (
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Sidebar: Player Interests & History */}
          <aside className="sm:w-60 shrink-0 border-b sm:border-b-0 sm:border-r border-white/10 bg-[#0a1017] p-3 flex flex-col gap-3 overflow-y-auto max-h-48 sm:max-h-none">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Interests
                </span>
                <span className="text-[9px] text-slate-500">Star to prioritize</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {snap.mind.interests.map((item) => {
                  const meta = INTERESTS[item.id];
                  const isActive = activePage.interest === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border transition-colors ${
                        isActive
                          ? 'bg-white/10 border-white/25'
                          : 'bg-white/[0.03] border-white/5 hover:border-white/15'
                      }`}
                    >
                      <button
                        onClick={() => pickInterest(item.id)}
                        className="flex-1 min-w-0 text-left flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-slate-100 truncate">
                            {meta.shortLabel}
                          </span>
                          <span className="text-[9.5px] tabular-nums text-slate-400 shrink-0">
                            {item.affinity}%
                          </span>
                        </div>
                        <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{ width: `${item.affinity}%`, backgroundColor: meta.color }}
                          />
                        </div>
                      </button>
                      <button
                        title={item.favorite ? 'Remove favorite' : 'Favorite interest'}
                        onClick={() => {
                          soundEngine.unlock();
                          soundEngine.playUiClick(item.favorite ? 440 : 680);
                          gameStore.toggleFavoriteInterest(item.id);
                        }}
                        className="p-0.5 shrink-0"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            item.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-600 hover:text-slate-300'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hidden sm:flex flex-col gap-1.5 pt-2 border-t border-white/10">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <Clock className="w-3 h-3" />
                <span>Recent History</span>
              </div>
              {snap.browser.history.slice(0, 5).map((h, i) => (
                <button
                  key={`${h.siteId}-${i}`}
                  onClick={() => navigate(h.siteId)}
                  className="text-left px-2 py-1 rounded hover:bg-white/5 transition-colors"
                >
                  <div className="text-[10px] font-medium text-slate-200 truncate">{h.title}</div>
                  <div className="text-[9px] text-slate-500 truncate">{h.url.replace('https://', '')}</div>
                </button>
              ))}
            </div>
          </aside>

          {/* Main Browser Viewport */}
          <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4">
            {searchHits && searchHits.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-center flex flex-col items-center gap-2">
                <Search className="w-6 h-6 text-slate-500" />
                <p className="text-sm font-medium text-slate-200">No pages matched “{query}”</p>
                <p className="text-xs text-slate-400">
                  Try searching for lighting, architecture, Lusaka, ifisashi, push-ups, or kalimba.
                </p>
                <button
                  onClick={() => {
                    setQuery('');
                    setSearchHits(null);
                  }}
                  className="mt-2 px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-xs text-cyan-200"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <>
                {searchHits && searchHits.length > 0 && (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-400/25 text-xs text-cyan-200">
                    <span>
                      Showing {searchHits.length} result(s) for “{query}”
                    </span>
                    <button
                      onClick={() => {
                        setQuery('');
                        setSearchHits(null);
                      }}
                      className="text-[10px] underline hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                )}

                <article className="rounded-xl border border-white/10 bg-[#101824] overflow-hidden">
                  <div className="h-1.5 w-full" style={{ backgroundColor: interestMeta.color }} />
                  <div className="p-4 sm:p-5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                      <span
                        className="px-2 py-0.5 rounded font-semibold"
                        style={{
                          backgroundColor: `${interestMeta.color}22`,
                          color: interestMeta.color,
                        }}
                      >
                        {interestMeta.label}
                      </span>
                      <span className="text-slate-400">{activePage.tag}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-400 font-mono text-[10px]">{activePage.domain}</span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-semibold text-white leading-snug">
                      {activePage.title}
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {activePage.summary}
                    </p>

                    <ul className="space-y-2 pt-2 border-t border-white/10">
                      {activePage.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed">
                          <span
                            className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                            style={{ backgroundColor: interestMeta.color }}
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
                      <span className="text-[11px] text-slate-400">
                        Top Interest:{' '}
                        <strong className="text-slate-200">
                          {INTERESTS[snap.mind.topInterest].label}
                        </strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={goRandomFavorite}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-slate-100 transition-colors"
                        >
                          <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
                          <span>Next Topic</span>
                        </button>
                        {snap.action !== 'BROWSING' && (
                          <button
                            onClick={() => {
                              soundEngine.unlock();
                              soundEngine.playUiClick(600);
                              gameStore.commandStation('DESK');
                              gameStore.closeBrowser();
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>Send Player to Desk</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>

                {/* Related Pages Grid */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Explore More Pages
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {(searchHits && searchHits.length > 0 ? searchHits : relatedPages).slice(0, 4).map((p) => {
                      const pm = INTERESTS[p.interest];
                      return (
                        <button
                          key={p.id}
                          onClick={() => navigate(p.id)}
                          className="text-left p-3 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/20 transition-colors flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span style={{ color: pm.color }} className="font-semibold">
                              {pm.shortLabel} · {p.domain}
                            </span>
                            <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                          </div>
                          <span className="text-xs font-medium text-slate-100 line-clamp-2">{p.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Interest Chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {INTEREST_LIST.map((it) => (
                    <button
                      key={it.id}
                      onClick={() => pickInterest(it.id)}
                      className="px-2.5 py-1 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/10 text-[10.5px] text-slate-300"
                    >
                      {it.shortLabel}
                    </button>
                  ))}
                </div>
              </>
            )}
          </main>
        </div>
        )}
      </div>
    </div>
  );
};
