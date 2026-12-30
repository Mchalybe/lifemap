"""Check local deliverables for literal credentials without printing matching data."""
import re, subprocess, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
TOKEN=re.compile(rb'AIza[\w-]{35}|grk_[A-Za-z0-9_-]{12,}|key_[a-fA-F0-9]{32,}|rw_[A-Za-z0-9_-]{28,}|AKIA[A-Z0-9]{16}|gh[pousr]_[a-zA-Z0-9]{32,}|github_pat_[\w]{40,}|sk-(?:proj-)?[\w-]{32,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')
LITERAL=re.compile(rb"""(?i)(?:api[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|genrank_api_key|maps_embed_browser_key|authorization)["']?\s*[:=]\s*["']?(?:bearer[ ]+)?[a-z0-9._~-]{20,}""")
def suspicious_text(data):
    if b'\0' in data:
        if data[:300].count(b'\0')<10:return False
        data=data.replace(b'\0',b'')
    lower=data.lower()
    if not any(tag in lower for tag in (b'api',b'client',b'access',b'refresh',b'authorization',b'maps_embed')):return False
    return bool(LITERAL.search(data))
def unsafe(data):
    def match(blob):
        if not any(k in blob for k in (b'AIza',b'grk_',b'key_',b'rw_',b'AKIA',b'ghp_',b'gho_',b'ghu_',b'ghs_',b'ghr_',b'github_pat_',b'sk-',b'PRIVATE KEY-----')):
            return False
        return bool(TOKEN.search(blob))
    return match(data) or (b'\0' in data and match(data.replace(b'\0',b'')))
def check(name,data):
    if unsafe(str(name).encode()):raise ValueError('Sensitive filename')
    path=Path(name)
    if path.is_absolute() or '..' in path.parts or any(part.lower() in {'.git','.aws','.ssh','node_modules','.cache'} for part in path.parts):
        raise ValueError('Invalid package member')
    if path.suffix.lower() in {'.js','.cjs','.html','.json','.cmd','.py','.ini','.toml','.yaml','.yml','.md','.txt','.csv','.xml','.css'} and suspicious_text(data):
        raise ValueError('Unexpected authentication literal')
    if unsafe(data):raise ValueError('Credential detected in '+str(name))
    if Path(name).name.lower().startswith('.env') or Path(name).suffix.lower() in {'.pem','.key','.p12','.pfx','.tmp','.bak','.log'}:
        raise ValueError('Private file in package: '+str(name))
def verify(paths):
    for p in paths:
        if p.is_symlink() or not p.resolve().is_relative_to(ROOT):raise ValueError('Invalid package path')
        check(p.relative_to(ROOT),p.read_bytes())
def preflight():
    verify([*ROOT.glob('*.cmd'),*ROOT.glob('*.py'),*(p for p in (ROOT/'docs').rglob('*') if p.is_file())])
def audit():
    count=archives=members=staged=0
    for p in ROOT.rglob('*'):
        if not p.is_file() or p.is_symlink() or '.git' in p.parts:continue
        if p.suffix.lower()=='.zip':
            archives+=1
            with zipfile.ZipFile(p) as z:
                for item in z.infolist():
                    check(item.filename,z.read(item));members+=1
        else:
            data=p.read_bytes()
            if p.suffix.lower() in {'.cmd','.js','.cjs','.html','.json','.py','.toml','.yml','.ini','.log','.md','.txt','.env'} and '.cache' not in p.parts and suspicious_text(data):
                raise ValueError('Authentication literal detected in local source')
            if unsafe(data) or unsafe(str(p).encode()):raise ValueError('Potential credential in '+('filename' if unsafe(str(p).encode()) else str(p.relative_to(ROOT))))
        count+=1
    print('Local files',count,'ZIPs',archives,'members',members,flush=True)
    try:
        def git(*args):return subprocess.run(['git',*args],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True).stdout
        blobs={line.split()[1] for line in git('ls-files','--stage','--','.').splitlines() if line}
        revisions=git('rev-list','--objects','--all','--','.').splitlines()
        blobs.update(x.split()[0] for x in revisions)
        for oid in blobs:
            if unsafe(git('cat-file','-p',oid.decode())):raise ValueError('Potential credential in Git object')
            staged+=1
        print('Git objects',staged)
    except (FileNotFoundError,subprocess.CalledProcessError):
        print('Git scan unavailable')
if __name__=='__main__':audit()
