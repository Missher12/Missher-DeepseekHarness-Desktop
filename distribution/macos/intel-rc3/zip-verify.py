import hashlib, json, os, plistlib, re, shutil, subprocess as sp,sys,zipfile
from pathlib import Path,PurePosixPath
root=Path(__file__).parent.resolve()
os.chdir(root)
mode=sys.argv[1]
assert mode in ('base','trial')
trial=mode=='trial'
source=root/'source'
app=root/'trial/artifacts/mac/DeepSeek Harness.app' if trial else Path(os.environ['APP'])
version='0.3.0-rc.3'
suffix='github-updates' if trial else 'official-ui'
name=f'deepseek-harness-{version}-mac-x64-{suffix}-unsigned.zip'
out=root/'output'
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
    run('node',root/'verify-archive.cjs',res/'app.asar',mode)
    return meta
info=check(app)
scan=sp.run(['rg','--hidden','--no-ignore','-a','-l','-F','-e',str(Path.home()),'-e',str(root),'-e',os.environ.get('TMPDIR','/var/folders/'),'-e','@missher/','-e','-----BEGIN OPENSSH PRIVATE KEY-----','-e','-----BEGIN RSA PRIVATE KEY-----',str(app)],capture_output=True,text=True)
if scan.returncode!=1:
    print(scan.stdout[:1200],scan.stderr[:150])
    raise ValueError('Personal build path, data, or scan error')
for path in app.rglob('*'):
    assert not {'.DS_Store','.ssh','.dsh','@missher','.env','.git','.npmrc','.codex','dsh-windows-guard','mse-learning','memory-v1.json','.credentials.yaml'}.intersection(path.relative_to(app).parts), path
print('PASS personal data scan, signing and architecture',flush=True)
tmp=root/(mode+'-checking.zip')
run('ditto','-c','-k','--keepParent','--norsrc','--noextattr','--noqtn',app,tmp)
with zipfile.ZipFile(tmp) as z:
    for f in z.infolist():
        p=PurePosixPath(f.filename)
        assert not p.is_absolute() and '..' not in p.parts and p.parts[0]==app.name
    assert z.getinfo(app.name+'/Contents/MacOS/DeepSeek Harness').external_attr>>16 & 0o111
    assert z.testzip() is None
dest=root/'extracted'/mode
dest.mkdir(parents=True,exist_ok=False)
run('ditto','-x','-k',tmp,dest)
check(dest/app.name)
print('PASS unpacked ZIP', name,flush=True)
run(source/'node_modules/.bin/tsx',root/'smoke-archive.mts',dest/app.name)
if not trial and not any('VERIFIED official UI Intel 0.3.0-rc.3 build and packaged runtime' in p.read_text(errors='replace') for p in root.glob('build*.log')):
    raise RuntimeError('Missing packaged runtime smoke result')
h=hashlib.sha256()
with tmp.open('rb') as f:
    for buf in iter(lambda:f.read(1024*1024),b''): h.update(buf)
print('PASS', name, h.hexdigest(), tmp.stat().st_size, 'bytes', info.get('LSMinimumSystemVersion'),flush=True)
tmp.rename(archive)
(out/(name+'.sha256')).write_text(h.hexdigest()+'  '+name+'\n')
