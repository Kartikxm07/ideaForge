import time
import json
from ragnarok.store import Store
from ragnarok.config import Settings
from ragnarok.agents import start_run, latest_view, execute_run
from ragnarok.model import ClaudeProvider

settings = Settings.from_env()
store = Store(settings.db_path)
owner = settings.owner_id

with store.connect() as db:
    docs = db.execute("SELECT document_key FROM documents WHERE owner_id=?", (owner,)).fetchall()
    keys = [d["document_key"] for d in docs]

print(f"Starting test run with {len(keys)} documents: {keys}")
t0 = time.time()
run = start_run(store, owner, keys, None)
run_id = run["id"]
print(f"Started run: {run_id}")

try:
    execute_run(store, owner, run_id, ClaudeProvider(settings))
except Exception as e:
    print(f"Error during execute_run: {e}")

t1 = time.time()
latest = latest_view(store, owner)
print(f"Finished in {t1 - t0:.2f}s with status: {latest['status']}, error: {latest.get('error')}")
