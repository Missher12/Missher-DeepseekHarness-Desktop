"""Exercise the shipped helper using two disposable signed bundles, no user profiles."""
import os,sys,time,shutil,subprocess as sp,tempfile,pathlib,re
base=pathlib.Path(os.environ['LAB'])
bindir=pathlib.Path(os.environ['EXACT'])/'Contents/Resources'
name='DeepSeek Harness.app'
def identity(p):
    st=p.lstat()
    return str(st.st_dev)+':'+str(st.st_ino)
if len(sys.argv)==4:
    home=pathlib.Path(sys.argv[1])
    assert home.parent==base and home.name.startswith('negative-')
    old=home/name
    candidate=home/sys.argv[2]/name
    p=sp.Popen([old/'Contents/Resources/dsh-intel-restart',str(os.getpid()),sys.argv[2],
            identity(old),identity(candidate),sys.argv[3]],stdin=sp.PIPE,stdout=sp.PIPE,
            cwd=home,start_new_session=True,env={'HOME':str(home),'CFFIXED_USER_HOME':str(home),'PATH':'/usr/bin:/bin'})
    assert p.stdout.readline()==b'ready\n'
    p.stdin.write(b'install\n');p.stdin.close()
    os._exit(0)
for mode in ['bad-digest','startup-failed']:
    home=pathlib.Path(tempfile.mkdtemp(dir=base,prefix='negative-'))
    stage=home/'.dsh-intel-RBTest'
    stage.mkdir(mode=0o700)
    old=home/name
    candidate=stage/name
    for path,code in [(old,'old'),(candidate,'new')]:
        contents=path/'Contents'
        (contents/'MacOS').mkdir(parents=True)
        (contents/'Resources').mkdir()
        (contents/'Info.plist').write_text('<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>DeepSeek Harness</string><key>CFBundleIdentifier</key><string>com.deepseek.harness</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>')
        src=home/(code+'.c')
        src.write_text('#include <stdio.h>\nint main(void){FILE *f=fopen("'+code+'-ran","w"); if(f)fclose(f);return 2;}\n')
        sp.run(['xcrun','clang',src,'-o',contents/'MacOS/DeepSeek Harness'],check=True)
        if code=='old':shutil.copy2(bindir/'dsh-intel-restart',contents/'Resources')
        sp.run(['codesign','--force','--sign','-',path],check=True,stderr=sp.DEVNULL)
    info=sp.run(['codesign','-d','--verbose=4',candidate],check=True,text=True,capture_output=True).stderr
    digest=re.search(r'CandidateCDHashFull sha256=(\w+)',info).group(1)
    original=identity(old)
    sp.run([sys.executable,__file__,str(home),stage.name,digest if mode=='startup-failed' else '0'*64],check=True)
    for _ in range(120):
        if (home/'old-ran').is_file():break
        time.sleep(.15)
    assert (stage/'result').read_text()=='restored'
    assert identity(old)==original and (home/'old-ran').is_file()
    assert (home/'new-ran').exists()==(mode=='startup-failed')
    print('PASS',mode,'original restored and relaunched')
    shutil.rmtree(home)
