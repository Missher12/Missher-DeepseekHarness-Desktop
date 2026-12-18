import hashlib, json, os, plistlib, re, shutil, subprocess as sp,sys,zipfile
from pathlib import Path,PurePosixPath
root=Path(__file__).parent.resolve()
os.chdir(root)
mode=sys.argv[1]
assert mode in ('base','trial')
trial=mode=='trial'
source=root/'source'
app=root/'inapp/artifacts/mac/DeepSeek Harness.app' if trial else Path(os.environ['APP'])
version='0.3.0-rc.4'
suffix='github-updates' if trial else 'official-ui'
name=f'deepseek-harness-{version}-mac-x64-{suffix}-unsigned.zip'
out=Path(os.environ['LAB'])/'output'
archive=out/name
assert not archive.exists()
def run(*args): sp.run([str(i) for i in args],check=True)
def read(*args): return sp.check_output([str(i) for i in args],text=True).strip()
def check(path):
    assert str(path.resolve()).startswith(str(root)+'/')
    run(source/'node_modules/.bin/tsx',root/'include-cua.mjs','--check',path)
    meta=plistlib.loads((path/'Contents/Info.plist').read_bytes())
    assert meta['CFBundleShortVersionString']==meta['CFBundleVersion']==version
    assert meta['CFBundleIdentifier']=='com.deepseek.harness'
    assert read('lipo','-archs',path/'Contents/MacOS/DeepSeek Harness')=='x86_64'
    run('codesign','--verify','--deep','--strict',path)
    res=path/'Contents/Resources'
    assert not (res/'app-update.yml').exists()
    run('node',root/'verify-direct.cjs',res/'app.asar',mode)
    return meta
info=check(app)
scan=sp.run(['rg','--hidden','--no-ignore','-a','-l','-F','-e',str(Path.home()),'-e',str(root),'-e',os.environ.get('TMPDIR','/var/folders'+'/'),'-e','@missher/','-e','-----BEGIN OPENSSH PRIVATE KEY-----','-e','-----BEGIN RSA PRIVATE KEY-----','-e','DSH_FIXTURE',str(app)],capture_output=True,text=True)
if scan.returncode!=1:
    print(scan.stdout[:1200],scan.stderr[:150])
    raise ValueError('Personal build path, data, or scan error')
# Upstream cryptography parsers include the bare PEM marker. Scan for actual payloads and compare occurrences to the unmodified archive.
import mmap
for path in app.rglob('*'):
    if path.is_file() and not path.is_symlink() and path.stat().st_size>=80:
        with path.open('rb') as fd, mmap.mmap(fd.fileno(),0,access=mmap.ACCESS_READ) as data:
            key=b'-----BEGIN PRIVATE KEY-----'
            pos=data.find(key)
            if pos>=0:
                assert data.find(key,pos+len(key))==-1 and not re.match(rb'\s+[A-Za-z0-9+/=]{28,}',data[pos+len(key):pos+180]),path
                old=Path(os.environ['APP'])/path.relative_to(app)
                with old.open('rb') as orig, mmap.mmap(orig.fileno(),0,access=mmap.ACCESS_READ) as other:
                    assert other.find(data[pos-16:pos+len(key)+25])>=0, path
    assert not {'.DS_Store','.ssh','.dsh','@missher','.env','.git','.npmrc','.codex','dsh-windows-guard','mse-learning','memory-v1.json','.credentials.yaml'}.intersection(path.relative_to(app).parts), path
print('PASS personal data scan, signing and architecture',flush=True)
tmp=root/('inapp-checking.zip')
run('ditto','-c','-k','--keepParent','--norsrc','--noextattr','--noqtn',app,tmp)
with zipfile.ZipFile(tmp) as z:
    for f in z.infolist():
        p=PurePosixPath(f.filename)
        assert not p.is_absolute() and '..' not in p.parts and p.parts[0]==app.name
    assert z.getinfo(app.name+'/Contents/MacOS/DeepSeek Harness').external_attr>>16 & 0o111
    assert z.testzip() is None
dest=root/'extracted'/'inapp'
dest.mkdir(parents=True,exist_ok=False)
run('ditto','-x','-k',tmp,dest)
check(dest/app.name)
print('PASS unpacked ZIP', name,flush=True)
run(source/'node_modules/.bin/tsx',root/'smoke-archive.mts',dest/app.name)
if not trial and not any('VERIFIED official UI Intel 0.3.0-rc.4 build and packaged runtime' in p.read_text(errors='replace') for p in root.glob('build*.log')):
    raise RuntimeError('Missing packaged runtime smoke result')
h=hashlib.sha256()
with tmp.open('rb') as f:
    for buf in iter(lambda:f.read(1024*1024),b''): h.update(buf)
print('PASS', name, h.hexdigest(), tmp.stat().st_size, 'bytes', info.get('LSMinimumSystemVersion'),flush=True)
tmp.rename(archive)
(out/(name+'.sha256')).write_text(h.hexdigest()+'  '+name+'\n')
