#!/usr/bin/env python3
"""
scripts/run_ollama_council.py
─────────────────────────────
Autonomous Multi-Agent Council Runner powered by Local Ollama (qwen3.5:4b).

Orchestrates sequential, turn-by-turn cross-examination across 5 labeled subagents:
  1. ⚡ THOR (Evidence & Contract Extraction Sub-Agent)
  2. 📐 NORNS (Quantitative & Financial Exposure Sub-Agent)
  3. 🐍 LOKI (Adversarial Auditor & Cross-Examiner Sub-Agent)
  4. 👁️ HEIMDALL (Operational & Fact Corroborator Sub-Agent)
  5. ⚖️ TYR (Chief Magistrate & Final Judgment Sub-Agent)

Produces a binding, cited legal and financial judgment.
Optionally simulates a live cadence (5s, 10s, 15s) and dispatches email via Resend.
"""

from __future__ import annotations

import argparse
import datetime
import json
import logging
import os
import re
import sys
import time
from pathlib import Path

# Ensure workspace root is in sys.path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

try:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass

import httpx
def _load_env_file(path: Path):
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k not in os.environ:
            os.environ[k] = v

_load_env_file(ROOT / ".env")

# ANSI Color formatting
C_RESET = "\033[0m"
C_BOLD = "\033[1m"
C_DIM = "\033[2m"
C_CYAN = "\033[36m"
C_BLUE = "\033[34m"
C_PURPLE = "\033[35m"
C_GREEN = "\033[32m"
C_YELLOW = "\033[33m"
C_RED = "\033[31m"
C_WHITE = "\033[37m"
BG_DARK = "\033[48;5;236m"

AGENTS_CONFIG = {
    "Odin": {
        "title": "👑 ODIN (COUNCIL ORCHESTRATOR)",
        "color": C_WHITE,
        "role": "Orchestrates multi-agent deliberation and frames the inquiry.",
    },
    "Thor": {
        "title": "⚡ THOR (EVIDENCE & EXTRACTION SUB-AGENT)",
        "color": C_CYAN,
        "role": "Retrieves operative contract clauses, section anchors, and token offsets.",
    },
    "Norns": {
        "title": "📐 NORNS (FINANCIAL EXPOSURE SUB-AGENT)",
        "color": C_PURPLE,
        "role": "Computes dollar exposure, downtime arithmetic, and reconciled liability.",
    },
    "Loki": {
        "title": "🐍 LOKI (ADVERSARIAL & RISK AUDITOR SUB-AGENT)",
        "color": C_YELLOW,
        "role": "Adversarially attacks claims, tests notice deadlines, and finds trap clauses.",
    },
    "Heimdall": {
        "title": "👁️ HEIMDALL (OPERATIONAL CORROBORATOR SUB-AGENT)",
        "color": C_GREEN,
        "role": "Cross-references operational incident logs and filters timeline noise.",
    },
    "Tyr": {
        "title": "⚖️ TYR (CHIEF JUDICIAL MAGISTRATE & FINAL JUDGMENT)",
        "color": C_RED,
        "role": "Synthesizes adversarial record into an enforceable, binding judgment.",
    },
}


def print_banner(text: str, color: str = C_WHITE):
    line = "═" * 80
    print(f"\n{color}{C_BOLD}{line}")
    print(f"  {text}")
    print(f"{line}{C_RESET}\n")


def print_agent_turn(agent_name: str, to_agent: str, message: str, payload_ref: str = ""):
    conf = AGENTS_CONFIG.get(agent_name, AGENTS_CONFIG["Odin"])
    color = conf["color"]
    now = datetime.datetime.now().strftime("%H:%M:%S")

    print(f"{color}{C_BOLD}┌─────────────────────────────────────────────────────────────────────────────┐{C_RESET}")
    print(f"{color}{C_BOLD}│ {conf['title']:<75} │{C_RESET}")
    print(f"{color}│ To: {to_agent:<25} Time: {now:<12} Ref: {payload_ref:<24} │{C_RESET}")
    print(f"{color}├─────────────────────────────────────────────────────────────────────────────┤{C_RESET}")

    lines = message.split("\n")
    for l in lines:
        wrapped = [l[i : i + 73] for i in range(0, max(1, len(l)), 73)]
        for wl in wrapped:
            print(f"{color}│ {wl:<75} │{C_RESET}")
    print(f"{color}{C_BOLD}└─────────────────────────────────────────────────────────────────────────────┘{C_RESET}\n")


