
import json
import sys
from copy import deepcopy
from datetime import datetime
from pathlib import Path

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import MSO_AUTO_SIZE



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

    

# def set_shape_text_fit(slide, shape_id, new_text, base_font_size=None):

#     for shape in slide.shapes:

#         if shape.shape_id != shape_id:
#             continue

#         if not shape.has_text_frame:
#             return

#         text_frame = shape.text_frame

#         # Capture original template font size
#         original_font_size = None

#         for paragraph in text_frame.paragraphs:
#             for run in paragraph.runs:
#                 if run.font.size is not None:
#                     original_font_size = run.font.size.pt
#                     break

#             if original_font_size is not None:
#                 break

#         if base_font_size is not None:
#             starting_size = float(base_font_size)
#         elif original_font_size is not None:
#             starting_size = original_font_size
#         else:
#             starting_size = 36.0

#         # Replace existing text
#         set_shape_text(slide, shape_id, new_text)

#         text_frame = shape.text_frame

#         text_frame.word_wrap = False
#         text_frame.auto_size = MSO_AUTO_SIZE.NONE

#         # Available text-box dimensions
#         available_width = (
#             shape.width
#             - text_frame.margin_left
#             - text_frame.margin_right
#         ) / 12700

#         available_height = (
#             shape.height
#             - text_frame.margin_top
#             - text_frame.margin_bottom
#         ) / 12700

#         lines = str(new_text).splitlines() or [str(new_text)]

#         longest_line = max(len(line) for line in lines)
#         line_count = max(len(lines), 1)

#         width_font_size = (
#             available_width / (longest_line * 0.62)
#             if longest_line > 0 else starting_size
#         )

#         height_font_size = (
#             available_height / (line_count * 1.25)
#         )

#         fitted_size = min(
#             starting_size,
#             width_font_size,
#             height_font_size
#         )

#         fitted_size = max(12, fitted_size)

#         # Apply fitted font size
#         for paragraph in text_frame.paragraphs:
#             for run in paragraph.runs:
#                 run.font.size = Pt(fitted_size)

#         print(
#             f"Achievement fit | Shape: {shape_id} | "
#             f"Font size: {fitted_size:.1f} pt",
#             file=sys.stderr
#         )

#         return


def set_shape_text_fit(slide, shape_id, new_text, base_font_size=None):

    for shape in slide.shapes:

        if shape.shape_id != shape_id:
            continue

        if not shape.has_text_frame:
            return

        text_frame = shape.text_frame

        # Capture original template font size
        original_font_size = None

        for paragraph in text_frame.paragraphs:
            for run in paragraph.runs:
                if run.font.size is not None:
                    original_font_size = run.font.size.pt
                    break

            if original_font_size is not None:
                break

        if base_font_size is not None:
            starting_size = float(base_font_size)
        elif original_font_size is not None:
            starting_size = original_font_size
        else:
            starting_size = 36.0

        # Replace existing text
        set_shape_text(slide, shape_id, new_text)

        text_frame = shape.text_frame

        text_frame.word_wrap = False
        text_frame.auto_size = MSO_AUTO_SIZE.NONE

        # Available text-box dimensions
        available_width = (
            shape.width
            - text_frame.margin_left
            - text_frame.margin_right
        ) / 12700

        available_height = (
            shape.height
            - text_frame.margin_top
            - text_frame.margin_bottom
        ) / 12700

        lines = str(new_text).splitlines() or [str(new_text)]

        longest_line = max(len(line) for line in lines)
        line_count = max(len(lines), 1)

        width_font_size = (
            available_width / (longest_line * 0.62)
            if longest_line > 0 else starting_size
        )

        height_font_size = (
            available_height / (line_count * 1.25)
        )

        fitted_size = min(
            starting_size,
            width_font_size,
            height_font_size
        )

        fitted_size = max(12, fitted_size)

        # Apply font size AND correct paragraph spacing
        for paragraph in text_frame.paragraphs:

            paragraph.line_spacing = Pt(fitted_size * 1.1)
            paragraph.space_before = Pt(0)
            paragraph.space_after = Pt(0)

            for run in paragraph.runs:
                run.font.size = Pt(fitted_size)

        print(
            f"Achievement fit | Shape: {shape_id} | "
            f"Font size: {fitted_size:.1f} pt | "
            f"Line spacing: {fitted_size * 1.1:.1f} pt",
            file=sys.stderr
        )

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
        if isinstance(headcount, str):
            result += f"\n{headcount}"
        else:
            result += f"\n{format_headcount(headcount)}"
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

