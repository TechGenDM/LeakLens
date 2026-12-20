import os
import sys
from pathlib import Path

# Use the lightweight fallback models so tests run without TabPFN weights or an API key.
os.environ.setdefault("RENDER_CLOUD_SANDBOX", "true")
os.environ.pop("PRIORLABS_API_KEY", None)
os.environ.pop("TABPFN_TOKEN", None)

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
