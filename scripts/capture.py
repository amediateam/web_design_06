"""Optional local capture. Run only for material you are authorized to retain.
Writes ignored evidence/raw, not tracked source; never runs captured JS."""
import hashlib,json,sys,urllib.request
from pathlib import Path
from urllib.parse import urlsplit
from discover import opener
def main():
    root=Path(__file__).resolve().parent.parent
    baseline=json.loads((root/"audit/discovery-v1.json").read_text())
    out=root/"evidence/raw"; out.mkdir(parents=True,exist_ok=True)
    manifest=[]
    for row in baseline["resources"]:
        if row.get("status")!=200 or row.get("truncated"): continue
        u=row["url"]; p=urlsplit(u)
        if p.scheme!="https" or p.netloc!="gethoy.app": continue
        rel=("pages/"+(p.path.strip("/") or "index")+".html") if row["kind"]=="page" else p.path.lstrip("/")
        target=out/rel
        target.resolve().relative_to(out.resolve())
        try:
            with opener.open(urllib.request.Request(u,headers={"User-Agent":"HOY website recovery audit/1.0","Accept-Encoding":"identity"}),timeout=20) as r: b=r.read(8*1024*1024+1)
            digest=hashlib.sha256(b).hexdigest()
            if len(b)>8*1024*1024 or digest!=row["sha256"]:
                manifest.append({"url":u,"expected":row["sha256"],"actual":digest,"status":"MISMATCH"});continue
            target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(b)
            manifest.append({"url":u,"path":rel,"sha256":digest,"status":"MATCH"})
        except Exception as e: manifest.append({"url":u,"status":"ERROR","error":str(e)})
    (out/"manifest.json").write_text(json.dumps(manifest,indent=2))
    print(json.dumps(manifest,indent=2))
    return 0 if manifest and all(x["status"]=="MATCH" for x in manifest) else 1
if __name__=="__main__": sys.exit(main())