def get_headcount_data(performance):
    return performance.get("headcount", {})


def get_headcount_month_data(performance, month):
    return (
        get_headcount_data(performance)
        .get("months", {})
        .get(month, {})
    )


def get_headcount_period_data(performance, period):
    return (
        get_headcount_data(performance)
        .get(period, {})
    )


def format_headcount(value):
    return f"{number(value):.0f} Nos"



def format_headcount_variance(value):
    return f"-{abs(number(value)):.0f} Nos"


def format_shortfall_lakhs(value):
    return f"-₹{abs(number(value)) / 100000:.2f} L"


def format_shortfall_percent(value):
    return f"-{abs(number(value)):.2f}%"


def shortfall_metric_text(value, headcount=None):
    result = format_shortfall_lakhs(value)

    if headcount is not None:
        result += f"\n{headcount}"
    else:
        result += "\nHC: —"

    return result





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

    # Database-based Magic Number HC targets
    hc = get_headcount_data(performance)

    monthly_hc_target = number(
        hc.get(
            "monthlyTarget",
            employee.get("HeadcountTarget", 0)
        )
    )

    quarterly_hc_target = monthly_hc_target * 3
    annual_hc_target = monthly_hc_target * 12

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

        # Revenue target row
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

        # Headcount target row
        set_cell_text(
            table.cell(2, 0),
            f"Headcount Target ({format_headcount(monthly_hc_target)}/month)"
        )

        for column in range(1, 5):
            set_cell_text(
                table.cell(2, column),
                format_headcount(quarterly_hc_target)
            )

        set_cell_text(
            table.cell(2, 5),
            format_headcount(annual_hc_target)
        )

    set_shape_text(
        slide,
        12,
        (
            f"Value Target:- Monthly - {format_lakhs(monthly_target)}, "
            f"Quarterly - {format_lakhs(quarterly_target)}"
        )
    )

    set_shape_text(
        slide,
        17,
        f"Headcount Target:- {format_headcount(monthly_hc_target)}"
    )

    set_shape_text(
        slide,
        18,
        (
            f"Base Monthly HC Target: {format_headcount(monthly_hc_target)} | "
            f"Selected Period HC Target: {format_headcount(hc.get('target', 0))} | "
            f"HC Achievement: {format_headcount(hc.get('achievement', 0))} | "
            f"HC Shortfall: {format_headcount_variance(hc.get('shortfall', 0))}"
        )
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

    q1_hc = get_headcount_period_data(
        performance,
        "q1"
    )

    # Target - Shape 11
    set_shape_text(
        slide, 11,
        metric_text(
            target,
            q1_hc.get("target", 0)
        )
    )

    # Achievement - Shape 12 (auto-fit)
    set_shape_text_fit(
        slide, 12,
        metric_text(
            achievement,
            q1_hc.get("achievement", 0)
        )
    )

    # Shortfall/Excess - Shape 16
    set_shape_text(
        slide, 16,
        shortfall_metric_text(
            shortfall if shortfall > 0 else excess,
            format_headcount_variance(
                q1_hc.get("shortfall", 0)
            )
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

    # Revenue calculations - unchanged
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

    # Headcount data - unchanged
    hc_data = get_headcount_month_data(
        performance,
        month
    )

    hc_target = hc_data.get("target", 0)
    hc_achievement = hc_data.get("achievement", 0)

    hc_variance = format_headcount_variance(
        hc_data.get("shortfall", 0)
    )

    shortfall_text = shortfall_metric_text(
        gap,
        hc_variance
    )

    # APRIL - Slide 4
    if month == "April":

        # Target - Shape 16
        set_shape_text(
            slide, 16,
            metric_text(target, hc_target)
        )

        # Achievement - Shape 18 (auto-fit)
        set_shape_text_fit(
            slide, 18,
            metric_text(achievement, hc_achievement)
        )

        # Shortfall/Excess - Shape 24
        set_shape_text(
            slide, 24,
            shortfall_text
        )

    # MAY - Slide 5
    elif month == "May":

        # Target - Shape 16
        set_shape_text(
            slide, 16,
            metric_text(target, hc_target)
        )

        # Achievement - Shape 17 (auto-fit)
        set_shape_text_fit(
            slide, 17,
            metric_text(achievement, hc_achievement)
        )

        # Shortfall/Excess - Shape 24
        set_shape_text(
            slide, 24,
            shortfall_text
        )

    # JUNE - Slide 6
    elif month == "June":

        # Target - Shape 24
        set_shape_text(
            slide, 24,
            metric_text(target, hc_target)
        )

        # Achievement - Shape 18 (auto-fit)
        set_shape_text_fit(
            slide, 18,
            metric_text(achievement, hc_achievement)
        )

        # Shortfall/Excess - Shape 16
        set_shape_text(
            slide, 16,
            shortfall_text
        )

    # Customer table - unchanged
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
        slide,
        7,
        employee.get("EmployeeName", "")
    )

    table = get_table(slide)

    if table is None:
        return

    # ==========================================
    # REVENUE - Q1
    # ==========================================

    target = number(q1.get("target"))
    achievement = number(q1.get("achievement"))

    # Calculate shortfall directly
    shortfall = max(target - achievement, 0)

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
        format_shortfall_lakhs(shortfall)
    )

    set_cell_text(
        table.cell(1, 4),
        format_shortfall_percent(shortfall_percent)
    )

    # ==========================================
    # HEADCOUNT - Q1
    # ==========================================

    q1_hc = get_headcount_period_data(
        performance,
        "q1"
    )

    hc_data = get_headcount_data(performance)

    # Use the same base target as Slide 2
    monthly_hc_target = number(
        hc_data.get(
            "monthlyTarget",
            employee.get("HeadcountTarget", 0)
        )
    )

    hc_target = monthly_hc_target * 3

    hc_achievement = number(
        q1_hc.get("achievement")
    )

    # Signed variance against base Q1 target
    hc_variance = hc_achievement - hc_target

    hc_variance_percent = (
        (abs(hc_variance) / hc_target) * 100
        if hc_target > 0 else 0
    )

    set_cell_text(
        table.cell(2, 0),
        "Headcount (HC)"
    )

    set_cell_text(
        table.cell(2, 1),
        format_headcount(hc_target)
    )

    set_cell_text(
        table.cell(2, 2),
        format_headcount(hc_achievement)
    )

    set_cell_text(
        table.cell(2, 3),
        format_headcount_variance(hc_variance)
    )

    set_cell_text(
        table.cell(2, 4),
        format_shortfall_percent(hc_variance_percent)
    )

    # ==========================================
    # DEBUG - PRINT VALUES TO TERMINAL
    # ==========================================

    print(
        "SLIDE 7 Q1 VALUES:",
        file=sys.stderr
    )

    print(
        {
            "revenue_target": target,
            "revenue_achievement": achievement,
            "revenue_shortfall": shortfall,
            "revenue_shortfall_percent": shortfall_percent,
            "monthly_hc_target": monthly_hc_target,
            "q1_hc_target": hc_target,
            "q1_hc_achievement": hc_achievement,
            "q1_hc_variance": hc_variance,
            "q1_hc_variance_percent": hc_variance_percent,
        },
        file=sys.stderr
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

    # Revenue calculations - unchanged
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

    # Headcount data - unchanged
    hc_data = get_headcount_month_data(
        performance,
        month
    )

    hc_target = hc_data.get("target", 0)
    hc_achievement = hc_data.get("achievement", 0)

    hc_variance = format_headcount_variance(
        hc_data.get("shortfall", 0)
    )

    shortfall_text = shortfall_metric_text(
        gap,
        hc_variance
    )

    # JULY - Slide 8
    if month == "July":

        # Target - Shape 24
        set_shape_text(
            slide, 24,
            metric_text(target, hc_target)
        )

        # Achievement - Shape 18 (24 pt font)
        set_shape_text_fit(
            slide, 18,
            metric_text(achievement, hc_achievement),
            base_font_size=24
        )

        # Shortfall/Excess - Shape 16
        set_shape_text(
            slide, 16,
            shortfall_text
        )

    # AUGUST - Slide 9
    elif month == "August":

        # Target - Shape 24
        set_shape_text(
            slide, 24,
            metric_text(target, hc_target)
        )

        # Achievement - Shape 16
        set_shape_text_fit(
            slide, 16,
            metric_text(achievement, hc_achievement)
        )

        # Shortfall/Excess - Shape 28
        set_shape_text(
            slide, 28,
            shortfall_text
        )

    # SEPTEMBER - Slide 10
    elif month == "September":

        # Target - Shape 24
        set_shape_text(
            slide, 24,
            metric_text(target, hc_target)
        )

        # Achievement - Shape 16
        set_shape_text_fit(
            slide, 16,
            metric_text(achievement, hc_achievement)
        )

        # Shortfall/Excess - Shape 17
        set_shape_text(
            slide, 17,
            shortfall_text
        )

    # Customer table - unchanged
    fill_customer_table(
        slide,
        get_month_customers(data, month),
        achievement,
        f"{month} Grand Total"
    )



def populate_slide_11(presentation, data):

    slide = presentation.slides[10]

    employee = data["employee"]

    # BD Name
    set_shape_text(
        slide, 7,
        employee.get("EmployeeName", "")
    )

    table = get_table(slide)

    if not table:
        return

    # Monthly achievement data
    months = {
        "July": 2,
        "August": 3,
        "September": 4,
        "October": 7,
        "November": 8,
        "December": 9
    }

    q2_revenue_total = 0
    q2_hc_total = 0

    q3_revenue_total = 0
    q3_hc_total = 0

    for month, row_index in months.items():

        month_data = get_month_data(
            data["performance"],
            month
        )

        hc_data = get_headcount_month_data(
            data["performance"],
            month
        )

        revenue_achievement = number(
            month_data.get("achievement", 0)
        )

        hc_achievement = number(
            hc_data.get("achievement", 0)
        )

        # New Business - Revenue in Lakhs
        set_cell_text(
            table.cell(row_index, 1),
            format_lakhs_short(revenue_achievement)
        )

        # New Business - Headcount
        set_cell_text(
            table.cell(row_index, 3),
            format_headcount(hc_achievement)
        )

        # Accumulate quarterly totals
        if month in ["July", "August", "September"]:

            q2_revenue_total += revenue_achievement
            q2_hc_total += hc_achievement

        else:

            q3_revenue_total += revenue_achievement
            q3_hc_total += hc_achievement

    # Q2 Projection Total - Row 5
    set_cell_text(
        table.cell(5, 1),
        format_lakhs_short(q2_revenue_total)
    )

    set_cell_text(
        table.cell(5, 3),
        format_headcount(q2_hc_total)
    )

    # Q3 Projection Total - Row 10
    set_cell_text(
        table.cell(10, 1),
        format_lakhs_short(q3_revenue_total)
    )

    set_cell_text(
        table.cell(10, 3),
        format_headcount(q3_hc_total)
    )

    # Total Projected and Pipeline / Remarks columns
    # remain blank until their calculation rules are finalized.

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



def inspect_achievement_shape(presentation, slide_index, shape_id):

    slide = presentation.slides[slide_index]

    for shape in slide.shapes:

        if shape.shape_id != shape_id:
            continue

        print("\n========== ACHIEVEMENT BOX DETAILS ==========", file=sys.stderr)

        print("Slide:", slide_index + 1, file=sys.stderr)
        print("Shape ID:", shape.shape_id, file=sys.stderr)
        print("Shape Name:", shape.name, file=sys.stderr)

        print(
            "Width:", round(shape.width / 914400, 3), "inches",
            file=sys.stderr
        )
        print(
            "Height:", round(shape.height / 914400, 3), "inches",
            file=sys.stderr
        )

        if shape.has_text_frame:

            tf = shape.text_frame

            print("Text:", repr(tf.text), file=sys.stderr)
            print("Word Wrap:", tf.word_wrap, file=sys.stderr)
            print("Auto Size:", tf.auto_size, file=sys.stderr)
            print("Vertical Anchor:", tf.vertical_anchor, file=sys.stderr)

            print("Margins:", file=sys.stderr)
            print("Left:", tf.margin_left / 914400, file=sys.stderr)
            print("Right:", tf.margin_right / 914400, file=sys.stderr)
            print("Top:", tf.margin_top / 914400, file=sys.stderr)
            print("Bottom:", tf.margin_bottom / 914400, file=sys.stderr)

            for p_index, paragraph in enumerate(tf.paragraphs):

                print("Paragraph:", p_index, file=sys.stderr)
                print("Alignment:", paragraph.alignment, file=sys.stderr)
                print("Space Before:", paragraph.space_before, file=sys.stderr)
                print("Space After:", paragraph.space_after, file=sys.stderr)
                print("Line Spacing:", paragraph.line_spacing, file=sys.stderr)

                for run in paragraph.runs:

                    print(
                        "Run:", repr(run.text),
                        "Font Size:",
                        run.font.size.pt if run.font.size else None,
                        file=sys.stderr
                    )

        print("============================================", file=sys.stderr, flush=True)

        return

    print(
        f"Shape not found: Slide {slide_index + 1}, Shape {shape_id}",
        file=sys.stderr,
        flush=True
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

    inspect_achievement_shape(
    presentation,
    7,
    18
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

