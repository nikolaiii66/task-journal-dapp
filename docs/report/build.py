#!/usr/bin/env python3
"""Сборка PDF-отчёта: report.template.html -> report.html -> PDF через headless Chrome.

Запуск из корня репозитория:  python3 docs/report/build.py
Нужны Google Chrome и poppler (pdftotext, pdfinfo) для номеров страниц в содержании.
"""
import html
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT_HTML = HERE / "report.html"
OUT_PDF = HERE / "Коноплянников_РИ-430934_Журнал_выполнения_задач.pdf"

# (id, текст в содержании, вложенный пункт)
TOC = [
    ("intro", "Введение", False),
    ("s1", "1 Постановка задачи", False),
    ("s1-1", "1.1 Предметная область и роли", True),
    ("s1-2", "1.2 Требования к приложению", True),
    ("s2", "2 Проектирование и реализация", False),
    ("s2-1", "2.1 Архитектура", True),
    ("s2-2", "2.2 Смарт-контракт", True),
    ("s2-3", "2.3 Развёртывание", True),
    ("s2-4", "2.4 Пользовательский интерфейс", True),
    ("s3", "3 Тестирование", False),
    ("s3-1", "3.1 Автоматические тесты", True),
    ("s3-2", "3.2 Ручное тестирование", True),
    ("s4", "4 Результаты", False),
    ("concl", "Заключение", False),
    ("refs", "Список использованных источников", False),
    ("appA", "Приложение А. Исходный код смарт-контракта", False),
    ("appB", "Приложение Б. Исходный код автоматических тестов", False),
]
# Как заголовок выглядит в тексте PDF (структурные заголовки набраны прописными).
HEADING_IN_PDF = {
    "intro": "ВВЕДЕНИЕ",
    "concl": "ЗАКЛЮЧЕНИЕ",
    "refs": "СПИСОК ИСПОЛЬЗОВАННЫХ ИСТОЧНИКОВ",
    "appA": "ПРИЛОЖЕНИЕ А",
    "appB": "ПРИЛОЖЕНИЕ Б",
}


def test_output() -> str:
    raw = subprocess.run(["yarn", "test"], cwd=ROOT, capture_output=True, text=True).stdout
    raw = re.sub(r"\x1b\[[0-9;]*m", "", raw)
    m = re.search(r"(TaskJournal\n.*?\d+ passing \(\d+m?s\))", raw, re.S)
    if not m:
        raise SystemExit("Не удалось получить вывод yarn test:\n" + raw[-2000:])
    lines = [l for l in m.group(1).splitlines() if "deployed, owner" not in l]
    return html.escape("\n".join(lines).strip())


def render(toc_pages: dict[str, int]) -> None:
    items = []
    for key, name, sub in TOC:
        page = toc_pages.get(key, "")
        cls = ' class="sub"' if sub else ""
        items.append(f'<li{cls}><span class="name">{html.escape(name)}</span><span class="dots"></span><span>{page}</span></li>')
    page = (HERE / "report.template.html").read_text(encoding="utf-8")
    page = page.replace("{{TOC}}", "\n".join(items))
    page = page.replace("{{TEST_OUTPUT}}", TEST_OUTPUT)
    page = page.replace("{{CONTRACT}}", html.escape((ROOT / "packages/hardhat/contracts/TaskJournal.sol").read_text(encoding="utf-8")))
    page = page.replace("{{TESTS}}", html.escape((ROOT / "packages/hardhat/test/TaskJournal.ts").read_text(encoding="utf-8")))
    OUT_HTML.write_text(page, encoding="utf-8")
    subprocess.run(
        [CHROME, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
         f"--print-to-pdf={OUT_PDF}", OUT_HTML.as_uri()],
        check=True, capture_output=True,
    )


def find_pages() -> dict[str, int]:
    info = subprocess.run(["pdfinfo", str(OUT_PDF)], capture_output=True, text=True).stdout
    total = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    texts = {
        n: subprocess.run(["pdftotext", "-f", str(n), "-l", str(n), "-layout", str(OUT_PDF), "-"],
                          capture_output=True, text=True).stdout
        for n in range(3, total + 1)  # 1 — титул, 2 — содержание
    }
    pages = {}
    for key, name, _ in TOC:
        needle = HEADING_IN_PDF.get(key, name)
        for n, text in texts.items():
            if any(line.strip().startswith(needle) for line in text.splitlines()):
                pages[key] = n
                break
        else:
            print("! не найден заголовок:", needle)
    return pages


TEST_OUTPUT = test_output()
render({})
pages = find_pages()
render(pages)
assert find_pages() == pages, "номера страниц сдвинулись после заполнения содержания"
print(OUT_PDF)
