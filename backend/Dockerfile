# ---- Build ----
FROM rust:1-bookworm AS builder

WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY src ./src

RUN cargo build --release --locked

# ---- Runtime ----
FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /app/target/release/radio-backend /usr/local/bin/radio-backend

RUN mkdir -p /app/uploads/images

ENV PORT=8000 \
    UPLOADS_DIR=/app/uploads

EXPOSE 8000

CMD ["radio-backend"]
