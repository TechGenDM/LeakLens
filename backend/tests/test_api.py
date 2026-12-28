import pytest
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


@pytest.mark.parametrize("persona", ["persona_dev", "persona_student", "persona_freelancer"])
def test_personas_run_and_report_real_models(persona):
    res = client.post(f"/api/audit?persona_id={persona}")
    assert res.status_code == 200
    body = res.json()
    assert body["summary"]["flagged_merchants_count"] > 0
    assert "fallback" in body["models"]["classifier"].lower()
    assert "TabPFN-3.5" not in body["execution_mode"]


def test_upload_with_no_expenses_does_not_crash():
    csv = "date,raw_description,amount\n2026-01-01,SALARY,-1000\n2026-01-15,SALARY,-1000\n"
    res = client.post("/api/audit", files={"file": ("income.csv", csv)})
    assert res.status_code == 200
    assert res.json()["summary"]["flagged_merchants_count"] == 0


def test_bank_style_upload_flags_price_hike():
    rows = [f"{m:02d}/03/2026,HULU 877-824-8858 CA,-{17.99 if m < 6 else 24.99},{3000 - m * 20}" for m in range(1, 7)]
    rows += [f"{m:02d}/01/2026,PAYROLL ACME INC,2500.00,{5000 + m}" for m in range(1, 7)]
    rows += [f"{m:02d}/1{d}/2026,WHOLE FOODS #10,-{60 + d}.25,{4000 - d}" for m in range(1, 7) for d in range(3)]
    csv = "Transaction Date,Description,Amount,Balance\n" + "\n".join(rows) + "\n"
    res = client.post("/api/audit", files={"file": ("chase.csv", csv)})
    assert res.status_code == 200, res.text
    merchants = {m["merchant_name"]: m for m in res.json()["merchants"]}
    assert "PRICE_HIKE" in merchants["Hulu"]["rule_flags"]
    assert merchants["Whole Foods Market"]["rule_flags"] == []


def test_single_transaction_upload_does_not_crash():
    csv = "Date,Details,Debit\n2026-10-03,OPENAI *API-USAGE,94.80\n"
    res = client.post("/api/audit", files={"file": ("one.csv", csv)})
    assert res.status_code == 200, res.text
    assert res.json()["rows_processed"] == 1


def test_unmappable_upload_gives_422_with_message():
    res = client.post("/api/audit", files={"file": ("bad.csv", "foo,bar\n1,2\n")})
    assert res.status_code == 422
    assert "Could not find" in res.json()["detail"]


def test_invalid_sign_convention_rejected():
    res = client.post("/api/audit?persona_id=persona_dev&sign_convention=sideways")
    assert res.status_code == 400


@pytest.mark.parametrize("persona,annual", [
    ("persona_dev", 2510.64),
    ("persona_student", 1331.16),
    ("persona_freelancer", 5280.00),
])
def test_persona_totals_match_readme(persona, annual):
    body = client.post(f"/api/audit?persona_id={persona}").json()
    assert body["summary"]["annual_projected_leak"] == pytest.approx(annual)
