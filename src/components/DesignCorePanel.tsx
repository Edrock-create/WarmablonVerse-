import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Search,
  Save,
  Download,
  Trash2,
  RotateCcw,
  Layers,
  Cpu,
  FileText,
  Sparkles,
} from 'lucide-react';
import { gameStore, type GameSnapshot } from '../store/gameStore';
import {
  CORE_CAPABILITIES,
  DESIGN_CATEGORIES,
  DESIGN_STORAGE_KEY,
  INSPECTION_STAGES,
  QUALITY_SCORE_TIERS,
  TOTAL_DEFECT_RULES,
  WORKFLOW_STEPS,
  classifyDesignScore,
  computeStageScores,
} from '../mind/designFramework';
import { soundEngine } from '../audio/soundEngine';

type SubTab = 'ENGINE' | 'CHECKLIST' | 'CAPABILITIES' | 'REPORTS';

export const DesignCorePanel: React.FC<{ snap: GameSnapshot }> = ({ snap }) => {
  const [subTab, setSubTab] = useState<SubTab>('ENGINE');
  const [search, setSearch] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string>(DESIGN_CATEGORIES[0].id);

  const dc = snap.designCore;
  const { stageScores, overallScore, classification } = useMemo(
    () =>
      computeStageScores(dc, {
        lightLevel: snap.mind.lightLevel,
        harmony: snap.mind.harmony,
      }),
    [dc, snap.mind.lightLevel, snap.mind.harmony]
  );

  const flaggedSet = useMemo(() => new Set(dc.flaggedDefects), [dc.flaggedDefects]);
  const resolvedSet = useMemo(() => new Set(dc.resolvedDefects), [dc.resolvedDefects]);
  const activeFlagCount = dc.flaggedDefects.filter((k) => !resolvedSet.has(k)).length;

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return DESIGN_CATEGORIES;
    return DESIGN_CATEGORIES.map((cat) => {
      const catMatches = cat.title.toLowerCase().includes(q);
      const defects = catMatches
        ? cat.defects
        : cat.defects.filter((d) => d.toLowerCase().includes(q));
      return defects.length > 0 ? { ...cat, defects } : null;
    }).filter((c): c is NonNullable<typeof c> => c !== null);
  }, [search]);

  const activeCategory =
    DESIGN_CATEGORIES.find((c) => c.id === selectedCatId) ?? DESIGN_CATEGORIES[0];

  return (
    <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden bg-[#0b1018]">
      {/* Left Navigation Sidebar */}
      <aside className="sm:w-56 shrink-0 border-b sm:border-b-0 sm:border-r border-white/10 bg-[#090d14] p-3 flex flex-col gap-3 overflow-y-auto">
        {/* Live Score Card */}
        <div className="rounded-lg border border-white/10 bg-[#101722] p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400">
            <span>Quality Score</span>
            <span className="font-mono text-slate-500">15 STAGES</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums" style={{ color: classification.color }}>
              {overallScore}
            </span>
            <span className="text-[11px] font-semibold" style={{ color: classification.color }}>
              {classification.label}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${overallScore}%`, backgroundColor: classification.color }}
            />
          </div>
          <div className="flex items-center justify-between text-[9.5px] text-slate-400 pt-0.5 tabular-nums">
            <span className="text-amber-300">{activeFlagCount} open</span>
            <span className="text-emerald-300">{dc.resolvedDefects.length} fixed</span>
            <span>{TOTAL_DEFECT_RULES} rules</span>
          </div>
        </div>

        {/* Section Tabs */}
        <nav className="grid grid-cols-4 sm:grid-cols-1 gap-1">
          {[
            { id: 'ENGINE' as SubTab, label: 'Inspection Engine', short: 'Engine', icon: Layers },
            { id: 'CHECKLIST' as SubTab, label: '16 Categories', short: 'Defects', icon: AlertTriangle },
            { id: 'CAPABILITIES' as SubTab, label: '20 Capabilities', short: 'Caps', icon: Cpu },
            { id: 'REPORTS' as SubTab, label: `Saved Reports (${dc.reports.length})`, short: 'Reports', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  soundEngine.playUiClick(540);
                  setSubTab(tab.id);
                }}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors border ${
                  active
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-white/[0.02] border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">{tab.label}</span>
                <span className="sm:hidden">{tab.short}</span>
              </button>
            );
          })}
        </nav>

        {/* Operating Actions */}
        <div className="hidden sm:flex flex-col gap-1.5 mt-auto pt-2 border-t border-white/10">
          <button
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playGoalChime();
              gameStore.runLiveStudioAudit();
            }}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Run Live Audit</span>
          </button>
          <button
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playGoalChime();
              gameStore.saveDesignReport();
            }}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save QA Report</span>
          </button>
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() => {
                soundEngine.playUiClick(600);
                gameStore.exportDesignCoreJson();
              }}
              className="flex items-center justify-center gap-1 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] text-slate-200"
            >
              <Download className="w-3 h-3" />
              <span>Export</span>
            </button>
            <button
              onClick={() => {
                soundEngine.playUiClick(440);
                gameStore.resetDesignAudit();
              }}
              className="flex items-center justify-center gap-1 py-1 rounded-md bg-white/5 hover:bg-rose-500/20 border border-white/10 text-[10px] text-slate-300 hover:text-rose-200"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>
          <div className="text-[9px] text-slate-500 font-mono truncate pt-1" title={DESIGN_STORAGE_KEY}>
            DB: {DESIGN_STORAGE_KEY}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-4">
        {/* Project Header + Operating Principle Pipeline */}
        <div className="rounded-xl border border-white/10 bg-[#101722] p-3.5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex-1 min-w-[180px]">
              <div className="text-[9.5px] uppercase tracking-wider text-amber-300 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Warmablon Graphic Designer · QA Core</span>
              </div>
              <input
                type="text"
                value={dc.activeProject}
                onChange={(e) => gameStore.setDesignProject(e.target.value)}
                className="w-full mt-0.5 bg-transparent text-sm font-semibold text-white outline-none border-b border-transparent focus:border-amber-400/50"
              />
            </div>
            <div className="flex sm:hidden items-center gap-1.5">
              <button
                onClick={() => {
                  soundEngine.playGoalChime();
                  gameStore.runLiveStudioAudit();
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500 text-[11px] font-semibold text-slate-950 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>Audit</span>
              </button>
              <button
                onClick={() => {
                  soundEngine.playGoalChime();
                  gameStore.saveDesignReport();
                }}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-[11px] font-medium text-white flex items-center gap-1"
              >
                <Save className="w-3 h-3" />
                <span>Save</span>
              </button>
              <button
                onClick={() => gameStore.exportDesignCoreJson()}
                className="p-1.5 rounded-lg bg-white/10 text-slate-200"
                title="Export JSON"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Operating Principle: DETECT -> ANALYSE -> CLASSIFY -> CORRECT -> ENHANCE -> VERIFY -> APPROVE */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {WORKFLOW_STEPS.map((step, i) => {
              const activeIdx = WORKFLOW_STEPS.indexOf(dc.workflowStep);
              const isCurrent = step === dc.workflowStep;
              const isDone = i < activeIdx;
              return (
                <React.Fragment key={step}>
                  <button
                    onClick={() => {
                      soundEngine.playUiClick(520 + i * 30);
                      gameStore.setDesignWorkflowStep(step);
                    }}
                    className={`shrink-0 px-2 py-1 rounded-md text-[9.5px] font-semibold border transition-colors ${
                      isCurrent
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : isDone
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {step}
                  </button>
                  {i < WORKFLOW_STEPS.length - 1 && (
                    <span className="text-slate-600 text-[10px] shrink-0">→</span>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* SUBTAB 1: 15-Stage Inspection Engine */}
        {subTab === 'ENGINE' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {INSPECTION_STAGES.map((stage) => {
                const sc = stageScores[stage.id] ?? stage.baseScore;
                const tier = classifyDesignScore(sc);
                return (
                  <button
                    key={stage.id}
                    onClick={() => {
                      setSelectedCatId(stage.linkedCategories[0]);
                      setSubTab('CHECKLIST');
                      soundEngine.playUiClick(560);
                    }}
                    className="text-left p-2.5 rounded-lg border border-white/10 bg-[#101722] hover:border-white/25 transition-colors flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-slate-200 truncate">
                        <span className="text-slate-500 font-mono mr-1">
                          {String(stage.number).padStart(2, '0')}
                        </span>
                        {stage.label}
                      </span>
                      <span className="font-bold tabular-nums shrink-0" style={{ color: tier.color }}>
                        {sc}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${sc}%`, backgroundColor: tier.color }}
                      />
                    </div>
                    <span className="text-[9.5px]" style={{ color: tier.color }}>
                      {tier.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quality Scoring Tiers Reference */}
            <div className="rounded-lg border border-white/10 bg-[#0d131d] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Quality Scoring Scale
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                {QUALITY_SCORE_TIERS.map((t) => (
                  <div
                    key={t.label}
                    className={`p-1.5 rounded border text-center ${
                      classification.label === t.label
                        ? 'bg-white/10 border-white/30'
                        : 'bg-white/[0.02] border-white/5'
                    }`}
                  >
                    <div className="text-[10px] font-bold tabular-nums" style={{ color: t.color }}>
                      {t.min}–{t.max}
                    </div>
                    <div className="text-[9px] text-slate-300 leading-tight">{t.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Persistent Computer Notes */}
            <div className="rounded-lg border border-white/10 bg-[#0d131d] p-3 flex flex-col gap-1.5">
              <label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Computer Inspection Notes (Auto-Saved)
              </label>
              <textarea
                rows={2}
                value={dc.notes}
                onChange={(e) => gameStore.setDesignNotes(e.target.value)}
                placeholder="Record visual defects, texture notes, colour profiles, or approval sign-off..."
                className="w-full rounded-md bg-[#080c12] border border-white/10 p-2 text-xs text-slate-200 outline-none focus:border-amber-400/50 resize-none"
              />
            </div>
          </div>
        )}

        {/* SUBTAB 2: 16 Defect Categories Checklist */}
        {subTab === 'CHECKLIST' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 bg-[#080c12] border border-white/12 rounded-lg px-2.5 py-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search all ${TOTAL_DEFECT_RULES} defect rules across 16 categories...`}
                className="flex-1 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 outline-none"
              />
              {search && (
                <button onClick={() => setSearch('')} className="text-[10px] text-slate-400 hover:text-white">
                  Clear
                </button>
              )}
            </div>

            {/* Category Pills */}
            {!search && (
              <div className="flex flex-wrap gap-1">
                {DESIGN_CATEGORIES.map((cat) => {
                  const isSel = cat.id === activeCategory.id;
                  const catFlags = cat.defects.filter((_, i) => {
                    const k = `${cat.id}::${i}`;
                    return flaggedSet.has(k) && !resolvedSet.has(k);
                  }).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        soundEngine.playUiClick(520);
                        setSelectedCatId(cat.id);
                      }}
                      className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-colors ${
                        isSel
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {cat.number}. {cat.title}
                      {catFlags > 0 && <span className="ml-1 text-amber-300">({catFlags})</span>}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="text-[10px] text-slate-400">
              Click any rule to cycle: <span className="text-slate-300">Clear</span> →{' '}
              <span className="text-amber-300">Flag Defect</span> →{' '}
              <span className="text-emerald-300">Resolved</span>. Changes update the live score and save to the computer.
            </div>

            {(search ? filteredCategories : [activeCategory]).map((cat) => (
              <div key={cat.id} className="rounded-lg border border-white/10 bg-[#101722] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-white">
                    {cat.number}. {cat.title}
                  </h3>
                  <span className="text-[10px] text-slate-400">{cat.defects.length} checks</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                  {cat.defects.map((defect) => {
                    const origIndex = DESIGN_CATEGORIES.find((c) => c.id === cat.id)!.defects.indexOf(defect);
                    const key = `${cat.id}::${origIndex}`;
                    const isFlagged = flaggedSet.has(key);
                    const isResolved = resolvedSet.has(key);
                    return (
                      <button
                        key={key}
                        onClick={() => {
                          const status = gameStore.toggleDesignDefect(cat.id, origIndex);
                          soundEngine.playUiClick(status === 'resolved' ? 680 : status === 'flagged' ? 420 : 540);
                        }}
                        className={`text-left px-2.5 py-1.5 rounded-md border text-[11px] flex items-center gap-2 transition-colors ${
                          isResolved
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : isFlagged
                              ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                              : 'bg-white/[0.02] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        {isResolved ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : isFlagged ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border border-slate-600 shrink-0" />
                        )}
                        <span className="flex-1 truncate">{defect}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SUBTAB 3: 20 Core Capabilities */}
        {subTab === 'CAPABILITIES' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Activated Design Core Capabilities</span>
              <span className="text-emerald-300 font-semibold tabular-nums">
                {dc.activeCapabilities.length} / {CORE_CAPABILITIES.length} active
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {CORE_CAPABILITIES.map((cap, idx) => {
                const enabled = dc.activeCapabilities.includes(cap);
                return (
                  <button
                    key={cap}
                    onClick={() => {
                      soundEngine.playUiClick(enabled ? 460 : 640);
                      gameStore.toggleDesignCapability(cap);
                    }}
                    className={`text-left p-2.5 rounded-lg border transition-colors flex items-start gap-2 ${
                      enabled
                        ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-100'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <ShieldCheck
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        enabled ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                    />
                    <div className="text-[11px] leading-snug">
                      <span className="text-slate-500 font-mono mr-1">{String(idx + 1).padStart(2, '0')}</span>
                      {cap}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SUBTAB 4: Stored QA Reports */}
        {subTab === 'REPORTS' && (
          <div className="flex flex-col gap-2.5">
            {dc.reports.length === 0 ? (
              <div className="rounded-lg border border-white/10 bg-[#101722] p-6 text-center text-xs text-slate-400">
                No saved QA reports yet. Click Save QA Report to store an inspection snapshot inside the room computer.
              </div>
            ) : (
              dc.reports.map((rep) => {
                const tier = classifyDesignScore(rep.overallScore);
                return (
                  <div
                    key={rep.id}
                    className="rounded-lg border border-white/10 bg-[#101722] p-3 flex flex-col gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white">{rep.projectName}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(rep.createdAt).toLocaleString()} · Stage: {rep.workflowStep}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="px-2 py-0.5 rounded text-[11px] font-bold tabular-nums"
                          style={{ backgroundColor: `${tier.color}22`, color: tier.color }}
                        >
                          {rep.overallScore}/100 · {rep.classification}
                        </span>
                        <button
                          title="Delete report"
                          onClick={() => {
                            soundEngine.playUiClick(420);
                            gameStore.deleteDesignReport(rep.id);
                          }}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {rep.notes && <p className="text-[11px] text-slate-300 leading-snug">{rep.notes}</p>}
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 tabular-nums">
                      <span>Open defects: {rep.flaggedDefectCount}</span>
                      <span>Resolved: {rep.resolvedDefectCount}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
};
