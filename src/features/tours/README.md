# Tour templates and Tour → Quotation

Real backend only; existing shell/primitives, typed services and scoped CSS Modules. No mock fallback or localStorage data store. Read D:/Đồ án/output/Ke_hoach_trien_khai_Tour_va_Bao_gia.md before implementation.

## Routes and workflow

- /tours, /tours/new, /tours/:tourId, /tours/:tourId/edit: reusable templates.
- /tours/:tourId/days/:dayNumber/edit: day prose, planned services by category, reorder/remove; choose resources from the existing Supplier directory. The building icon replaces an individual service resource. Save the day to persist.
- Resources: rooms, menus, tickets, routes/vehicle types and visa. Missing resources must first be entered in the supplier profile. This composes days; it is not a library of complete supplier itineraries.
- /tours/:tourId/quotation/new: partner/segment, departure, flight, pax/FOC, VND/USD rate, markup, supplement and entry of quantity/unit/occurrences for each service. Quantities start blank for every group. Opens the overview.
- /quotes/:quoteId/program: private group snapshot; header/day/service edits use quotation APIs. Source template and other groups remain unchanged.
- /quotes/:quoteId and /quotes/:quoteId/print: existing quotation workspace and program/price print.

Menu/read access uses quotes.view; writes use quotes.edit and backend ownership checks. Template caches include user identity.

## Prices and limits

Creation uses USD. Only a single eligible resource/date/segment price is selected automatically. Ambiguous/absent prices remain pending and excluded from totals. Resolve with actual Price Repository selection or a confirmed manual price, including intentional zero. Sending blocks pending/expired-price lines. Date changes preserve stored prices and show validity warnings. Print hides internal notes/costs and labels incomplete totals.

No migration: no independent header region/route, nights or description; no structured B/L/D, meal inclusion/package automation, Request/AI or bilingual print. Dining appears together without inventing meal assignments. Existing quotation options/pricing are reused.

Figma: Tour01–03 110:2541 / 110:2610 / 110:2689; Tour04–07 110:2801 / 110:2857 / 110:2968 / 110:3144. Step04 follows the user's 04/11 clarification: resources come from the existing Supplier directory.
