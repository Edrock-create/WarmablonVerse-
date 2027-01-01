# Warmablon Human Development & Employment Programme

**Status:** Working institutional blueprint  
**Principle:** Transform. Advance. Transcend.  
**Purpose:** Update Warmablon's departments and institutional workforce so that development creates meaningful human employment, fair livelihoods, skills, and stronger communities.

## 1. Founding direction

This is an expansion and workforce-modernisation programme, not a restart of existing institutions or an assumption that their standards have not been met. Existing institutional standards and capabilities are treated as the starting premise. The work here is to map departments, improve operations, identify additional human roles, build career pathways, and improve living standards.

People are the purpose of the system. Technology and AI should augment human capability, reduce unsafe or repetitive burdens, and create new occupations. Automation proposals must include a human-impact assessment, retraining or redeployment plan, and accountable human oversight. Productivity gains should be evaluated alongside employment quality and community benefit.

## 2. Network-wide institutional portfolio

The workforce registry should cover every institution and operating unit, including:

1. **Healthcare:** hospitals, specialist centres, community clinics, laboratories, pharmacies, ambulance services, public health, rehabilitation, medical research, and health administration.
2. **Education:** nurseries, daycare and early-childhood centres, primary and secondary schools, special education, colleges, universities, technical and vocational institutes, teacher development, libraries, and digital learning.
3. **Agriculture and food systems:** farms, cooperatives, agronomy, veterinary services, irrigation, fisheries, forestry, food processing, storage, quality assurance, and agricultural research.
4. **Construction and the built environment:** architecture, surveying, civil engineering, building trades, materials, housing, facilities management, maintenance, and urban/rural planning.
5. **Energy and utilities:** electricity generation and distribution, renewable energy, water supply, sanitation, waste services, energy efficiency, and utility maintenance.
6. **Manufacturing and production:** fabrication, textiles, food and beverage production, machinery, electronics, quality control, packaging, repair, and industrial safety.
7. **Transport and logistics:** public transport, road and fleet operations, vehicle maintenance, warehousing, freight, supply chains, dispatch, aviation and maritime support where applicable.
8. **Technology and communications:** software, AI, data, cybersecurity, networks, telecommunications, digital support, product design, systems administration, and responsible technology research.
9. **Finance and enterprise:** accounting, audit, banking services, insurance, payments, financial education, procurement finance, business development, and entrepreneurship support.
10. **Trade, retail and distribution:** shops, markets, wholesale, inventory, customer service, merchandising, e-commerce, and last-mile delivery.
11. **Hospitality, tourism and food service:** accommodation, catering, restaurants, tourism operations, guiding, events, travel services, and cultural tourism.
12. **Arts, media, culture and sport:** design, music, film, publishing, journalism, heritage, museums, libraries, sport coaching, facility operations, and creative production.
13. **Research and science:** laboratories, field research, environmental science, public policy research, engineering research, social science, statistics, and research administration.
14. **Community and social development:** childcare, elder support, disability inclusion, social work, community outreach, youth services, housing support, and livelihood programmes.
15. **Public administration and professional services:** legal services, governance support, records, planning, human resources, payroll, compliance, communications, inspection, and service delivery.
16. **Environment and natural resources:** conservation, land management, water catchments, biodiversity, climate adaptation, environmental monitoring, and sustainable resource management.

Each portfolio may contain multiple institutions, campuses, branches, facilities, and community service points. The registry must represent that hierarchy rather than treating each portfolio as one workplace.

## 3. Education institutions and employment families

The education portfolio includes nurseries, early-childhood development centres, daycare, kindergarten, primary schools, junior and senior secondary schools, special education institutions, boarding schools, colleges, universities, technical and vocational institutes, apprenticeship centres, research institutes, libraries, and digital learning services.

Employment families include:
- Early-childhood educators, nursery practitioners, childcare assistants, child-development specialists, cooks, nutrition staff, and child-safety personnel.
- Primary and secondary teachers, subject specialists, teaching assistants, special-education teachers, counsellors, librarians, nurses, laboratory staff, sports coaches, and ICT support.
- College instructors, lecturers, professors, tutors, assessors, workshop technicians, laboratory scientists, research assistants, deans, registrars, and faculty administrators.
- Vocational instructors, master craft workers, apprenticeship coordinators, assessors, equipment technicians, and workplace mentors.
- Digital learning designers, online tutors, accessibility specialists, software developers, platform support, digital librarians, and learning-data analysts.
- School and campus operations staff: administrators, accountants, HR officers, procurement staff, drivers, catering teams, cleaners, maintenance workers, groundskeepers, and safety personnel.

