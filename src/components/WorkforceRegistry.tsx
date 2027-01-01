import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDownToLine, BriefcaseBusiness, Building2, CalendarDays,
  CheckCircle2, ClipboardList, GraduationCap, HeartPulse, Plus, Search,
  ShieldCheck, Users, Wallet, X
} from 'lucide-react';

type Row = { id: string; [key: string]: string | number };
type RegistryData = {
  institutions: Row[];
  departments: Row[];
  positions: Row[];
  workers: Row[];
  leave: Row[];
  shifts: Row[];
};

type Collection = keyof RegistryData;
type Field = { key: string; label: string; required?: boolean; placeholder?: string; type?: 'text' | 'number' | 'date' | 'select'; options?: string[] };

const STORAGE_KEY = 'warmablon-workforce-registry-v1';

const legalAuthoriserAgents = [
  { id: 'LA-001', title: 'Legal Director / General Counsel', mandate: 'Coordinates legal work, assigns reviews and consolidates recommendations.', review: 'Cross-disciplinary review; escalation; decision records.' },
  { id: 'LA-002', title: 'Corporate & Commercial Lawyer', mandate: 'Company structure, governance, ownership and commercial operations.', review: 'Corporate authority; company records; transactions and conflicts.' },
  { id: 'LA-003', title: 'Intellectual Property Lawyer', mandate: 'Copyright, trademarks, designs, patents, licensing and provenance.', review: 'Chain of title; creator rights; registrations; third-party materials.' },
  { id: 'LA-004', title: 'Employment & Labour Lawyer', mandate: 'Employment frameworks, contracts and worker protections.', review: 'Applicable labour law; fair terms; benefits; safety and worker rights.' },
  { id: 'LA-005', title: 'Contracts & Procurement Lawyer', mandate: 'Agreements, procurement, supplier terms and licences.', review: 'Authority; scope; risk allocation; payment and enforceability.' },
  { id: 'LA-006', title: 'Technology, AI & Data Protection Lawyer', mandate: 'Software, AI, privacy, cybersecurity and data governance.', review: 'Data minimisation; lawful processing; platform terms; security and AI risk.' },
  { id: 'LA-007', title: 'Regulatory, Litigation & Dispute Resolution Lawyer', mandate: 'Regulatory compliance, disputes and response planning.', review: 'Regulators; evidence preservation; deadlines and escalation.' }
];

