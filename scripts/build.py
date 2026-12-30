"""Сборка автономного HTML без загрузки пакетов и файлов из сети."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
OUTPUT = ROOT / "dist/reports-study-group.html"
INCLUDE = re.compile(r"^/\* @include ((?:css|js)/[a-z0-9-]+\.(?:css|js)) \*/\n", re.MULTILINE)
PLANS = "const starterPlans=[];"


def read_plans(path):
    """В локальную сборку можно включить только справочник дисциплин."""
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    fields = {"group", "year", "term", "course", "specialty", "subjects"}
    if not isinstance(data, list):
        raise ValueError("Ожидается список учебных планов")
    for plan in data:
        if not isinstance(plan, dict) or set(plan) != fields:
            raise ValueError("Проверьте поля плана. Файл проекта для сборки не подходит")
        if not all(isinstance(plan[k], str) for k in fields - {"subjects"}):
            raise ValueError("Реквизиты учебного плана должны быть строками")
        if plan["term"] not in ("1", "2") or not isinstance(plan["subjects"], list):
            raise ValueError("Проверьте семестр и перечень дисциплин")
        for item in plan["subjects"]:
            if (not isinstance(item, dict) or set(item) != {"name", "type", "plan"}
                    or not isinstance(item["name"], str) or not item["name"].strip()
                    or item["type"] not in ("sem", "practice", "credit", "exam", "course")
                    or item["plan"] not in ("all", "main", "individual")):
                raise ValueError("Недопустимая запись в справочнике дисциплин")
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003C")


def assemble(source=SRC, plans=None):
    template = (source / "index.html").read_text(encoding="utf-8")
    used = set()

    def include(match):
        name = match[1]
        path = source / name
        if name in used:
            raise ValueError(f"{name} включён дважды")
        if path.is_symlink() or not path.resolve().is_relative_to(source.resolve()):
            raise ValueError(f"Недопустимый путь {name}")
        used.add(name)
        code = path.read_text(encoding="utf-8")
        tag = "style" if path.suffix == ".css" else "script"
        if re.search(rf"</{tag}\b", code, re.IGNORECASE):
            raise ValueError(f"Закрывающий тег {tag} внутри {name}")
        return code if code.endswith("\n") else code + "\n"

    html = INCLUDE.sub(include, template)
    expected = {p.relative_to(source).as_posix()
                for kind in ("js", "css") for p in (source / kind).rglob(f"*.{kind}")}
    if not used or used != expected or "/* @include" in html:
        raise ValueError(f"Проверьте включения в src/index.html. Расхождения {sorted(used ^ expected)}")
    if plans is not None:
        if html.count(PLANS) != 1:
            raise ValueError("Не найдено место для справочника")
        html = html.replace(PLANS, "const starterPlans=" + read_plans(plans) + ";")
    return html.encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plans", type=Path, help="Локальный справочник дисциплин в JSON")
    parser.add_argument("--output", type=Path, default=OUTPUT, help="Выходной HTML")
    args = parser.parse_args()
    data = assemble(plans=args.plans)
    args.output.parent.mkdir(exist_ok=True, parents=True)
    args.output.write_bytes(data)
    print(f"{hashlib.sha256(data).hexdigest()}  {args.output.name}")


if __name__ == "__main__":
    main()
