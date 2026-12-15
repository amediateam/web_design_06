import tempfile, unittest, zipfile, stat
from pathlib import Path
from intake import inspect,stage,digest
from timeline import analyze
import json
class IntakeTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
        self.data={"site.js":b"synthetic site","face.js":b"synthetic face","field.js":b"synthetic field","hoy.js":b"synthetic hoy"}
        self.expected={n:{"sha256":digest(b),"bytes":len(b)} for n,b in self.data.items()}
    def tearDown(self):self.tmp.cleanup()
    def write_all(self,folder):
        folder.mkdir()
        for n,b in self.data.items():(folder/n).write_bytes(b)
    def test_missing(self):
        r,m=inspect([self.root/"absent"],self.expected);self.assertEqual(r["status"],"HOLD_LOCAL_SOURCE");self.assertFalse(m)
    def test_directory(self):
        p=self.root/"valid";self.write_all(p);r,m=inspect([p],self.expected);self.assertEqual(r["status"],"READY");self.assertEqual(m,self.data)
    def test_same_size_wrong_hash(self):
        p=self.root/"valid";self.write_all(p);(p/"face.js").write_bytes(b"x"*len(self.data["face.js"]));r,m=inspect([p],self.expected);self.assertEqual(r["status"],"HOLD_LOCAL_SOURCE");self.assertNotIn("face.js",m)
    def test_wrong_size(self):
        p=self.root/"valid";self.write_all(p);(p/"face.js").write_bytes(b"x");r,m=inspect([p],self.expected);self.assertEqual(r["files"][1]["candidates"][0]["status"],"SIZE_MISMATCH")
    def test_zip(self):
        p=self.root/"a.zip"
        with zipfile.ZipFile(p,"w") as z:
            for n,b in self.data.items():z.writestr("nested/"+n,b)
        r,m=inspect([p],self.expected);self.assertEqual(r["status"],"READY");self.assertEqual(m,self.data)
    def test_traversal(self):
        p=self.root/"a.zip"
        with zipfile.ZipFile(p,"w") as z:z.writestr("../face.js",self.data["face.js"])
        r,m=inspect([p],self.expected);self.assertFalse(m);self.assertIn("UNSAFE_ZIP_MEMBER",[x["status"] for x in r["issues"]])
    def test_zip_symlink(self):
        p=self.root/"a.zip";zi=zipfile.ZipInfo("face.js");zi.create_system=3;zi.external_attr=(stat.S_IFLNK|0o777)<<16
        with zipfile.ZipFile(p,"w") as z:z.writestr(zi,self.data["face.js"])
        r,m=inspect([p],self.expected);self.assertFalse(m)
    def test_directory_symlink(self):
        p=self.root/"a";p.mkdir();source=self.root/"target";source.write_bytes(self.data["face.js"]);(p/"face.js").symlink_to(source)
        r,m=inspect([p],self.expected);self.assertFalse(m)
    def test_duplicate(self):
        a=self.root/"a";b=self.root/"b";self.write_all(a);self.write_all(b);r,m=inspect([a,b],self.expected);self.assertEqual(r["status"],"READY");self.assertTrue(all(x["exactCount"]==2 for x in r["files"]))
    def test_partial_staging_denied(self):
        r,m=inspect([],self.expected)
        with self.assertRaises(ValueError):stage(self.root/"stage",r,m)
    def test_stage_no_overwrite(self):
        a=self.root/"a";self.write_all(a);r,m=inspect([a],self.expected);d=self.root/"stage";stage(d,r,m);self.assertEqual((d/"face.js").read_bytes(),self.data["face.js"])
        with self.assertRaises(ValueError):stage(d,r,m)
    def test_corrupt_zip(self):
        p=self.root/"bad.zip";p.write_bytes(b"not zip");r,m=inspect([p],self.expected);self.assertEqual(r["status"],"HOLD_LOCAL_SOURCE");self.assertEqual(r["issues"][0]["status"],"ZIP_ERROR")
    def test_direct_file(self):
        p=self.root/"face.js";p.write_bytes(self.data["face.js"]);r,m=inspect([p],self.expected);self.assertEqual(m,{"face.js":self.data["face.js"]})
class TimelineTests(unittest.TestCase):
    def test_archived(self):
        report=analyze(json.loads(Path("audit/v3/runtime-final.json").read_text()))
        s=report["summary"];self.assertEqual((s["pairs"],s["exact"],s["bitmapEqual"],s["divergentPositions"]),(40,37,40,2));self.assertEqual(s["rootCause"],"HOLD")
        p=next(p for p in report["positions"] if p["width"]==390 and not p["reduced"] and p["scrollY"]==8291)
        self.assertEqual(p["sharedVerticalDelta"],-187.94);self.assertEqual(p["relativeOriginDelta"][1],0)
    def test_unsynchronized_rejected(self):
        runtime=json.loads(Path("audit/v3/runtime-final.json").read_text());runtime["runtime"][0]["samples"][0]["y"]+=1
        with self.assertRaises(AssertionError):analyze(runtime)
if __name__=="__main__":unittest.main()
