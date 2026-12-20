import os
import uuid
import qrcode
from io import BytesIO
from django.conf import settings
from django.core.files.base import ContentFile
from reportlab.lib.pagesizes import letter, landscape
from reportlab.lib import colors
from reportlab.pdfgen import canvas

def get_verify_base_url(request=None):
    configured = getattr(settings, 'PUBLIC_VERIFY_BASE_URL', '').rstrip('/')
    if configured and configured != 'https://handbook.nuk.edu.ng':
        return configured
    if request is not None:
        req_base = request.build_absolute_uri('/').rstrip('/')
        if req_base and 'testserver' not in req_base:
            return req_base
    return configured or 'http://127.0.0.1:8000'


def generate_qr_code_image(reference_uuid, base_url=None):
    """
    Generates a PNG QR code encoding the canonical public verification URL.
    """
    resolved_base = (base_url or get_verify_base_url()).rstrip('/')
    verification_url = f"{resolved_base}/verify/{reference_uuid}/"
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=2,
    )
    qr.add_data(verification_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#00503A", back_color="#FFFFFF")

    buffer = BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    return buffer


def generate_certificate_pdf(student_profile, reference_uuid, qr_image_path):
    """
    Renders an official landscape PDF certificate for Northwest University, Kano.
    """
    cert_dir = os.path.join(settings.MEDIA_ROOT, 'certificates')
    os.makedirs(cert_dir, exist_ok=True)
    pdf_filename = f"Certificate_{reference_uuid}.pdf"
    pdf_path = os.path.join(cert_dir, pdf_filename)

    # Setup landscape canvas (11 x 8.5 inches = 792 x 612 pt)
    c = canvas.Canvas(pdf_path, pagesize=landscape(letter))
    width, height = landscape(letter)

    # Outer decorative borders (Academic Quest Emerald & Amber)
    c.setStrokeColor(colors.HexColor('#00503A'))
    c.setLineWidth(6)
    c.rect(20, 20, width - 40, height - 40)

    c.setStrokeColor(colors.HexColor('#D97706'))
    c.setLineWidth(2)
    c.rect(26, 26, width - 52, height - 52)

    # University Header
    c.setFont("Helvetica-Bold", 24)
    c.setFillColor(colors.HexColor('#00503A'))
    c.drawCentredString(width / 2, height - 80, "NORTHWEST UNIVERSITY, KANO")

    c.setFont("Helvetica-Bold", 12)
    c.setFillColor(colors.HexColor('#D97706'))
    c.drawCentredString(width / 2, height - 105, "FACULTY OF COMPUTING • STUDENT AFFAIRS DIVISION")

    # Title
    c.setFont("Helvetica-Bold", 20)
    c.setFillColor(colors.HexColor('#131B2E'))
    c.drawCentredString(width / 2, height - 155, "CERTIFICATE OF HANDBOOK MASTERY")

    c.setFont("Helvetica", 12)
    c.setFillColor(colors.HexColor('#6F7A73'))
    c.drawCentredString(width / 2, height - 185, "This is to officially certify that")

    # Student Full Name
    c.setFont("Helvetica-Bold", 22)
    c.setFillColor(colors.HexColor('#00503A'))
    c.drawCentredString(width / 2, height - 225, student_profile.full_name.upper())

    # Student Identifier & Department
    c.setFont("Helvetica-Bold", 13)
    c.setFillColor(colors.HexColor('#131B2E'))
    c.drawCentredString(width / 2, height - 250, f"Identifier: {student_profile.identifier}  |  Department: {student_profile.department}")

    # Description of Achievement
    c.setFont("Helvetica", 11)
    c.setFillColor(colors.HexColor('#3F4944'))
    desc_line1 = "has successfully studied, completed, and demonstrated verified mastery across all modules"
    desc_line2 = "of the Northwest University Student Handbook, encompassing academic regulations,"
    desc_line3 = "examination integrity standards, student code of conduct, and campus welfare guidelines."
    c.drawCentredString(width / 2, height - 290, desc_line1)
    c.drawCentredString(width / 2, height - 310, desc_line2)
    c.drawCentredString(width / 2, height - 330, desc_line3)

    # Embed QR Code
    if qr_image_path and os.path.exists(qr_image_path):
        c.drawImage(qr_image_path, 80, 80, width=100, height=100)
        c.setFont("Helvetica-Bold", 8)
        c.setFillColor(colors.HexColor('#00503A'))
        c.drawString(80, 70, "SCAN TO VERIFY CREDENTIAL")

    # Official Seal / Signatory Section
    c.setFont("Helvetica-Bold", 11)
    c.setFillColor(colors.HexColor('#131B2E'))
    c.drawCentredString(width - 180, 140, "Dean, Student Affairs Division")
    c.setStrokeColor(colors.HexColor('#6F7A73'))
    c.setLineWidth(1)
    c.line(width - 270, 155, width - 90, 155)
    c.setFont("Helvetica", 9)
    c.setFillColor(colors.HexColor('#6F7A73'))
    c.drawCentredString(width - 180, 120, "Northwest University, Kano")

    # Unique Reference & Verification Footer
    c.setFont("Courier", 8)
    c.setFillColor(colors.HexColor('#6F7A73'))
    c.drawCentredString(width / 2, 45, f"Verification UUID: {reference_uuid}  |  Official Tamper-Evident Digital Record")

    c.save()
    return f"certificates/{pdf_filename}"

