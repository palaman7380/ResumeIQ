
from django.shortcuts import get_object_or_404
from django.http import HttpResponse

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from resumes.models import Resume
from resumes.services.pdf_extractor import extract_resume_text
from resumes.services.document_generator import build_resume_docx

from resumes.services.gemini_analyzer import (
    check_resume_information,
    generate_improved_resume
)

from .services.career_chat import answer_question


# =====================================================
# 1. NORMAL AI CAREER CHAT
# =====================================================

class CareerChatView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        question = (request.data.get("question") or "").strip()

        if not question:
            return Response(
                {"error": "Please enter a question."},
                status=400
            )

        if len(question) > 5000:
            return Response(
                {"error": "Question is too long."},
                status=400
            )

        try:
            answer = answer_question(question)

            return Response({
                "answer": answer
            })

        except ValueError as error:
            return Response(
                {"error": str(error)},
                status=400
            )

        except Exception:
            return Response(
                {
                    "error": (
                        "Assistant is temporarily unavailable. "
                        "Check your Gemini API key and backend terminal."
                    )
                },
                status=503
            )


# =====================================================
# 2. AI RESUME IMPROVEMENT
# =====================================================

class ImproveResumeView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        resume_id = request.data.get("resume_id")
        action = request.data.get("action", "review")

        target_role = (
            request.data.get("target_role") or ""
        ).strip()

        additional_information = (
            request.data.get("additional_information") or ""
        ).strip()

        if not resume_id:
            return Response(
                {"error": "Please select an uploaded resume."},
                status=400
            )

        if action not in ["review", "generate"]:
            return Response(
                {"error": "Invalid action."},
                status=400
            )

        if len(target_role) > 300:
            return Response(
                {"error": "Target role is too long."},
                status=400
            )

        if len(additional_information) > 12000:
            return Response(
                {"error": "Additional information is too long."},
                status=400
            )

        # Only access the logged-in user's resume
        resume = get_object_or_404(
            Resume,
            id=resume_id,
            user=request.user
        )

        try:

            # Extract uploaded resume text
            resume_text = extract_resume_text(
                resume.resume_file.path
            )

            # -----------------------------------------
            # ACTION 1: REVIEW RESUME
            # -----------------------------------------

            if action == "review":

                result = check_resume_information(
                    resume_text=resume_text,
                    target_role=target_role
                )

                return Response({
                    "message": result.get("message", ""),
                    "ready_to_generate": result.get(
                        "ready_to_generate", False
                    ),
                    "missing_information": result.get(
                        "missing_information", []
                    ),
                    "questions": result.get("questions", [])
                })

            # -----------------------------------------
            # ACTION 2: GENERATE IMPROVED RESUME
            # -----------------------------------------

            if action == "generate":

                if not additional_information:
                    return Response(
                        {
                            "error": (
                                "Please provide the requested "
                                "additional information first."
                            )
                        },
                        status=400
                    )

                resume_data = generate_improved_resume(
                    resume_text=resume_text,
                    target_role=target_role,
                    additional_information=additional_information
                )

                # Generate editable Word document
                file = build_resume_docx(resume_data)

                response = HttpResponse(
                    file.getvalue(),
                    content_type=(
                        "application/vnd.openxmlformats-officedocument."
                        "wordprocessingml.document"
                    )
                )

                response["Content-Disposition"] = (
                    'attachment; filename="ResumeIQ_Improved_Resume.docx"'
                )

                return response

        except ValueError as error:

            return Response(
                {"error": str(error)},
                status=400
            )

        except Exception:

            import logging

            logger = logging.getLogger(__name__)

            logger.exception(
                "Resume improvement failed for user %s",
                request.user.id
            )

            return Response(
                {
                    "error": (
                        "Resume improvement failed. "
                        "Check the Django backend terminal."
                    )
                },
                status=500
            )
