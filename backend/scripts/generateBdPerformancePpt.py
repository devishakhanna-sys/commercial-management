
import json
import sys
from copy import deepcopy
from datetime import datetime
from pathlib import Path

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor




BASE_DIR = Path(__file__).resolve().parent.parent

TEMPLATE_PATH = (
    BASE_DIR / "templates" / "APS_BD_Performance_Template.pptx"
)

OUTPUT_DIR = BASE_DIR / "generated-ppts"




def number(value):
    try:
        return float(value or 0)
    except (TypeError, ValueError):
        return 0.0


def format_lakhs(value):
    return f"₹{number(value) / 100000:.2f} Lakhs"


def format_lakhs_short(value):
    return f"₹{number(value) / 100000:.2f} L"


def format_percent(value):
    return f"{number(value):.2f}%"


def format_date(value):

    if not value:
        return ""

    if isinstance(value, datetime):
        return value.strftime("%d %b %Y")

    value = str(value).strip()

    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S"):
        try:
            return datetime.strptime(
                value[:19], fmt
            ).strftime("%d %b %Y")
        except ValueError:
            pass

    return value


def get_value(data, *keys, default=0):

    for key in keys:
        if key in data and data[key] is not None:
            return data[key]

    return default




def set_shape_text(slide, shape_id, new_text):

    for shape in slide.shapes:

        if shape.shape_id != shape_id:
            continue

        if not shape.has_text_frame:
            return

        text_frame = shape.text_frame
        paragraphs = text_frame.paragraphs

        if not paragraphs:
            return

        first_paragraph = paragraphs[0]

        if first_paragraph.runs:

            first_paragraph.runs[0].text = str(new_text)

            for run in first_paragraph.runs[1:]:
                run.text = ""

        else:
            first_paragraph.text = str(new_text)

        for paragraph in paragraphs[1:]:
            for run in paragraph.runs:
                run.text = ""

        return


def set_cell_text(cell, value):

    text_frame = cell.text_frame
    paragraphs = text_frame.paragraphs

    if not paragraphs:
        return

    first_paragraph = paragraphs[0]

    if first_paragraph.runs:

        first_paragraph.runs[0].text = str(value)

        for run in first_paragraph.runs[1:]:
            run.text = ""

    else:
        first_paragraph.text = str(value)

    for paragraph in paragraphs[1:]:
        for run in paragraph.runs:
            run.text = ""


def get_table(slide):

    for shape in slide.shapes:
        if shape.has_table:
            return shape.table

    return None


def add_data_row_before_total(table):

    rows = table._tbl.tr_lst

    if len(rows) < 2:
        return

    source_row = rows[1]
    new_row = deepcopy(source_row)

    table._tbl.insert(len(rows) - 1, new_row)




def pending_note(slide, presentation):

    slide_width = presentation.slide_width
    slide_height = presentation.slide_height

    left = Inches(0.45)
    top = slide_height - Inches(0.42)
    width = slide_width - Inches(0.9)
    height = Inches(0.25)

    textbox = slide.shapes.add_textbox(
        left,
        top,
        width,
        height
    )

    paragraph = textbox.text_frame.paragraphs[0]

    paragraph.text = "Data source pending confirmation"

    paragraph.font.size = Pt(9)
    paragraph.font.italic = True
    paragraph.font.color.rgb = RGBColor(120, 120, 120)




def fill_customer_table(
    slide,
    customers,
    grand_total,
    grand_total_label="Grand Total"
):

    table = get_table(slide)

    if table is None:
        return

    customers = customers or []

    set_cell_text(
        table.cell(0, 5),
        "Monthly Billing (₹ Lakhs)"
    )

    
    while len(customers) > len(table.rows) - 2:
        add_data_row_before_total(table)

    total_row_index = len(table.rows) - 1

    
    for row_index in range(1, total_row_index):

        row = table.rows[row_index]

        for column_index in range(8):
            set_cell_text(
                row.cells[column_index],
                ""
            )

    
    for index, customer in enumerate(customers, start=1):

        row = table.rows[index]

        set_cell_text(row.cells[0], index)

        set_cell_text(
            row.cells[1],
            format_date(customer.get("deploymentDate"))
        )

        set_cell_text(
            row.cells[2],
            customer.get("customer", "")
        )

        set_cell_text(
            row.cells[3],
            customer.get("location", "")
        )

        set_cell_text(
            row.cells[4],
            customer.get("vertical", "")
        )

        set_cell_text(
            row.cells[5],
            format_lakhs(customer.get("billing", 0))
        )

        set_cell_text(
            row.cells[6],
            customer.get("headcount", "")
        )

        set_cell_text(
            row.cells[7],
            customer.get("ulm", "")
        )

    
    total_row = table.rows[total_row_index]

    set_cell_text(
        total_row.cells[0],
        grand_total_label
    )

    for column_index in range(1, 8):
        set_cell_text(
            total_row.cells[column_index],
            ""
        )

    set_cell_text(
        total_row.cells[5],
        format_lakhs(grand_total)
    )




