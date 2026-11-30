<picture>
<source media="(max-width: 600px)" srcset=".github/plate-narrow.svg">
<img src=".github/plate.svg" alt="DreamOS: A file manager that finds things by what they mean, not where they were put. final-year B.Tech project; imports the personal-llm kernel; MGM University, IICT. Core strip: 53 commits over 14 weeks, Jul 2026 to Oct 2026." width="100%">
</picture>

# DreamOS

Finding a file by meaning is only worth building if it beats searching for words. On a 36-query
labelled set over a 37-file vault, DreamOS ranks the right file first for 34 queries (94%),
BM25 keyword search for 20 (56%) and filename search for 12 (33%). On the 10 queries that share
no word with the file they want, keyword and filename search score 0 and DreamOS scores 8. It
runs on a local FastAPI backend and local Ollama models, and indexes a sandboxed demo vault
instead of a real folder.

Final year B.Tech project, Dept. of Information Technology, IICT, MGM University. Team: Zaid Ali
Syed (2305139), Om Vyas (2305170), Krushna Kadam (2305165). The proposal's idea: operating
systems organize files by folders; DreamOS organizes information by meaning, so you describe what
you need and it works out the intent.

### Team contributions

The final report records Zaid Ali Syed's work on system design, implementation, benchmarks, and technical writing. Om Vyas developed test cases and checked results against expected answers. Krushna Kadam structured and formatted the report, prepared the slides, and reviewed the final deliverables. All three took part in design discussions, demo rehearsal, and review.

See [Appendix D of the final report](docs/blackbook/DreamOS-Final-Year-Project-Report.pdf), [slide 28 of the final presentation](docs/deck/DreamOS-Final-Monitoring.pdf), and the [demo script](docs/DEMO-SCRIPT.md).

## Run DreamOS

