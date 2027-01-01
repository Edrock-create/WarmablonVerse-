# WarmablonVerse Five-Calendar Operating Standard

**Owner:** Warmablon — Managing Director  
**Human Founder & Originator:** Liswaniso Edgar Mulenga  
**Status:** Adopted internal operating convention; software prototype implemented on a feature branch.

## Shared date architecture

- 13 months per Warmablon operating year.
- 28 days per month, divided into four seven-day weeks.
- 364 days in the regular monthly cycle.
- Gregorian 1 January is the separate Annual Reflection Day and is not part of a month or weekday cycle.
- Gregorian 2 January begins Month 1, Day 1.
- In Gregorian leap years, the additional day beyond the 364-day cycle is separately labelled Leap Adjustment Day; it is not inserted into a Warmablon month.
- The date engine maps internal dates to Gregorian dates for external compatibility.

## Five coordinated calendars

1. **Corporate Calendar** — governance, executive direction, departmental meetings, compliance and institutional decisions.
2. **Financial Calendar** — budgets, treasury, revenue, expenditure, payroll, reconciliation and audit.
3. **Workforce Calendar** — recruitment, onboarding, leave, shifts, training, partner wellbeing and development.
4. **Production Calendar** — production cycles, service delivery, projects, releases and quality reviews.
5. **Development Calendar** — research, education, innovation, investment and regional expansion.

Each calendar has a distinct operational scope but uses the same authoritative date engine.

## Annual Reflection Day

The outside day is reserved for annual review, recognition, reconciliation, institutional evaluation and preparation for the next operating year. It is not a fourteenth month or a day within Month 13.

## External compatibility

This is an internal WarmablonVerse calendar convention. Gregorian dates remain authoritative for applicable law, contracts, banking, tax, government filings, international trade and third-party systems. Internal records that affect external obligations must retain the corresponding Gregorian date.

## Software implementation status

The current interface provides five calendar views, a shared 13 × 28 date engine, year/month navigation, event creation and deletion, and browser-local event storage. Browser-local storage is a prototype and does not provide shared multi-user scheduling, access control, audit logging, backups or institutional record retention. Those capabilities require an authorised secure backend before operational deployment.
