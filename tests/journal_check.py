"""Импорт из электронной системы. Исходные данные создаются на время проверки."""
import io
import json
import zipfile

from openpyxl import Workbook, load_workbook


def table(rows):
    return '<table>' + ''.join(
        '<tr>' + ''.join(f'<td>{x}</td>' for x in row) + '</tr>' for row in rows
    ) + '</table>'


def check_journals(app, work, click, upload, download):
    js = app.evaluate
    names = ['Тестов Один Первый', 'Примеров Два Второй']
    head = ['№', 'Фамилия, Имя', 'Предмет А', 'Предмет Б', 'Ср. балл', 'Рейтинг']

    def progress(path, term, grade):
        path.write_text(
            '<link rel="stylesheet" href="https://invalid.example/style.css">'
            '<h5>3т, 2026/2027 учебный год ' + term + '</h5>'
            + table([head, [1, names[0], grade, 'ЗЧ', 4, 1], [2, names[1], 3, 'ЗЧ', 3, 2]])
            + '<img src="https://invalid.example/pic.png"><script>window.injected=true</script>',
            encoding='utf-8')
        return path

    semester = progress(work/'semester.xls', '1 семестр', 4)
    annual = progress(work/'annual.xls', '', 5)
    exam = work/'exam.xls'
    exam.write_text(table([['Тип', 'Экзамен'], ['Занятие', '4 декабря 2026, Предмет А']])
                    + table([['Группа 3т'], [1, names[0], 5], [2, names[1], 4]]), encoding='utf-8')
    wb = Workbook()
    for i, (name, mark) in enumerate([('Тестов О.П.', 4), ('Примеров Д.В.', 3)]):
        w = wb.active if not i else wb.create_sheet()
        w.title = f'Подгруппа {i + 1}'
        w['A1'] = f'Группа: 3т (подгруппа {i + 1})'
        w['A2'], w['A3'] = 'Год: 2026/2027', 'Дисциплина: Предмет А'
        w['C7'], w['D7'], w['E7'] = '1 сем', 'Экзамен', 'Итог'
        w['A10'], w['B10'], w['C10'], w['E10'] = 1, name, mark, 2
        w['A11'], w['B11'] = 2, 'Выбылов Х.Х.'
    stream = io.BytesIO()
    wb.save(stream)
    archive = work/'journals.zip'
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr('group.xlsx', stream.getvalue())
    # Формат малых файлов ZIP64, который использует выгрузка журнала.
    import struct
    buf = bytearray(archive.read_bytes())
    central = buf.rindex(b'PK\x01\x02')
    compressed, size = struct.unpack_from('<II', buf, central + 20)
    extra = struct.pack('<HHQQ', 1, 16, size, compressed)
    struct.pack_into('<II', buf, central + 20, 0xffffffff, 0xffffffff)
    struct.pack_into('<H', buf, central + 30, len(extra))
    end = buf.rindex(b'PK\x05\x06')
    struct.pack_into('<I', buf, end + 12, end - central + len(extra))
    buf[end:end] = extra
    archive.write_bytes(buf)

    click('nav:grades')
    click('import')
    copy = work/'copy.xls'
    copy.write_bytes(semester.read_bytes())
    upload('journal', [semester, annual, copy, exam, archive])
    app.wait_for_selector('#journalStats')
    assert 'выбран явный результат' in app.inner_text('#journalWarnings')
    assert 'Пропущен повтор' in app.inner_text('dialog')
    assert 'вне списка 1' in app.inner_text('dialog')
    assert js('typeof window.injected') == 'undefined'
    click('accept')
    assert js('P.students.length === 2 && P.subjects.length === 3')
    assert js("score(P.students[0],'sem').g") == ['4', 'зач.']
    assert js("score(P.students[0],'annual').g") == ['5', 'зач.']
    assert js("score(P.students[1],'att').g") == ['4']
    assert js('gaps().length') == 0
    before = js('P')
    click('import')
    upload('journal', progress(work/'change.xls', '1 семестр', 2))
    app.wait_for_selector('#journalStats')
    assert 'оставить прежнюю' in app.inner_text('#journalWarnings')
    click('accept')
    assert js('P') == before
    click('import')
    upload('journal', work/'change.xls')
    app.check('#replaceMarks')
    click('accept')
    assert js("score(P.students[0],'sem').g[0]") == '2'
    click('undo')
    assert js('P') == before

    # Название из журнала и сокращение в плане дают один и тот же модуль.
    assert js("""sameDiscipline('УП ПМ.09 Учебная практика', 'Учебная практик а по ПМ 9')
       && sameDiscipline('ПП ПМ 02','Производственная практика по ПМ.02')
       && !sameDiscipline('ПП ПМ 02','Учебная практика по ПМ 02')
       && !sameDiscipline('УП ПМ 02','Учебная практика по ПМ 03')""")
    # Неоднозначный итог нельзя автоматически размножить по двум аттестациям.
    assert js("""()=>{
        const d=blank();
        d.subjects=[subject('А','credit'),subject('А','exam')];
        const part={kind:'book',columns:[{name:'А',type:'final',entries:[['Тестов','5']]}]};
        const [c]=prepareJournal(d,[part]).columns;
        return c.ambiguous && !c.selected;
    }""")
    # Общий итог не повторяется в обоих семестрах книги.
    assert js("""()=>{
        const sheets=[{rows:[['Группа: 3т'],['Год: 2026/2027'],['Дисциплина: А'],
            ['','','1 сем','2 сем','Итог'],['1','Тестов','3','4','5']]}];
        return parseJournalBook(sheets,'both.xlsx').map(p=>p.columns.map(c=>c.type));
    }""") == [['sem'], ['sem', 'final']]
    click('nav:subjects')
    click('pasteSubjects')
    app.fill('#bulk', 'Предмет Б\tЗачёт\nУП ПМ.09\tПрактика\nПП ПМ.02\tПрактика')
    click('accept')
    click('nav:grades')
    click('view:att')
    book = Workbook()
    for i, (name, mark) in enumerate([('Предмет Б', 'ЗЧ'), ('Учебная практика по ПМ 9', 5),
                                       ('Производственная практика по ПМ.02', 3),
                                       ('Предмет А', 2)]):
        sheet = book.active if not i else book.create_sheet()
        sheet['A1'], sheet['A2'], sheet['A3'] = 'Группа: 3т', 'Год: 2026/2027', 'Дисциплина: '+name
        sheet['C7'], sheet['D7'] = '1 сем', 'Итог'
        sheet['A10'], sheet['B10'], sheet['D10'] = 1, names[0], mark
        sheet['A11'], sheet['B11'], sheet['D11'] = 2, names[1], mark
    finals = work/'finals.xlsx'
    book.save(finals)
    click('import')
    upload('journal', finals)
    app.wait_for_selector('#journalStats')
    assert 'оставить прежнюю' in app.inner_text('#journalWarnings')
    click('accept')
    assert js('[page,view]') == ['grades', 'att']
    assert js("score(P.students[0],'att').g") == ['5', '3', 'зач.', '5']
    assert js('P.subjects.length') == 6
    click('undo')
    click('undo')
    assert js('P') == before
    for tab in ['all', 'annual']:
        click('view:' + tab)
        click('import')
        upload('journal', semester)
        click('accept')
        assert js('[page,view]') == ['grades', tab]
    for screen in ['attendance', 'money', 'activity']:
        click('nav:' + screen)
        if screen == 'attendance':
            app.select_option('#period', '10')
        click('import')
        upload('journal', archive)
        click('accept')
        assert js('[page,period,view]') == [screen, '10', 'annual']
    click('nav:grades')
    assert js('P') == before


    # Показатели отдельного преподавателя сохраняются независимо от данных группы.
    subject = work/'subject.xls'
    subject.write_text(
        '<h5>Тестов Тест Тестович, 2026/2027 учебный год, Предмет А, 1 семестр</h5>'
        + table([['Группа'], ['Отл', 'Хор', 'Уд', 'Неуд', 'Н/А', 'ОСВ', 'ЗЧ', 'НЗ', 'Нет оценки'],
                 ['3т', '1-й семестр', 3, 1, 1, 0, 0, 1, 0, 0, 0, 0, '', '', '', '']]), encoding='utf-8')
    click('import')
    upload('teacherSubjects', subject)
    app.wait_for_selector('#omit-0')
    click('accept')
    assert js('[page,view]') == ['grades', 'annual']
    click('undo')
    click('nav:teacher')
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
    click('nav:teacher')
    upload('loadTeacher', file)
    click('accept')
    assert js('P') == saved
