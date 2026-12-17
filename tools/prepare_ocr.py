"""Package the OCR engine and Polish model for local use in WebView."""
from base64 import b64encode
from hashlib import sha256
import json
from pathlib import Path
import tarfile
from urllib.request import urlopen


CACHE = Path(__file__).resolve().parents[1] / ".cache"
SOURCES = {
    "tess.tgz": (
        "https://registry.npmjs.org/tesseract.js/-/tesseract.js-7.0.0.tgz",
        "9a93bf51c3387f945d10a24bf8b3a4bf2e45c7c7161b8242aafbaf9d3c4b606a",
    ),
    "core.tgz": (
        "https://registry.npmjs.org/tesseract.js-core/-/tesseract.js-core-7.0.0.tgz",
        "ba584355515eaff877552022853c0e71f2cb70466e759d1d6940484929718ee0",
    ),
    "pol.traineddata": (
        "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/pol.traineddata",
        "c4476cdbc0e33d898d32345122b7be1cbf85ace15f920f06c7714756e1ef79b2",
    ),
}


def verified_file(name):
    url, digest = SOURCES[name]
    path = CACHE / name
    if path.exists():
        data = path.read_bytes()
    else:
        with urlopen(url, timeout=90) as response:
            data = response.read()
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"SHA-256 mismatch: {path}")
    if not path.exists():
        path.write_bytes(data)
    return path


def member(archive, name):
    with archive.extractfile("package/" + name) as stream:
        return stream.read()


def prepare(assets):
    CACHE.mkdir(exist_ok=True)
    with tarfile.open(verified_file("tess.tgz")) as js:
        for name in ("tesseract.min.js", "tesseract.min.js.LICENSE.txt", "worker.min.js.LICENSE.txt"):
            (assets / name).write_bytes(member(js, "dist/" + name))
        worker = member(js, "dist/worker.min.js").decode()
        (assets / "tesseract.LICENSE.md").write_bytes(member(js, "LICENSE.md"))
    with tarfile.open(verified_file("core.tgz")) as core:
        (assets / "LICENSE").write_bytes(member(core, "LICENSE"))
        loader = member(core, "tesseract-core-lstm.js").decode()
        wasm = b64encode(member(core, "tesseract-core-lstm.wasm")).decode()
    language = b64encode(verified_file("pol.traineddata").read_bytes()).decode()

    # Only the dedicated OCR worker receives these local resource handlers.
    bootstrap = """
const originalCore=TesseractCore;
const bytes=value=>Uint8Array.from(atob(value),char=>char.charCodeAt(0));
self.TesseractCore=opts=>originalCore({...opts,wasmBinary:bytes('""" + wasm + """')});
self.fetch=async url=>new Response(bytes('""" + language + """'));
self.importScripts=()=>{};
"""
    script = json.dumps(loader + bootstrap + worker)
    url = 'const workerURL=URL.createObjectURL(new Blob([' + script + '],{type:"application/javascript"}));'
    (assets / "offline.js").write_text(url, encoding="utf-8")
