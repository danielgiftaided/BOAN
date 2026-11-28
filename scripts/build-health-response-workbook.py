"""Build the blank Microsoft Excel table used by the reporting flow.

Run through build-health-reporting-assets.mjs. Requires openpyxl for rebuilding
this checked-in blank asset; Netlify's normal build does not run Python.
"""
import json
import sys
from pathlib import Path
from openpyxl import Workbook, load_workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.utils import get_column_letter

columns = json.load(sys.stdin)
output = Path(sys.argv[1])
workbook = Workbook()
sheet = workbook.active
sheet.title = "Responses"
sheet.sheet_properties.tabColor = "FF66C4"
sheet.freeze_panes = "G2"
sheet.append([column["key"] for column in columns])
# Excel tables reserve an empty insertion row before the first response.
sheet.append([None] * len(columns))
for index, column in enumerate(columns, start=1):
    cell = sheet.cell(1, index)
    cell.comment = Comment(column["label"], "BOAN")
    cell.font = Font(name="Arial", bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor="010A4F")
    cell.alignment = Alignment(wrap_text=True, vertical="center")
    width = 18
    if column["key"] in ["Name", "Email", "ProgrammeInterests", "SubmissionID", "SubmittedAtUTC"]:
        width = 32
    if column["key"].endswith("Details") or column["key"] in ["ParticipationSupport", "Guidance", "ConsentWording"]:
        width = 55
    sheet.column_dimensions[get_column_letter(index)].width = width
    sheet.cell(2, index).number_format = "@"
    sheet.cell(2, index).alignment = Alignment(wrap_text=True, vertical="top")
sheet.row_dimensions[1].height = 42
table = Table(displayName="BOANResponses", ref=f"A1:{get_column_letter(len(columns))}2")
table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium4", showRowStripes=True, showColumnStripes=False)
sheet.add_table(table)
workbook.properties.title = "BOAN health questionnaire responses"
workbook.properties.subject = "Blank table — one row per completed questionnaire"
workbook.properties.creator = "Builders Of A Nation CIC"
workbook.save(output)
# Read back the actual XLSX, including its table and single worksheet.
check = load_workbook(output)
assert check.sheetnames == ["Responses"]
assert "BOANResponses" in check["Responses"].tables
assert [cell.value for cell in check["Responses"][1]] == [column["key"] for column in columns]
assert all(cell.value is None for cell in check["Responses"][2])
print(f"Wrote blank Excel table with {len(columns)} answer/administration columns.")
