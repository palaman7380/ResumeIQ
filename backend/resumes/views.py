
import logging
from pathlib import Path

from django.shortcuts import get_object_or_404
from django.http import HttpResponse

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response

from .models import Resume, ResumeAnalysis
from .serializers import ResumeSerializer

from .services.pdf_extractor import extract_resume_text
from .services.gemini_analyzer import analyze_resume
from .services.document_generator import (
    build_resume_docx,
    build_career_xlsx,
)


# --------------------------------------------------
# LOGGER CONFIGURATION
# --------------------------------------------------

logger = logging.getLogger(__name__)


# --------------------------------------------------
# 1. RESUME UPLOAD AND LIST VIEW
# --------------------------------------------------

class ResumeUploadView(generics.ListCreateAPIView):

    serializer_class = ResumeSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        # Show only the logged-in user's resumes
        return Resume.objects.filter(
            user=self.request.user
        ).order_by("-uploaded_at")

    def perform_create(self, serializer):

        resume_file = self.request.FILES.get("resume_file")

        # Check whether a file was uploaded
        if not resume_file:
            raise ValueError("Please upload a resume.")

        # Allow only PDF and DOCX files
        extension = Path(resume_file.name).suffix.lower()

        if extension not in [".pdf", ".docx"]:
            raise ValueError(
                "Only PDF and DOCX files are supported."
            )

        # Save resume under the logged-in user
        serializer.save(
            user=self.request.user,
            title=(
                self.request.data.get("title")
                or resume_file.name
            )[:255]
        )


# --------------------------------------------------
# 2. RESUME ANALYSIS VIEW
# --------------------------------------------------

class AnalyzeResumeView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, resume_id):

        # Find resume belonging to the logged-in user
        resume = get_object_or_404(
            Resume,
            id=resume_id,
            user=request.user
        )

        try:
            # Step 1: Extract text from the uploaded resume
            resume_text = extract_resume_text(
                resume.resume_file.path
            )

            # Step 2: Send extracted text to Gemini
            result = analyze_resume(resume_text)

            # Step 3: Save or update the analysis
            analysis, created = ResumeAnalysis.objects.update_or_create(
                resume=resume,
                defaults={
                    "score": result["score"],
                    "strengths": "\n".join(
                        map(str, result["strengths"])
                    ),
                    "weaknesses": "\n".join(
                        map(str, result["weaknesses"])
                    ),
                    "suggestions": "\n".join(
                        map(str, result["suggestions"])
                    ),
                }
            )

            # Step 4: Return the analysis to frontend
            return Response(
                {
                    "message": "Analysis saved successfully.",
                    "analysis_id": analysis.id,
                    "resume_id": resume.id,
                    **result,
                },
                status=status.HTTP_200_OK
            )

        except ValueError as error:

            logger.warning(
                "Resume analysis validation error: %s",
                error
            )

            return Response(
                {"error": str(error)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:

            # Print the complete error in Django terminal
            logger.exception(
                "Resume analysis failed for resume ID %s",
                resume_id
            )

            return Response(
                {
                    "error": (
                        "Resume analysis failed. "
                        "Check the Django terminal."
                    )
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# --------------------------------------------------
# 3. RESUME ANALYSIS HISTORY VIEW
# --------------------------------------------------

class ResumeHistoryView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, resume_id):

        # Check resume ownership
        resume = get_object_or_404(
            Resume,
            id=resume_id,
            user=request.user
        )

        try:
            analysis = resume.analysis

        except ResumeAnalysis.DoesNotExist:

            return Response(
                {"analysis": None},
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "analysis": {
                    "score": analysis.score,
                    "strengths": analysis.strengths.splitlines(),
                    "weaknesses": analysis.weaknesses.splitlines(),
                    "suggestions": analysis.suggestions.splitlines(),
                    "analyzed_at": analysis.analyzed_at,
                }
            },
            status=status.HTTP_200_OK
        )


# --------------------------------------------------
# 4. GENERATE EDITABLE RESUME (DOCX)
# --------------------------------------------------

class ResumeDocumentView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        resume_data = request.data.get("resume_data")

        if not isinstance(resume_data, dict):

            return Response(
                {"error": "resume_data object is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            file = build_resume_docx(resume_data)

            response = HttpResponse(
                file.getvalue(),
                content_type=(
                    "application/vnd.openxmlformats-officedocument."
                    "wordprocessingml.document"
                )
            )

            response["Content-Disposition"] = (
                'attachment; filename="ResumeIQ_Editable_Resume.docx"'
            )

            return response

        except Exception:

            logger.exception("Resume DOCX generation failed.")

            return Response(
                {"error": "Could not generate the resume document."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# --------------------------------------------------
# 5. GENERATE CAREER INFORMATION WORKBOOK (XLSX)
# --------------------------------------------------

class CareerWorkbookView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        career_data = request.data.get("career_data")

        if not isinstance(career_data, dict):

            return Response(
                {"error": "career_data object is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            file = build_career_xlsx(career_data)

            response = HttpResponse(
                file.getvalue(),
                content_type=(
                    "application/vnd.openxmlformats-officedocument."
                    "spreadsheetml.sheet"
                )
            )

            response["Content-Disposition"] = (
                'attachment; filename="ResumeIQ_Career_Information.xlsx"'
            )

            return response

        except Exception:

            logger.exception("Career workbook generation failed.")

            return Response(
                {"error": "Could not generate the career workbook."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
