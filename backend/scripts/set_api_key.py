"""Save the data.gov.in API key into backend/.env, then test the connection.

    python scripts/set_api_key.py

The key is typed without being shown on screen and is written only to backend/.env,
which Git ignores. Any existing DATA_GOV_IN_API_KEY line is replaced (not duplicated).
"""

import getpass
import re
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
ENV = BACKEND / ".env"
EXAMPLE = BACKEND / ".env.example"
LINE = re.compile(r"^\s*#?\s*DATA_GOV_IN_API_KEY\s*=.*$", re.MULTILINE)


def save_key(key: str, env: Path = ENV) -> None:
    if not env.exists():
        env.write_text(EXAMPLE.read_text(encoding="utf-8") if EXAMPLE.exists() else "", encoding="utf-8")
    text = env.read_text(encoding="utf-8-sig")
    new_line = f"DATA_GOV_IN_API_KEY={key}"
    if LINE.search(text):
        # Replace the first occurrence and drop any later duplicates.
        first = True

        def repl(_m: re.Match) -> str:
            nonlocal first
            if first:
                first = False
                return new_line
            return ""

        text = LINE.sub(repl, text)
    else:
        text = text.rstrip("\n") + ("\n" if text else "") + new_line + "\n"
    env.write_text(text, encoding="utf-8")


def main() -> int:
    print("Paste your data.gov.in API key and press Enter (it will not be shown):")
    key = getpass.getpass("API key: ").strip().strip('"').strip("'")
    if not re.fullmatch(r"[A-Za-z0-9]{20,100}", key):
        print("That does not look like a data.gov.in key (letters and digits only). Nothing was changed.")
        return 2
    save_key(key)
    print(f"Saved to {ENV} (ends ...{key[-4:]}).")
    stray = BACKEND / ".env.txt"
    if stray.exists():
        print(f"Note: {stray} exists — Notepad may have saved your earlier edit there. It is not used.")
    print("\nTesting the connection to data.gov.in ...\n")
    return subprocess.call([sys.executable, str(BACKEND / "scripts" / "check_ogd.py")], cwd=BACKEND)


if __name__ == "__main__":
    raise SystemExit(main())
