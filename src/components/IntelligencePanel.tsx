import React, { useEffect, useState } from 'react';
import { Brain, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { coordinateIntelligence } from '../intelligence/meta-intelligence-core';
import { createIntelligenceRequest } from '../intelligence/mind-core';
import type { EvidenceItem, JudgmentRequest, MetaIntelligenceReport } from '../intelligence/types';
import { gameStore, type GameSnapshot } from '../store/gameStore';

const STORAGE_KEY = 'warmablonverse.intelligence.records.v1';

function loadReports(): MetaIntelligenceReport[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MetaIntelligenceReport[]) : [];
  } catch {
    return [];
  }
}

interface IntelligencePanelProps { onClose: () => void; }

export const IntelligencePanel: React.FC<IntelligencePanelProps> = ({ onClose }) => {
  const [question, setQuestion] = useState('');
  const [hypothesis, setHypothesis] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [source, setSource] = useState('');
  const [polarity, setPolarity] = useState<EvidenceItem['polarity']>('supports');
  const [status, setStatus] = useState<EvidenceItem['status']>('unverified');
  const [records, setRecords] = useState<MetaIntelligenceReport[]>(loadReports);
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => gameStore.getSnapshot());
  const [error, setError] = useState('');

  useEffect(() => gameStore.subscribe(() => setSnapshot(gameStore.getSnapshot())), []);

  const importWorldContext = () => {
    const recentThoughts = snapshot.mind.journal.slice(-5).map(item => item.text).join(' | ');
    const memorySummary = snapshot.mind.topMemories.slice(0, 5).map(item => item.id + ': ' + item.visits + ' visits').join(', ');
    setEvidenceText([snapshot.mind.currentThought, recentThoughts, memorySummary ? 'Frequent stations: ' + memorySummary : ''].filter(Boolean).join('\n'));
    setSource('WarmablonVerse live simulation state: character mind journal and station-memory summary (locally generated game data).');
    setPolarity('contextual');
    setStatus('unverified');
  };

  const latest = records[0];
  const save = (next: MetaIntelligenceReport[]) => {
    setRecords(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const createReview = () => {
    setError('');
    if (!question.trim() || !hypothesis.trim() || !evidenceText.trim() || !source.trim()) {
      setError('Add a question, hypothesis, evidence description and source.');
      return;
    }
    const evidence: EvidenceItem = {
      id: crypto.randomUUID(),
      description: evidenceText.trim(),
      source: source.trim(),
      polarity,
      status,
      observedAt: new Date().toISOString(),
    };
    const request: JudgmentRequest = createIntelligenceRequest({
      id: crypto.randomUUID(),
      question: question.trim(),
      hypotheses: [{ id: crypto.randomUUID(), statement: hypothesis.trim(), evidence: [evidence], assumptions: [] }],
    });
    const report = coordinateIntelligence(request);
    save([report, ...records].slice(0, 100));
    setEvidenceText('');
    setSource('');
  };

  const clearHistory = () => {
    save([]);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 sm:p-6 pointer-events-auto">
      <section className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cyan-300/20 bg-[#0b1420] text-slate-100 shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#111e2b] px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-400/10 p-2 text-cyan-300"><Brain size={20} /></div>
            <div><h2 className="font-bold">Warmablon Intelligence</h2><p className="text-[11px] text-slate-400">WMC · WMIC · WEJE · OIE</p></div>
          </div>
          <button onClick={onClose} aria-label="Close intelligence panel" className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X size={18} /></button>
        </header>
        <div className="grid min-h-0 gap-4 overflow-y-auto p-4 md:grid-cols-[1.1fr_.9fr]">
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-cyan-200"><Plus size={15}/> Create an evidence review</h3>
              <label className="mb-1 block text-xs text-slate-400">Question</label>
              <textarea value={question} onChange={e=>setQuestion(e.target.value)} rows={2} placeholder="What are we trying to understand?" className="mb-3 w-full rounded-lg border border-white/10 bg-black/25 p-2 text-sm outline-none focus:border-cyan-400/50"/>
              <label className="mb-1 block text-xs text-slate-400">Hypothesis</label>
              <input value={hypothesis} onChange={e=>setHypothesis(e.target.value)} placeholder="A proposition to examine" className="mb-3 w-full rounded-lg border border-white/10 bg-black/25 p-2 text-sm outline-none focus:border-cyan-400/50"/>
              <div className="mb-1 flex items-center justify-between gap-2"><label className="block text-xs text-slate-400">Evidence description</label><button type="button" onClick={importWorldContext} className="text-[10px] text-cyan-300 hover:text-cyan-100">Import live world context</button></div>
              <textarea value={evidenceText} onChange={e=>setEvidenceText(e.target.value)} rows={3} placeholder="Describe the evidence, not just the conclusion" className="mb-3 w-full rounded-lg border border-white/10 bg-black/25 p-2 text-sm outline-none focus:border-cyan-400/50"/>
              <label className="mb-1 block text-xs text-slate-400">Source / provenance</label>
              <input value={source} onChange={e=>setSource(e.target.value)} placeholder="Where did this information come from?" className="mb-3 w-full rounded-lg border border-white/10 bg-black/25 p-2 text-sm outline-none focus:border-cyan-400/50"/>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-400">Evidence role<select value={polarity} onChange={e=>setPolarity(e.target.value as EvidenceItem['polarity'])} className="mt-1 w-full rounded-lg border border-white/10 bg-[#142232] p-2 text-slate-100"><option value="supports">Supports</option><option value="contradicts">Contradicts</option><option value="contextual">Contextual</option></select></label>
                <label className="text-xs text-slate-400">Evidence status<select value={status} onChange={e=>setStatus(e.target.value as EvidenceItem['status'])} className="mt-1 w-full rounded-lg border border-white/10 bg-[#142232] p-2 text-slate-100"><option value="unverified">Unverified</option><option value="verified">Verified by reviewer</option><option value="disputed">Disputed</option><option value="outdated">Outdated</option></select></label>
              </div>
              {error && <p role="alert" className="mb-2 text-xs text-rose-300">{error}</p>}
              <button onClick={createReview} className="w-full rounded-lg bg-cyan-500/20 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/30">Run structured review</button>
              <p className="mt-2 text-[10px] leading-relaxed text-slate-500">“Verified” is a reviewer-supplied label; this local engine does not independently verify sources.</p>
              <p className="mt-2 text-[10px] text-slate-500">Live context: {snapshot.mind.zone} · {snapshot.mind.mood} · {snapshot.mind.journal.length} journal entries</p>
            </div>
            <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-3 text-xs text-slate-300">
              <div className="mb-1 flex items-center gap-2 font-semibold text-emerald-200"><ShieldCheck size={14}/> Decision boundary</div>
              Reports organise supplied information. They do not establish truth, calculate probabilities or authorise consequential actions. Human review remains required.
            </div>
          </div>
          <aside className="space-y-3">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Review history</h3><button onClick={clearHistory} disabled={!records.length} className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-300 disabled:opacity-30"><Trash2 size={12}/> Clear</button></div>
            {records.length === 0 && <p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-500">No reviews saved yet. New reports are stored in this browser on this device.</p>}
            {records.map(report => (
              <article key={report.requestId} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-1 flex items-center justify-between text-[10px] text-slate-500"><span>WEJE · {new Date(report.judgment.createdAt).toLocaleString()}</span><span className="text-amber-300">Human review</span></div>
                <p className="text-xs font-semibold text-slate-200">{report.judgment.assessments[0]?.status.replaceAll('_',' ')}</p>
                <p className="mt-1 text-[11px] text-slate-400">{report.judgment.assessments[0]?.rationale.join(' ')}</p>
                {report.judgment.assessments[0]?.missingInformation.map(item=><p key={item} className="mt-1 text-[10px] text-amber-200/80">• {item}</p>)}
              </article>
            ))}
          </aside>
        </div>
        <footer className="border-t border-white/10 px-4 py-2 text-[10px] text-slate-500">ALWAYS PROGRESS · Local browser storage · No external transmission</footer>
      </section>
    </div>
  );
};
