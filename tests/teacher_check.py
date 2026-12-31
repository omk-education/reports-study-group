"""Независимые файлы группы и преподавателя, переход с прежнего JSON."""
import io
import json
from pathlib import Path
from openpyxl import load_workbook
from journal_check import table


def check_teacher(app, work, click, upload, download, drag):
    js = app.evaluate
    group_url = app.url
    teacher_url = Path('dist/reports-study-teacher.html').resolve().as_uri()
    group_key = js('storageKey')
    assert not app.locator('[data-act="nav:teacher"]').count()
    assert js('typeof showTeacher') == 'undefined'
    group = json.loads(download('save'))
    assert 'digital' not in group
    group_file = work/'group.json'
    group_file.write_text(json.dumps(group))
    app.goto(teacher_url)
    assert js('typeof showGrid') == 'undefined'
    assert js('storageKey') != group_key
    assert js('P.digital.rows.length') == 0
    assert js('Object.keys(P).sort()') == ['digital', 'format', 'version']
    for width in [390, 768, 1280]:
        app.set_viewport_size(dict(width=width, height=800))
        assert js('document.body.scrollWidth <= innerWidth')
    subject = work/'subject.xls'
    subject.write_text(
        '<h5>Тестов Тест Тестович, 2026/2027 учебный год, Предмет А, 1 семестр</h5>'
        + table([['Группа'], ['Отл', 'Хор', 'Уд', 'Неуд', 'Н/А', 'ОСВ', 'ЗЧ', 'НЗ', 'Нет оценки'],
                 ['3т', '1-й семестр', 3, 1, 1, 0, 0, 1, 0, 0, 0, 0, '', '', '', '']]), encoding='utf-8')
    upload('teacherSubjects', subject)
    app.wait_for_selector('#omit-0')
    assert app.input_value('#omit-0') == '0'
    click('accept')
    assert js('P.digital.rows[0].marks') == [1, 1, 0, 1]
    upload('teacherSubjects', subject)
    app.fill('#omit-0', '1')
    click('accept')
    assert js('P.digital.rows[0].size') == 2
    assert js('P.digital.rows.length') == 1
    app.fill('[data-digital=caption]', 'Тестовая комиссия')
    click('teacherRow:0')
    app.fill('#tr-plan', '18')
    app.fill('#tr-done', '16')
    app.fill('#tr-kind', 'Э')
    app.fill('#tr-att0', '1')
    app.fill('#tr-att1', '1')
    click('accept')
    raw = download('teacherExcel')
    book = load_workbook(io.BytesIO(raw))
    assert len(book.worksheets) == 2
    print_ws, calc = book.worksheets
    assert print_ws.max_column == calc.max_column == 28
    assert print_ws['P9'].value == 4.5 and print_ws['D9'].value == 2
    assert calc['N11'].value == '=AVERAGE(N9:N9)'
    assert calc['R9'].value == 1
    assert all(w.page_setup.orientation == 'landscape' and str(w.page_setup.paperSize) == '9'
               for w in book.worksheets)
    file = work/'teacher.xlsx'
    file.write_bytes(raw)
    saved = json.loads(download('save'))
    app.reload()
    assert js('P') == saved
    upload('loadTeacher', file)
    click('accept')
    assert js('P') == saved
    assert saved['format'] == 'reports-study-teacher'
    teacher_file = work/'teacher.json'
    teacher_file.write_text(json.dumps(saved))
    click('new')
    click('accept')
    assert js('P.digital.rows.length') == 0
    upload('open', teacher_file)
    click('accept')
    assert js('P') == saved
    # Ввод без диалога, проверка и атомарная вставка из Excel.
    for width in [390, 768, 1280]:
        app.set_viewport_size(dict(width=width, height=800))
        assert js('document.body.scrollWidth <= innerWidth')
    cell = '[data-entry-col="2"]'
    app.fill(cell, '8')
    app.press(cell, 'Enter')
    assert js('P.digital.rows[0].size') == 8
    assert app.is_disabled('[data-act=teacherExcel]')
    click('issues')
    assert app.input_value('#lessonFilter') == 'issues'
    click('undo')
    assert js('P') == saved
    click('clearSearch')
    app.fill('#lessonSearch', 'нет совпадений')
    assert app.is_visible('#noLessons')
    click('clearSearch')
    paste = """v=>{
        const target=document.querySelector('[data-entry-col="0"]');
        const data=new DataTransfer();
        data.setData('text/plain',v);
        target.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true}));
    }"""
    js(paste, '27\t-5')
    assert js('P') == saved
    js(paste, '27\t26\r\n')
    assert js('P.digital.rows.map(r=>[r.plan,r.done])') == [[27, 26]]
    app.press(cell, 'Control+z')
    assert js('P') == saved
    # Несоответствующий формат нельзя открыть поверх текущей работы.
    upload('open', group_file)
    app.locator('#toast').filter(has_text='только группа').wait_for()
    assert js('P') == saved
    upload('teacherGroup', group_file)
    app.wait_for_selector('#action-0')
    assert app.input_value('#action-0') == 'skip'
    app.select_option('#action-0', '0')
    app.select_option('#action-1', 'add')
    click('accept')
    assert js('P.digital.rows[0].plan') == 18
    assert js('P.digital.rows[0].marks') == [0, 1, 1, 0]
    assert js('P.digital.rows[0].att') == [1, 1, 0, 0]
    assert js('P.digital.rows[1].size') == 2
    for student in group['students']:
        assert student['name'] not in js('localStorage.getItem(storageKey)')
    drag('.lessonTable tr .grip', '.lessonTable tbody tr:nth-child(2)')
    assert js('P.digital.rows[1].plan') == 18
    click('undo')
    click('undo')
    assert js('P') == saved
    # Миграция из старого общего файла, включая незавершённые строки.
    combined = dict(group, digital=saved['digital'])
    legacy_file = work/'combined.json'
    legacy_file.write_text(json.dumps(combined))
    click('new')
    click('accept')
    upload('open', legacy_file)
    click('accept')
    assert json.loads(download('save')) == saved
    app.goto(group_url)
    assert js('P') == group
    upload('open', teacher_file)
    app.locator('#toast').filter(has_text='Это цифровой отчёт').wait_for()
    assert js('P') == group
    upload('open', legacy_file)
    click('accept')
    assert json.loads(download('save')) == group
    assert 'digital' not in js('JSON.parse(localStorage.getItem(storageKey))')
    js("""old=>{
        localStorage.removeItem(storageKey);
        localStorage.setItem(legacyKey,JSON.stringify(old));
    }""", combined)
    app.reload()
    assert js('P') == group
    click('nav:settings')
    assert json.loads(download('legacy')) == combined
    app.fill('[data-meta=group]', '4 ТЕСТ')
    click('nav:grades')
    assert js('JSON.parse(localStorage.getItem(legacyKey))') == combined
    app.goto(teacher_url)
    assert js('P') == saved
    # Состав группы отбирается по настройке ИУП и применимости предметов.
    extra = dict(group['students'][0], individual=True, id='extra-0001')
    sample = dict(group, students=group['students']+[extra])
    assert js('d=>summarizeGroup(d).choices[0].size', sample) == 2
    sample['meta']['include'] = True
    assert js('d=>summarizeGroup(d).choices[0].size', sample) == 3
    sample['subjects'][0]['plan'] = 'main'
    assert js('d=>summarizeGroup(d).choices[0].size', sample) == 2
    from assessment_check import check_assessments
    check_assessments(app, work, click, upload, download)
