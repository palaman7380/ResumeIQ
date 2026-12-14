from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from .Serializers import RegisterSerializer
from .models import UserProfile

class RegisterView(APIView):
 permission_classes=[AllowAny]
 def post(self,request):
  s=RegisterSerializer(data=request.data)
  if not s.is_valid(): return Response(s.errors,status=400)
  user=s.save(); token,_=Token.objects.get_or_create(user=user)
  return Response({'message':'Registration successful','username':user.username,'token':token.key},status=201)
class LoginView(APIView):
 permission_classes=[AllowAny]
 def post(self,request):
  username=(request.data.get('username') or '').strip(); password=request.data.get('password')
  user=authenticate(request,username=username,password=password)
  if user is None:
   user_obj=User.objects.filter(email__iexact=username).first()
   if user_obj: user=authenticate(request,username=user_obj.username,password=password)
  if user is None: return Response({'error':'Invalid username/email or password.'},status=401)
  token,_=Token.objects.get_or_create(user=user)
  return Response({'message':'Login successful','username':user.username,'token':token.key})
class CurrentUserView(APIView):
 permission_classes=[IsAuthenticated]
 def get(self,request):
  profile,_=UserProfile.objects.get_or_create(user=request.user)
  return Response({'username':request.user.username,'name':request.user.first_name or request.user.username,'college':profile.college,'course':profile.course,'is_staff':request.user.is_staff})
