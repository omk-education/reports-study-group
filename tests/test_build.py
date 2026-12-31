"""Проверки сборки. Запуск из корня проекта через unittest discover."""
import json
import shutil
import tempfile
import unittest
from pathlib import Path

from scripts.build import OUTPUT, TEACHER_OUTPUT, SRC, assemble


class BuildTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)

    def test_build_is_reproducible(self):
        html = assemble()
        self.assertEqual(html, OUTPUT.read_bytes())
        self.assertNotIn(b"/* @include", html)
        self.assertEqual(html.count(b"<script>"), 1)
        self.assertNotIn(b"<script src=", html)
        self.assertNotIn(b"<link ", html)
        self.assertIn(b"const starterPlans=[];", html)

    def test_independent_projects(self):
        teacher = assemble(app="teacher")
        self.assertEqual(teacher, TEACHER_OUTPUT.read_bytes())
        self.assertNotIn(b"/* @include", teacher)
        self.assertEqual(teacher.count(b"<script>"), 1)
        self.assertNotIn(b"<script src=", teacher)
        self.assertNotIn(b"<link ", teacher)
        self.assertIn(b"function teacherExcel(", teacher)
        self.assertNotIn(b"function teacherExcel(", assemble())
        for forbidden in (b"starterPlans", b"function showGrid(", b"function scholarship(",
                          b"function reportText(", b"study.group.independent.v1"):
            self.assertNotIn(forbidden, teacher)
        with self.assertRaises(ValueError):
            assemble(plans=self.root / "private.json", app="teacher")

    def test_manifest(self):
        copy = self.root / "src"
        shutil.copytree(SRC, copy)
        extra = copy / "js/extra.js"
        extra.write_text("// extra", encoding="utf-8")
        with self.assertRaises(ValueError):
            assemble(copy)
        extra.unlink()
        shell = copy / "index.html"
        shell.write_text(shell.read_text(encoding="utf-8") + "/* @include js/grid.js */\n",
                         encoding="utf-8")
        with self.assertRaises(ValueError):
            assemble(copy)

    def test_plans_are_data(self):
        plans = self.root / "plans.json"
        entry = dict(group="1 Тест", year="2026-2027", course="1", term="1", specialty="Тест",
                     subjects=[dict(name="Тест </script>", plan="all", type="sem")])
        plans.write_text(json.dumps([entry]), encoding="utf-8")
        html = assemble(plans=plans)
        self.assertEqual(html.count(b"</script>"), 1)
        self.assertIn(br"\u003C/script>", html)
        entry["students"] = []
        plans.write_text(json.dumps([entry]), encoding="utf-8")
        with self.assertRaises(ValueError):
            assemble(plans=plans)


if __name__ == "__main__":
    unittest.main()
