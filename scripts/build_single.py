from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "index.html").read_text(encoding="utf-8")
css = (ROOT / "styles.css").read_text(encoding="utf-8")
js = (ROOT / "app.js").read_text(encoding="utf-8")

html = html.replace(
    "default-src 'self'; img-src 'self' https://fs.getcourse.ru https://fs-thb01.getcourse.ru https://fs-thb02.getcourse.ru data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'",
    "default-src 'self'; img-src https://fs.getcourse.ru https://fs-thb01.getcourse.ru https://fs-thb02.getcourse.ru data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'",
)
html = html.replace('    <link rel="stylesheet" href="styles.css">\n', f"    <style>\n{css}\n    </style>\n")
html = html.replace('    <script src="app.js" defer></script>\n', f"    <script>\n{js}\n    </script>\n")

(ROOT / "dist" / "usmanovafit-test-single.html").write_text(html, encoding="utf-8")
