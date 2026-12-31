# Compile the existing React storefront, then package the Django application.
FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN useradd --create-home --uid 10001 app
COPY backend/requirements.txt /tmp/requirements.txt
RUN python -m pip install --no-cache-dir -r /tmp/requirements.txt
COPY --chown=app:app backend/ /app/backend/
RUN rm -rf /app/backend/static/spa
COPY --from=frontend --chown=app:app /app/backend/static/spa/ /app/backend/static/spa/
COPY --chown=app:app scripts/start-hosted.sh /app/start-hosted.sh
USER app
EXPOSE 10000
CMD ["sh", "/app/start-hosted.sh"]