const seedData: RegistryData = {
  institutions: [
    { id: 'INS-001', name: 'Mongu Community Health Centre', portfolio: 'Healthcare', type: 'Community clinic', location: 'Mongu, Western Province', status: 'Operating', serviceHours: '08:00–17:00' },
    { id: 'INS-002', name: 'Bulozi Skills & Technical Institute', portfolio: 'Education', type: 'Technical institute', location: 'Western Province', status: 'Operating', serviceHours: '08:00–17:00' },
    { id: 'INS-003', name: 'Warmablon Digital Services', portfolio: 'Technology and communications', type: 'Digital services', location: 'Zambia / Remote', status: 'Planning', serviceHours: 'Service-based' }
  ],
  departments: [
    { id: 'DEP-001', name: 'Outpatient Services', institution: 'Mongu Community Health Centre', purpose: 'Primary assessment and outpatient care', supervisor: 'Clinical Services Lead', critical: 'Yes', coverage: 'Day service' },
    { id: 'DEP-002', name: 'Administration & Records', institution: 'Mongu Community Health Centre', purpose: 'Records, reception and administration', supervisor: 'Operations Manager', critical: 'No', coverage: 'Day service' },
    { id: 'DEP-003', name: 'ICT & Digital Learning', institution: 'Bulozi Skills & Technical Institute', purpose: 'Digital skills and learning support', supervisor: 'ICT Coordinator', critical: 'No', coverage: 'Day service' },
    { id: 'DEP-004', name: 'Product Engineering', institution: 'Warmablon Digital Services', purpose: 'Software and digital product development', supervisor: 'Engineering Lead', critical: 'No', coverage: 'Flexible' }
  ],
  positions: [
    { id: 'POS-001', title: 'Registered Nurse', department: 'Outpatient Services', family: 'Clinical', employmentType: 'Full-time', approved: 8, funded: 6, filled: 5, salaryBand: 'To be costed', benefits: 'Healthcare; leave; pension subject to policy', status: 'Recruiting' },
    { id: 'POS-002', title: 'Medical Records Assistant', department: 'Administration & Records', family: 'Administration', employmentType: 'Full-time', approved: 3, funded: 3, filled: 2, salaryBand: 'To be costed', benefits: 'Leave; training', status: 'Vacant' },
    { id: 'POS-003', title: 'ICT Support Technician', department: 'ICT & Digital Learning', family: 'Technology', employmentType: 'Full-time', approved: 4, funded: 2, filled: 1, salaryBand: 'To be costed', benefits: 'Leave; professional development', status: 'Recruiting' },
    { id: 'POS-004', title: 'Junior Software Developer', department: 'Product Engineering', family: 'Technology', employmentType: 'Apprenticeship', approved: 4, funded: 2, filled: 1, salaryBand: 'To be costed', benefits: 'Mentorship; training', status: 'Recruiting' },
    { id: 'POS-005', title: 'Facilities Assistant', department: 'Administration & Records', family: 'Facilities', employmentType: 'Full-time', approved: 2, funded: 2, filled: 2, salaryBand: 'To be costed', benefits: 'Leave; safety equipment', status: 'Filled' }
  ],
  workers: [
    { id: 'WRK-001', name: 'Demo Worker A', position: 'Registered Nurse', institution: 'Mongu Community Health Centre', status: 'Active', contract: 'Full-time', startDate: '2026-06-01', compensation: 'To be verified', training: 'Clinical induction' },
    { id: 'WRK-002', name: 'Demo Worker B', position: 'Medical Records Assistant', institution: 'Mongu Community Health Centre', status: 'Active', contract: 'Full-time', startDate: '2026-08-15', compensation: 'To be verified', training: 'Records and privacy' },
    { id: 'WRK-003', name: 'Demo Worker C', position: 'Junior Software Developer', institution: 'Warmablon Digital Services', status: 'Active', contract: 'Apprenticeship', startDate: '2026-11-01', compensation: 'To be verified', training: 'Supervised development' }
  ],
  leave: [
    { id: 'LEV-001', worker: 'WRK-001', type: 'Annual leave', start: '2027-02-01', end: '2027-02-05', status: 'Proposed', cover: 'Relief roster required' },
    { id: 'LEV-002', worker: 'WRK-002', type: 'Training leave', start: '2027-01-18', end: '2027-01-19', status: 'Approved', cover: 'Team handover' }
  ],
  shifts: [
    { id: 'SHF-001', department: 'Outpatient Services', shift: 'Day', start: '08:00', end: '17:00', dutyLead: 'Clinical Services Lead', coverage: 'Day service' },
    { id: 'SHF-002', department: 'Product Engineering', shift: 'Flexible', start: '09:00', end: '17:00', dutyLead: 'Engineering Lead', coverage: 'Core hours' }
  ]
};

