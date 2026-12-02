"""Cryptographic password hashing, token utilities, and login rate limiting.

Uses Argon2id via `argon2-cffi` for password hashing and SHA-256 digests for
opaque session/reset/verification tokens stored in SQLite.
"""

import base64
import hashlib
import secrets
import time
from collections import defaultdict, deque

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from cryptography.fernet import Fernet, InvalidToken

_password_hasher = PasswordHasher()
# Pre-computed dummy hash used when an email does not exist so login timing
# remains comparable and does not leak account existence.
_DUMMY_PASSWORD_HASH = _password_hasher.hash("dummy-timing-constant-password")


def normalize_email(email: str) -> str:
    """Normalize an email address to lowercase with surrounding whitespace stripped."""
    return email.strip().lower()


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against an Argon2id hash.

    Returns False on mismatch or malformed hash without raising.
    """
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerificationError, InvalidHashError):
        return False


def verify_dummy_password(plain_password: str) -> None:
    """Perform a constant-cost dummy Argon2id check when no user record exists."""
    verify_password(plain_password, _DUMMY_PASSWORD_HASH)


def generate_opaque_token(nbytes: int = 32) -> str:
    """Generate a URL-safe cryptographically random token."""
    return secrets.token_urlsafe(nbytes)


def hash_token(raw_token: str) -> str:
    """Return the SHA-256 hex digest of an opaque token for safe DB storage."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def constant_time_compare(left: str, right: str) -> bool:
    """Compare two secrets in constant time."""
    return secrets.compare_digest(left, right)


def _derive_fernet(secret: str) -> Fernet:
    """Derive a 32-byte URL-safe Fernet key from `AUTH_SECRET`."""
    digest = hashlib.sha256(secret.encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_secret(plaintext: str, *, auth_secret: str) -> str:
    """Encrypt an integration credential (e.g., OAuth access token) at rest."""
    return _derive_fernet(auth_secret).encrypt(plaintext.encode("utf-8")).decode("utf-8")


def decrypt_secret(ciphertext: str, *, auth_secret: str) -> str | None:
    """Decrypt a stored integration credential; returns None if invalid."""
    try:
        return _derive_fernet(auth_secret).decrypt(ciphertext.encode("utf-8")).decode("utf-8")
    except InvalidToken:
        return None


class SlidingWindowRateLimiter:
    """Simple in-memory sliding-window rate limiter for authentication endpoints."""

    def __init__(self, max_attempts: int = 10, window_seconds: int = 60) -> None:
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._attempts: dict[str, deque[float]] = defaultdict(deque)

    def check_and_record(self, key: str) -> bool:
        """Record an attempt for `key` and return True if within allowed limit."""
        now = time.monotonic()
        cutoff = now - self.window_seconds
        bucket = self._attempts[key]
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self.max_attempts:
            return False
        bucket.append(now)
        return True

    def reset(self) -> None:
        """Clear all recorded attempts (useful in test suites)."""
        self._attempts.clear()


login_rate_limiter = SlidingWindowRateLimiter()
