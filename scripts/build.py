"""Сборка автономного HTML без загрузки пакетов и файлов из сети."""
import argparse
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
OUTPUT = ROOT / "dist/reports-study-group.html"
TEACHER_OUTPUT = ROOT / "dist/reports-study-teacher.html"
TARGETS = {
    "group": ("index.html", ("js", "css", "shared"), OUTPUT),
    "teacher": ("teacher/index.html", ("teacher", "shared"), TEACHER_OUTPUT),
}
INCLUDE = re.compile(r"^/\* @include ((?:css|js|shared|teacher)/[a-z0-9-]+\.(?:css|js)) \*/\n", re.MULTILINE)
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


def assemble(source=SRC, plans=None, app="group"):
    manifest, folders, _ = TARGETS[app]
    if plans is not None and app != "group":
        raise ValueError("Справочник планов относится к проекту группы")
    template = (source / manifest).read_text(encoding="utf-8")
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
                for folder in folders for p in (source / folder).rglob("*")
                if p.suffix in (".js", ".css")}
    if not used or used != expected or "/* @include" in html:
        raise ValueError(f"Проверьте включения в src/{manifest}. Расхождения {sorted(used ^ expected)}")
    if plans is not None:
        if html.count(PLANS) != 1:
            raise ValueError("Не найдено место для справочника")
        html = html.replace(PLANS, "const starterPlans=" + read_plans(plans) + ";")
    return html.encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plans", type=Path, help="Локальный справочник дисциплин в JSON")
    parser.add_argument("--app", choices=list(TARGETS), help="Собрать только выбранное приложение")
    parser.add_argument("--output", type=Path, help="Путь для одной сборки, по умолчанию группы")
    args = parser.parse_args()
    if args.app == "teacher" and args.plans:
        parser.error("--plans поддерживается только для группы")
    apps = [args.app or "group"] if args.app or args.output else list(TARGETS)
    for app in apps:
        data = assemble(app=app, plans=args.plans if app == "group" else None)
        output = args.output or TARGETS[app][2]
        output.parent.mkdir(exist_ok=True, parents=True)
        output.write_bytes(data)
        print(f"{hashlib.sha256(data).hexdigest()}  {output.name}")


if __name__ == "__main__":
    main()
