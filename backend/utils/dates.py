import re
from datetime import datetime, date
from typing import Any, Optional, List, Dict

MONTH_MAP = {
    # English full & abbreviated
    "january": 1, "jan": 1,
    "february": 2, "feb": 2,
    "march": 3, "mar": 3,
    "april": 4, "apr": 4,
    "may": 5,
    "june": 6, "jun": 6,
    "july": 7, "jul": 7,
    "august": 8, "aug": 8,
    "september": 9, "sep": 9, "sept": 9,
    "october": 10, "oct": 10,
    "november": 11, "nov": 11,
    "december": 12, "dec": 12,
    # Turkish full & abbreviated (Unicode & ASCII)
    "ocak": 1, "oca": 1,
    "şubat": 2, "subat": 2, "şub": 2, "sub": 2,
    "mart": 3,
    "nisan": 4, "nis": 4,
    "mayıs": 5, "mayis": 5,
    "haziran": 6, "haz": 6,
    "temmuz": 7, "tem": 7,
    "ağustos": 8, "agustos": 8, "ağu": 8, "agu": 8,
    "eylül": 9, "eylul": 9, "eyl": 9,
    "ekim": 10, "eki": 10,
    "kasım": 11, "kasim": 11, "kas": 11,
    "aralık": 12, "aralik": 12, "ara": 12,
}


def normalize_period_date(value: Any, fallback_year: Optional[int] = None) -> Optional[str]:
    """Normalize a date/period string or date object into canonical YYYY-MM format."""
    if value is None:
        return None

    if isinstance(value, (datetime, date)):
        return f"{value.year:04d}-{value.month:02d}"

    raw = str(value).strip()
    if not raw or raw.lower() in {"nan", "nat", "none", "null", "unknown date"}:
        return None

    default_year = fallback_year or datetime.now().year

    # YYYY-MM, YYYY/MM, YYYY.MM, or YYYY-MM-DD...
    m = re.match(r"^(20\d{2}|19\d{2})[-/.](\d{1,2})(?:[-/.]\d{1,2})?(?:[T\s].*)?$", raw)
    if m:
        year, month = int(m.group(1)), int(m.group(2))
        if 1 <= month <= 12:
            return f"{year:04d}-{month:02d}"
        return None

    # DD/MM/YYYY or DD.MM.YYYY or DD-MM-YYYY
    m = re.match(r"^(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|19\d{2})(?:\s.*)?$", raw)
    if m:
        first, second, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= second <= 12 and 1 <= first <= 31:
            return f"{year:04d}-{second:02d}"
        if 1 <= first <= 12 and 1 <= second <= 31:
            return f"{year:04d}-{first:02d}"
        return None

    # MM/YYYY or MM-YYYY or MM.YYYY
    m = re.match(r"^(\d{1,2})[-/.](20\d{2}|19\d{2})$", raw)
    if m:
        month, year = int(m.group(1)), int(m.group(2))
        if 1 <= month <= 12:
            return f"{year:04d}-{month:02d}"
        return None

    # Named months (English / Turkish) with optional 4-digit or 2-digit year
    cleaned = raw.lower().replace(",", " ").replace("-", " ").replace("/", " ").replace(".", " ")
    tokens = [t for t in cleaned.split() if t]
    month_num = None
    year_num = None

    for tok in tokens:
        if tok in MONTH_MAP and month_num is None:
            month_num = MONTH_MAP[tok]
        elif re.match(r"^(20\d{2}|19\d{2})$", tok) and year_num is None:
            year_num = int(tok)
        elif re.match(r"^\d{2}$", tok) and year_num is None and month_num is not None:
            year_num = 2000 + int(tok)

    if month_num is not None:
        return f"{(year_num or default_year):04d}-{month_num:02d}"

    return None


def extract_year_from_period(period: Optional[str]) -> Optional[int]:
    """Extract integer year from a YYYY-MM string or free-form year string."""
    if not period:
        return None
    m = re.search(r"\b(19\d{2}|20\d{2})\b", str(period))
    return int(m.group(1)) if m else None


def add_months(period: str, offset: int) -> str:
    """Shift a YYYY-MM string by offset months."""
    normalized = normalize_period_date(period)
    if not normalized:
        now = datetime.now()
        year, month = now.year, now.month
    else:
        year, month = map(int, normalized.split("-"))

    total_months = year * 12 + (month - 1) + offset
    new_year = total_months // 12
    new_month = (total_months % 12) + 1
    return f"{new_year:04d}-{new_month:02d}"


def sort_records_chronologically(records: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Sort financial records chronologically using normalized YYYY-MM keys."""
    def sort_key(rec: Dict[str, Any]):
        raw_date = rec.get("date", "")
        norm = normalize_period_date(raw_date, fallback_year=rec.get("year"))
        return (norm or "9999-99", str(raw_date))

    return sorted(records, key=sort_key)