def metric_text(value, headcount=None):

    result = format_lakhs_short(value)

    if headcount is not None:
        result += f"\n{headcount} Nos"
    else:
        result += "\nHC: —"

    return result


def get_month_data(performance, month):

    return performance.get(
        "months", {}
    ).get(month, {})


def get_month_customers(data, month):

    return data.get(
        "monthlyCustomers", {}
    ).get(month, [])


def get_period_data(performance, period):

    return performance.get(period, {})




def populate_slide_1(presentation, data):

    slide = presentation.slides[0]
    employee = data["employee"]

    set_shape_text(
        slide, 7,
        employee.get("EmployeeName", "")
    )

    set_shape_text(
        slide, 10,
        format_date(employee.get("DOJ"))
    )

    set_shape_text(
        slide, 13,
        employee.get("Region", "")
    )

    set_shape_text(
        slide, 16,
        data.get("reviewPeriod", "Q1 – Q3")
    )




# def populate_slide_2(presentation, data):

#     slide = presentation.slides[1]

#     employee = data["employee"]
#     performance = data["performance"]

#     set_shape_text(
#         slide, 7,
#         employee.get("EmployeeName", "")
#     )

#     table = get_table(slide)

#     monthly_target = get_value(
#         performance, "monthlyTarget", "MonthlyTarget"
#     )

#     quarterly_target = get_value(
#         performance, "quarterlyTarget", "QuarterlyTarget"
#     )

#     annual_target = get_value(
#         performance, "annualTarget", "AnnualTarget"
#     )

#     if table:

#         quarter_targets = performance.get(
#             "quarterTargets",
#             [
#                 get_value(performance, "q1Target", "Q1Target"),
#                 get_value(performance, "q2Target", "Q2Target"),
#                 get_value(performance, "q3Target", "Q3Target"),
#                 get_value(performance, "q4Target", "Q4Target")
#             ]
#         )

#         set_cell_text(
#             table.cell(1, 0),
#             "Magic Number — Value (₹ Lakhs)"
#         )

#         for index in range(4):

#             target = (
#                 quarter_targets[index]
#                 if index < len(quarter_targets)
#                 else 0
#             )

#             set_cell_text(
#                 table.cell(1, index + 1),
#                 format_lakhs(target)
#             )

#         set_cell_text(
#             table.cell(1, 5),
#             format_lakhs(annual_target)
#         )

        
#         for column in range(1, 6):
#             set_cell_text(
#                 table.cell(2, column),
#                 ""
#             )

#     set_shape_text(
#         slide,
#         12,
#         (
#             f"Value Target:- Monthly - {format_lakhs(monthly_target)}, "
#             f"Quarterly - {format_lakhs(quarterly_target)}"
#         )
#     )

#     # set_shape_text(
#     #     slide,
#     #     17,
#     #     "Headcount Target:- Not available in verified source"
#     # )

#     # set_shape_text(
#     #     slide,
#     #     18,
#     #     "Headcount target breakdown pending confirmation."
#     # )
#     # Read HeadcountTarget directly from EmployeeMaster.
# headcount_target = employee.get("HeadcountTarget")

# if headcount_target is not None:
#     headcount_text = f"{number(headcount_target):.2f}"
# else:
#     headcount_text = "Not available in database"

# set_shape_text(
#     slide,
#     17,
#     f"Headcount Target:- {headcount_text}"
# )

