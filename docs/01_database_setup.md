# Padh.ai Database Setup

This document provides instructions on how to set up and initialize the PostgreSQL database for the Padh.ai application.

## Prerequisites

- PostgreSQL 15+ installed and running on your system.

## 1. Starting the Database Service

Ensure your local PostgreSQL service is running. On most Linux systems:
```bash
sudo systemctl start postgresql
```

The application expects the following credentials by default (can be overridden in `run.sh` or `.env`):
- **Host**: `localhost`
- **Port**: `5432`
- **User**: `postgres`
- **Password**: `root`
- **Database**: `padhai_app_db`

## 2. Initializing Databases

You can use the provided SQL scripts in `database/postgre/init/` to create the required databases:
- `padhai_app_db`
- `padhai_analytics_db`
- `padhai_events_db`

Example command to create the databases:
```bash
psql -U postgres -f database/postgre/init/00-create-dbs.sql
```

## 3. Applying the Database Schema

After creating the databases, apply the application's schema to `padhai_app_db`:

```bash
psql -U postgres -d padhai_app_db -f database/postgre/schemas/schema.sql
```

## 4. Seeding Data (Optional)

To add initial test users:
```bash
psql -U postgres -d padhai_app_db -f database/postgre/seeds/01_users.sql
```

## 5. Verifying the Setup

You can verify that the tables were created correctly by listing them:

1.  **Connect to the database:**
    ```bash
    psql -U postgres -d padhai_app_db
    ```

2.  **List tables:**
    Once inside the `psql` shell:
    ```sql
    \dt
    ```

Your database is now set up and ready for the backend services to connect to it.
