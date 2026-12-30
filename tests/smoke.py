"""Автономные проверки на вымышленных данных. Запуск из корня репозитория."""
import io
import json
import os
import tempfile
import zipfile
from pathlib import Path
from xml.etree import ElementTree as XML

from docx import Document
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright
from pypdf import PdfReader


def test(app, work):
    errors, network = [], []
    app.on('pageerror', lambda error: errors.append(str(error)))
    app.on('request', lambda r: network.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    app.set_default_timeout(6000)
    app.goto(Path('reports-study-group.html').resolve().as_uri())
    app.context.set_offline(True)
    js = app.evaluate

    def click(action):
        app.locator(f'button[data-act="{action}"]:visible').first.click()

    def download(action):
        with app.expect_download() as job:
            click(action)
        return job.value.path().read_bytes()

    def upload(action, file):
        with app.expect_file_chooser() as picker:
            click(action)
        picker.value.set_files(file)

    def paste(text):
        js("""s=>{
            const e=new ClipboardEvent('paste',{bubbles:true,clipboardData:new DataTransfer()});
            e.clipboardData.setData('text/plain',s);
            document.activeElement.dispatchEvent(e)
        }""", text)

    assert js('P.demo && P.students.length>0')
    click('new')
    app.fill('#newName', '2 ТЕСТ')
    click('accept')
    click('nav:students')
    click('pasteNames')
    app.fill('#bulk', 'ФИО\tПлан\nА А А\tОбщий\nБ Б Б\tОбщий\nВ В В\tИУП')
    click('accept')
    assert js('counted().length') == 2
    click('nav:subjects')
    click('pasteSubjects')
    app.fill('#bulk', 'Предмет\tВид\tПлан\nА\tСеместр\tВсе\nБ\tСеместр\tВсе\nВ\tЭкзамен\tВсе\nГ\tКурсовая работа\tИУП')
    click('accept')
    assert js('courseList().map(c=>c.type)') == ['sem', 'sem', 'exam', 'course']
    plan = download('subExport')
    assert load_workbook(io.BytesIO(plan)).active['B5'].value == 'Курсовые работы'
    click('nav:grades')
    app.click('[data-pos="0,0"] input')
    paste('5\t4\n5\t5\n2\tн/а')
    assert js('stats("sem").pu') == '100%'
    before = js('JSON.stringify(P)')
    paste('3\t8')
    assert js('JSON.stringify(P)') == before, 'Ошибочный блок нельзя применять частично'
    click('undo')
    assert js('score(P.students[0]).missing') == 3
    click('redo')
    click('view:att')
    app.click('[data-pos="0,0"] input')
    paste('5\n4\nнезачет')
    assert js('stats().pu') == '100%'
    app.locator('[data-meta=include]').check()
    assert js('stats().pu') == '—'
    app.locator('[data-meta=include]').uncheck()
    # Даже вне расчёта ИУП требует всех своих оценок.
    click('nav:docs')
    assert app.locator('[data-act=export]').is_disabled()
    click('review')
    assert js('document.activeElement.closest("td").dataset.pos') == '2,1'
    paste('4')
    assert js('gaps().length') == 0
    app.locator('[data-meta=include]').check()
    assert js('stats().pu') == '67%'
    app.locator('[data-meta=include]').uncheck()
    click('nav:attendance')
    app.click('[data-pos="0,0"] input')
    paste('1\t2\t3\t4\t\tприм.\t5')
    assert js('sum(hours(P.students[0]))') == 10
    click('nav:money')
    click('suggest')
    click('accept')
    assert js('P.students[1].money[0]') == '600'
    click('nav:docs')
    for count in [1, 2]:
        app.select_option('[data-meta=pages]', str(count))
        pages = PdfReader(io.BytesIO(app.pdf(prefer_css_page_size=True))).pages
        assert len(pages) == count
        for p in pages:
            width, height = float(p.mediabox.width), float(p.mediabox.height)
            assert abs(min(width, height)-595) < 2 and abs(max(width, height)-842) < 2
            assert (width > height) == (count == 1)
        if count == 2:
            assert 'А А А' not in pages[1].extract_text()
        blob = download('export')
        xls = load_workbook(io.BytesIO(blob), data_only=True)
        assert len(xls.worksheets) == count
        assert xls.worksheets[0]['B8'].value == 'А А А'
        assert all(w.print_area and str(w.page_setup.paperSize) == '9' for w in xls)
    raw = download('bundle')
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        assert len(z.namelist()) == 7
        for path in z.namelist():
            file = io.BytesIO(z.read(path))
            with zipfile.ZipFile(file) as office:
                for part in office.namelist():
                    if part.endswith('.xml'):
                        XML.fromstring(office.read(part))
            if path.endswith('.xlsx'):
                load_workbook(file)
            else:
                d = Document(file)
                assert abs(min(d.sections[0].page_width.mm, d.sections[0].page_height.mm)-210) < 1
                assert d.paragraphs
    saved = download('save')
    project = work/'project.json'
    project.write_bytes(saved)
    app.reload()
    assert js('P') == json.loads(saved)
    click('new')
    click('accept')
    upload('open', project)
    click('accept')
    assert js('P') == json.loads(saved)

    # В книге два плана, граница — повторная нумерация после разрыва.
    wb = Workbook()
    w = wb.active
    w.title = 'Сводная'
    w['D3'] = 'учащихся 2 курса специальности Тест за I семестр 2026-2027 учебного года'
    w['C5'], w['D5'], w['E5'] = 'семестровые оценки', 'промежуточная аттестация', 'поведение'
    w['D6'] = 'зачеты'
    w['C7'], w['D7'] = 'А', 'Б'
    for i, row in enumerate([[1, 'Тест А', 5, 'зач.', 'прим.', 5, 1, 2, 3, 4], [], [1, 'Тест Б', 'н/а', 'незачет']]):
        for j, v in enumerate(row):
            w.cell(i+8, j+1, v)
    w.column_dimensions['C'].hidden = True  # заполненный столбец должен сохраниться
    wb.save(work/'synthetic.xlsx')
    click('nav:grades')
    click('import')
    upload('load:summary', work/'synthetic.xlsx')
    click('accept')
    assert js('P.students.length===2 && counted().length===1 && stats().pu==="100%"')
    assert js('sum(hours(P.students[0]))') == 10
    assert js('P.students[1].individual')
    # Целиком пустая дисциплина в видимом столбце не может исчезнуть из расчёта.
    w['C8'] = None
    w.column_dimensions['C'].hidden = False
    wb.save(work/'empty.xlsx')
    click('import')
    upload('load:summary', work/'empty.xlsx')
    click('accept')
    assert js('stats().pu') == '—' and js('gaps().length') == 1
    click('nav:docs')
    assert app.locator('[data-act=bundle]').is_disabled()
    click('nav:grades')
    w.column_dimensions['C'].hidden = True
    wb.save(work/'hidden.xlsx')
    click('import')
    upload('load:summary', work/'hidden.xlsx')
    app.wait_for_selector('#hiddenSubjects')
    assert not app.is_checked('#hiddenSubjects')
    assert 'пустых оценок — 0' in app.inner_text('dialog')
    app.check('#hiddenSubjects')
    assert 'пустых оценок — 1' in app.inner_text('dialog')
    app.uncheck('#hiddenSubjects')
    click('accept')
    assert js('P.subjects.length') == 1 and js('gaps().length') == 0
    assert not errors, errors
    assert not network, network


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--disable-gpu'])
        try:
            test(browser.new_page(), Path(tmp))
        finally:
            browser.close()
    print('OK · локальная работа, ввод, ИУП, Excel, Word, А4, ZIP и восстановление проекта')
