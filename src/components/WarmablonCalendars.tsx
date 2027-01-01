import React, { useMemo, useState } from 'react';
import { CalendarDays, Building2, Wallet, Users, Factory, Lightbulb, ChevronLeft, ChevronRight, Plus, X, Clock3, ShieldCheck } from 'lucide-react';

type CalendarKey = 'corporate' | 'financial' | 'workforce' | 'production' | 'development';
type CalendarEvent = { id: string; calendar: CalendarKey; year: number; month: number; day: number; title: string; notes: string; createdAt: string };

const STORAGE_KEY = 'warmablon-five-calendars-v1';
const MONTHS = ['Month 1','Month 2','Month 3','Month 4','Month 5','Month 6','Month 7','Month 8','Month 9','Month 10','Month 11','Month 12','Month 13'];
const CALENDARS: { key: CalendarKey; name: string; description: string; icon: React.ElementType; focus: string[] }[] = [
  { key: 'corporate', name: 'Corporate', description: 'Governance, executive direction, departments and institutional decisions.', icon: Building2, focus: ['Governance reviews','Executive decisions','Department meetings','Compliance and accountability'] },
  { key: 'financial', name: 'Financial', description: 'Budgets, treasury, revenue, expenditure, payroll and financial controls.', icon: Wallet, focus: ['Cash-flow reviews','Budget control','Payroll periods','Reconciliation and audit'] },
  { key: 'workforce', name: 'Workforce', description: 'Partners, recruitment, shifts, leave, training and living standards.', icon: Users, focus: ['Recruitment and onboarding','Leave and shift planning','Training and development','Partner wellbeing'] },
  { key: 'production', name: 'Production', description: 'Products, services, operations, projects and delivery.', icon: Factory, focus: ['Production cycles','Service delivery','Project releases','Quality reviews'] },
  { key: 'development', name: 'Development', description: 'Research, education, innovation, investment and expansion.', icon: Lightbulb, focus: ['Research programmes','Education cycles','Innovation reviews','Regional expansion'] }
];

function utcDayNumber(date: Date) { return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000); }
export function toWarmablonDate(input: Date) {
  const year = input.getUTCFullYear();
  const month = input.getUTCMonth();
  const day = input.getUTCDate();
  if (month === 0 && day === 1) return { year, outside: 'Annual Reflection Day' as const, month: null, day: null };
  const start = Date.UTC(year, 0, 2) / 86400000;
  const offset = utcDayNumber(input) - start;
  if (offset >= 364) return { year, outside: 'Leap Adjustment Day' as const, month: null, day: null };
  if (offset < 0) return { year: year - 1, outside: 'Annual Reflection Day' as const, month: null, day: null };
  return { year, outside: null, month: Math.floor(offset / 28) + 1, day: (offset % 28) + 1 };
}
export function fromWarmablonDate(year: number, month: number, day: number) {
  if (month < 1 || month > 13 || day < 1 || day > 28) throw new RangeError('Warmablon dates must be within 13 months of 28 days.');
  return new Date(Date.UTC(year, 0, 2 + ((month - 1) * 28) + day - 1));
}
function readEvents(): CalendarEvent[] {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as CalendarEvent[] : []; } catch { return []; }
}
function makeId() { return 'WBC-' + Math.random().toString(36).slice(2, 9).toUpperCase(); }

