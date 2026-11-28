# Building and demo data

## First run on Windows

Use Windows PowerShell in the repository root. Install Python 3.12, Node.js 22.12 or later, Ollama, and the Windows Tauri build prerequisites (Rust with the MSVC toolchain, Visual Studio C++ Build Tools, the Windows SDK, and WebView2). Building or launching the development desktop shell requires those native tools.

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm.cmd ci --prefix frontend
ollama list
.\run-dreamos.bat
```

The first launch needs network access for any missing models. In Chat, enter “find my resume”. Check that the result names a file in the demo vault. To verify backend setup separately, run `.\backend\.venv\Scripts\python.exe -m pytest backend/tests -q`.

## Installer

```
cd frontend
npm run tauri build
```

Produces a Windows installer at
`frontend/src-tauri/target/release/bundle/msi/DreamOS_0.1.0_x64_en-US.msi` and
`frontend/src-tauri/target/release/bundle/nsis/DreamOS_0.1.0_x64-setup.exe`. Either installs
DreamOS as a standalone desktop app with a Start Menu entry. The installer packages only the
Tauri/React shell: Ollama and the FastAPI backend still have to be running separately. Build
artifacts are gitignored (`target/`); rebuild locally whenever you need a fresh installer.

## One-click launcher

`run-dreamos.bat` (or `run-dreamos.ps1`) starts Ollama if it is not already running, pulls
`nomic-embed-text` and `llama3.2` if missing, starts the backend if it is not running, indexes
the vault, launches the app (the built release exe if present, otherwise `npm run tauri dev`) and
waits for the window to close. On exit it stops only what it started: Ollama is left running if
it was already up, since other local projects share the instance.

## Regenerating the demo vault

```
python backend/scripts/generate_demo_vault.py --reset
```

Wipes and rewrites `demo-vault/` from the fixed dataset in that script, so the messy "before"
state is reproducible for repeated demos. Then re-index with `Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8420/index` in PowerShell.

## Documents

`docs/DreamOS-Project-Monitoring-I.docx` is the department deliverable for the Project
Monitoring - I checkpoint: literature review, requirement analysis, system design (architecture,
DFDs, UML, ER diagram, wireframe) and implementation status as of that checkpoint. Diagram
sources are in `docs/diagrams/`.

### Final report and presentation

Start in the repository root. The report builder imports the Node package `docx`. The deck uses `pptxgenjs`, `react`, `react-dom`, `react-icons`, and `sharp`. These are document-building tools, separate from the desktop app. For an existing global installation, set `$env:NODE_PATH = (npm.cmd root -g)`. The original builders do not record their tool versions. The page-number script uses `pypdf`, included in the backend requirements. Run it with the backend’s Python environment.

1. Run `node docs/blackbook/build_blackbook.js` to generate the Word report. Close the report in Word before exporting.
2. In an interactive Windows PowerShell session with desktop Word installed, run `.\docs\blackbook\export.ps1`. Run `.\backend\.venv\Scripts\python.exe docs/blackbook/make_pages.py` to read the exported PDF captions into `pages.json`.
3. If the page map changes, repeat the build and export. Run the export with `-Toc` to refresh the contents page and check the page map again. Compare captions, contents, and page numbers before distributing the report.
4. Run `node docs/deck/build_deck_final.js`. Open the generated PowerPoint file and export all slides to PDF beside it. Compare every slide with its exported page.
5. The saved retrieval and scale results are in [benchmarks](benchmarks/). For intent routing, the historical 23/26 run is recorded in [the handoff](../HANDOFF.md). A per-query result file for that run is unavailable.
