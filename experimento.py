"""Rebuild the public, synthetic A/B dataset. Python 3.10+ and openpyxl."""
import csv
import random
import sqlite3
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.chart import BarChart, Reference

ROOT = Path(__file__).resolve().parent


def summarize():
    db = sqlite3.connect(':memory:')
    db.execute("""CREATE TABLE visits (
        visitor INTEGER PRIMARY KEY,
        arm TEXT CHECK (arm IN ('A','B')),
        purchase INTEGER CHECK (purchase IN (0,1))
    )""")
    # Construct a fixture with fixed totals, not observed customer records.
    rng = random.Random(2026)
    for group, size, sales in [('A', 6400, 448), ('B', 6300, 535)]:
        flags = [1] * sales + [0] * (size - sales)
        rng.shuffle(flags)
        db.executemany("INSERT INTO visits(arm,purchase) VALUES(?,?)",
                       [(group, x) for x in flags])
    rows = db.execute("""SELECT arm, COUNT(*), SUM(purchase) FROM visits
                         GROUP BY arm ORDER BY arm""").fetchall()
    db.close()
    return rows


def write_workbook(rows):
    wb = Workbook()
    ws = wb.active
    ws.title = 'Conversión'
    ws.sheet_view.showGridLines = False
    ws.merge_cells('A1:D1')
    ws['A1'] = 'RK   /   Experimento de conversión'
    ws.merge_cells('A2:D2')
    ws['A2'] = 'Datos simulados. Editá las celdas azules. Una compra como máximo por usuario.'
    ws.append(['Grupo', 'Usuarios', 'Compras', 'Conversión'])
    for i, (arm, users, sales) in enumerate(rows, 4):
        ws.append([arm, users, sales, f'=IF(AND(B{i}>0,C{i}>=0,C{i}<=B{i}),C{i}/B{i},NA())'])
        ws[f'D{i}'].number_format = '0.000%'
    ws.append(['B menos A', None, None, '=D5-D4'])
    ws['D6'].number_format = '0.000%'
    ws.append(['Tasa agrupada', None, None, '=SUM(C4:C5)/SUM(B4:B5)'])
    ws['D7'].number_format = '0.000%'
    ws.append(['Z bilateral', None, None, '=IF(MIN(C4,C5,B4-C4,B5-C5)<10,NA(),D6/SQRT(D7*(1-D7)*(1/B4+1/B5)))'])
    ws.append(['Valor p', None, None, '=2*NORMSDIST(-ABS(D8))'])
    for i in [8, 9]:
        ws[f'D{i}'].number_format = '0.0000'
    for col in 'ABCD':
        ws.column_dimensions[col].width = 24
    for row in ws:
        ws.row_dimensions[row[0].row].height = 29
        for c in row:
            dark = c.row in [1, 3]
            editable = c.row in [4,5] and c.column in [2,3]
            background = '16334A' if dark else 'DBEBFF' if editable else 'EDF6F2'
            c.fill = PatternFill('solid', fgColor=background)
            c.font = Font(name='Calibri', size=15 if c.row==1 else 11, bold=dark,
                          color='FFFFFF' if dark else '1454B3' if editable else '16334A')
            c.alignment = Alignment(vertical='center', indent=1)
    chart = BarChart()
    chart.title = 'Conversión por grupo'
    chart.add_data(Reference(ws,min_col=4,min_row=4,max_row=5))
    chart.set_categories(Reference(ws,min_col=1,min_row=4,max_row=5))
    chart.legend = None
    chart.y_axis.numFmt = '0.0%'
    chart.series[0].graphicalProperties.solidFill='128372'
    ws.add_chart(chart, 'A11')
    wb.save(ROOT / 'experimento.xlsx')


if __name__ == '__main__':
    example = summarize()
    with (ROOT / 'experimento.csv').open('w', newline='', encoding='utf8') as out:
        csv.writer(out, lineterminator='\n').writerows([['grupo','usuarios','compras'], *example])
    write_workbook(example)
