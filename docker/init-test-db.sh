#!/usr/bin/env bash
set -euo pipefail

# Runs once when the postgres container's data volume is first created
# (docker-entrypoint-initdb.d convention). Gives tests their own database
# on the same instance so `npm test` locally never touches dev's data —
# the mistake that polluted the banking-system project's dev DB.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
  CREATE DATABASE shortener_test;
EOSQL
