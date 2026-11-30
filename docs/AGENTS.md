# DreamOS contribution record

## Context

DreamOS is a three-person final-year project. This contribution pass covers documentation, presentation review and selected application fixes. The final report's Appendix D records the original team roles. Work uses local tools and synthetic demo files.

| Part | Owner | Status and evidence |
| --- | --- | --- |
| Team attribution and documentation | Krushna Kadam with Codex | README links the final report and slides. BUILD.md covers first-run setup and export. |
| Report and slide checks | Codex for Krushna | 49 report pages, 34 caption references and 30 slides checked. Figure J.1 belongs on printed page 39. See the monitoring checklist. |
| Application changes | Codex for Krushna | Windows collision and damaged-PDF checks used a temporary vault, real SQLite and stubbed model/vector services. Model matching and chat session rotation passed isolated checks. Keyboard interaction, the full backend suite and the frontend build await a configured environment. |

| UI screenshots | Codex for Krushna | README now displays current chat, graph, and workspace screenshots in light and dark themes. Browser captures use sample data. |

## Decisions

2026-11-28. Preserve the submitted report and slide exports as historical deliverables. Record review findings separately. Credit earlier work using Appendix D and new work using the contribution branch.

## Status

Phase 5. Source changes are committed on the contribution branch. Run the Windows and Linux backend checks, frontend build, installed-app rehearsal and keyboard walkthrough before release.
