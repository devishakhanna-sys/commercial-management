
from pptx import Presentation

template_path = "templates/APS_BD_Performance_Template.pptx"

presentation = Presentation(template_path)

slide = presentation.slides[7]  # Slide 8

for shape in slide.shapes:

    print("\n------------------------------")
    print("Shape ID:", shape.shape_id)
    print("Shape Name:", shape.name)
    print("Position:", {
        "left": round(shape.left / 914400, 2),
        "top": round(shape.top / 914400, 2),
        "width": round(shape.width / 914400, 2),
        "height": round(shape.height / 914400, 2)
    })

    if shape.has_text_frame:

        for i, paragraph in enumerate(shape.text_frame.paragraphs):

            print("Paragraph:", i)
            print("Text:", repr(paragraph.text))

            for run in paragraph.runs:

                print(
                    "  Run:", repr(run.text),
                    "| Font size:",
                    run.font.size.pt if run.font.size else "Inherited",
                    "| Bold:", run.font.bold
                )