# set_shape_text(
#     slide,
#     18,
#     "Headcount target breakdown pending confirmation."
# )


def populate_slide_2(presentation, data):

    slide = presentation.slides[1]

    employee = data["employee"]
    performance = data["performance"]

    set_shape_text(
        slide, 7,
        employee.get("EmployeeName", "")
    )

    table = get_table(slide)

    monthly_target = get_value(
        performance, "monthlyTarget", "MonthlyTarget"
    )

    quarterly_target = get_value(
        performance, "quarterlyTarget", "QuarterlyTarget"
    )

    annual_target = get_value(
        performance, "annualTarget", "AnnualTarget"
    )

    if table:

        quarter_targets = performance.get(
            "quarterTargets",
            [
                get_value(performance, "q1Target", "Q1Target"),
                get_value(performance, "q2Target", "Q2Target"),
                get_value(performance, "q3Target", "Q3Target"),
                get_value(performance, "q4Target", "Q4Target")
            ]
        )

        set_cell_text(
            table.cell(1, 0),
            "Magic Number — Value (₹ Lakhs)"
        )

        for index in range(4):

            target = (
                quarter_targets[index]
                if index < len(quarter_targets)
                else 0
            )

            set_cell_text(
                table.cell(1, index + 1),
                format_lakhs(target)
            )

        set_cell_text(
            table.cell(1, 5),
            format_lakhs(annual_target)
        )

        for column in range(1, 6):
            set_cell_text(
                table.cell(2, column),
                ""
            )

    set_shape_text(
        slide,
        12,
        (
            f"Value Target:- Monthly - {format_lakhs(monthly_target)}, "
            f"Quarterly - {format_lakhs(quarterly_target)}"
        )
    )

    # Read HeadcountTarget directly from EmployeeMaster.
    headcount_target = employee.get("HeadcountTarget")

    if headcount_target is not None:
        headcount_text = f"{number(headcount_target):.2f}"
    else:
        headcount_text = "Not available in database"

    set_shape_text(
        slide,
        17,
        f"Headcount Target:- {headcount_text}"
    )

    set_shape_text(
        slide,
        18,
        "Headcount target breakdown pending confirmation."
    )



def populate_slide_3(presentation, data):

    slide = presentation.slides[2]

    employee = data["employee"]
    performance = data["performance"]

    q1 = get_period_data(performance, "q1")

    set_shape_text(
        slide, 7,
        employee.get("EmployeeName", "")
    )

    target = number(q1.get("target"))
    achievement = number(q1.get("achievement"))

    shortfall = number(
        q1.get(
            "shortfall",
            max(target - achievement, 0)
        )
    )

    excess = number(
        q1.get(
            "excess",
            max(achievement - target, 0)
        )
    )

    set_shape_text(
        slide, 11,
        metric_text(target)
    )

    set_shape_text(
        slide, 12,
        metric_text(achievement)
    )

    set_shape_text(
        slide, 16,
        metric_text(
            shortfall if shortfall > 0 else excess
        )
    )

    fill_customer_table(
        slide,
        data.get("q1Customers", []),
        achievement,
        "Qtr-1 Grand Total"
    )




def populate_q1_month_slide(
    presentation,
    data,
    slide_index,
    month
):

    slide = presentation.slides[slide_index]

    performance = data["performance"]

    month_data = get_month_data(
        performance,
        month
    )

    target = number(month_data.get("target"))
    achievement = number(month_data.get("achievement"))

    shortfall = number(
        month_data.get(
            "shortfall",
            max(target - achievement, 0)
        )
    )

    excess = number(
        month_data.get(
            "excess",
            max(achievement - target, 0)
        )
    )

    gap = shortfall if shortfall > 0 else excess

    if month == "April":

        set_shape_text(slide, 16, metric_text(target))
        # set_shape_text(slide, 18, format_lakhs_short(achievement))

        set_shape_text(slide, 18, format_lakhs_short(achievement))
        set_shape_text(slide, 24, metric_text(gap))

    elif month == "May":

        set_shape_text(slide, 16, metric_text(target))
        set_shape_text(slide, 24, metric_text(achievement))
        set_shape_text(slide, 17, metric_text(gap))

    elif month == "June":

        set_shape_text(slide, 16, metric_text(target))
        set_shape_text(slide, 18, format_lakhs_short(achievement))
        set_shape_text(slide, 24, metric_text(gap))

    fill_customer_table(
        slide,
        get_month_customers(data, month),
        achievement,
        f"{month} Grand Total"
    )




