#!/bin/sh
set -eu

psql \
    -v ON_ERROR_STOP=1 \
    --username "$POSTGRES_USER" \
    --dbname "$POSTGRES_DB" \
    -v app_user="$DB_USER" \
    -v app_password="$DB_PASSWORD" \
    -v db_name="$POSTGRES_DB" <<'SQL'

CREATE ROLE :"app_user"
    WITH LOGIN
    PASSWORD :'app_password'
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOREPLICATION
    NOBYPASSRLS;

ALTER DATABASE :"db_name" OWNER TO :"app_user";

SQL
