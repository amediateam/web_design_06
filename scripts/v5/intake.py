"""Offline authorized-source intake. Never downloads or executes input.
Reports metadata only. Optional staging is explicit and only for a complete exact match.
"""
import argparse, hashlib, json, os, stat, zipfile
from pathlib import Path, PurePosixPath
from collections import defaultdict
LIMIT=8*1024*1024
MAX_ENTRIES=10000

def digest(b): return hashlib.sha256(b).hexdigest()
def baseline(path=Path("audit/discovery-v1.json")):
    data=json.loads(path.read_text())
    return {r["url"].rsplit("/",1)[-1]:{"sha256":r["sha256"],"bytes":r["bytes"]} for r in data["resources"] if r["kind"]=="script" and r.get("status")==200}

def inspect(inputs, expected):
    rows=defaultdict(list); matched={}; issues=[]
    def candidate(name, label, size, reader):
        if name not in expected:return
        e=expected[name]
        record={"origin":label,"bytes":size}
        rows[name].append(record)
        if size!=e["bytes"] or size>LIMIT:
            record["status"]="SIZE_MISMATCH";return
        try:b=reader()
        except (OSError,ValueError,RuntimeError,zipfile.BadZipFile) as ex:
            record.update(status="READ_ERROR",error=type(ex).__name__);return
        record["sha256"]=digest(b)
        record["status"]="MATCH" if len(b)==size and record["sha256"]==e["sha256"] else "DIGEST_MISMATCH"
        if record["status"]=="MATCH":matched.setdefault(name,b)
    for ix, p in enumerate(inputs):
        p=Path(p);label=f"input-{ix+1}"
        if p.is_symlink():
            issues.append({"input":label,"status":"SYMLINK_REJECTED"});continue
        if not p.exists():
            issues.append({"input":label,"status":"MISSING"});continue
        if p.is_dir():
            count=0
            for root,dirs,names in os.walk(p,followlinks=False):
                dirs[:]=sorted(d for d in dirs if not (Path(root)/d).is_symlink())
                for name in sorted(names):
                    count+=1
                    if count>MAX_ENTRIES:break
                    f=Path(root)/name
                    if name not in expected:continue
                    if f.is_symlink() or not f.is_file():
                        issues.append({"input":label,"file":name,"status":"NON_REGULAR_REJECTED"});continue
                    try:candidate(name,label+":"+f.relative_to(p).as_posix(),f.stat().st_size,lambda f=f:f.read_bytes())
                    except OSError as ex:issues.append({"input":label,"file":name,"status":"READ_ERROR","error":type(ex).__name__})
                if count>MAX_ENTRIES:
                    issues.append({"input":label,"status":"ENTRY_LIMIT"});break
        elif p.is_file() and p.name in expected:
            candidate(p.name,label+":"+p.name,p.stat().st_size,p.read_bytes)
        elif p.is_file() and p.suffix.lower()==".zip":
            try:
                with zipfile.ZipFile(p) as z:
                    entries=z.infolist()
                    if len(entries)>MAX_ENTRIES:
                        issues.append({"input":label,"status":"ENTRY_LIMIT"});continue
                    for member in entries:
                        n=PurePosixPath(member.filename)
                        mode=(member.external_attr>>16)&0xffff
                        if n.is_absolute() or ".." in n.parts or "\\" in member.filename or stat.S_ISLNK(mode):
                            issues.append({"input":label,"status":"UNSAFE_ZIP_MEMBER"});continue
                        if member.is_dir() or n.name not in expected:continue
                        def read(m=member):
                            with z.open(m) as f:return f.read(LIMIT+1)
                        candidate(n.name,label+":"+member.filename,member.file_size,read)
            except (OSError,RuntimeError,zipfile.BadZipFile) as ex:
                issues.append({"input":label,"status":"ZIP_ERROR","error":type(ex).__name__})
        else:issues.append({"input":label,"status":"UNSUPPORTED_INPUT"})
    result=[]
    for name,e in expected.items():
        records=rows[name];valid=[r for r in records if r["status"]=="MATCH"]
        result.append({"file":name,"expected":e,"status":"MATCH" if valid else "MISMATCH" if records else "MISSING","candidateCount":len(records),"exactCount":len(valid),"candidates":records})
    return {"status":"READY" if len(matched)==len(expected) else "HOLD_LOCAL_SOURCE","productionRequests":0,"files":result,"issues":issues},matched

def stage(dest,report,matched):
    if report["status"]!="READY":raise ValueError("complete digest match required")
    # Require a new folder; never overwrite or extract archive paths.
    dest=Path(dest)
    if dest.exists() or dest.is_symlink():raise ValueError("destination must not exist")
    dest.mkdir(mode=0o700,parents=True)
    for name,data in matched.items():
        with (dest/name).open("xb") as f:f.write(data)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("inputs",nargs="*",type=Path)
    p.add_argument("--stage",type=Path)
    p.add_argument("--require",action="store_true")
    args=p.parse_args()
    report,matched=inspect(args.inputs or [Path("evidence/raw/assets")],baseline())
    if args.stage:stage(args.stage,report,matched)
    out=Path("evidence/v5");out.mkdir(parents=True,exist_ok=True)
    (out/"source-intake.json").write_text(json.dumps(report,indent=2))
    print("V5_INTAKE "+json.dumps(report,separators=(",",":")))
    return 2 if args.require and report["status"]!="READY" else 0
if __name__=="__main__":raise SystemExit(main())
