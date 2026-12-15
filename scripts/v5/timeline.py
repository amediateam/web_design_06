"""Analyze historical paired geometry only. No original runtime execution."""
import json, math
from pathlib import Path
from collections import Counter

def delta(a,b):return [round(x-y,2) for x,y in zip(a,b)]
def analyze(runtime):
    groups={(r["width"],r["reduced"],r["forcedCpu"]):r for r in runtime["runtime"]}
    pairs=[];points=[]
    for w,reduce,forced in sorted(groups):
        if forced:continue
        gpu=groups[(w,reduce,False)];cpu=groups[(w,reduce,True)]
        assert len(gpu["samples"])==len(cpu["samples"])
        for g,c in zip(gpu["samples"],cpu["samples"]):
            assert g["y"]==c["y"] and g["scrollHeight"]==c["scrollHeight"]
            d=[delta(a["rect"],b["rect"]) for a,b in zip(g["canvases"],c["canvases"])]
            assert len(d)==2
            relative_gpu=[g["canvases"][0]["rect"][i]-g["canvases"][1]["rect"][i] for i in range(2)]
            relative_cpu=[c["canvases"][0]["rect"][i]-c["canvases"][1]["rect"][i] for i in range(2)]
            point={"width":w,"reduced":reduce,"scrollY":g["y"],"deltaRect":d,"sharedVerticalDelta":d[0][1] if d[0][1]==d[1][1] else None,"relativeOriginDelta":delta(relative_gpu,relative_cpu)}
            points.append(point)
            for i,(a,b) in enumerate(zip(g["canvases"],c["canvases"])):
                dr=d[i]
                pairs.append({"width":w,"reduced":reduce,"scrollY":g["y"],"canvas":i,"gpu":a["rect"],"cpu":b["rect"],"delta":dr,"maxAbs":max(map(abs,dr)),"bitmapEqual":(a["width"],a["height"])==(b["width"],b["height"])})
    nonexact=[p for p in pairs if p["maxAbs"]!=0]
    summary={"pairs":len(pairs),"exact":len(pairs)-len(nonexact),"divergent":len(nonexact),"bitmapEqual":sum(p["bitmapEqual"] for p in pairs),"maxDelta":max(p["maxAbs"] for p in pairs),"positions":len(points),"divergentPositions":sum(any(any(d) for d in p["deltaRect"]) for p in points),"missingControls":["timestamp at sample","animation phase","logical scene state","device pixel ratio","per-frame trajectory"],"rootCause":"HOLD","productionRequests":0}
    return {"summary":summary,"pairs":pairs,"positions":points,"findings":nonexact}

def main():
    runtime=json.loads(Path("audit/v3/runtime-final.json").read_text())
    report=analyze(runtime)
    assert (report["summary"]["pairs"],report["summary"]["exact"],report["summary"]["bitmapEqual"])==(40,37,40)
    out=Path("evidence/v5");out.mkdir(parents=True,exist_ok=True)
    (out/"timeline.json").write_text(json.dumps(report,indent=2))
    print("V5_TIMELINE "+json.dumps({"summary":report["summary"],"findings":report["findings"],"divergentPositions":[p for p in report["positions"] if any(any(d) for d in p["deltaRect"])]},separators=(",",":")))
if __name__=="__main__":main()
