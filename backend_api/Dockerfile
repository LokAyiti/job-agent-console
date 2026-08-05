# FastAPI facade for the job-agent console.
# Clones the existing job_agent backend during build (no git submodules).
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app/job_agent:/app \
    DEMO_MODE=true \
    ENABLE_AUTO_SUBMIT=false

# Install git and build dependencies required by some Python packages.
RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    build-essential \
    libpq-dev \
    libcairo2 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf-2.0-0 \
    libffi-dev \
    shared-mime-info \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Clone the existing backend package. This is the canonical source of truth for
# agents, discovery, persistence, and config.
RUN git clone https://github.com/LokAyiti/Job_agent.git /app/job_agent

# Install backend package requirements first (if present), then the facade's own.
COPY requirements.txt /app/backend_api/requirements.txt
RUN if [ -f /app/job_agent/requirements.txt ]; then \
        pip install --no-cache-dir -r /app/job_agent/requirements.txt; \
    fi && \
    pip install --no-cache-dir -r /app/backend_api/requirements.txt

# Copy the FastAPI facade into the image.
COPY app /app/backend_api/app

# Runtime directories used for data/logs/resumes.
RUN mkdir -p /app/data /app/logs /app/resume /app/base_resume /app/base_cover_letter /app/job_descriptions

EXPOSE 8000

CMD ["uvicorn", "backend_api.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