It is for someone with a messy folder of mixed documents who remembers what a file was about, not
what it was called. You need Windows, Python 3.12, Node, and [Ollama](https://ollama.com) with
`nomic-embed-text` and `llama3.2`.

```
run-dreamos.bat          # one click: starts Ollama and the backend, indexes the vault, opens the app
```

For a fresh Windows checkout, follow the [first-run instructions](docs/BUILD.md#first-run-on-windows). To run manually from the repository root in PowerShell, start the backend in one terminal and use a second terminal for the remaining commands.

```
# Terminal 1
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8420

# Terminal 2
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8420/index
cd frontend
npm.cmd run tauri dev
```

Then type "find my resume", "organize my unsorted files", or "find my invoices" followed by
"open the second one". Installer build and demo-vault regeneration are in
[`docs/BUILD.md`](docs/BUILD.md).

### Dark mode

![Chat tab in dark mode](docs/screenshots/ui-chat.png)
![Knowledge graph in dark mode](docs/screenshots/ui-knowledge-graph.png)
![Workspaces in dark mode](docs/screenshots/ui-workspaces.png)

### Light mode

![Chat tab in light mode](docs/screenshots/ui-chat-light.png)
![Knowledge graph in light mode](docs/screenshots/ui-knowledge-graph-light.png)
![Workspaces in light mode](docs/screenshots/ui-workspaces-light.png)

## What it does

| Module | Behaviour | Code |
|---|---|---|
| Natural Language Interface | classifies intent (search, open, related, workspace, organize) and routes; "open" launches the best match in its default app via Tauri's opener, scoped to `$HOME/**` | `nl_interface.py`, `frontend/src-tauri/capabilities/default.json` |
| Semantic Search | embeddings in ChromaDB; returns files near the best hit rather than above one fixed score, plus a small keyword boost; weak matches are marked "low confidence" and `open` will not launch them | `search.py` |
| AI File Organizer | LLM summary, tags and category per file; reversible apply/revert into semantic folders | `organizer.py` |
| Knowledge Graph | typed, weighted edges: similar content (mean-centered embedding similarity), direct references, shared AI tags; clusters by average-linkage merging | `knowledge_graph.py` |
| Context Memory | conversation turns per session so "open it" or "the second one" resolve against what was just shown; records opens, which break near-ties | `context_memory.py` |
| Workspace Manager | rule-based, explainable recommendations (related groups, frequently used, duplicates, unorganized, stale) and named workspaces that open all their files at once | `workspace.py` |
| Privacy audit | reads live config and lists each network endpoint and whether it is loopback; it does not inspect traffic | `privacy.py`, `GET /privacy/audit` |

## Measured

| What | Result | Source, date |
|---|---|---|
| Hit@1, 36 queries, 37 files | DreamOS 0.944, embedding only 0.917, keyword (BM25) 0.556, filename 0.333 | `docs/benchmarks/retrieval_comparison.json`, committed 2026-10-15 |
| Queries sharing no word with the target (10) | Hit@1: DreamOS 0.8, embedding only 0.9, keyword 0, filename 0 | same file |
| DreamOS against BM25, paired | wins 14 queries, loses 0, exact McNemar p = 1.2e-4 | `docs/benchmarks/retrieval_uncertainty.json`, 2026-10-21 |
| DreamOS against embedding only | wins 2, loses 1, p = 1.0: not distinguishable | same file |
| Opening a file | guarded open (threshold 0.55, ambiguity margin 0.05) opened 29, all correct; opening the top hit blindly opened 36, 2 wrong | `retrieval_comparison.json` |
| Scale, synthetic vaults of 500 / 2,000 / 5,000 files | graph rebuild 0.37 / 1.26 / 3.21 s; search p50 34.5 / 106.5 / 204.7 ms; indexing 5,000 files 276 s | `docs/benchmarks/scale_results.json`, 2026-10-13 |

The queries were written while reading the vault and the parameters were tuned on the same
vault, so the comparison is in-sample. The embedding-only baseline is as good as DreamOS within
noise; what DreamOS adds over it is the guarded open, the graph, memory and workspaces, not a
measured retrieval gain. Scale precision on synthetic data is a topic-separation check, not a
claim about real documents.

## Architecture

A Tauri + React desktop shell talks to a local FastAPI service. The service extracts and chunks
text, embeds it through Ollama, and keeps vectors in ChromaDB and metadata in SQLite. Every
derived table (edges, turns, usage, workspace membership) is keyed on `files.id`, not path, so
the organizer can move files without resyncing anything. Recommendations are rule-based on
purpose: reproducible and explainable, with no extra LLM calls.

| Layer | Files |
|---|---|
| Indexing | `extractors.py`, `indexer.py`, `ollama_client.py`, `vectorstore.py`, `db.py` |
| Retrieval and routing | `search.py`, `nl_interface.py`, `context_memory.py` |
| Structure | `organizer.py`, `knowledge_graph.py`, `workspace.py` |
| Service | `main.py`, `config.py`, `privacy.py` (all in `backend/app/`) |
| Desktop | `frontend/src/` (Chat, Knowledge graph, Workspaces tabs; d3-force graph), `frontend/src-tauri/` |
| Data | `demo-vault/` (messy on purpose), `backend/scripts/` (vault generator, evals, scale bench) |

## Tests

`cd backend && ./.venv/Scripts/python.exe -m pytest -q`: 123 passed (run 2026-11-13, Windows 11,
Python 3.12). Fully offline: embeddings and LLM calls are mocked in `tests/conftest.py`, so no
Ollama is needed. CI runs `pytest backend/tests -q` on every push.

## Status

All six proposed modules are built and tested, and the Windows installer builds. The paper
and report documents live in `docs/` (`DreamOS-Project-Monitoring-I.docx`, diagram sources in
`docs/diagrams/`). Not verified: the rebuilt release exe was never launched after the
2026-10-13 build (`HANDOFF.md`).

## Limits

- Intent routing uses a 3B local model. On 26 held-out phrasings it routed 23 correctly (88%, a
  development-time measurement recorded in `HANDOFF.md` with no results file); borderline wording
  such as "which files should I archive" can land on `organize` instead of `workspace`.
- Short queries are best effort: in the committed 36-query run the misses were two vague
  descriptive queries (for example "spending breakdown for the semester") whose top hit was
  `quotes.txt`; an earlier 31-query tuning set (27 of 27 valid queries had a correct file
  somewhere, 24 of 27 first, no results file kept) is superseded by the comparison above.
- Graph clustering is conservative: some related files stay unlinked rather than risk grouping
  unrelated ones.
- The similarity step builds a dense matrix of all file pairs (about 200 MB at 5,000 files);
  beyond roughly ten thousand files it would need an approximate nearest-neighbour index.
- The installer packages only the desktop shell; Ollama and the backend must run separately.
- Re-indexing prunes entries of files that no longer exist, and does nothing if the vault folder
  itself is missing. `/health` reports whether Ollama is reachable and which models are missing.

MIT licensed, see [`LICENSE`](LICENSE).

---

<sub>One plate from the survey at [github.com/zaidwhy](https://github.com/zaidwhy). The strip on the plate above is this repository's own commit history, one band per week.</sub>
