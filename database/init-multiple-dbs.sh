#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE DATABASE padhai_app_db;
    CREATE DATABASE padhai_analytics_db;
    CREATE DATABASE padhai_events_db;
EOSQL
