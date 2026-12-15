"""Bounded public HTTP discovery; downloaded code is never executed."""
import hashlib,json,re,urllib.request,urllib.error
from collections import deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,urlsplit,urldefrag
ORIGIN="https://gethoy.app"
LIMIT=100
MAX_BYTES=8*1024*1024
class SameOrigin(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        if not allowed(newurl):
            raise urllib.error.HTTPError(req.full_url,code,"External redirect",headers,fp)
        return super().redirect_request(req,fp,code,msg,headers,newurl)
def allowed(u): return urlsplit(u).scheme=="https" and urlsplit(u).netloc=="gethoy.app"
opener=urllib.request.build_opener(SameOrigin())
class HTML(HTMLParser):
    def __init__(self):
        super().__init__(); self.refs=[]; self.scripts=[]; self.inline=[]; self.inside=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="script":
            self.scripts.append({k:a[k] for k in ("src","type","id","async","defer") if k in a})
            self.inside=not a.get("src")
            if a.get("src"): self.refs.append((a["src"],"script"))
        if tag=="link" and a.get("href") and set(a.get("rel","").split()) & {"stylesheet","modulepreload","preload","manifest"}:
            self.refs.append((a["href"],"link"))
    def handle_endtag(self,tag):
        if tag=="script": self.inside=False
    def handle_data(self,data):
        if self.inside: self.inline.append(data)
def sha(b): return hashlib.sha256(b).hexdigest()
def imports(s):
    return re.findall(r'(?:import\s*\(\s*|from\s*|import\s*)["\x27]([^"\x27]+)["\x27]',s)
def main():
    q=deque((ORIGIN+p,"page") for p in ("/?ref=onepagelove","/why","/terms","/privacy-policy","/changelog"))
    seen=set(); rows=[]; edges=[]
    def add(base,ref,kind):
        if not ref or ref.startswith("data:"): return
        u=urldefrag(urljoin(base,ref))[0]
        edges.append({"parent":base,"child":u,"kind":kind})
        if allowed(u) and u not in seen: q.append((u,kind))
    def inspect_js(base,s,row):
        row["markers"]=[m for m in ("__vite__mapDeps","createRoot","react-dom","react-router","webpackChunk","gsap","ScrollTrigger","lenis") if m in s]
        for ref in imports(s):
            if ref.startswith(("./","../","/","https://")): add(base,ref,"import")
        for ref in re.findall(r"sourceMappingURL\s*=\s*([^\s*]+)",s):
            if ref.startswith("data:"): row["inline_map_present"]=True
            else: add(base,ref,"map-directive")
    while q and len(seen)<LIMIT:
        u,kind=q.popleft()
        if u in seen: continue
        seen.add(u); row={"url":u,"kind":kind}; rows.append(row)
        try:
            with opener.open(urllib.request.Request(u,headers={"User-Agent":"HOY public website audit/1.0","Accept-Encoding":"identity"}),timeout=12) as r:
                b=r.read(MAX_BYTES+1)
                row.update(status=r.status,final_url=r.geturl(),content_type=r.headers.get("Content-Type",""),bytes=len(b),sha256=sha(b),truncated=len(b)>MAX_BYTES)
                for h in ("SourceMap","X-SourceMap"):
                    if r.headers.get(h): add(r.geturl(),r.headers[h],"map-header")
        except urllib.error.HTTPError as e:
            row.update(status=e.code,error=str(e)); continue
        except Exception as e:
            row.update(error=str(e)); continue
        if row["truncated"]: continue
        base=row["final_url"]; path=urlsplit(base).path; c=row["content_type"].lower(); s=b.decode("utf-8","replace")
        if kind.startswith("map") or path.endswith(".map"):
            try: d=json.loads(s)
            except ValueError: d=None
            row["valid_map"]=isinstance(d,dict) and d.get("version")==3 and (isinstance(d.get("sources"),list) and isinstance(d.get("mappings"),str) or isinstance(d.get("sections"),list))
            if row["valid_map"]:
                row.update(sources=len(d.get("sources",[])),embedded_sources=sum(isinstance(x,str) for x in (d.get("sourcesContent") or [])),sections=len(d.get("sections",[])))
        elif "html" in c or kind=="page":
            h=HTML(); h.feed(s); row["scripts"]=h.scripts
            row["inline_scripts"]=[{"bytes":len(x.encode()),"sha256":sha(x.encode())} for x in h.inline]
            row["html_markers"]=[m for m in ("__NEXT_DATA__","/_next/","__vite__","webpack","astro-island","framer","wp-content") if m in s]
            for ref,k in h.refs: add(base,ref,k)
            for inline in h.inline:
                item={}; inspect_js(base,inline,item); row.setdefault("inline_analysis",[]).append(item)
        elif path.endswith((".js",".mjs",".css")) or "javascript" in c or "text/css" in c:
            inspect_js(base,s,row); add(base,base.split("?")[0]+".map","map-adjacent")
    report={"limit":LIMIT,"remaining_queue":len(q),"resources":rows,"edges":edges}
    Path("evidence").mkdir(exist_ok=True)
    Path("evidence/discovery.json").write_text(json.dumps(report,indent=2))
    print(json.dumps(report))
    if not any(x.get("status")==200 and x["kind"]=="page" for x in rows): raise SystemExit("No successful page fetch")
if __name__=="__main__": main()
