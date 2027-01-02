# -*- coding: utf-8 -*-
"""ऑडिट टीम की अपनी परीक्षा: जान-बूझकर 20 गड़बड़ी डालकर देखना कि पकड़ी जाती हैं, और साफ़ ऐप पर झूठा शोर न हो।
चलाना: python3 ops/audit/test_audit.py"""
import os, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import audit

HEAD = '<!doctype html><html lang="hi"><head><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'"></head><body>'
GOOD = {"index.html": HEAD + '<div>॥ श्री राधा ॥</div><a href="privacy.html">शर्तें</a><label for="n">नाम</label><input id="n"><button>खोलें</button></body></html>',
        "privacy.html": HEAD + "निजता</body></html>", "sw.js": "const A=['./','./index.html'];", "tests/a.test.js": "1;", "package.json": "{}",
        "android/app/src/main/AndroidManifest.xml": '<manifest xmlns:android="x"><application android:allowBackup="false"/></manifest>', "android/app/build.gradle": "targetSdk 36"}
K = "android/app/src/main/AndroidManifest.xml"
BAD = [  # (code, फ़ाइल, नया पाठ या None = हटाएँ)
    ("NAAM", "index.html", GOOD["index.html"].replace("श्री राधा", "")), ("TERMS", "index.html", GOOD["index.html"].replace("शर्तें", "x")),
    ("LINK", "privacy.html", None), ("PRIVACY", "index.html", GOOD["index.html"].replace("privacy.html", "index.html")), ("KEYSTORE", "a.jks", "x"), ("SECRET", "k.js", "const k='" + "gh" + "p_" + "a" * 36 + "'"),
    ("SECRET", "app/build.gradle", 'storePassword "' + 'hunter22"'), ("OPENRULE", "firestore.rules", "allow read, write: if true;"), ("OPENRULE", "firebase-rules.json", '{"rules":{".write":true}}'),
    ("CLEARTEXT", K, '<manifest xmlns:android="x"><application android:allowBackup="false" android:usesCleartextTraffic="true"/></manifest>'),
    ("BACKUP", K, '<manifest xmlns:android="x"><application/></manifest>'), ("PERMISSION", K, '<manifest xmlns:android="x"><uses-permission android:name="android.permission.READ_SMS"/></manifest>'),
    ("TARGETSDK", "android/app/build.gradle", "targetSdk 34"), ("ALT", "index.html", GOOD["index.html"] + "<img src=a>"), ("BUTTON", "index.html", GOOD["index.html"] + "<button><svg></svg></button>"),
    ("LABEL", "index.html", GOOD["index.html"] + "<input id=q>"), ("EXTSCRIPT", "index.html", GOOD["index.html"] + '<script src="https://x.y/a.js"></script>'),
    ("SWFILE", "sw.js", "const A=['./gone.js'];"), ("BROKEN", "x.json", "{"), ("BROKEN", "x.py", "def ("), ("CONFLICT", "c.txt", "<<<<<<< a\n1\n=======\n2\n>>>>>>> b\n"),
    ("NOTESTS", "tests/a.test.js", None), ("CLAIM", "index.html", GOOD["index.html"] + "<p>100% secure</p>")]


def make(change=None):
    d = tempfile.mkdtemp()
    files = dict(GOOD)
    if change: files[change[0]] = change[1]
    if change and "privacy.html" not in files["index.html"] : files["privacy.html"] = None
    for f, t in files.items():
        if t is None: continue
        os.makedirs(os.path.dirname(os.path.join(d, f)) or d, exist_ok=True)
        with open(os.path.join(d, f), "w", encoding="utf-8") as h: h.write(t)
    subprocess.run(["git", "init", "-q", d], check=True)
    return d


def main():
    bad = 0
    clean = audit.audit(make()).found
    print("PASS साफ़ ऐप पर कोई शोर नहीं" if not clean else "FAIL साफ़ ऐप: %s" % clean); bad += bool(clean)
    for code, f, t in BAD:
        ok = any(x[1] == code for x in audit.audit(make((f, t))).found)
        print("%s %s (%s)" % ("PASS" if ok else "FAIL", code, f)); bad += not ok
    d = make(("ops/audit/accepted.txt", "KEYSTORE a.jks # जाँच के लिए")); open(os.path.join(d, "a.jks"), "w").close()
    ok = [x[0] for x in audit.audit(d).found if x[1] == "KEYSTORE"] == ["⚪"]
    print("%s कारण सहित माफ़ी" % ("PASS" if ok else "FAIL")); bad += not ok
    text = audit.report(audit.audit(make(("k.js", "const k='" + "gh" + "p_" + "z" * 36 + "'"))))[0]
    ok = "zzzz" not in text; print("%s चाबी report में कभी नहीं छपती" % ("PASS" if ok else "FAIL")); bad += not ok
    print("%d में से %d पास" % (len(BAD) + 3, len(BAD) + 3 - bad)); return 1 if bad else 0


if __name__ == "__main__": sys.exit(main())