def populate_slide_7(presentation, data):

    slide = presentation.slides[6]

    employee = data["employee"]
    performance = data["performance"]

    q1 = get_period_data(performance, "q1")

    set_shape_text(
        slide, 7,
        employee.get("EmployeeName", "")
    )

    table = get_table(slide)

    if table:

        target = number(q1.get("target"))
        achievement = number(q1.get("achievement"))

        shortfall = number(
            q1.get(
                "shortfall",
                max(target - achievement, 0)
            )
        )

        shortfall_percent = (
            (shortfall / target) * 100
            if target > 0 else 0
        )

        set_cell_text(
            table.cell(1, 0),
            "Billing Value (₹ Lakhs)"
        )

        set_cell_text(
            table.cell(1, 1),
            format_lakhs(target)
        )

        set_cell_text(
            table.cell(1, 2),
            format_lakhs(achievement)
        )

        set_cell_text(
            table.cell(1, 3),
            format_lakhs(shortfall)
        )

        set_cell_text(
            table.cell(1, 4),
            format_percent(shortfall_percent)
        )

        
        set_cell_text(
            table.cell(2, 0),
            "Headcount (HC) — Data pending"
        )

        for column in range(1, 5):
            set_cell_text(
                table.cell(2, column),
                ""
            )




def populate_q2_month_slide(
    presentation,
    data,
    slide_index,
    month
):

    slide = presentation.slides[slide_index]

    performance = data["performance"]

    month_data = get_month_data(
        performance,
        month
    )

    target = number(month_data.get("target"))
    achievement = number(month_data.get("achievement"))

    shortfall = number(
        month_data.get(
            "shortfall",
            max(target - achievement, 0)
        )
    )

    excess = number(
        month_data.get(
            "excess",
            max(achievement - target, 0)
        )
    )

    gap = shortfall if shortfall > 0 else excess

    # if month == "July":

    #     set_shape_text(slide, 24, metric_text(target))
    #     set_shape_text(slide, 18, format_lakhs_short(achievement))
    #     set_shape_text(slide, 16, metric_text(gap))

    # if month == "July":
    # set_shape_text(slide, 24, metric_text(target))
    # set_shape_text(slide, 18, format_lakhs_short(achievement))
    # set_shape_text(slide, 16, metric_text(gap))

    # for shape in slide.shapes:
    #     if shape.shape_id == 18 and shape.has_text_frame:
    #         for paragraph in shape.text_frame.paragraphs:
    #             for run in paragraph.runs:
    #                 run.font.size = Pt(42)

    # elif month == "August":
    if month == "July":
        set_shape_text(slide, 24, metric_text(target))
        set_shape_text(slide, 18, format_lakhs_short(achievement))
        set_shape_text(slide, 16, metric_text(gap))

        for shape in slide.shapes:
            if shape.shape_id == 18 and shape.has_text_frame:
                for paragraph in shape.text_frame.paragraphs:
                    for run in paragraph.runs:
                        run.font.size = Pt(42)

    elif month == "August":

        set_shape_text(slide, 24, metric_text(target))
        set_shape_text(slide, 16, metric_text(achievement))
        set_shape_text(slide, 28, metric_text(gap))

    elif month == "September":

        set_shape_text(slide, 24, metric_text(target))
        set_shape_text(slide, 16, metric_text(achievement))
        set_shape_text(slide, 17, metric_text(gap))

    fill_customer_table(
        slide,
        get_month_customers(data, month),
        achievement,
        f"{month} Grand Total"
    )




def populate_slide_11(presentation, data):

    slide = presentation.slides[10]

    employee = data["employee"]

    set_shape_text(
        slide, 7,
        employee.get("EmployeeName", "")
    )

    table = get_table(slide)

    if table:

        for row_index in range(1, len(table.rows)):

            for column_index in range(1, 6):

                set_cell_text(
                    table.cell(row_index, column_index),
                    ""
                )

        set_cell_text(
            table.cell(1, 5),
            "Projection source pending confirmation"
        )

    pending_note(slide, presentation)