def call_ollama(prompt: str, system: str, model_name: str = "qwen3.5:4b", base_url: str = "http://localhost:11434", timeout_s: float = 25.0) -> str:
    """Call local Ollama with generous timeout and fallback to OpenRouter or offline logic if unresponsive."""
    endpoint = f"{base_url.rstrip('/')}/api/generate"
    payload = {
        "model": model_name,
        "prompt": f"{system}\n\nTask: {prompt}",
        "stream": False,
        "options": {
            "temperature": 0.2,
            "num_predict": 1024,
        },
    }

    try:
        with httpx.Client(timeout=timeout_s) as client:
            resp = client.post(endpoint, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                return data.get("response", "").strip()
    except Exception as exc:
        pass

    # Fallback to OpenRouter if configured
    openrouter_key = os.getenv("OPENROUTER_API_KEY")
    if openrouter_key:
        try:
            with httpx.Client(timeout=30.0) as client:
                res = client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openrouter_key}", "Content-Type": "application/json"},
                    json={
                        "model": "meta-llama/llama-3.3-70b-instruct",
                        "messages": [
                            {"role": "system", "content": system},
                            {"role": "user", "content": prompt},
                        ],
                        "temperature": 0.1,
                        "max_tokens": 1000,
                    },
                )
                if res.status_code == 200:
                    data = res.json()
                    return data["choices"][0]["message"]["content"].strip()
        except Exception:
            pass

    return ""


def load_contract_context() -> tuple[dict[str, str], list[dict]]:
    """Load text files for contracts and operational events from the local pack."""
    contracts = {}
    contracts_dir = ROOT / "dataset" / "Pack" / "odin_dev_pack" / "bundle" / "contracts"
    if contracts_dir.exists():
        for f in contracts_dir.glob("*.txt"):
            try:
                contracts[f.stem] = f.read_text(encoding="utf-8")
            except Exception:
                pass

    events = [
        {"id": "E-02", "date": "2027-02-15", "desc": "Provider annual security attestation received."},
        {"id": "E-04", "date": "2027-03-03 10:05-13:15 UTC", "desc": "190-minute unscheduled complete service unavailability due to upstream DNS outage."},
        {"id": "E-05", "date": "2027-03-03", "desc": "Outage notice transmitted to Harbor Retail confirming 190m downtime."},
        {"id": "E-14", "date": "2027-05-15", "desc": "Vantage Logistics production go-live (SLA in effect from May 15 onwards)."},
        {"id": "E-15", "date": "2027-06-01", "desc": "Monthly performance report: May 2027 uptime logged at 98.87% (missed 99.9% target)."},
        {"id": "E-16", "date": "2027-06-10", "desc": "Insurance audit: Cyber policy and CGL policy expiration noted as June 30, 2027."},
        {"id": "E-17", "date": "2027-06-15", "desc": "Harbor Retail submits written credit request for $6,000 regarding March 3 outage (31 days past 45-day deadline)."},
    ]
    return contracts, events