## 4. Healthcare institutions and employment families

The healthcare portfolio includes hospitals, specialist centres, clinics, maternity services, emergency and ambulance networks, laboratories, blood services, pharmacies, rehabilitation centres, community health, public health, and medical research.

Employment families include:
- Licensed doctors, specialist doctors, clinical officers, nurses, midwives, dentists, pharmacists, and other regulated practitioners.
- Laboratory scientists and technicians, radiographers, imaging technologists, phlebotomists, biomedical engineers, and medical-equipment technicians.
- Physiotherapists, occupational therapists, speech and language therapists, dietitians, psychologists, counsellors, and social workers.
- Ambulance crews, dispatchers, patient transport teams, health educators, community health workers, and infection-prevention personnel.
- Medical records, health information systems, reception, billing, finance, procurement, HR, facilities, catering, cleaning, laundry, waste management, and security staff.

Clinical duties must remain within each worker's lawful scope of practice and verified professional credentials. AI may assist administration and information workflows but must not independently replace qualified clinical judgement.

## 5. Workforce registry: required data model

Every institution, department, job family, position, and employee should have a traceable record. The initial registry should use these entities:

### Institution
- institution_id
- institution_name
- portfolio
- institution_type
- parent_institution_id
- location and service area
- operating status
- responsible executive
- service hours
- accreditation or regulatory reference (record existing evidence; do not assume or fabricate it)

### Department
- department_id
- institution_id
- department_name
- service purpose
- supervisor_position_id
- operating hours
- critical-service designation
- staffing coverage requirement

### Position
- position_id
- department_id
- job_title
- job_family
- role_description
- required competencies
- qualification or licence requirement, where applicable
- employment type
- shift pattern
- supervisor_position_id
- salary band and benefits eligibility
- number of approved posts
- number of funded posts
- number of filled posts
- number of vacancies
- funding source and budget reference
- human-impact / automation review reference

### Worker
- worker_id (internal identifier; avoid exposing national identity numbers)
- position_id
- employment status
- contract type
- start date
- work location
- verified qualifications and professional registration references, where applicable
- compensation band
- benefits enrolment
- training record
- leave and relief arrangement
- emergency contact data held separately with restricted access

### Workforce plan
- plan_id
- department_id
- planning period
- demand forecast and assumptions
- current staffing
- target staffing
- funded recruitment capacity
- training and apprenticeship places
- retention and succession plan
- approved budget
- outcome measures

Personal and employment records require role-based access, data minimisation, audit logs, secure retention, and lawful processing. Public dashboards should use aggregated, non-identifying information.

## 6. Position and recruitment status definitions

Never combine these into one misleading headcount:

- **Proposed:** a role identified for planning.
- **Approved:** formally authorised by the responsible governance process.
- **Funded:** budget is allocated and available.
- **Vacant:** approved and funded but not filled.
- **Recruiting:** an active recruitment process is underway.
- **Offer issued:** a candidate has received an offer.
- **Filled:** a person has accepted and commenced employment.
- **On leave:** an employed worker is temporarily absent under the applicable policy.
- **Closed:** the position is no longer active.

Report proposed, approved, funded, vacant, recruiting, and filled positions separately. Do not announce a job as created or a person as hired until the relevant evidence exists.

## 7. Human employment and living-standards commitments

Each institution should adopt a fair-work framework covering:

1. Transparent salary bands and equal pay for equivalent work.
2. Reliable, on-time wages and clear payslips.
3. Written employment terms and lawful working hours.
4. Paid leave and appropriate sickness, maternity, paternity, and family-care provisions.
5. Healthcare and occupational-safety arrangements.
6. Retirement or pension provisions where applicable.
7. Safe equipment, protective clothing, and safe facilities.
8. Training, apprenticeships, mentorship, and funded professional development.
9. Transparent promotion and internal mobility.
10. Accessible grievance, whistleblowing, and anti-harassment channels.
11. Reasonable workloads, rest periods, and fair shift rotation.
12. Practical support for transport, housing, meals, or childcare where viable and equitably designed.

