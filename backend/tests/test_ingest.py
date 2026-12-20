import pandas as pd
import pytest

from backend.pipeline.ingest import normalize_statement, parse_money


def test_bank_style_negative_debits_are_flipped():
    df = pd.DataFrame({
        "Transaction Date": ["01/03/2026", "01/05/2026", "01/15/2026"],
        "Description": ["NETFLIX.COM", "WHOLE FOODS", "PAYROLL DIRECT DEP"],
        "Amount": ["-15.49", "-82.10", "2500.00"],
    })
    out = normalize_statement(df)
    assert list(out.columns) == ["date", "raw_description", "amount"]
    assert out["amount"].tolist() == [15.49, 82.10, -2500.00]


def test_leaklens_convention_is_kept():
    df = pd.DataFrame({
        "date": ["2026-01-01", "2026-01-02", "2026-01-03"],
        "raw_description": ["A", "B", "SALARY"],
        "amount": [10.0, 20.0, -1000.0],
    })
    out = normalize_statement(df)
    assert out["amount"].tolist() == [10.0, 20.0, -1000.0]


def test_explicit_sign_convention_overrides_auto():
    df = pd.DataFrame({"Date": ["2026-01-01"], "Memo": ["SPOTIFY"], "Amount": [-11.99]})
    assert normalize_statement(df, "expenses_negative")["amount"].tolist() == [11.99]
    assert normalize_statement(df, "expenses_positive")["amount"].tolist() == [-11.99]


def test_split_debit_credit_columns():
    df = pd.DataFrame({
        "Posted Date": ["2026-02-01", "2026-02-02"],
        "Payee": ["FIGMA", "CLIENT WIRE"],
        "Debit": ["$45.00", ""],
        "Credit": ["", "1,200.00"],
        "Balance": ["955.00", "2,155.00"],
    })
    out = normalize_statement(df)
    assert out["amount"].tolist() == [45.0, -1200.0]
    assert out["balance_after"].tolist() == [955.0, 2155.0]


def test_dr_cr_type_column():
    df = pd.DataFrame({
        "Date": ["2026-03-01", "2026-03-02"],
        "Narration": ["UPI NETFLIX", "SALARY"],
        "Amount": [649, 50000],
        "Type": ["DR", "CR"],
    })
    assert normalize_statement(df)["amount"].tolist() == [649.0, -50000.0]


def test_missing_columns_gives_readable_error():
    df = pd.DataFrame({"when": ["2026-01-01"], "what": ["X"], "how much": [1]})
    with pytest.raises(ValueError, match="Could not find"):
        normalize_statement(df)


def test_unreadable_dates_are_rejected():
    df = pd.DataFrame({"Date": ["not a date"], "Description": ["X"], "Amount": [1]})
    with pytest.raises(ValueError, match="readable date"):
        normalize_statement(df)


@pytest.mark.parametrize("raw,expected", [
    ("$1,234.50", 1234.5), ("(45.00)", -45.0), ("45.00-", -45.0), ("-€12", -12.0), ("120.00 DR", -120.0),
])
def test_parse_money(raw, expected):
    assert parse_money(pd.Series([raw])).iloc[0] == expected