# ============================================================
# SLIDE 12 – PIPELINE OVERVIEW
# ============================================================

def populate_slide_12(presentation, data):

    slide = presentation.slides[11]

    # Pipeline data source and calculation rules are pending.
    pending_note(slide, presentation)


# ============================================================
# SLIDE 13 – Q3 PIPELINE
# ============================================================

def populate_slide_13(presentation, data):

    slide = presentation.slides[12]

    set_shape_text(
        slide,
        7,
        "Monthly pipeline data pending source confirmation."
    )

    pending_note(slide, presentation)




def populate_slide_14(presentation, data):

    slide = presentation.slides[13]

    hot_cases = data.get("hotCasesByMonth")

    if not hot_cases:

        set_shape_text(
            slide,
            7,
            'Hot Lead records pending verified monthly data.'
        )

        pending_note(slide, presentation)




def populate_optional_case_slide(
    presentation,
    slide_index,
    records,
    label
):

    slide = presentation.slides[slide_index]

    if records is None:

        fill_customer_table(
            slide,
            [],
            0,
            "Data pending"
        )

        pending_note(slide, presentation)
        return

    total = sum(
        number(record.get("billing", 0))
        for record in records
    )

    fill_customer_table(
        slide,
        records,
        total,
        label
    )


def populate_slides_15_16_17(presentation, data):

    populate_optional_case_slide(
        presentation,
        14,
        data.get("confirmedCases"),
        "Confirmed Cases Total"
    )

    populate_optional_case_slide(
        presentation,
        15,
        data.get("rfpsSubmitted"),
        "RFP Submitted Total"
    )

    populate_optional_case_slide(
        presentation,
        16,
        data.get("rfpsToParticipate"),
        "RFP Participation Total"
    )




def generate_ppt(data):

    if not TEMPLATE_PATH.exists():

        raise FileNotFoundError(
            f"PowerPoint template not found: {TEMPLATE_PATH}"
        )

    if "employee" not in data:
        raise ValueError("Employee details are missing.")

    if "performance" not in data:
        raise ValueError("Performance details are missing.")

    employee = data["employee"]

    employee_reg_no = employee.get("EmployeeRegNo")

    if not employee_reg_no:
        raise ValueError("EmployeeRegNo is missing.")

    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    output_path = (
        OUTPUT_DIR /
        f"BD_Performance_{employee_reg_no}.pptx"
    )

    presentation = Presentation(
        str(TEMPLATE_PATH)
    )

    if len(presentation.slides) != 17:

        raise ValueError(
            "The original template must contain exactly 17 slides."
        )

    
    populate_slide_1(presentation, data)
    populate_slide_2(presentation, data)
    populate_slide_3(presentation, data)

    
    populate_q1_month_slide(
        presentation, data, 3, "April"
    )

    populate_q1_month_slide(
        presentation, data, 4, "May"
    )

    populate_q1_month_slide(
        presentation, data, 5, "June"
    )

    
    populate_slide_7(presentation, data)

    
    populate_q2_month_slide(
        presentation, data, 7, "July"
    )

    populate_q2_month_slide(
        presentation, data, 8, "August"
    )

    populate_q2_month_slide(
        presentation, data, 9, "September"
    )

    
    populate_slide_11(presentation, data)
    populate_slide_12(presentation, data)
    populate_slide_13(presentation, data)
    populate_slide_14(presentation, data)

    
    populate_slides_15_16_17(
        presentation, data
    )

    
    presentation.save(str(output_path))

    
    verification = Presentation(
        str(output_path)
    )

    if len(verification.slides) != 17:

        raise ValueError(
            "Generated presentation does not contain 17 slides."
        )

    return {
        "success": True,
        "message": "PowerPoint generated successfully.",
        "employeeRegNo": employee_reg_no,
        "outputPath": str(output_path),
        "totalSlides": len(verification.slides)
    }




if __name__ == "__main__":

    try:

        input_data = json.loads(
            sys.stdin.read()
        )

        result = generate_ppt(input_data)

        print(json.dumps(result))

    except Exception as error:

        print(json.dumps({
            "success": False,
            "message": str(error)
        }))

        sys.exit(1)

