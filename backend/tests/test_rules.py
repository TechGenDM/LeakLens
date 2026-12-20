import pandas as pd

from backend.pipeline.rules import analyze_transactions, clean_and_categorize_merchant


def _monthly(desc, amounts, start_month=1):
    return pd.DataFrame({
        "date": [f"2026-{start_month + i:02d}-03" for i in range(len(amounts))],
        "raw_description": [desc] * len(amounts),
        "amount": amounts,
    })


def test_no_expenses_returns_full_summary():
    df = pd.DataFrame({"date": ["2026-01-01"], "raw_description": ["SALARY"], "amount": [-1000.0]})
    merchants, summary = analyze_transactions(df)
    assert merchants == []
    assert summary["total_expense_volume"] == 0.0
    assert summary["date_range"] == {"start": "2026-01-01", "end": "2026-01-01"}


def test_substrings_do_not_misclassify():
    # 'TEA' must not match STEAM, 'AWS' must not match LAWSON
    assert clean_and_categorize_merchant("STEAM PURCHASE")[1] == "unknown"
    assert clean_and_categorize_merchant("LAWSON STORE 1234")[0] != "AWS Cloud"
    assert clean_and_categorize_merchant("TRADER JOES #552")[0] == "Trader Joe's"


def test_unlisted_monthly_subscription_is_flagged():
    df = _monthly("ACME VPN SERVICE", [9.99, 9.99, 9.99, 9.99, 14.99])
    merchants, _ = analyze_transactions(df)
    assert len(merchants) == 1
    m = merchants[0]
    assert m["merchant_category"] == "subscription_or_saas"
    assert "RECURRING_SUB" in m["rule_flags"]
    assert "PRICE_HIKE" in m["rule_flags"]


def test_irregular_unknown_spending_stays_essential():
    df = pd.DataFrame({
        "date": ["2026-01-03", "2026-01-09", "2026-02-20", "2026-03-01"],
        "raw_description": ["CORNER DELI"] * 4,
        "amount": [12.0, 31.5, 8.2, 22.0],
    })
    merchants, _ = analyze_transactions(df)
    assert merchants[0]["merchant_category"] == "essential_living"
    assert merchants[0]["rule_flags"] == []


def test_large_recurring_unknown_is_not_a_subscription():
    df = _monthly("JOHN SMITH PROPERTY MGMT", [1800.0, 1800.0, 1800.0, 1950.0])
    merchants, _ = analyze_transactions(df)
    assert merchants[0]["merchant_category"] == "essential_living"


def test_known_streaming_service_is_recognised():
    assert clean_and_categorize_merchant("HULU 877-824-8858 CA") == ("Hulu", "subscription_or_saas")
