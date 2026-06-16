import os
import bcrypt
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired
from fastapi import Cookie, HTTPException
from dotenv import load_dotenv

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-change-me")
SESSION_MAX_AGE = 60 * 60 * 8

_serializer = URLSafeTimedSerializer(SECRET_KEY)


def hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


def create_session_cookie(user_id: int, email: str, name: str) -> str:
    return _serializer.dumps({"user_id": user_id, "email": email, "name": name})


def decode_session_cookie(token: str) -> dict:
    try:
        return _serializer.loads(token, max_age=SESSION_MAX_AGE)
    except SignatureExpired:
        raise HTTPException(401, "Session expired, please log in again")
    except BadSignature:
        raise HTTPException(401, "Invalid session")


def get_current_user(session: str | None = Cookie(default=None)) -> dict:
    if not session:
        raise HTTPException(401, "Not logged in")
    return decode_session_cookie(session)
