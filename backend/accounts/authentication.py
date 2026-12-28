from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework.exceptions import AuthenticationFailed


class OptionalJWTAuthentication(JWTAuthentication):
    """
    JWT authentication that DOES NOT raise errors on invalid tokens.

    - If token is valid → authenticate the user
    - If token is invalid/expired/missing → return None (anonymous)
    - If no token → return None (anonymous)

    This makes AllowAny endpoints work even with bad tokens in the header.
    """

    def authenticate(self, request):
        header = self.get_header(request)
        if header is None:
            return None

        raw_token = self.get_raw_token(header)
        if raw_token is None:
            return None

        try:
            validated_token = self.get_validated_token(raw_token)
        except (InvalidToken, TokenError, AuthenticationFailed, Exception):
            # Invalid/expired token → treat as anonymous, don't raise
            return None

        try:
            return self.get_user(validated_token), validated_token
        except Exception:
            return None