Compensation must be based on role responsibility, skill, local labour conditions, affordability, and applicable law. Do not publish invented market rates or promise benefits without an approved funding source.

## 8. Staffing and continuous-service coverage

Only genuinely essential services should operate continuously. For 24/7 functions, staffing plans must account for weekly hours, rest periods, leave, training, sickness cover, and relief capacity. A single person assigned to a post is not a sustainable 24/7 staffing plan.

Other departments should use service-demand-based opening hours rather than imposing unnecessary night shifts. Shift schedules should include documented handovers, named duty leads, backup coverage, and fair rotation.

## 9. Local employment and career pathways

Every portfolio should create accessible entry routes:
- Graduate and school-leaver programmes.
- Paid apprenticeships and vocational placements.
- Return-to-work pathways.
- Mid-career reskilling and recognition of prior learning.
- Community recruitment and rural service opportunities.
- Internship and supervised research placements.
- Progression from assistant to skilled practitioner to supervisor and specialist.
- Supplier and small-business opportunities for local enterprises.

Recruitment should be open, merit-based, non-discriminatory, and transparent. Local recruitment targets, if adopted, must be lawful, measurable, and accompanied by training capacity.

## 10. AI, automation and human-impact review

Before introducing automation into a department, document:
- The task being improved and the evidence of need.
- Which tasks remain human-led.
- Whether the change removes, changes, or creates positions.
- Worker consultation and impact assessment.
- Training, redeployment, or transition support.
- Safety, privacy, security, accessibility, and accountability controls.
- Productivity, service-quality, and employment outcomes after implementation.

The default objective is human augmentation and better service. Where tasks change, workers should receive a fair opportunity to retrain or move into other productive roles.

## 11. Department scorecard

Review monthly or quarterly, with comparisons over time:
- Filled jobs and net new jobs.
- Approved, funded, and vacant positions.
- Local and regional employment distribution.
- Apprenticeships, internships, and entry-level placements.
- Median earnings and wage-payment timeliness.
- Benefits and pension coverage.
- Training completions and internal promotions.
- Staff turnover, retention, and absence.
- Workplace safety and reported incidents.
- Employee feedback and grievance resolution.
- Service availability and quality.
- Productivity gains and roles created or redesigned through technology.
- Budget utilisation and long-term financial sustainability.

Disaggregate results responsibly by location, job family, employment type, and other lawful categories while protecting individual privacy.

## 12. Implementation sequence

1. Inventory existing institutions, facilities, departments, and current workforce records.
2. Map every department to the portfolio taxonomy in this document.
3. Validate existing filled posts and qualifications against authoritative internal records.
4. Identify workload gaps, unfilled services, and additional roles.
5. Cost positions and benefits; separate proposed, approved, and funded posts.
6. Prioritise recruitment by service need, worker safety, and available funding.
7. Establish apprenticeships, training, and career pathways.
8. Implement the workforce registry with privacy and access controls.
9. Publish an aggregated employment and living-standards scorecard.
10. Review results and continuously improve.

## 13. Governance rule

The programme coordinates workforce development; it does not itself prove that institutions are operational, that a vacancy is funded, or that a worker has been hired. Each real-world institution remains accountable for its own management, professional obligations, employment decisions, and financial controls.

**Measure success by the quality of people's lives and the services they receive—not by the size of an organisation chart.**

## 14. Legal Authoriser function in the Workforce Registry

The Workforce Registry includes a dedicated **Legal Authorisers** module listing seven authorised AI legal-support roles:
1. Legal Director / General Counsel.
2. Corporate & Commercial Lawyer.
3. Intellectual Property Lawyer.
4. Employment & Labour Lawyer.
5. Contracts & Procurement Lawyer.
6. Technology, AI & Data Protection Lawyer.
7. Regulatory, Litigation & Dispute Resolution Lawyer.

These are institutional AI support roles, not licensed human practitioners, verified human hires or payroll positions. The module displays each role's mandate and review focus. It does not create an independent legal authority or a live agent execution system.

The agents may research, draft, review, challenge and recommend. The Legal Director coordinates the work; the Warmablon MD or another properly authorised human makes institutional decisions. Qualified practising Zambian counsel must validate matters requiring regulated legal services or formal legal opinions. No agent may independently sign, file, represent, spend funds, transfer rights or bind the institution.

The canonical role register is maintained at `docs/governance/LEGAL-AUTHORISER-AGENTS-REGISTER.md`.
