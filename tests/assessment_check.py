"""Ведомости Дневник.ру, сверка и экспорт ПА в оба листа формы ЦМК."""
import io
import json

from openpyxl import load_workbook
from journal_check import table


def check_assessments(app, work, click, upload, download):
    js = app.evaluate

    def make(filename, kind, title, values, group='3т', year='2026'):
        path = work / filename
        source = table([['Тип', kind], ['Оценка', '5-балльная'],
                        ['Занятие', '8&nbsp;декабря&nbsp;' + year + ', ' + title]])
        source += table([['№', 'Список учащихся', 'Оценка'], ['Группа ' + group]]
                        + [[i, 'Вымышленный ' + str(i), v] for i, v in enumerate(values, 1)])
        path.write_text('<link href="https://invalid.example/style.css">' + source
                        + '<script>window.injected=true</script>', encoding='utf-8')
        return path

    def review(files):
        upload('assessments', files)
        app.wait_for_selector('dialog[open] .assessmentReview')

    original = js('P')
    theory = make('one.xls', 'Экзамен', 'ОПБД', ['5', '4', 'Н/А', '3', ''])
    practice = make('two.xls', 'Диф. зачет', 'Предмет Б', ['4', '5'], '4т')
    passed = make('pass.xls', 'Зачет', 'УП ПМ 09', ['ЗЧ', 'ЗЧ'])
    other = make('other.xls', 'Экзамен', 'ОПБД', ['5'], year='2023')
    duplicate = make('copy.xls', 'Экзамен', 'ОПБД', ['5', '4', 'Н/А', '3', ''])
    click('new')
    click('accept')
    app.fill('[data-digital=year]', '2026-2027')
    app.select_option('[data-digital=term]', '1')
    review([theory, practice, passed, other, duplicate])
    assert app.locator('.assessment').count() == 2
    hint = app.inner_text('.examSkipped')
    assert 'Обычный зачёт' in hint and 'другой учебный год' in hint and 'повтор ведомости' in hint
    assert js('typeof window.injected') == 'undefined'
    assert app.locator('#exam-0 [data-entry="4"]').is_disabled()
    for width in [390, 768, 1280]:
        app.set_viewport_size(dict(width=width, height=800))
        assert js("el('modal').scrollWidth <= el('modal').clientWidth")
    click('accept')
    rows = js('P.digital.rows')
    assert [r['kind'] for r in rows] == ['Э', 'ДЗ']
    assert [r['att'] for r in rows] == [[1, 1, 1, 1], [1, 1, 0, 0]]
    assert all(r['marks'] == [0]*4 and r['size'] is None and r['plan'] is None for r in rows)
    assert 'Вымышленный' not in js('localStorage.getItem(storageKey)')
    assert app.is_disabled('[data-act=teacherExcel]')
    draft = download('teacherDraft')
    for ws in load_workbook(io.BytesIO(draft), data_only=True):
        assert 'ЧЕРНОВИК' in ws['A3'].value
        assert all(ws.cell(9, i).value in ('', None) for i in range(2, 17))
        assert ws['Q9'].value == 'Э' and ws['Q10'].value == 'ДЗ'
        assert [ws[k+'9'].value for k in 'RTVX'] == [1, 1, 1, 1]
        assert [ws[k+'12'].value for k in 'RTVX'] == [2, 2, 1, 1]
        assert ws['Z9'].value == 75 and ws['AA9'].value == 50 and ws['AB9'].value == 3.5
    draft_file = work/'draft.xlsx'
    draft_file.write_bytes(draft)
    upload('loadTeacher', draft_file)
    click('accept')
    assert js('P.digital.rows') == rows
    review([practice, theory])
    assert app.is_disabled('dialog [data-act="accept"]')
    click('close')

    row = dict(title='ОП.08 Основы проектирования баз данных, 3 Т', plan=52, done=50,
               size=3, marks=[2, 1, 0, 0], kind='Э', att=[2, 0, 1, 0])
    project = dict(original, digital=dict(original['digital'], rows=[row]))
    path = work/'subject-project.json'
    path.write_text(json.dumps(project))
    upload('open', path)
    click('accept')
    review([theory, practice])
    assert app.input_value('#examTarget-0') == '0'
    assert app.input_value('#examTarget-1') == 'skip'
    assert 'больше численности' in app.inner_text('#examInfo-0')
    app.click('#exam-0 summary')
    app.uncheck('#exam-0 [data-entry="2"]')
    assert app.is_disabled('dialog [data-act=accept]')
    app.check('#examReplace-0')
    click('accept')
    assert js('P.digital.rows') == [dict(row, att=[1, 1, 1, 0])]
    for ws in load_workbook(io.BytesIO(download('teacherExcel')), data_only=True):
        assert ws['B9'].value == 52 and ws['C9'].value == 50
        assert [ws[k+'9'].value for k in 'FHJL'] == row['marks']
        assert [ws[k+'9'].value for k in 'RTVX'] == [1, 1, 1, 0]
        assert ws['Q9'].value == 'Э'
    click('undo')
    assert js('P') == project
    # Две ведомости для одной строки нельзя применить одним действием.
    alt = make('alt.xls', 'Дифференцированный зачёт', 'ОПБД', ['5', '4', '4'])
    second = make('second.xls', 'Экзамен', 'ОПБД', ['4', '4', '3'])
    review([alt, second])
    assert 'две ведомости' in app.inner_text('#examInfo-1')
    assert app.is_disabled('dialog [data-act=accept]')
    click('close')
    review(passed)
    assert app.locator('dialog [data-act=accept]').count() == 0
    click('close')
    assert js('P') == project
