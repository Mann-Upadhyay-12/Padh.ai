# Setup

See "Running it" in [README.md](README.md).

- Full stack in containers: `docker compose up --build`
- Services on the host: `./start-local.sh` (starts Postgres, Redis and RabbitMQ from `docker-compose-infra.yml`, then every service). It needs a virtualenv at `.venv` with each service's `requirements.txt` installed; there is no script that creates it yet.