const fieldSets: Record<Collection, Field[]> = {
  institutions: [
    { key: 'name', label: 'Institution name', required: true },
    { key: 'portfolio', label: 'Portfolio', required: true, type: 'select', options: ['Healthcare','Education','Agriculture and food systems','Construction and built environment','Energy and utilities','Manufacturing and production','Transport and logistics','Technology and communications','Finance and enterprise','Trade, retail and distribution','Hospitality, tourism and food service','Arts, media, culture and sport','Research and science','Community and social development','Public administration and professional services','Environment and natural resources'] },
    { key: 'type', label: 'Institution type', required: true },
    { key: 'location', label: 'Location / service area', required: true },
    { key: 'status', label: 'Operating status', type: 'select', options: ['Planning','Operating','Paused','Closed'] },
    { key: 'serviceHours', label: 'Service hours' }
  ],
  departments: [
    { key: 'name', label: 'Department name', required: true },
    { key: 'institution', label: 'Institution', required: true },
    { key: 'purpose', label: 'Service purpose' },
    { key: 'supervisor', label: 'Supervisor role' },
    { key: 'critical', label: 'Critical service?', type: 'select', options: ['Yes','No'] },
    { key: 'coverage', label: 'Coverage requirement' }
  ],
  positions: [
    { key: 'title', label: 'Job title', required: true },
    { key: 'department', label: 'Department', required: true },
    { key: 'family', label: 'Job family', required: true },
    { key: 'employmentType', label: 'Employment type', type: 'select', options: ['Full-time','Part-time','Fixed-term','Apprenticeship','Internship','Casual'] },
    { key: 'approved', label: 'Approved posts', type: 'number' },
    { key: 'funded', label: 'Funded posts', type: 'number' },
    { key: 'filled', label: 'Filled posts', type: 'number' },
    { key: 'salaryBand', label: 'Salary band / costing reference' },
    { key: 'benefits', label: 'Benefits eligibility' },
    { key: 'status', label: 'Recruitment status', type: 'select', options: ['Proposed','Approved','Funded','Vacant','Recruiting','Offer issued','Filled','Closed'] }
  ],
  workers: [
    { key: 'name', label: 'Worker display name', required: true, placeholder: 'Use an internal display name; do not enter NRC or bank details' },
    { key: 'position', label: 'Position', required: true },
    { key: 'institution', label: 'Institution', required: true },
    { key: 'status', label: 'Employment status', type: 'select', options: ['Active','On leave','Suspended','Exited'] },
    { key: 'contract', label: 'Contract type' },
    { key: 'startDate', label: 'Start date', type: 'date' },
    { key: 'compensation', label: 'Compensation band' },
    { key: 'training', label: 'Training record summary' }
  ],
  leave: [
    { key: 'worker', label: 'Worker internal ID', required: true },
    { key: 'type', label: 'Leave type', required: true, type: 'select', options: ['Annual leave','Sick leave','Maternity leave','Paternity leave','Family-care leave','Training leave','Other'] },
    { key: 'start', label: 'Start date', type: 'date', required: true },
    { key: 'end', label: 'End date', type: 'date', required: true },
    { key: 'status', label: 'Approval status', type: 'select', options: ['Proposed','Approved','Declined','Completed'] },
    { key: 'cover', label: 'Cover / handover plan' }
  ],
  shifts: [
    { key: 'department', label: 'Department', required: true },
    { key: 'shift', label: 'Shift name', required: true },
    { key: 'start', label: 'Start time', required: true },
    { key: 'end', label: 'End time', required: true },
    { key: 'dutyLead', label: 'Duty lead role' },
    { key: 'coverage', label: 'Coverage / handover notes' }
  ]
};

const labels: Record<Collection, string> = {
  institutions: 'Institutions', departments: 'Departments', positions: 'Positions',
  workers: 'People', leave: 'Leave', shifts: 'Shifts'
};

const nav: { key: Collection | 'overview' | 'recruitment' | 'legal'; label: string; icon: React.ElementType }[] = [
  { key: 'overview', label: 'Overview', icon: Activity },
  { key: 'institutions', label: 'Institutions', icon: Building2 },
  { key: 'departments', label: 'Departments', icon: ClipboardList },
  { key: 'positions', label: 'Positions', icon: BriefcaseBusiness },
  { key: 'workers', label: 'People', icon: Users },
  { key: 'leave', label: 'Leave', icon: CalendarDays },
  { key: 'shifts', label: 'Shifts', icon: CalendarDays },
  { key: 'recruitment', label: 'Recruitment', icon: GraduationCap },
  { key: 'legal', label: 'Legal Authorisers', icon: ShieldCheck }
];

function loadRegistry(): RegistryData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...seedData, ...JSON.parse(saved) } as RegistryData;
  } catch { /* use safe demo seed */ }
  return seedData;
}

function idFor(prefix: string) {
  return prefix + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

function StatCard({ label, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon: React.ElementType }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
    <div className="flex items-center justify-between text-slate-400"><span className="text-xs">{label}</span><Icon size={17} /></div>
    <div className="mt-3 text-2xl font-semibold text-white">{value}</div>
    <div className="mt-1 text-[11px] text-slate-500">{hint}</div>
  </div>;
}

function RecordForm({ collection, onClose, onSave }: { collection: Collection; onClose: () => void; onSave: (values: Record<string, string>) => void }) {
  const fields = fieldSets[collection];
  const [values, setValues] = useState<Record<string, string>>({});
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={'Add ' + labels[collection]}>
    <form onSubmit={e => { e.preventDefault(); onSave(values); }} className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111827] p-5 shadow-2xl">
      <div className="mb-5 flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.2em] text-cyan-300">New record</p><h3 className="mt-1 text-xl font-semibold text-white">Add {labels[collection].slice(0, -1)}</h3></div><button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/10" aria-label="Close"><X size={18}/></button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(field => <label key={field.key} className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-300">{field.label}{field.required ? ' *' : ''}</span>
          {field.type === 'select' ? <select required={field.required} value={values[field.key] || ''} onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))} className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"><option value="">Select…</option>{field.options?.map(option => <option key={option}>{option}</option>)}</select>
          : <input required={field.required} type={field.type || 'text'} min={field.type === 'number' ? 0 : undefined} value={values[field.key] || ''} placeholder={field.placeholder} onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))} className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400"/>}
        </label>)}
      </div>
      {collection === 'workers' && <p className="mt-3 rounded-lg bg-amber-400/10 p-3 text-xs text-amber-200">Privacy rule: keep national identity numbers, bank details, medical records and emergency contacts out of this prototype.</p>}
      <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-sm text-slate-300 hover:bg-white/10">Cancel</button><button type="submit" className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300">Save record</button></div>
    </form>
  </div>;
}

