
from pathlib import Path
from pptx import Presentation

# Locate the original APS PowerPoint template
BASE_DIR = Path(__file__).resolve().parent

template_path = BASE_DIR / "templates" / "APS_BD_Performance_Template.pptx"

# Save the test copy separately
output_path = BASE_DIR / "templates" / "APS_BD_Performance_Test.pptx"

try:
    print("Opening APS PowerPoint template...")

    presentation = Presentation(str(template_path))

    print(f"Successfully opened template.")
    print(f"Total slides: {len(presentation.slides)}")

    # Save without changing the original template
    presentation.save(str(output_path))

    print("\nTest copy saved successfully!")
    print(f"Output file: {output_path}")

    # Verify the saved copy
    test_presentation = Presentation(str(output_path))

    print(f"Verified slides in saved copy: {len(test_presentation.slides)}")

    if len(test_presentation.slides) == len(presentation.slides):
        print("\nSUCCESS: Slide count is preserved.")
    else:
        print("\nWARNING: Slide count does not match.")

except Exception as error:
    print("\nERROR:", error)