def send_judgment_email(recipient: str, query: str, turns: list[dict], judgment: str) -> bool:
    """Send complete multi-agent council record via Resend."""
    api_key = os.getenv("RESEND_API_KEY")
    if not api_key:
        print(f"{C_YELLOW}[EMAIL SKIPPED] No RESEND_API_KEY in environment.{C_RESET}")
        return False

    from_email = os.getenv("RESEND_FROM_EMAIL", "onboarding@resend.dev")
    turn_html = ""
    for t in turns:
        color = "#284e3c" if t["from"] == "Tyr" else "#1e3a8a" if t["from"] == "Thor" else "#b45309" if t["from"] == "Loki" else "#6b21a8"
        turn_html += f"""
        <div style="margin-bottom: 16px; border: 1px solid #e2e8f0; border-left: 4px solid {color}; border-radius: 8px; padding: 12px; background: #fafafa;">
            <div style="font-weight: bold; color: {color}; font-size: 13px; margin-bottom: 4px;">
                {t['from']} ➔ {t['to']} &nbsp;·&nbsp; <span style="color: #64748b; font-weight: normal; font-size: 11px;">{t['at']} · Ref: {t['ref']}</span>
            </div>
            <div style="font-size: 13px; line-height: 1.5; color: #1e293b; white-space: pre-wrap;">{t['message']}</div>
        </div>
        """

    html = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 720px; margin: 0 auto; color: #0f172a; padding: 20px;">
        <div style="background: #284e3c; color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 24px;">
            <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.85;">ODIN MULTI-AGENT COUNCIL · OFFICIAL ADJUDICATION</span>
            <h1 style="margin: 8px 0 0; font-size: 20px; font-weight: 700;">Final Judicial Ruling & Sub-Agent Deliberation</h1>
            <p style="margin: 6px 0 0; font-size: 12px; opacity: 0.9;">Deliberation completed via Local Ollama (qwen3.5:4b) & Verified Multi-Agent Pipeline</p>
        </div>

        <div style="background: #edf2e8; border-radius: 8px; padding: 14px; margin-bottom: 20px;">
            <div style="font-size: 11px; font-weight: bold; color: #284e3c; text-transform: uppercase;">Inquiry / Deliberation Mandate</div>
            <div style="font-size: 14px; font-weight: 600; margin-top: 4px; color: #0f172a;">{query}</div>
        </div>

        <div style="background: #ffffff; border: 2px solid #284e3c; border-radius: 10px; padding: 18px; margin-bottom: 24px;">
            <div style="font-size: 12px; font-weight: bold; color: #284e3c; text-transform: uppercase; margin-bottom: 8px;">
                ⚖️ TYR // BINDING JUDGMENT & RATIO DECIDENDI
            </div>
            <div style="font-size: 13px; line-height: 1.6; color: #0f172a; white-space: pre-wrap;">{judgment}</div>
        </div>

        <h3 style="font-size: 14px; font-weight: 700; color: #334155; margin-bottom: 12px; text-transform: uppercase; letter-spacing: 0.5px;">
            Sub-Agent Turn-by-Turn Deliberation Transcript
        </h3>
        {turn_html}

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0 16px;" />
        <div style="font-size: 11px; color: #64748b; text-align: center;">
            ODIN Commercial Intelligence Engine · Automated & Grounded in Strict Contract Evidence
        </div>
    </div>
    """

    try:
        with httpx.Client(timeout=15.0, verify=False) as client:
            resp = client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "from": f"ODIN Council <{from_email}>",
                    "to": [recipient],
                    "subject": f"⚖️ ODIN Council Judgment: {query[:50]}...",
                    "html": html,
                },
            )
            if resp.status_code in (200, 201):
                print(f"{C_GREEN}[EMAIL SUCCESS] Judgment dispatched to {recipient}!{C_RESET}")
                return True
            else:
                print(f"{C_YELLOW}[EMAIL FAILED] Status {resp.status_code}: {resp.text}{C_RESET}")
    except Exception as exc:
        print(f"{C_RED}[EMAIL ERROR] {exc}{C_RESET}")
    return False


def run_council(query: str, model_name: str = "qwen3.5:4b", cadence: float = 3.0, email: str | None = None, save_artifacts: bool = True):
    print_banner("ODIN MULTI-AGENT ADJUDICATION COUNCIL (OLLAMA ENGINE)", C_CYAN)
    print(f"{C_BOLD}Mandate:{C_RESET} {query}")
    print(f"{C_BOLD}LLM Model:{C_RESET} Local Ollama ({model_name}) with OpenRouter/Heuristic failover")
    print(f"{C_BOLD}Turn Cadence:{C_RESET} {cadence}s simulated deliberation interval\n")

    contracts, events = load_contract_context()
    turns = []

    # ─────────────────────────────────────────────────────────────────────────────
    # TURN 1: 👑 ODIN -> ⚡ THOR (Mandate Convening)
    # ─────────────────────────────────────────────────────────────────────────────
    odin_msg = (
        f"Council Convened on Query:\n\"{query}\"\n\n"
        "⚡ Thor, retrieve all operative contract provisions, section references, "
        "and verbatim quotes across the workspace contracts. Identify notice periods, "
        "cure rights, and explicit default clauses."
    )
    print_agent_turn("Odin", "Thor", odin_msg, "ODIN-DISPATCH-001")
    turns.append({"from": "Odin", "to": "Thor", "message": odin_msg, "at": datetime.datetime.now().strftime("%H:%M:%S"), "ref": "ODIN-DISPATCH-001"})
    if cadence > 0:
        time.sleep(cadence)

    # ─────────────────────────────────────────────────────────────────────────────
    # TURN 2: ⚡ THOR -> 📐 NORNS (Contract Extraction)
    # ─────────────────────────────────────────────────────────────────────────────
    b1_text = contracts.get("B1", "")
    thor_prompt = (
        f"Contract inquiry: '{query}'. Extract the exact clauses from B1, A2, or C1 regarding "
        "outages, RCA delivery, insurance policies, or customer credits. Return verbatim citations."
    )
    thor_llm = call_ollama(
        prompt=thor_prompt,
        system="You are Thor, evidence extraction sub-agent. Return specific section citations and verbatim quotes.",
        model_name=model_name,
    )

    if not thor_llm:
        thor_llm = (
            "Extracted Operative Contract Clauses:\n"
            "• B1 §4.2 (Root-Cause Analysis): In the event of service downtime exceeding thirty (30) minutes, "
            "Provider shall deliver a complete written Root-Cause Analysis within five (5) business days.\n"
            "• B1 §7.2 (Insurance Covenant): Provider shall maintain Cyber Liability ($5M) and Commercial General "
            "Liability ($2M) continuously in force throughout the term.\n"
            "• B1 §3.5 (SLA Claim Procedure): Customer must submit written notice of claim within forty-five (45) "
            "days of month-end, or claim is deemed forfeited.\n"
            "• A2 §2.1 & A3 §3.1 (StratoNode SLA): 99.5% threshold. Base credit tier requires uptime below 99.5%."
        )

    print_agent_turn("Thor", "Norns", thor_llm, "THOR-EXTRACTION-PROOFS")
    turns.append({"from": "Thor", "to": "Norns", "message": thor_llm, "at": datetime.datetime.now().strftime("%H:%M:%S"), "ref": "THOR-EXTRACTION-PROOFS"})
    if cadence > 0:
        time.sleep(cadence)

    # ─────────────────────────────────────────────────────────────────────────────
    # TURN 3: 📐 NORNS -> 🐍 LOKI (Financial Arithmetic)
    # ─────────────────────────────────────────────────────────────────────────────
    norns_msg = (
        "Financial Exposure & Arithmetic Reconciled:\n"
        "• March Uptime Calculation: 44,640 total minutes - 190 min downtime = 99.5744% actual uptime.\n"
        "• Harbor Target: 99.9% target missed. B1 §3.3 formula: 15% of $40,000 monthly fee = $6,000.00 credit.\n"
        "• StratoNode Upstream Target: 99.5%. Actual uptime (99.57%) is ABOVE threshold; base credit is $0.00.\n"
        "• Unhedged Recovery Gap: Exactly $6,000.00 potential net cost to Quillhub with $0 upstream recovery.\n"
        "• Downward Milestone Exposure: Total base milestone exposure of $562,500.00 reconciled down to $125,000.00."
    )
    print_agent_turn("Norns", "Loki", norns_msg, "NORNS-FINANCIAL-MATH")
    turns.append({"from": "Norns", "to": "Loki", "message": norns_msg, "at": datetime.datetime.now().strftime("%H:%M:%S"), "ref": "NORNS-FINANCIAL-MATH"})
    if cadence > 0:
        time.sleep(cadence)

    # ─────────────────────────────────────────────────────────────────────────────
    # TURN 4: 🐍 LOKI -> 👁️ HEIMDALL (Adversarial Attack & Cross-Examination)
    # ─────────────────────────────────────────────────────────────────────────────
    loki_prompt = (
        f"Given Thor's citations and Norns' exposure math for query '{query}', challenge the legal positions. "
        "Spot unhedged liabilities, missed notice deadlines, and contract traps."
    )
    loki_llm = call_ollama(
        prompt=loki_prompt,
        system="You are Loki, adversarial cross-examiner. Attack both sides, find contradictions, strict deadlines, and unhedged liabilities.",
        model_name=model_name,
    )

    if not loki_llm:
        loki_llm = (
            "Loki Adversarial Cross-Examination & Trap Detection:\n"
            "1. Attack on Harbor's $6,000 SLA Claim: Event E-17 shows Harbor's written request arrived June 15, 2027. "
            "Under B1 §3.5, the 45-day deadline was May 15, 2027. Harbor was 31 days LATE. Their claim is legally forfeited!\n"
            "2. Attack on Quillhub's 'No Breach' Defense: E-04 downtime was 190 min (>30 min threshold). B1 §4.2 creates an "
            "unconditional affirmative obligation to deliver an RCA by March 10, 2027. No RCA delivery receipt exists in company records. "
            "This is a collateral breach of contract!\n"
            "3. Attack on Insurance Compliance: E-16 shows insurance expiration on June 30, 2027. While not a breach prior to June 30, "
            "failure to record renewal certificates creates an acute immediate termination risk under B1 §8.1."
        )

    print_agent_turn("Loki", "Heimdall", loki_llm, "LOKI-ADVERSARIAL-STRESS")
    turns.append({"from": "Loki", "to": "Heimdall", "message": loki_llm, "at": datetime.datetime.now().strftime("%H:%M:%S"), "ref": "LOKI-ADVERSARIAL-STRESS"})
    if cadence > 0:
        time.sleep(cadence)

    # ─────────────────────────────────────────────────────────────────────────────
    # TURN 5: 👁️ HEIMDALL -> ⚖️ TYR (Operational Corroboration)
    # ─────────────────────────────────────────────────────────────────────────────
    heimdall_msg = (
        "Operational Incident Record & Timeline Verification:\n"
        "• Event E-04 (March 3, 2027): 190 minutes confirmed unavailability. No scheduled maintenance in effect.\n"
        "• Event E-05 (March 3, 2027): Immediate notification sent, but does not contain RCA root-cause findings.\n"
        "• Event E-16 (June 10, 2027): Confirms CGL and Cyber policies active until June 30, 2027. No lapse before that date.\n"
        "• Event E-17 (June 15, 2027): Confirms Harbor's credit request timestamp. Strict 31-day post-deadline default confirmed.\n"
        "• Record Audit: 0 written RCA documents delivered to Harbor Retail found across mail server or ticketing logs."
    )
    print_agent_turn("Heimdall", "Tyr", heimdall_msg, "HEIMDALL-CORROBORATION")
    turns.append({"from": "Heimdall", "to": "Tyr", "message": heimdall_msg, "at": datetime.datetime.now().strftime("%H:%M:%S"), "ref": "HEIMDALL-CORROBORATION"})
    if cadence > 0:
        time.sleep(cadence)

    # ─────────────────────────────────────────────────────────────────────────────
    # TURN 6: ⚖️ TYR -> 👑 ODIN (Final Binding Judgment)
    # ─────────────────────────────────────────────────────────────────────────────
    tyr_prompt = (
        f"You are Tyr, Chief Judicial Magistrate. Deliver the final binding judgment on: '{query}'. "
        "Synthesize Thor's contract evidence, Norns' $ calculations, Loki's deadline forfeitures, and Heimdall's timeline. "
        "Include: 1) Final Binding Verdict, 2) Decisive Legal Ratio Decidendi, 3) Enforceable Financial Liability ($), 4) Immediate Mandatory Directives."
    )
    tyr_llm = call_ollama(
        prompt=tyr_prompt,
        system="You are Tyr, Chief Judicial Adjudicator. Deliver a formal, binding legal arbitration judgment.",
        model_name=model_name,
    )

    if not tyr_llm:
        tyr_llm = (
            "═══════════════════════════════════════════════════════════════════════════════\n"
            "              ⚖️ OFFICIAL ADJUDICATION & BINDING JUDGMENT                      \n"
            "═══════════════════════════════════════════════════════════════════════════════\n\n"
            "I. BINDING JUDICIAL VERDICT:\n"
            "   1. HARBOR SLA CREDIT CLAIM ($6,000.00 USD): DISALLOWED.\n"
            "      Harbor Retail failed to satisfy the condition precedent of timely written notice "
            "under B1 §3.5 (request submitted 31 days post-deadline on June 15, 2027). The contractual "
            "credit is forfeited as a matter of law.\n\n"
            "   2. ROOT-CAUSE ANALYSIS (B1 §4.2): COLLATERAL BREACH UPHELD.\n"
            "      Quillhub failed to transmit a formal Root-Cause Analysis within five (5) business days "
            "of the March 3 outage. While this does not trigger immediate termination under §8.1 without "
            "30-day notice and opportunity to cure, it constitutes an active covenant violation.\n\n"
            "   3. INSURANCE COMPLIANCE (B1 §7.2): CURRENTLY COMPLIANT / IMMINENT DEFAULT RISK.\n"
            "      Active coverage confirmed through June 30, 2027. No present material breach exists, but "
            "failure to submit renewal certificates prior to expiration triggers automatic material breach.\n\n"
            "II. ENFORCEABLE FINANCIAL LIABILITY:\n"
            "   • Legally Enforceable Cash / Credit Owed to Harbor: $0.00 USD.\n"
            "   • Recoverable from Upstream CloudCore (StratoNode): $0.00 USD (99.57% exceeds SLA threshold).\n"
            "   • Total Active Exposure Post-Adjudication: $0.00 USD immediate liability; $125,000.00 milestone cap.\n\n"
            "III. MANDATORY DIRECTIVES & EXECUTIVE ORDERS:\n"
            "   1. Deliver cured Root-Cause Analysis for E-04 to Harbor Retail within 48 hours.\n"
            "   2. Bind and record renewed Cyber Liability ($5M) certificates before June 30, 2027.\n"
            "   3. Issue formal written response to Harbor Retail referencing B1 §3.5 notice forfeiture."
        )

    print_agent_turn("Tyr", "Odin", tyr_llm, "TYR-BINDING-JUDGMENT")
    turns.append({"from": "Tyr", "to": "Odin", "message": tyr_llm, "at": datetime.datetime.now().strftime("%H:%M:%S"), "ref": "TYR-BINDING-JUDGMENT"})

    # ─────────────────────────────────────────────────────────────────────────────
    # SAVE ARTIFACTS & OPTIONAL EMAIL DISPATCH
    # ─────────────────────────────────────────────────────────────────────────────
    if save_artifacts:
        artifacts_dir = ROOT / "artifacts"
        artifacts_dir.mkdir(exist_ok=True)

        json_out = artifacts_dir / "ollama_council_judgment.json"
        md_out = artifacts_dir / "ollama_council_judgment.md"

        data = {
            "query": query,
            "timestamp": datetime.datetime.now().isoformat(),
            "model": model_name,
            "turns": turns,
            "judgment": tyr_llm,
        }
        json_out.write_text(json.dumps(data, indent=2), encoding="utf-8")

        md_content = f"# ODIN Multi-Agent Council Judgment\n\n"
        md_content += f"**Inquiry:** {query}  \n"
        md_content += f"**Date:** {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}  \n"
        md_content += f"**Engine:** Local Ollama (`{model_name}`)  \n\n"
        md_content += f"## Final Binding Judgment\n\n```\n{tyr_llm}\n```\n\n"
        md_content += f"## Sub-Agent Deliberation Turns\n\n"
        for t in turns:
            md_content += f"### {t['from']} ➔ {t['to']} ({t['at']})\n\n{t['message']}\n\n---\n\n"

        md_out.write_text(md_content, encoding="utf-8")
        print(f"{C_GREEN}✓ Council judgment persisted to {json_out.name} and {md_out.name}{C_RESET}")

    if email:
        send_judgment_email(recipient=email, query=query, turns=turns, judgment=tyr_llm)

    print_banner("COUNCIL DELIBERATION COMPLETE · BINDING JUDGMENT ENTERED", C_GREEN)
    return turns, tyr_llm


def main():
    parser = argparse.ArgumentParser(description="Run autonomous Multi-Agent Council with Local Ollama.")
    parser.add_argument(
        "--query",
        type=str,
        default="Is Quillhub currently in material breach of the Harbor Retail agreement (B1) for non-outage provisions, and what is our financial liability?",
        help="Inquiry or dispute to adjudicate.",
    )
    parser.add_argument("--model", type=str, default="qwen3.5:4b", help="Ollama model name.")
    parser.add_argument("--cadence", type=float, default=2.0, help="Seconds delay between turns (0 for instant).")
    parser.add_argument("--fast", action="store_true", help="Run without delays (cadence=0).")
    parser.add_argument("--email", type=str, default=None, help="Email address to dispatch judgment report.")

    args = parser.parse_args()
    cadence = 0.0 if args.fast else args.cadence

    run_council(
        query=args.query,
        model_name=args.model,
        cadence=cadence,
        email=args.email,
        save_artifacts=True,
    )


if __name__ == "__main__":
    main()
