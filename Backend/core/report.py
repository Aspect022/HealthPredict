"""Finds lab values in the text of a report, with plain rules, so the same report always gives the same values."""
import re

# key: (names used in reports, lowest and highest believable value)
LABS = {
    "age": (r"age", 1, 120),
    "bmi": (r"bmi|body mass index", 10, 80),
    "systolic_bp": (r"systolic(?: blood pressure| bp)?", 60, 260),
    "diastolic_bp": (r"diastolic(?: blood pressure| bp)?", 30, 160),
    "hba1c": (r"hba1c|hb a1c|gly(?:cat|cosylat)ed ha?emoglobin", 3, 20),
    "glucose": (r"(?:random |fasting )?(?:blood |plasma )?(?:glucose|sugar)", 30, 700),
    "cholesterol": (r"(?:total |serum )?cholesterol", 50, 700),
    "ldl": (r"ldl(?: cholesterol)?", 10, 500),
    "hdl": (r"hdl(?: cholesterol)?", 5, 200),
    "triglycerides": (r"triglycerides", 20, 3000),
    "creatinine": (r"(?:serum )?creatinine", 0.1, 30),
    "urea": (r"(?:blood |serum )?urea", 3, 400),
    "sodium": (r"(?:serum )?sodium", 90, 190),
    "potassium": (r"(?:serum )?potassium", 1, 12),
    "haemoglobin": (r"ha?emoglobin", 2, 25),
    "pcv": (r"packed cell volume|pcv|ha?ematocrit", 8, 75),
    "wbc": (r"(?:total )?(?:wbc|white blood cells?|leu[ck]ocytes?)(?: count)?", 500, 200000),
    "rbc": (r"(?:rbc|red blood cells?)(?: count)?", 1, 10),
    "tsh": (r"tsh|thyroid stimulating hormone", 0, 600),
    "t3": (r"(?:total )?t3", 0, 15),
    "t4": (r"(?:total )?t4", 1, 500),
}
NUMBER = r"(\d[\d,]*\.?\d*)"


def find_values(text: str) -> dict[str, float]:
    found = {}
    lines = [re.sub(r"\s+", " ", line).strip() for line in text.splitlines() if line.strip()]
    for key, (names, low, high) in LABS.items():
        for i, line in enumerate(lines):
            # "Name (short name): 7.9 %", or a table whose cells come out as one line each
            match = re.match(rf"^(?:{names})\b(?: ?\([^)]*\))?[ :=-]*(.*)$", line, re.I)
            if not match:
                continue
            value = re.match(rf"^[<>]? ?{NUMBER}", match[1] or (lines[i + 1] if i + 1 < len(lines) else ""))
            if value and low <= (number := float(value[1].replace(",", ""))) <= high:
                found[key] = number
                break
    for i, line in enumerate(lines):
        pressure = re.match(r"^(?:blood pressure|bp)\b[ :=-]*(\d{2,3}) ?/ ?(\d{2,3})", f"{line} {lines[i + 1] if i + 1 < len(lines) else ''}", re.I)
        if pressure:
            found.setdefault("systolic_bp", float(pressure[1]))
            found.setdefault("diastolic_bp", float(pressure[2]))
    return found
