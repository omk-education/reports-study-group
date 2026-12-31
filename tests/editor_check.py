"""Сценарии редактирования на встроенной учебной группе."""
import io
from docx import Document


def check_editors(app, click, paste, download):
    js = app.evaluate
    original = js('P')
    cell = lambda r, c=0: app.locator(f'[data-pos="{r},{c}"] input')
    cell(0).click()
    cell(2).click(modifiers=['Control'])
    cell(4).click(modifiers=['Control'])
    assert js('selectedRows()') == [0, 2, 4]
    assert len(js('clipText()').splitlines()) == 3
    app.keyboard.press('2')
    edited = js('P')
    column = original['subjects'][0]['id']
    for i, student in enumerate(edited['students']):
        expected = original['students'][i]['grades'].copy()
        if i in (0, 2, 4):
            expected[column] = '2'
        assert student['grades'] == expected
    paste('3\n4')
    assert js('P') == edited
    paste('5\n4\n3')
    assert js('clipText()') == '5\n4\n3'
    click('undo')
    click('undo')
    assert js('P') == original
    click('pickMode')
    for i in [3, 5, 1, 3]:
        cell(i).click()
    assert js('selectedRows()') == [1, 5]
    click('stamp:4')
    assert js('clipText()') == 'зач.\nзач.'
    click('undo')
    cell(0).click()
    cell(4).click(modifiers=['Shift'])
    assert app.locator('td.chosen').count() == 5
    app.keyboard.press('3')
    assert js('clipText()') == '3\n3\n3\n3\n3'
    click('undo')
    click('nav:students')
    cell(0).fill('Изменённый Студент')
    cell(0).press('Enter')
    assert js('P.students[0].name') == 'Изменённый Студент'
    assert js('P.students[0].grades') == original['students'][0]['grades']
    cell(1).fill('Изменённый Студент')
    cell(1).press('Enter')
    assert js('P.students[1].name') == original['students'][1]['name']
    cell(1).fill('Не сохранять')
    cell(1).press('Escape')
    assert cell(1).input_value() == original['students'][1]['name']
    app.select_option('[data-pos="0,1"] select', 'ИУП')
    assert js('P.students[0].individual') and not js("el('modal').open")
    click('addPerson')
    app.fill('#newStudent', 'Новый Студент')
    app.select_option('#newPlan', 'individual')
    app.press('#newStudent', 'Enter')
    assert js('P.students.at(-1).individual') and not js("el('modal').open")
    click('hideRoster')
    click('undo')
    click('undo')
    click('undo')
    assert js('P') == original
    click('nav:subjects')
    click('planScope:individual')
    app.locator('.planRoster summary').click()
    app.locator('.members input').first.check()
    assert js('P.students[0].individual')
    click('undo')
    app.locator('select[data-prop=plan]').first.select_option('main')
    assert js('planScope') == 'individual' and app.locator('.subject').count() == 13
    click('nav:grades')
    click('column:0')
    assert js('selectedRows().length') == 10
    click('stamp:2')
    assert js("gridRows.slice(0,10).every(s=>grade(s,gridCols[0].c)==='3')")
    assert js("P.students.slice(10)") == original['students'][10:]
    click('undo')
    click('undo')
    assert js('P') == original
    click('nav:subjects')
    click('planScope:all')
    click('nav:report')
    click('reportStep:study')
    app.locator('.studyLists summary').click()
    assert 'ПУ' in app.inner_text('.studyLists')
    click('reportStep:clubs')
    app.fill('[data-meta=clubs]', 'Тестовый кружок, 12 участников')
    click('reportStep:order')
    assert js('P.meta.clubs').startswith('Тестовый')
    click('reportStep:ideas')
    app.fill('[data-meta=ideas]', 'Тестовое предложение')
    click('reportDoc')
    assert js("page==='docs' && doc==='report'")
    app.locator('#content [data-act="nav:report"]').click()
    assert js("reportSection==='ideas'")
    doc = Document(io.BytesIO(download('reportWord')))
    text = '\n'.join(p.text for p in doc.paragraphs)
    assert 'Тестовый кружок' in text and 'Тестовое предложение' in text
    click('undo')
    click('undo')
    assert js('P') == original
    for width in [390, 768, 1280]:
        app.set_viewport_size(dict(width=width, height=800))
        for tab in js('Object.keys(reportSteps)'):
            click('reportStep:' + tab)
            assert js('document.body.scrollWidth <= innerWidth'), (width, tab)
    click('nav:grades')
