from pathlib import Path
from rest_framework import serializers
from .models import Resume

class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model=Resume
        fields=['id','title','resume_file','uploaded_at','updated_at']
        read_only_fields=['id','uploaded_at','updated_at']
    def validate_resume_file(self,value):
        if Path(value.name).suffix.lower() not in {'.pdf','.docx'}:
            raise serializers.ValidationError('Only PDF and DOCX files are supported.')
        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError('Resume must be 10 MB or smaller.')
        return value
