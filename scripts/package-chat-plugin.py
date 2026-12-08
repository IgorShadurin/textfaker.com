"""Build the directory submission ZIP from the listing and the website's logo."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

project = Path(__file__).resolve().parents[1]
output = project / "build" / "textfaker-plugin.zip"
output.parent.mkdir(exist_ok=True)
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for name in ("plugin.json", "mcp.json"):
        archive.write(project / "integrations" / "chatgpt" / name, name)
    archive.write(project / "public" / "bubbles-512.png", "assets/logo.png")
    archive.write(project / "integrations" / "chatgpt" / "assets" / "composer.png", "assets/composer.png")
print(output)
