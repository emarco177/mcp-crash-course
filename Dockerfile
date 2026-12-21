FROM python:3.12-slim-bookworm
COPY --from=ghcr.io/astral-sh/uv:0.14.0 /uv /bin/

RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 lab
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-install-project
COPY server.py .

USER lab
WORKDIR /home/lab
CMD ["/app/.venv/bin/python", "/app/server.py"]
