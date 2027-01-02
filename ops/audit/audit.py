#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
॥ श्री राधा ॥   ऑडिट टीम 1.0   © 2026-2027 Kshiteesh Singh

एक ही फ़ाइल में 8 जाँचकर्ता। AI नहीं, key नहीं, credit नहीं, बाहर की कोई library नहीं: सिर्फ़ Python 3.8+ और git.
चलाना:   python3 ops/audit/audit.py            इसी repo की जाँच
         python3 ops/audit/audit.py --run      साथ में ऐप के अपने tests भी
         python3 ops/audit/audit.py A B C      कई ऐप एक साथ
नतीजा:   🔴 हो तो exit code 1 (GitHub पर लाल), वरना 0.
माफ़ी:   जो 🔴/🟡 जान-बूझकर है उसे ops/audit/accepted.txt में लिखें:  CODE path-का-हिस्सा # कारण
.NET से तुलना: हर check_* एक analyzer rule है; find() = ReportDiagnostic; accepted.txt = suppressions.
"""
import json, os, re, shutil, subprocess, sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

VERSION = "1.0"
NAAM = re.compile("श्री राधा|श्री राधे|श्रीराधा")
# Google Play: हर साल 31 अगस्त को बढ़ता है। बदलने पर सिर्फ़ यही अंक बदलें।
MIN_TARGET_SDK = 36
SKIP = re.compile(r"(^|/)(node_modules|build|dist|\.gradle|Pods|vendor|legacy|archive)/|\.min\.(js|css)$|/ocr/|(^|/)lib/(ocr|pdf|jspdf|html2canvas)")
NOT_APP = re.compile(r"(^|/)(docs|ops|tests?|\.github|\.claude|store|fastlane|evals|examples?)/|[Tt]est\.|\.md$")
TEXT = (".html .js .mjs .cjs .ts .tsx .jsx .kt .kts .java .dart .cs .py .pyw .rs .json .xml .yml .yaml .gradle .rules .css .txt .properties .toml .spec").split()


class Repo:
    """एक ऐप: उसकी git में दर्ज फ़ाइलें और मिली कमियाँ।"""

    def __init__(self, root):
        self.root = os.path.abspath(root)
        self.name = os.path.basename(self.root)
        out = subprocess.run(["git", "-C", self.root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], capture_output=True)
        self.all = sorted({f for f in out.stdout.decode("utf-8", "replace").split("\0") if f and os.path.isfile(os.path.join(self.root, f))})
        self.files = [f for f in self.all if not SKIP.search(f)]
        self.found, self._cache, self.notes = [], {}, []
        # कुछ ऐप (GitHub Pages / Capacitor) docs/ folder में ही रहते हैं; तब docs को "ऐप" मानें
        self.docs_app = "docs/sw.js" in self.all and "index.html" not in self.all
        self.accepted = []
        for line in self.read("ops/audit/accepted.txt").splitlines():
            part = line.split("#")[0].split(None, 1)
            if len(part) == 2 and "#" in line:
                self.accepted.append((part[0], part[1].strip()))

    def read(self, f):
        if f not in self._cache:
            try:
                with open(os.path.join(self.root, f), encoding="utf-8", errors="replace") as h:
                    self._cache[f] = h.read()
            except OSError:
                self._cache[f] = ""
        return self._cache[f]

    def pick(self, *ends, app=True):
        def skip(f): return NOT_APP.search("/" + (f[5:] if self.docs_app and f.startswith("docs/") else f))
        return [f for f in self.files if f.endswith(ends) and not (app and skip(f))]

    def find(self, level, code, where, text):
        ok = any(c == code and p in where for c, p in self.accepted)
        self.found.append(("⚪" if ok else level, code, where, text))

    def line(self, f, pos):
        return "%s:%d" % (f, self.read(f).count("\n", 0, pos) + 1)


# ───────── 1. नाम प्रहरी ─────────
def check_naam(r):
    """सबसे ऊपर "श्री राधा" नाम बना रहे।"""
    ui = r.pick(".html", ".tsx", ".kt", ".java", ".dart", ".cs", ".py", ".xml", ".js", app=False)
    ui = [f for f in ui if not re.search(r"(^|/)(ops|tests?|\.github)/", f)]
    if not any(NAAM.search(r.read(f)) for f in ui):
        r.find("🔴", "NAAM", r.name, "ऐप की स्क्रीन पर श्री राधा नाम नहीं मिला")


# ───────── 2. सुरक्षा ─────────
SECRETS = [
    (r"-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----\\?n?[A-Za-z0-9+/\\\n]{40}", "private key"),
    (r"\bAKIA[0-9A-Z]{16}\b", "AWS key"),
    (r"\b(ghp|gho|ghs)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}", "GitHub token"),
    (r"\bsk-ant-[A-Za-z0-9_-]{30,}|\bsk-(proj-)?[A-Za-z0-9]{40,}", "AI service key"),
    (r"\bxox[bap]-[0-9A-Za-z-]{20,}", "Slack token"),
    (r"\brzp_live_[A-Za-z0-9]{10,}", "Razorpay live key"),
    (r"(storePassword|keyPassword)\s*[=(]?\s*[\"'][^\"'$\s]{4,}[\"']", "signing password"),
]


def check_security(r):
    """चाबी/पासवर्ड कोड में, खुले database नियम, बिना सुरक्षा वाला internet।"""
    for f in r.all:
        if re.search(r"\.(jks|keystore|p12|pfx)$", f):
            r.find("🟡" if "debug" in f else "🔴", "KEYSTORE", f, "signing key repo में पड़ी है")
    for f in r.files:
        if not f.endswith(tuple(TEXT)) or re.search(r"(^|/)tests?/|ops/audit/", f):
            continue
        t = r.read(f)
        for pat, what in SECRETS:
            m = re.search(pat, t)
            if m:
                r.find("🔴", "SECRET", r.line(f, m.start()), what + " कोड में लिखी है")   # असली मान कभी न छापें
        if f.endswith(".rules"):
            for m in re.finditer(r"allow\s+([a-z, ]+):\s*if\s+true", t):
                r.find("🔴" if re.search("write|create|update|delete", m.group(1)) else "🟡", "OPENRULE", r.line(f, m.start()), "बिना login सबके लिए खुला: " + m.group(1).strip())
        if re.search(r"(database|firebase|rtdb).*rules.*\.json$", f):
            for m in re.finditer(r'"\.(read|write)"\s*:\s*(true|"true")', t):
                r.find("🔴" if m.group(1) == "write" else "🟡", "OPENRULE", r.line(f, m.start()), "database %s सबके लिए खुला" % m.group(1))
    for f in r.pick("AndroidManifest.xml"):
        t = r.read(f)
        if 'usesCleartextTraffic="true"' in t:
            r.find("🔴", "CLEARTEXT", f, "बिना ताले वाला (http) internet खुला है")
        if 'android:debuggable="true"' in t:
            r.find("🔴", "DEBUGGABLE", f, "debuggable चालू है")
        if "<application" in t and not re.search(r'android:allowBackup="false"|dataExtractionRules', t):
            r.find("🟡", "BACKUP", f, "allowBackup तय नहीं: निजी data Google backup में जा सकता है")


# ───────── 3. कानून और निजता ─────────
def check_law(r):
    """शर्तें, निजता नीति, account मिटाना।"""
    names = " ".join(r.all).lower()
    code = "\n".join(r.read(f) for f in r.pick(".html", ".js", ".ts", ".tsx", ".kt", ".java", ".dart", ".cs", ".py"))
    if not re.search(r"terms|शर्त", code, re.I):
        r.find("🔴", "TERMS", r.name, "पहली बार वाली शर्तें नहीं मिलीं")
    if "privacy" not in names and not re.search(r"privacy|निजता|गोपनीयता", code, re.I):
        r.find("🔴", "PRIVACY", r.name, "निजता नीति नहीं मिली")
    if re.search(r"FirebaseAuth|firebase/auth|createUserWithEmail|signInWithPhone", code) and not re.search(r"deleteUser|deleteAccount|\.delete\(\)|account मिटा|खाता मिटा|delete-account", code):
        r.find("🔴", "ACCOUNTDEL", r.name, "login है पर ऐप के अंदर account मिटाने का रास्ता नहीं (Play नियम)")
    for f in r.pick(".html", ".js", ".ts", ".tsx", ".kt", ".java", ".dart", ".cs"):
        m = re.search(r"(?<!not )100% (secure|safe|सुरक्षित|accurate|सटीक)(?! नहीं)|hack[- ]?proof|world'?s (best|no\.? ?1)|दुनिया का (नंबर|नम्बर) ?(1|एक)", r.read(f), re.I)
        if m:
            r.find("🟡", "CLAIM", r.line(f, m.start()), "ऐसा दावा जो साबित नहीं हो सकता: " + m.group(0))


# ───────── 4. Play Store ─────────
RISKY = {"READ_CALL_LOG": "call log", "READ_SMS": "SMS", "RECEIVE_SMS": "SMS", "MANAGE_EXTERNAL_STORAGE": "सारी files", "QUERY_ALL_PACKAGES": "सब ऐप की सूची",
         "ACCESS_BACKGROUND_LOCATION": "पीछे चलती location", "REQUEST_INSTALL_PACKAGES": "दूसरे ऐप install", "BIND_ACCESSIBILITY_SERVICE": "accessibility"}


def check_store(r):
    """target version और ऐसी permission जिन पर Google अलग से कारण माँगता है।"""
    for f in r.files:
        if re.search(r"(build\.gradle(\.kts)?|variables\.gradle|buildozer\.spec|app\.json)$", f):
            for m in re.finditer(r"(?:targetSdk(?:Version)?|android\.api)\"?\s*[=:( ]\s*(\d{2})\b", r.read(f)):
                if int(m.group(1)) < MIN_TARGET_SDK:
                    r.find("🟡", "TARGETSDK", r.line(f, m.start()), "target %s है, Play को %d चाहिए" % (m.group(1), MIN_TARGET_SDK))
    for f in r.pick("AndroidManifest.xml"):
        for p, what in RISKY.items():
            for m in re.finditer(r"<uses-permission[^>]*%s[^>]*>" % p, r.read(f)):
                if 'tools:node="remove"' not in m.group(0):
                    r.find("🟡", "PERMISSION", r.line(f, m.start()), what + " की permission: Play पर अलग form और कारण देना होगा")


# ───────── 5. UI और सबके लिए आसान ─────────
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = self.view = self.csp = False
        self.bad, self.stack, self.ext, self.labels, self.inputs = [], [], [], set(), []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html": self.lang = bool(a.get("lang"))
        if tag == "meta":
            if a.get("name") == "viewport":
                self.view = True
                if re.search(r"user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\D|$)", a.get("content") or ""): self.bad.append(("ZOOM", "ज़ूम बंद है: कम दिखने वालों को दिक्कत"))
            if (a.get("http-equiv") or "").lower() == "content-security-policy": self.csp = True
        if tag == "img" and "alt" not in a: self.bad.append(("ALT", "photo का विवरण (alt) नहीं"))
        if tag == "script" and re.match(r"(https?:)?//", a.get("src") or ""): self.ext.append(a["src"])
        if tag == "label" and a.get("for"): self.labels.add(a["for"])
        if tag in ("input", "select", "textarea") and a.get("type") not in ("hidden", "submit", "button", "file") and "hidden" not in a:
            if not (a.get("aria-label") or a.get("title") or a.get("placeholder") or a.get("aria-labelledby") or any(s[0] == "label" for s in self.stack)):
                self.inputs.append(a.get("id") or "")
        if tag in ("button", "a", "label"): self.stack.append([tag, bool(a.get("aria-label") or a.get("title") or a.get("id") or any(k.startswith("data-") for k in a))])
        elif tag == "svg" or tag == "img":
            if a.get("alt") or a.get("aria-label"):
                for s in self.stack: s[1] = True

    def handle_data(self, d):
        if d.strip():
            for s in self.stack: s[1] = True

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                if tag == "button" and not self.stack[i][1]: self.bad.append(("BUTTON", "बिना नाम का बटन"))
                del self.stack[i:]
                break


def check_ui(r):
    """भाषा, ज़ूम, photo/बटन/खाने के नाम, पन्ने की सुरक्षा दीवार।"""
    for f in r.pick(".html"):
        t = r.read(f)
        if "<html" not in t[:3000].lower() or "{{" in t[:4000]: continue
        p = Page()
        try: p.feed(t)
        except Exception as e:
            r.find("🟡", "HTML", f, "HTML पढ़ी नहीं गई: %s" % e); continue
        for m in re.finditer(r'href="(?!https?:|//|#|mailto:|tel:|data:)([^"#?$]+\.html)', t):
            if not os.path.exists(os.path.normpath(os.path.join(r.root, os.path.dirname(f), m.group(1).lstrip("/")))):
                r.find("🔴", "LINK", r.line(f, m.start()), "पन्ना मौजूद नहीं: " + m.group(1))
        if not p.lang: r.find("🟡", "LANG", f, "भाषा (lang) नहीं लिखी")
        if not p.view: r.find("🟡", "VIEWPORT", f, "mobile viewport नहीं")
        if not p.csp and "<script" in t: r.find("🟡", "CSP", f, "Content-Security-Policy नहीं: बाहर का script चल सकता है")
        for s in p.ext: r.find("🟡", "EXTSCRIPT", f, "बाहर से script आता है, बिना internet बंद: " + s[:80])
        un = [i for i in p.inputs if i not in p.labels]
        if un: p.bad.append(("LABEL", "%d खाने बिना नाम (%s)" % (len(un), ", ".join(x or "?" for x in un[:4]))))
        for code, text in sorted(set(p.bad)): r.find("🟡", code, f, text)


# ───────── 6. Offline और हल्कापन ─────────
def check_offline(r):
    """service worker की सूची की हर फ़ाइल मौजूद हो; बहुत भारी फ़ाइलें।"""
    for f in r.pick("sw.js"):
        t, base = r.read(f), os.path.dirname(f)
        if re.search(r"(^|/)(src|template)$", base): continue      # यह कच्चा साँचा है; असली sw.js build के बाद बनती है
        for m in re.finditer(r"""["'](?:\./|/)?([\w./-]+\.(?:html|js|css|json|webmanifest|png|svg|woff2|wasm))["']""", t):
            if not os.path.exists(os.path.join(r.root, base, m.group(1))):
                r.find("🔴", "SWFILE", r.line(f, m.start()), "offline सूची में है पर फ़ाइल नहीं: %s (पूरा offline रुक सकता है)" % m.group(1))
    for f in r.all:
        size = os.path.getsize(os.path.join(r.root, f))
        if size > 10 * 1024 * 1024: r.find("🟡", "HEAVY", f, "%d MB की फ़ाइल repo में" % (size >> 20))


# ───────── 7. कोड की सेहत ─────────
def check_code(r):
    """टूटी JSON/XML/Python/JS और अधूरा merge।"""
    node = shutil.which("node")
    for f in r.files:
        if not f.endswith(tuple(TEXT)): continue
        t = r.read(f)
        if re.search(r"^<{7} .+\n[\s\S]*?^={7}$[\s\S]*?^>{7} ", t, re.M): r.find("🔴", "CONFLICT", f, "अधूरा merge पड़ा है")
        try:
            if f.endswith(".json") and not re.search(r"tsconfig|\.vscode|jsconfig", f): json.loads(t.lstrip("\ufeff") or "{}")
            elif f.endswith(".xml"): ET.fromstring(t.encode("utf-8"))
            elif f.endswith((".py", ".pyw")): compile(t, f, "exec")
        except Exception as e:
            r.find("🔴", "BROKEN", f, "फ़ाइल टूटी है: %s" % str(e)[:90])
        if node and f.endswith((".js", ".mjs", ".cjs")) and not re.search(r"[jt]sx|<__|__[A-Z]+__", t[:200]):
            x = subprocess.run([node, "--check", os.path.join(r.root, f)], capture_output=True, text=True)
            if x.returncode and not re.search(r"import statement|export|await is only", x.stderr): r.find("🔴", "BROKEN", f, "JS टूटी है: " + (re.findall(r"\w*Error: .*", x.stderr) or ["?"])[0][:90])


# ───────── 8. Test टीम ─────────
def check_tests(r, run=False):
    """tests हैं या नहीं; --run पर चलाकर देखना। "कुछ नहीं चला" को कभी "पास" न कहें।"""
    tests = [f for f in r.files if re.search(r"(^|/)(tests?|__tests__|Tests)/|[._]test\.|Test\.(kt|java)$|test_\w+\.py$", f) and f.endswith((".js", ".mjs", ".ts", ".py", ".kt", ".java", ".dart", ".cs", ".sh"))]
    if not tests: r.find("🟡", "NOTESTS", r.name, "एक भी test नहीं: बदलाव से कुछ टूटे तो पता नहीं चलेगा")
    r.notes.append("test फ़ाइलें: %d" % len(tests))
    if not run: return
    def sh(cmd, label):
        x = subprocess.run(cmd, shell=True, cwd=r.root, capture_output=True, text=True, timeout=1500)
        r.notes.append("%s %s" % ("✅" if x.returncode == 0 else "❌", label))
        if x.returncode:
            r.find("🔴", "TESTFAIL", label, "fail: " + " / ".join((x.stdout + x.stderr).strip().splitlines()[-3:])[:260])
        return x.returncode == 0
    ran = False
    if os.path.exists(os.path.join(r.root, "package.json")):
        scripts = json.loads(r.read("package.json")).get("scripts", {})
        if "test" in scripts:
            ran = True
            # lock फ़ाइल न हो तो npm ci हमेशा fail होता है; यही पुरानी रात वाली जाँच की गलती थी
            if sh("npm ci --no-audit --no-fund" if "package-lock.json" in r.all else "npm install --no-audit --no-fund --no-package-lock", "npm install"): sh("npm test", "npm test")
    py = [f for f in tests if f.endswith(".py")]
    if py and not ran and os.path.exists(os.path.join(r.root, "requirements.txt")):
        ran = True
        if sh("python3 -m pip install -q -r requirements.txt pytest", "pip install"): sh("python3 -m pytest -q", "pytest")
    if not ran: r.notes.append("⚠️ यहाँ tests चले नहीं (Android/Flutter वाले tests build workflow में चलते हैं)")


CHECKS = [check_naam, check_security, check_law, check_store, check_ui, check_offline, check_code]


def audit(root, run=False):
    r = Repo(root)
    for c in CHECKS: c(r)
    check_tests(r, run)
    order = {"🔴": 0, "🟡": 1, "⚪": 2}
    r.found = sorted(set(r.found), key=lambda x: (order[x[0]], x[1], x[2]))
    return r


def report(r):
    n = {k: sum(x[0] == k for x in r.found) for k in "🔴🟡⚪"}
    out = ["## ॥ श्री राधा ॥ ऑडिट: %s" % r.name, "", "🔴 ज़रूरी **%d** · 🟡 सुधार **%d** · ⚪ जानी-समझी **%d** · %s" % (n["🔴"], n["🟡"], n["⚪"], " · ".join(r.notes)), ""]
    if r.found:
        out += ["| | जाँच | कहाँ | क्या |", "|---|---|---|---|"]
        out += ["| %s | %s | `%s` | %s |" % (a, b, c, d.replace("|", "/").replace("\n", " ")) for a, b, c, d in r.found]
    out += ["", "_टीम %s: 8 जाँचकर्ता, 0 AI credit। फ़ोन पर चलाकर देखना इसमें शामिल नहीं।_" % VERSION, ""]
    return "\n".join(out), n["🔴"]


def main(argv):
    run, roots = "--run" in argv, [a for a in argv if not a.startswith("--")]
    if not roots: roots = [subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip() or "."]
    red = 0
    for root in roots:
        text, k = report(audit(root, run))
        red += k
        print(text)
        if os.environ.get("GITHUB_STEP_SUMMARY"):
            with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as h: h.write(text)
    return 1 if red else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
