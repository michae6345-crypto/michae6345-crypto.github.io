#!/usr/bin/env bash
# Build resume.tex -> ../resume.pdf (short, 1 page) and resume-long.tex -> ../resume-long.pdf,
# with all document metadata removed.
# Needs: tectonic, and a Python with pypdf (set PYTHON=... if not the default python3).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/build"
PYTHON="${PYTHON:-python3}"
export SOURCE_DATE_EPOCH=0

mkdir -p "$out"
for name in resume resume-long; do
tectonic -X compile --outdir "$out" "$here/$name.tex"

"$PYTHON" -I - "$out/$name.pdf" "$here/../$name.pdf" <<'EOF'
import sys
from pypdf import PdfReader, PdfWriter
r = PdfReader(sys.argv[1])
w = PdfWriter()
for p in r.pages:
    w.add_page(p)
w.metadata = None            # no /Info dictionary at all
w._root_object.pop("/Metadata", None)  # no XMP stream
with open(sys.argv[2], "wb") as f:
    w.write(f)
EOF
echo "wrote $here/../$name.pdf"
done