export function WarmablonCalendars({ onClose }: { onClose: () => void }) {
  const today = new Date();
  const current = toWarmablonDate(new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));
  const [active, setActive] = useState<CalendarKey>('corporate');
  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(current.month || 1);
  const [events, setEvents] = useState<CalendarEvent[]>(readEvents);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [eventMonth, setEventMonth] = useState(current.month || 1);
  const [eventDay, setEventDay] = useState(current.day || 1);
  const [notice, setNotice] = useState('Internal planning calendar. External legal and financial dates remain Gregorian.');

  const currentCalendar = CALENDARS.find(item => item.key === active)!;
  const monthEvents = useMemo(() => events.filter(e => e.calendar === active && e.year === year && e.month === month && e.day >= 1 && e.day <= 28).sort((a,b) => a.day-b.day), [events, active, year, month]);
  const allYearEvents = events.filter(e => e.calendar === active && e.year === year).length;
  const saveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const next = [...events, { id: makeId(), calendar: active, year, month: eventMonth, day: eventDay, title: title.trim(), notes: notes.trim(), createdAt: new Date().toISOString() }];
    setEvents(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setTitle(''); setNotes(''); setShowForm(false); setMonth(eventMonth);
    setNotice('Event saved locally on this device. Connect an authorised shared database for multi-user institutional scheduling.');
  };
  const removeEvent = (id: string) => {
    const next = events.filter(e => e.id !== id);
    setEvents(next); localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };
  const dateForDay = (d: number) => fromWarmablonDate(year, month, d).toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric', timeZone:'UTC' });
  const todayLabel = current.outside ? current.outside : `Month ${current.month}, Day ${current.day}`;
  const isCurrentMonth = current.year === year && current.month === month;

  return <div className="fixed inset-0 z-[65] overflow-y-auto bg-[#080d17]/[0.98] text-slate-100 backdrop-blur-xl">
    <div className="mx-auto min-h-screen max-w-[1450px] px-4 pb-10 pt-4 sm:px-7 sm:pt-7">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3"><div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-200"><CalendarDays size={24}/></div><div><p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-cyan-300">WarmablonVerse · Unified date engine</p><h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">Five Coordinated Calendars</h1><p className="mt-1 text-xs text-slate-400">13 months × 28 days · 364-day cycle · separate annual outside day</p></div></div>
        <button onClick={onClose} className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/10" aria-label="Close calendars"><X size={19}/></button>
      </header>
      <div className="my-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-4"><p className="text-xs text-cyan-200">Today's Warmablon date</p><p className="mt-2 text-xl font-semibold text-white">{todayLabel}</p><p className="mt-1 text-[11px] text-slate-400">Warmablon Year {current.year} · Gregorian {today.toLocaleDateString()}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="text-xs text-slate-400">Calendar structure</p><p className="mt-2 text-xl font-semibold text-white">13 × 28 = 364</p><p className="mt-1 text-[11px] text-slate-400">One separate Annual Reflection Day each year</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><p className="text-xs text-slate-400">Shared schedule</p><p className="mt-2 text-xl font-semibold text-white">{events.length} saved events</p><p className="mt-1 text-[11px] text-slate-400">All five calendars use the same date engine</p></div>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">{CALENDARS.map(item => { const Icon=item.icon; return <button key={item.key} onClick={()=>setActive(item.key)} className={'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium '+(active===item.key?'border-cyan-300/30 bg-cyan-300/10 text-cyan-100':'border-white/10 bg-white/[0.025] text-slate-400 hover:bg-white/[0.07]')}><Icon size={15}/>{item.name}</button>; })}</div>
      <section className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">{currentCalendar.name} Calendar</p><h2 className="mt-1 text-xl font-semibold text-white">{currentCalendar.description}</h2></div><div className="flex items-center gap-2"><button onClick={()=>setYear(v=>v-1)} className="rounded-lg border border-white/10 p-2 hover:bg-white/10" aria-label="Previous year"><ChevronLeft size={16}/></button><span className="min-w-[90px] text-center text-sm font-semibold">Year {year}</span><button onClick={()=>setYear(v=>v+1)} className="rounded-lg border border-white/10 p-2 hover:bg-white/10" aria-label="Next year"><ChevronRight size={16}/></button></div></div>
          <div className="mt-5 flex items-center justify-between gap-3"><button onClick={()=>setMonth(v=>v===1?13:v-1)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/10"><ChevronLeft size={14}/> Previous</button><div className="text-center"><div className="text-lg font-semibold text-white">{MONTHS[month-1]}</div><div className="text-[11px] text-slate-500">28 days · 4 weeks</div></div><button onClick={()=>setMonth(v=>v===13?1:v+1)} className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/10">Next <ChevronRight size={14}/></button></div>
          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[10px] uppercase tracking-wider text-slate-500">{['Day 1','Day 2','Day 3','Day 4','Day 5','Day 6','Day 7'].map(d=><div key={d} className="py-2">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1.5">{Array.from({length:28},(_,i)=>i+1).map(d=>{const count=monthEvents.filter(e=>e.day===d).length;const todayCell=isCurrentMonth&&current.day===d;return <button key={d} onClick={()=>{setEventMonth(month);setEventDay(d);setShowForm(true);}} className={'relative min-h-[58px] rounded-xl border p-2 text-left transition '+(todayCell?'border-cyan-300/50 bg-cyan-300/10':'border-white/[0.07] bg-slate-950/40 hover:border-cyan-300/30')}><span className={'text-sm font-semibold '+(todayCell?'text-cyan-200':'text-slate-200')}>{d}</span>{count>0&&<span className="absolute bottom-2 right-2 rounded-full bg-cyan-300 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">{count}</span>}</button>;})}</div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] text-slate-500">{allYearEvents} events in this calendar for Year {year}</span><button onClick={()=>{setEventMonth(month);setEventDay(1);setShowForm(true);}} className="flex items-center gap-2 rounded-xl bg-cyan-400 px-3 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300"><Plus size={14}/>Add event</button></div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><h3 className="font-semibold text-white">What this calendar manages</h3><ul className="mt-3 space-y-2">{currentCalendar.focus.map(item=><li key={item} className="flex gap-2 text-xs text-slate-300"><ShieldCheck size={14} className="shrink-0 text-emerald-300"/>{item}</li>)}</ul></div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><div className="flex items-center justify-between"><h3 className="font-semibold text-white">Events · {MONTHS[month-1]}</h3><Clock3 size={16} className="text-slate-500"/></div><div className="mt-3 space-y-2">{monthEvents.length?monthEvents.map(e=><div key={e.id} className="rounded-xl border border-white/[0.07] bg-slate-950/40 p-3"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-semibold text-cyan-100">Day {e.day} · {e.title}</p>{e.notes&&<p className="mt-1 text-[11px] leading-relaxed text-slate-400">{e.notes}</p>}</div><button onClick={()=>removeEvent(e.id)} className="rounded-md p-1 text-slate-500 hover:bg-white/10 hover:text-red-300" aria-label="Delete event"><X size={14}/></button></div><p className="mt-2 text-[10px] text-slate-600">Gregorian equivalent: {dateForDay(e.day)}</p></div>):<p className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-slate-500">No events saved for this month yet.</p>}</div></div>
          <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.05] p-4 text-[11px] leading-relaxed text-amber-100"><strong>Outside-day rule:</strong> Gregorian January 1 is the Annual Reflection Day and is not part of any month or weekday cycle. In leap years, the extra Gregorian day is separately labelled Leap Adjustment Day. Legal, tax, banking, contract and external records continue using Gregorian dates.</div>
        </aside>
      </section>
      {showForm&&<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"><form onSubmit={saveEvent} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-5 shadow-2xl"><div className="mb-4 flex items-center justify-between"><div><p className="text-xs uppercase tracking-wider text-cyan-300">New calendar event</p><h3 className="mt-1 text-lg font-semibold text-white">{currentCalendar.name} · Year {year}</h3></div><button type="button" onClick={()=>setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10"><X size={17}/></button></div><label className="mb-3 block text-xs text-slate-300">Event title<input required value={title} onChange={e=>setTitle(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"/></label><div className="grid grid-cols-2 gap-3"><label className="text-xs text-slate-300">Month<select value={eventMonth} onChange={e=>setEventMonth(Number(e.target.value))} className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white">{MONTHS.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</select></label><label className="text-xs text-slate-300">Day<select value={eventDay} onChange={e=>setEventDay(Number(e.target.value))} className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white">{Array.from({length:28},(_,i)=>i+1).map(d=><option key={d} value={d}>Day {d}</option>)}</select></label></div><label className="mt-3 block text-xs text-slate-300">Notes<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setShowForm(false)} className="rounded-xl px-4 py-2 text-sm text-slate-300 hover:bg-white/10">Cancel</button><button type="submit" className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300">Save event</button></div></form></div>}
      {notice&&<div className="fixed bottom-4 left-1/2 z-[95] w-[min(92vw,620px)] -translate-x-1/2 rounded-xl border border-white/10 bg-slate-900/95 px-4 py-3 text-xs text-slate-300 shadow-xl">{notice}<button onClick={()=>setNotice('')} className="ml-3 text-cyan-300">Dismiss</button></div>}
      <footer className="mt-8 border-t border-white/10 pt-4 text-[11px] text-slate-500">TRANSFORM. ADVANCE. TRANSCEND. · One date engine · Five coordinated calendars</footer>
    </div>
  </div>;
}
