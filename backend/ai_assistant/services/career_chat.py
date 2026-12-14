from resumes.services.gemini_analyzer import career_answer

def answer_question(question, resume_context=''):
    return career_answer(question, resume_context)
