"""
Statement ingestion layer for LeakLens.

Real bank and card exports rarely match LeakLens' internal schema. This module maps
common column names onto the canonical columns used by the pipeline:

    date, raw_description, amount, balance_after (optional)

and normalizes the sign convention so that expenses are POSITIVE and inflows are
NEGATIVE, which is what the rules and forecast layers expect.
"""

import re
from typing import Dict, List, Optional

import numpy as np
import pandas as pd

SIGN_CONVENTIONS = ("auto", "expenses_positive", "expenses_negative")

# Lower-cased, whitespace/punctuation-collapsed header aliases.
DATE_ALIASES = [
    "date", "transaction date", "trans date", "txn date", "posted date", "posting date",
    "post date", "value date", "booking date", "date posted", "transaction posted date",
]
DESCRIPTION_ALIASES = [
    "raw description", "description", "transaction description", "details", "memo",
    "payee", "name", "merchant", "merchant name", "narration", "narrative", "particulars",
    "transaction details", "original description",
]
AMOUNT_ALIASES = ["amount", "transaction amount", "amount usd", "amt", "net amount"]
DEBIT_ALIASES = [
    "debit", "debits", "debit amount", "withdrawal", "withdrawals", "withdrawal amount",
    "money out", "paid out", "outflow", "spent",
]
CREDIT_ALIASES = [
    "credit", "credits", "credit amount", "deposit", "deposits", "deposit amount",
    "money in", "paid in", "inflow", "received",
]
BALANCE_ALIASES = ["balance after", "balance", "running balance", "available balance", "closing balance"]
# Optional "type" column that says whether a row is a debit or a credit
TYPE_ALIASES = ["type", "transaction type", "dr cr", "debit credit", "cr dr"]


def _norm_header(name: str) -> str:
    text = str(name).strip().lower()
    text = re.sub(r"[\s_\-./()]+", " ", text)
    return text.strip()


def _find_column(headers: Dict[str, str], aliases: List[str]) -> Optional[str]:
    for alias in aliases:
        if alias in headers:
            return headers[alias]
    return None


def parse_money(series: pd.Series) -> pd.Series:
    """Parses money strings like '$1,234.50', '(45.00)', '45.00-', '-€12' into floats."""
    if pd.api.types.is_numeric_dtype(series):
        return pd.to_numeric(series, errors="coerce")

    def _parse(value):
        if value is None or (isinstance(value, float) and np.isnan(value)):
            return np.nan
        text = str(value).strip()
        if not text:
            return np.nan
        negative = False
        if text.startswith("(") and text.endswith(")"):
            negative = True
            text = text[1:-1]
        if text.endswith("-"):
            negative = True
            text = text[:-1]
        if text.upper().endswith(" DR"):
            negative = True
            text = text[:-3]
        elif text.upper().endswith(" CR"):
            text = text[:-3]
        text = re.sub(r"[^\d.\-]", "", text)
        if text in ("", "-", ".", "-."):
            return np.nan
        try:
            number = float(text)
        except ValueError:
            return np.nan
        return -abs(number) if negative else number

    return series.map(_parse).astype(float)


def normalize_statement(df: pd.DataFrame, sign_convention: str = "auto") -> pd.DataFrame:
    """
    Returns a new DataFrame with canonical columns (date, raw_description, amount and,
    when available, balance_after), expenses positive and inflows negative.

    sign_convention:
      - 'auto': infer from the data (most rows in a statement are spending, so if most
        non-zero amounts are negative, the file uses bank-style negative debits).
      - 'expenses_positive': amounts are already in LeakLens' convention.
      - 'expenses_negative': debits are negative (the usual bank export convention).
    Separate debit/credit columns are always handled, whatever sign_convention says.

    Raises ValueError with a readable message when the file cannot be mapped.
    """
    if sign_convention not in SIGN_CONVENTIONS:
        raise ValueError(f"sign_convention must be one of {list(SIGN_CONVENTIONS)}")
    if df is None or df.empty:
        raise ValueError("The CSV file is empty.")

    headers = {}
    for col in df.columns:
        headers.setdefault(_norm_header(col), col)

    date_col = _find_column(headers, DATE_ALIASES)
    desc_col = _find_column(headers, DESCRIPTION_ALIASES)
    amount_col = _find_column(headers, AMOUNT_ALIASES)
    debit_col = _find_column(headers, DEBIT_ALIASES)
    credit_col = _find_column(headers, CREDIT_ALIASES)
    balance_col = _find_column(headers, BALANCE_ALIASES)
    type_col = _find_column(headers, TYPE_ALIASES)

    missing = []
    if date_col is None:
        missing.append("a date column (e.g. 'Date', 'Transaction Date', 'Posted Date')")
    if desc_col is None:
        missing.append("a description column (e.g. 'Description', 'Memo', 'Payee')")
    if amount_col is None and debit_col is None and credit_col is None:
        missing.append("an amount column ('Amount') or separate 'Debit'/'Credit' columns")
    if missing:
        found = ", ".join(str(c) for c in df.columns)
        raise ValueError(f"Could not find {'; '.join(missing)}. Columns found: {found}")

    out = pd.DataFrame()
    out["date"] = pd.to_datetime(df[date_col], errors="coerce", format="mixed")
    out["raw_description"] = df[desc_col].fillna("").astype(str).str.strip()

    use_split_columns = debit_col is not None and (credit_col is not None or amount_col is None)
    if amount_col is None and debit_col is None:
        use_split_columns = True  # credit column only

    if use_split_columns:
        # Separate debit/credit columns: debits are spending, credits are inflows.
        # Magnitudes are used so banks that write debits as negative numbers still work.
        debit = parse_money(df[debit_col]).abs().fillna(0.0) if debit_col is not None else 0.0
        credit = parse_money(df[credit_col]).abs().fillna(0.0) if credit_col is not None else 0.0
        out["amount"] = debit - credit
    else:
        raw_amount = parse_money(df[amount_col])
        kind = (
            df[type_col].fillna("").astype(str).str.strip().str.upper()
            if type_col is not None else None
        )
        # Only trust a type column when it literally says debit/credit (DR/CR).
        if kind is not None and kind.isin(["DR", "CR", "DEBIT", "CREDIT", "D", "C"]).mean() > 0.9:
            is_credit = kind.isin(["CR", "CREDIT", "C"])
            out["amount"] = np.where(is_credit, -raw_amount.abs(), raw_amount.abs())
        else:
            convention = sign_convention
            if convention == "auto":
                nonzero = raw_amount[(raw_amount != 0) & raw_amount.notna()]
                negative_share = float((nonzero < 0).mean()) if len(nonzero) else 0.0
                convention = "expenses_negative" if negative_share > 0.5 else "expenses_positive"
            out["amount"] = -raw_amount if convention == "expenses_negative" else raw_amount

    if balance_col is not None:
        out["balance_after"] = parse_money(df[balance_col])

    before = len(out)
    out = out[out["date"].notna() & out["amount"].notna()].copy()
    if out.empty:
        raise ValueError(
            f"None of the {before} rows had a readable date and amount. "
            f"Check the '{date_col}' and amount columns."
        )
    if "balance_after" in out.columns and out["balance_after"].isna().all():
        out = out.drop(columns=["balance_after"])
    elif "balance_after" in out.columns:
        out["balance_after"] = out["balance_after"].ffill().bfill()

    out["amount"] = out["amount"].astype(float)
    return out.reset_index(drop=True)
