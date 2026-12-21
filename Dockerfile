FROM python:3.12-slim-bookworm

COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /uvx /bin/

WORKDIR /app

COPY pyproject.toml ./
COPY uv.lock ./

COPY servers/time.py .

RUN uv sync --frozen

ENV PORT=10000
CMD ["uv", "run", "python", "time.py"]
