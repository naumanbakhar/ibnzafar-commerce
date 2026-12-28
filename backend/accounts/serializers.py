from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Newsletter, ContactMessage

User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password', 'phone', 'address']

    def validate_password(self, value):
        from django.contrib.auth.password_validation import validate_password
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'phone', 'address', 'wallet_balance', 'is_seller', 'is_staff', 'is_superuser']
        read_only_fields = ['id', 'wallet_balance', 'is_seller', 'is_staff', 'is_superuser']


class NewsletterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Newsletter
        fields = ['id', 'email', 'subscribed_at']
        read_only_fields = ['subscribed_at']

    def validate_email(self, value):
        if Newsletter.objects.filter(email=value).exists():
            raise serializers.ValidationError("Already subscribed.")
        return value


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'phone', 'subject', 'message', 'created_at']
        read_only_fields = ['created_at']
