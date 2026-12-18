"""Drop the Swift helper's local build-path symbol records. Require identical executable code."""
from pathlib import Path
import json, sys, hashlib, os, subprocess, struct, tempfile
path=Path(sys.argv[1])
meta=path.with_suffix('.json')
record=json.loads(meta.read_text())
data=path.read_bytes()
assert record['platform']=='darwin-x64' and record['sha256']==hashlib.sha256(data).hexdigest()
def code(b):
    magic,cpu=struct.unpack_from('<II',b)
    assert magic==0xfeedfacf and cpu==0x1000007
    p=32
    for _ in range(struct.unpack_from('<I',b,16)[0]):
        cmd,size=struct.unpack_from('<II',b,p)
        if cmd==0x19:
            for j in range(struct.unpack_from('<I',b,p+64)[0]):
                pos=p+72+80*j
                name,seg,addr,length,start=struct.unpack_from('<16s16sQQI',b,pos)
                if name.rstrip(b'\0')==b'__text' and seg.rstrip(b'\0')==b'__TEXT':
                    assert length>0 and start+length<=len(b)
                    return b[start:start+length]
        p+=size
    raise ValueError('No code section')
if b'/Users'+b'/' in data or b'/var/folders'+b'/' in data:
    with tempfile.TemporaryDirectory(dir=path.parent) as d:
        out=Path(d)/path.name
        subprocess.run(['xcrun','strip','-S','-o',str(out),str(path)],check=True)
        clean=out.read_bytes()
        assert code(clean)==code(data) and b'/Users'+b'/' not in clean and b'/var/folders'+b'/' not in clean
        out.chmod(0o755)
        record['sha256']=hashlib.sha256(clean).hexdigest()
        os.replace(out,path)
        meta.write_text(json.dumps(record,separators=(',',':'))+'\n')
        print('Removed Swift debug paths; x86_64 text section identical.')