export function WorkforceRegistry({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<RegistryData>(loadRegistry);
  const [active, setActive] = useState<(typeof nav)[number]['key']>('overview');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Collection | null>(null);
  const [notice, setNotice] = useState('Demo records are illustrative—not verified institutional or employee data.');
  const [filter, setFilter] = useState('All');

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data]);

  const totals = useMemo(() => {
    const approved = data.positions.reduce((sum, p) => sum + Number(p.approved || 0), 0);
    const funded = data.positions.reduce((sum, p) => sum + Number(p.funded || 0), 0);
    const filled = data.positions.reduce((sum, p) => sum + Number(p.filled || 0), 0);
    return { approved, funded, filled, vacancies: Math.max(funded - filled, 0) };
  }, [data]);

  const addRecord = (collection: Collection, values: Record<string, string>) => {
    const prefixes: Record<Collection, string> = { institutions: 'INS', departments: 'DEP', positions: 'POS', workers: 'WRK', leave: 'LEV', shifts: 'SHF' };
    const record: Row = { id: idFor(prefixes[collection]), ...values };
    setData(current => ({ ...current, [collection]: [...current[collection], record] }));
    setForm(null);
    setNotice('Record saved locally on this device. Connect an authorised database before treating it as an institutional record.');
  };

  const exportCsv = () => {
    const rows = active === 'overview' || active === 'recruitment' ? data.positions : active === 'legal' ? legalAuthoriserAgents : data[active as Collection];
    if (!rows.length) { setNotice('There are no records in this section to export.'); return; }
    const columns = Array.from(new Set(rows.flatMap(row => Object.keys(row))));
    const csv = [columns.join(','), ...rows.map(row => columns.map(column => '"' + String(row[column] ?? '').replace(/"/g, '""') + '"').join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'warmablon-' + active + '.csv'; anchor.click();
    URL.revokeObjectURL(url);
    setNotice('CSV export generated from the records currently stored in this browser.');
  };

  const activeRows = active === 'legal' ? legalAuthoriserAgents as unknown as Row[] : active === 'recruitment'
    ? data.positions.filter(row => ['Proposed','Approved','Funded','Vacant','Recruiting','Offer issued'].includes(String(row.status)))
    : active === 'overview' ? [] : data[active as Collection];
  const visibleRows = activeRows.filter(row => {
    const matchesSearch = Object.values(row).some(value => String(value).toLowerCase().includes(search.toLowerCase()));
    const matchesFilter = filter === 'All' || String(row.status || row.portfolio || row.type || '') === filter;
    return matchesSearch && matchesFilter;
  });

  const addForActive = () => {
    if (active !== 'overview' && active !== 'recruitment') setForm(active as Collection);
    else setActive('institutions');
  };

  const tableColumns: Record<Collection, string[]> = {
    institutions: ['id','name','portfolio','type','location','status'],
    departments: ['id','name','institution','supervisor','critical','coverage'],
    positions: ['id','title','department','family','approved','funded','filled','salaryBand','status'],
    workers: ['id','name','position','institution','status','contract','startDate'],
    leave: ['id','worker','type','start','end','status','cover'],
    shifts: ['id','department','shift','start','end','dutyLead','coverage']
  };

  const titleFor = (key: string) => key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
  const renderTable = () => {
    if (!visibleRows.length) return <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-500">No matching records. Add a record to begin building this register.</div>;
    // Recruitment is a filtered view of position records, so reuse the positions schema.
    const tableKey: Collection = active === 'recruitment' ? 'positions' : active as Collection;
    const columns = tableColumns[tableKey];
    return <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-white/[0.04] text-[11px] uppercase tracking-wider text-slate-400"><tr>{columns.map(column => <th key={column} className="px-4 py-3 font-medium">{titleFor(column)}</th>)}</tr></thead><tbody className="divide-y divide-white/[0.06]">{visibleRows.map(row => <tr key={row.id} className="hover:bg-white/[0.025]">{columns.map(column => <td key={column} className="max-w-[240px] truncate px-4 py-3 text-slate-300">{column === 'status' ? <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2 py-1 text-xs text-cyan-200">{String(row[column] || '—')}</span> : String(row[column] ?? '—')}</td>)}</tr>)}</tbody></table></div>;
  };

  return <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#080d17]/[0.98] text-slate-100 backdrop-blur-xl">
    <div className="mx-auto min-h-screen max-w-[1500px] px-4 pb-10 pt-4 sm:px-7 sm:pt-7">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3"><div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-200"><Users size={23}/></div><div><p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-cyan-300">WarmablonVerse · Human Development</p><h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">Workforce Registry</h1><p className="mt-1 text-xs text-slate-400">Institutions · Departments · Jobs · People · Living standards</p></div></div>
        <div className="flex items-center gap-2"><span className="hidden rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200 sm:inline-flex">Prototype · Local data</span><button onClick={onClose} className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/10" aria-label="Close registry"><X size={19}/></button></div>
      </header>

      <div className="my-5 flex gap-2 overflow-x-auto pb-2">{nav.map(item => { const Icon = item.icon; return <button key={item.key} onClick={() => { setActive(item.key); setSearch(''); setFilter('All'); }} className={'flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ' + (active === item.key ? 'border-cyan-300/30 bg-cyan-300/10 text-cyan-100' : 'border-white/10 bg-white/[0.025] text-slate-400 hover:bg-white/[0.07]')}><Icon size={15}/>{item.label}</button>; })}</div>

      {active === 'legal' ? <section>
        <div className="mb-5 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-4 text-xs leading-relaxed text-cyan-100"><ShieldCheck size={16} className="mr-2 inline"/>7/7 AI Legal Authoriser roles authorised by Warmablon MD. These are institutional AI support roles—not licensed human lawyers, verified human hires or independent legal representatives.</div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-300">Authorised specialist function</p><h2 className="mt-1 text-xl font-semibold text-white">Legal Authoriser Agents</h2><p className="mt-1 text-xs text-slate-400">Research · Draft · Review · Challenge · Recommend · Escalate</p></div><span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">7 / 7 Authorised</span></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{legalAuthoriserAgents.map(agent => <article key={agent.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-semibold tracking-wider text-cyan-300">{agent.id}</span><span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-1 text-[10px] text-emerald-200">Authorised</span></div><h3 className="mt-3 font-semibold text-white">{agent.title}</h3><p className="mt-2 text-xs leading-relaxed text-slate-300">{agent.mandate}</p><div className="mt-3 border-t border-white/[0.07] pt-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Review focus</p><p className="mt-1 text-xs leading-relaxed text-slate-400">{agent.review}</p></div></article>)}</div>
        <div className="mt-5 rounded-2xl border border-amber-300/20 bg-amber-300/[0.05] p-4"><h3 className="text-sm font-semibold text-amber-100">Human accountability and authority limits</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-amber-100/80"><li>Legal Director coordinates and consolidates; specialists provide source-backed reviews.</li><li>Warmablon MD or another properly authorised human makes institutional decisions.</li><li>Qualified practising Zambian counsel must validate matters requiring regulated legal services or formal legal opinions.</li><li>No agent may sign, file, represent, spend funds, transfer rights or bind the institution independently.</li><li>No human employment, payroll or independent AI execution is implied by this role register.</li></ul></div>
      </section> : active === 'overview' ? <section>
        <div className="mb-5 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-4 text-xs leading-relaxed text-amber-100"><ShieldCheck size={16} className="mr-2 inline"/>Prototype data only. No live employee records, payroll, funding approvals or institutional integrations are connected. Replace sample records with verified information only after secure backend, access controls and governance are implemented.</div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Institutions" value={data.institutions.length} hint="Across the 16 portfolios" icon={Building2}/>
          <StatCard label="Departments" value={data.departments.length} hint="Mapped service units" icon={ClipboardList}/>
          <StatCard label="Approved posts" value={totals.approved} hint="Illustrative planned capacity" icon={BriefcaseBusiness}/>
          <StatCard label="Filled posts" value={totals.filled} hint="Demo count only" icon={Users}/>
          <StatCard label="Funded posts" value={totals.funded} hint="Must be validated against budgets" icon={Wallet}/>
          <StatCard label="Potential vacancies" value={totals.vacancies} hint="Funded minus filled" icon={Activity}/>
          <StatCard label="People records" value={data.workers.length} hint="Pseudonymous sample records" icon={HeartPulse}/>
          <StatCard label="Leave requests" value={data.leave.length} hint="Sample leave register" icon={CalendarDays}/>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 lg:col-span-2"><h2 className="font-semibold text-white">Employment integrity</h2><p className="mt-1 text-xs text-slate-400">Keep planning, approvals, funding and actual hires separate.</p><div className="mt-5 grid gap-3 sm:grid-cols-3">{[['Proposed','Identified for planning'],['Approved','Authorised by governance'],['Funded','Budget actually allocated'],['Vacant','Approved and funded; not filled'],['Recruiting','Recruitment underway'],['Filled','Worker commenced employment']].map(([name,desc]) => <div key={name} className="rounded-xl bg-white/[0.035] p-3"><div className="text-sm font-medium text-cyan-100">{name}</div><div className="mt-1 text-[11px] leading-relaxed text-slate-500">{desc}</div></div>)}</div></div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><h2 className="font-semibold text-white">Living standards</h2><ul className="mt-4 space-y-3 text-xs text-slate-300">{['On-time wages and transparent salary bands','Leave, healthcare and retirement provisions','Safe workplaces and reasonable workloads','Training, apprenticeships and progression','Fair shifts, rest and grievance channels'].map(item => <li key={item} className="flex gap-2"><CheckCircle2 size={15} className="shrink-0 text-emerald-300"/>{item}</li>)}</ul></div>
        </div>
      </section> : <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-300">Registry module</p><h2 className="mt-1 text-xl font-semibold text-white">{nav.find(item => item.key === active)?.label}</h2><p className="mt-1 text-xs text-slate-400">{active === 'recruitment' ? 'Track the recruitment lifecycle without inflating actual headcount.' : 'Create and review structured records for this area.'}</p></div><div className="flex gap-2">{active !== 'legal' && <button onClick={exportCsv} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs text-slate-300 hover:bg-white/10"><ArrowDownToLine size={14}/>Export CSV</button>}{active !== 'legal' && <button onClick={addForActive} className="flex items-center gap-2 rounded-xl bg-cyan-400 px-3 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300"><Plus size={14}/>Add record</button>}</div></div>
        <div className="mb-4 flex flex-wrap gap-2"><label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5"><Search size={15} className="text-slate-500"/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records…" className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"/></label><select value={filter} onChange={e => setFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-xs text-slate-300"><option>All</option>{Array.from(new Set(activeRows.map(row => String(row.status || row.portfolio || row.type || '')).filter(Boolean))).map(option => <option key={option}>{option}</option>)}</select></div>
        {active === 'recruitment' ? <div className="mb-4 grid gap-3 sm:grid-cols-3">{['Proposed','Recruiting','Offer issued'].map(status => <div key={status} className="rounded-xl border border-white/10 bg-white/[0.035] p-3"><div className="text-xs text-slate-400">{status}</div><div className="mt-1 text-xl font-semibold text-white">{data.positions.filter(p => p.status === status).length}</div></div>)}</div> : null}
        {active !== 'legal' && <>{renderTable()}<p className="mt-3 text-[11px] text-slate-500">Showing {visibleRows.length} of {activeRows.length} records · Stored in this browser only.</p></>}
      </section>}

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-[11px] text-slate-500"><span>TRANSFORM. ADVANCE. TRANSCEND.</span><span>Human-centred · Privacy-first · Evidence-led</span></footer>
      {notice && <div className="fixed bottom-4 left-1/2 z-[70] w-[min(92vw,620px)] -translate-x-1/2 rounded-xl border border-white/10 bg-slate-900/95 px-4 py-3 text-xs text-slate-300 shadow-xl">{notice}<button onClick={() => setNotice('')} className="ml-3 text-cyan-300">Dismiss</button></div>}
      {form && <RecordForm collection={form} onClose={() => setForm(null)} onSave={values => addRecord(form, values)}/>}
    </div>
  </div>;
}
