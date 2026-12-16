
from pathlib import Path
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE_TYPE

BASE_DIR = Path(__file__).resolve().parent
template_path = BASE_DIR / "templates" / "APS_BD_Performance_Template.pptx"

presentation = Presentation(str(template_path))


def inspect_shapes(shapes, level=0):

    for shape in shapes:

        indent = "  " * level

        print(
            f"{indent}- Name: {shape.name} | "
            f"ID: {shape.shape_id} | "
            f"Type: {shape.shape_type} | "
            f"X: {shape.left / 914400:.2f} | "
            f"Y: {shape.top / 914400:.2f} | "
            f"W: {shape.width / 914400:.2f} | "
            f"H: {shape.height / 914400:.2f}"
        )

        if shape.has_table:

            table = shape.table

            print(
                f"{indent}  TABLE: "
                f"{len(table.rows)} rows x "
                f"{len(table.columns)} columns"
            )

            for row_number, row in enumerate(table.rows, start=1):

                values = [
                    cell.text.replace("\n", " / ")
                    for cell in row.cells
                ]

                print(f"{indent}    Row {row_number}: {values}")

        if shape.has_text_frame and shape.text.strip():

            print(f"{indent}  TEXT: {shape.text!r}")

        if shape.shape_type == MSO_SHAPE_TYPE.GROUP:

            print(f"{indent}  GROUP CONTENT:")

            inspect_shapes(shape.shapes, level + 1)


for slide_number, slide in enumerate(presentation.slides, start=1):

    print("\n" + "=" * 80)
    print(f"SLIDE {slide_number}")
    print("=" * 80)

    inspect_shapes(slide.shapes)


print("\nInspection completed.")
