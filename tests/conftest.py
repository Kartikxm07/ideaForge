"""Keep integration tests independent of a running local model server."""
import pytest


@pytest.fixture(autouse=True)
def offline_model_services(monkeypatch):
    def unavailable(*args, **kwargs):
        raise RuntimeError("Model unavailable in offline tests")

    monkeypatch.setattr("thor_agent.thor.ThorExtractor._call_llm", unavailable)
    monkeypatch.setattr("ragnarok.rag._embed_text", lambda *args: None)
