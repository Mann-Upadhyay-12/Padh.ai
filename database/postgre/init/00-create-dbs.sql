CREATE DATABASE padhai_app_db;
CREATE DATABASE padhai_analytics_db;
CREATE DATABASE padhai_events_db;

\connect padhai_app_db
\i /docker-entrypoint-initdb.d/appdb.sql

\connect padhai_analytics_db
\i /docker-entrypoint-initdb.d/analyticsdb.sql

\connect padhai_events_db
\i /docker-entrypoint-initdb.d/eventdb.sql
