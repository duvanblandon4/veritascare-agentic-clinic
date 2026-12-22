# VeritasCare Community Clinic — Open Agentic Web

**Live Open Agentic Website:** https://duvanblandon4.github.io/veritascare-agentic-clinic/  
**Built for:** [The Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant AI Lab · MIT Media Lab NANDA · Mozilla Otari · AWS)

## What It Solves
Patients visiting local community clinics face fragmented phone trees, hidden self-pay fees, and zero clarity on insurance copays or lab visit prep. **VeritasCare** turns a standard static clinic scheduling website into an **Open Agentic Website** (MVP Profile 0.3) where:
- Visitors can browse, filter, book, and cancel appointments directly in the UI **or** via a browser-native multi-agent AI concierge.
- **Zero backend / Zero host LLM cost:** All agent reasoning runs in the visitor's browser using **Bring-Your-Own-Key (BYOK)** via Mozilla Otari (`https://api.otari.ai/api/v1`) or OpenRouter/OpenAI.
- **Strict Grounding & Safety Boundaries:** Agents read live schedule/fee data exclusively through grounded `website_*` actions, refuse medical diagnosis/prescriptions, direct emergencies to 911, and require an explicit native `<dialog>` confirmation before any irreversible action (`book_appointment`, `cancel_appointment`).

## Multi-Agent Architecture (`veritascare_clinic`)
- **`clinic_concierge` (front agent):** Reads live clinic state (`website_get_clinic_state`), filters or selects open slots in the visible DOM (`website_filter_appointments`, `website_select_slot`), executes confirmed bookings/cancellations (`website_book_appointment`, `website_cancel_appointment`), and delegates visit-prep questions.
- **`care_prep_advisor` (specialist agent):** Provides exact specialty visit preparation instructions (e.g., 8–12h fasting for lab panels, dermatology skin prep, pediatric immunization records) grounded strictly in live site data.

## Published Open Agentic Web Artifacts
- `agent-manifest.json` — Public manifest declaring the `veritascare_clinic` network, Otari BYOK router, and 5 grounded `website_*` actions.
- `veritascare_clinic.network.json` — Resolved Neuro SAN agent network JSON compiled from `veritascare_clinic.hocon`.
- `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json` — Discovery metadata.
- `bridge/action-bridge.html` & `bridge/agent-manifest.json` — Cross-site Open Agentic Web bridge.

## Verification
```bash
node --test "./tests/*.test.mjs"
```
All actions validate `stateVersion` to prevent stale bookings and share one source of truth (`App.page`) between human UI controls and AI agent tool calls.
