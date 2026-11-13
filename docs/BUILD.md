# Building and demo data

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
state is reproducible for repeated demos. Then re-index: `curl -X POST http://localhost:8420/index`.

## Documents

`docs/DreamOS-Project-Monitoring-I.docx` is the department deliverable for the Project
Monitoring - I checkpoint: literature review, requirement analysis, system design (architecture,
DFDs, UML, ER diagram, wireframe) and implementation status as of that checkpoint. Diagram
sources are in `docs/diagrams/`.
