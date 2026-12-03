
from pathlib import Path
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

BASE_DIR = Path(__file__).resolve().parent
template_path = BASE_DIR / "templates" / "APS_BD_Performance_Template.pptx"

presentation = Presentation(str(template_path))


def inspect_shapes(shapes, level=0):
    for shape in shapes:
        indent = "  " * level

        print(f"{indent}- {shape.name} | Type: {shape.shape_type}")

        if shape.has_table:
            table = shape.table
            print(f"{indent}  TABLE: {len(table.rows)} rows x {len(table.columns)} columns")

            for row_number, row in enumerate(table.rows, start=1):
                values = [cell.text.replace("\n", " / ") for cell in row.cells]
                print(f"{indent}    Row {row_number}: {values}")

        if shape.has_text_frame and shape.text.strip():
            print(f"{indent}  TEXT: {shape.text!r}")

        if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
            print(f"{indent}  GROUP CONTENT:")
            inspect_shapes(shape.shapes, level + 1)


for slide_number, slide in enumerate(presentation.slides, start=1):
    print("\n" + "=" * 60)
    print(f"SLIDE {slide_number}")
    print("=" * 60)

    inspect_shapes(slide.shapes)

print("\nInspection completed.")

