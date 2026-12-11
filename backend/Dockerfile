# Docker image for the university backend (FastAPI).
#
# Build and run alone (from the project root):
#   docker build -t diploma-backend ./backend
#   docker run --rm -p 8000:8000 --env-file backend/.env diploma-backend
# Normally started with docker compose (see docker-compose.yml).

FROM python:3.12-slim

WORKDIR /app

# No .pyc files, and show logs immediately
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Install the packages first, so Docker can reuse this step
# when only the code changes
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the code
COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]