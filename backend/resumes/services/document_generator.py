
from io import BytesIO

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION


# --------------------------------------------------
# Helper: Add content to a resume section
# --------------------------------------------------

def add_section(doc, heading, value):

    if not value:
        return

    doc.add_heading(heading, level=1)

    if isinstance(value, list):

        for item in value:

            if isinstance(item, dict):
                item = " | ".join(
                    f"{key}: {val}"
                    for key, val in item.items()
                    if val
                )

            doc.add_paragraph(
                str(item),
                style="List Bullet"
            )

    elif isinstance(value, dict):

        for key, val in value.items():

            if val:
                paragraph = doc.add_paragraph()
                paragraph.add_run(
                    f"{key.title()}: "
                ).bold = True

                paragraph.add_run(str(val))

    else:
        doc.add_paragraph(str(value))


# --------------------------------------------------
# Main function: Generate editable DOCX resume
# --------------------------------------------------

def build_resume_docx(data):

    doc = Document()

    # Page settings
    section = doc.sections[0]
    section.top_margin = Inches(0.6)
    section.bottom_margin = Inches(0.6)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)

    # Default font
    styles = doc.styles

    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(10)
    styles["Normal"].font.color.rgb = RGBColor(40, 40, 40)

    styles["Heading 1"].font.name = "Arial"
    styles["Heading 1"].font.size = Pt(13)
    styles["Heading 1"].font.bold = True
    styles["Heading 1"].font.color.rgb = RGBColor(40, 75, 145)

    # Candidate name
    name = data.get("name") or "Your Name"

    title = doc.add_heading(name, level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Contact information
    contact_fields = [
        data.get("email"),
        data.get("phone"),
        data.get("location"),
        data.get("linkedin"),
    ]

    contact = " | ".join(
        str(item) for item in contact_fields if item
    )

    if contact:

        paragraph = doc.add_paragraph(contact)
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Resume sections
    sections = [
        ("Professional Summary", "summary"),
        ("Education", "education"),
        ("Technical Skills", "skills"),
        ("Projects", "projects"),
        ("Experience", "experience"),
        ("Certifications", "certifications"),
        ("Achievements", "achievements"),
    ]

    for heading, key in sections:

        add_section(
            doc,
            heading,
            data.get(key)
        )

    # Accuracy reminder
    doc.add_paragraph()

    reminder = doc.add_paragraph()
    run = reminder.add_run(
        "Please verify all personal details, dates, skills "
        "and achievements before using this resume."
    )

    run.italic = True
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(110, 110, 110)

    # Save document in memory
    output = BytesIO()

    doc.save(output)

    output.seek(0)

    return output


# --------------------------------------------------
# Generate career information Excel workbook
# --------------------------------------------------

def build_career_xlsx(data):

    from openpyxl import Workbook
    from openpyxl.styles import Font, Alignment, PatternFill
    from openpyxl.utils import get_column_letter

    workbook = Workbook()

    worksheet = workbook.active
    worksheet.title = "Career Information"

    # Header
    worksheet.append(["Section", "Details"])

    for cell in worksheet[1]:

        cell.font = Font(bold=True, color="FFFFFF")

        cell.fill = PatternFill(
            start_color="2850A0",
            end_color="2850A0",
            fill_type="solid"
        )

    # Information fields
    fields = [
        "name",
        "email",
        "phone",
        "location",
        "linkedin",
        "summary",
        "education",
        "skills",
        "projects",
        "experience",
        "certifications",
        "achievements",
    ]

    for key in fields:

        value = data.get(key, "")

        if isinstance(value, list):

            value = "\n".join(
                str(item) for item in value
            )

        elif isinstance(value, dict):

            value = "\n".join(
                f"{k}: {v}"
                for k, v in value.items()
            )

        worksheet.append([
            key.replace("_", " ").title(),
            str(value)
        ])

    # Column widths
    worksheet.column_dimensions["A"].width = 25
    worksheet.column_dimensions["B"].width = 85

    # Cell formatting
    for row in worksheet.iter_rows():

        for cell in row:

            cell.alignment = Alignment(
                wrap_text=True,
                vertical="top"
            )

    # Save workbook
    output = BytesIO()

    workbook.save(output)

    output.seek(0)

    return output
