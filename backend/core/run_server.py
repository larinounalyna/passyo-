"""
run_server.py — Start the Passyo Core API from backend/core.

Usage (from backend/core, with DM_ENV or venv active):
    python run_server.py

This adds backend/ to sys.path so `core.*` imports resolve correctly.
"""
import sys
from pathlib import Path

# backend/ must be on PYTHONPATH (parent of the core package)
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "core.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        reload_dirs=[str(BACKEND_ROOT / "core")],
    )
