"""Create a locally signed development APK with the Android SDK."""
import os
from pathlib import Path
import shutil
import subprocess
from zipfile import ZipFile

from prepare_ocr import CACHE, prepare


ROOT = Path(__file__).resolve().parents[1]
MAIN = ROOT / "app/src/main"
BUILD = ROOT / "build"


def run(*args):
    subprocess.run(args, check=True, cwd=ROOT)


def main():
    sdk = Path(os.environ["ANDROID_HOME"]).resolve()
    tools = sdk / "build-tools/35.0.0"
    android = sdk / "platforms/android-35/android.jar"
    if not android.is_file() or not (tools / "aapt2").is_file():
        raise SystemExit("Install platforms;android-35 and build-tools;35.0.0 under ANDROID_HOME")
    BUILD.mkdir(exist_ok=True)
    assets = BUILD / "assets"
    classes = BUILD / "classes"
    for folder in (classes, assets):
        if folder.exists():
            shutil.rmtree(folder)
    classes.mkdir()
    shutil.copytree(MAIN / "assets", assets)
    prepare(assets)

    resources = BUILD / "res.zip"
    unsigned = BUILD / "unsigned.apk"
    aligned = BUILD / "aligned.apk"
    output = BUILD / "Paliwometr-1.1-dev.apk"
    run(tools / "aapt2", "compile", "--dir", MAIN / "res", "-o", resources)
    run(tools / "aapt2", "link", "-I", android, "--manifest", MAIN / "AndroidManifest.xml",
        "-A", assets, "-o", unsigned, resources)

    ecj = os.environ.get("ECJ_JAR")
    compiler = ["java", "-jar", ecj, "-8"] if ecj else ["javac", "--release", "8"]
    run(*compiler, "-proc:none", "-encoding", "UTF-8", "-classpath", android, "-d", classes,
        *sorted((MAIN / "java").rglob("*.java")))
    run(tools / "d8", "--min-api", "28", "--lib", android, "--output", BUILD,
        *sorted(classes.rglob("*.class")))
    with ZipFile(unsigned, "a") as apk:
        apk.write(BUILD / "classes.dex", "classes.dex")
    run(tools / "zipalign", "-f", "-P", "16", "4", unsigned, aligned)

    # Development key only. Keep the same key between local installations.
    key = CACHE / "development.jks"
    if not key.exists():
        run("keytool", "-genkeypair", "-keystore", key, "-alias", "development",
            "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000",
            "-dname", "CN=Paliwometr Development", "-storepass", "android", "-keypass", "android")
    run(tools / "apksigner", "sign", "--ks", key, "--ks-pass", "pass:android",
        "--out", output, aligned)
    run(tools / "apksigner", "verify", "--verbose", output)
    print(output)


if __name__ == "__main__":
    main()
