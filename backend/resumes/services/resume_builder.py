from .gemini_analyzer import ask_gemini
import json

def collect_resume_draft(source_text, user_details):
    prompt=f'''Improve this resume using only the facts supplied. If important information is missing, return questions instead of inventing facts. Return JSON with keys questions (array), resume_data (object with name,email,phone,location,linkedin,summary,education,skills,projects,experience,certifications,achievements). Existing resume:\n{source_text[:18000]}\nAdditional details from user:\n{user_details[:8000]}'''
    raw=ask_gemini(prompt)
    try: return json.loads(raw[raw.find('{'):raw.rfind('}')+1])
    except Exception: raise ValueError('AI could not format the resume draft. Please retry.')
