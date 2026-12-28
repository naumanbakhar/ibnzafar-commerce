"""Create a local-only Django configuration without exposing a secret."""
import os
import secrets
from pathlib import Path


def main():
    path = Path(__file__).resolve().parent / ".env"
    if os.environ.get("SECRET_KEY"):
        print("SECRET_KEY is supplied by the environment; no file created.")
        return
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        print("Existing backend/.env preserved. Ensure it contains a unique SECRET_KEY.")
        return
    with os.fdopen(fd, "w", encoding="utf-8") as env:
        env.write("DEBUG=True\n")
        env.write("SECRET_KEY=" + secrets.token_urlsafe(48) + "\n")
        env.write("ALLOWED_HOSTS=127.0.0.1,localhost\n")
        env.write("OLLAMA_BASE_URL=http://127.0.0.1:11434\n")
    print("Created private backend/.env with a generated Django secret.")


if __name__ == "__main__":
    main()
