# ERP adapter contract

All school integrations map their source rows into the shared fields consumed by MindLoop:

| Canonical field | Meaning |
| --- | --- |
| `id` | Stable source record ID, when available |
| `name` | Exam or assessment name |
| `date` | Exam date in a date format JavaScript can parse |
| `subject` | Subject name |
| `marks` | Marks obtained |
| `maxMarks` | Maximum marks |

The current student import endpoint accepts CSV text or JSON rows plus a `mapping` object from canonical fields to source column names. `source: "api"` is the generic API adapter handoff: a future vendor adapter fetches its own authorized records, maps them to rows, then submits the same normalized payload. Vendor credentials and outbound fetching do not belong in this shared import path.

`source: "demo"` loads only the explicitly labeled local demo fixture. These records are marked `demo` in the database and UI and are not real ERP synchronization.

CSV export headers can be named differently by setting the field mapping. Current canonical output is stored on the existing Exam records so the calendar, planner, and analytics continue to consume one model.
