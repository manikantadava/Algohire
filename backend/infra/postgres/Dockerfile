FROM postgres:13

ENV POSTGRES_DB=video_processing
ENV POSTGRES_USER=video_user
ENV POSTGRES_PASSWORD=video_password

COPY ./db/init/postgres-init.sql /docker-entrypoint-initdb.d/001_init.sql
COPY ./db/seeds/seed.sql /docker-entrypoint-initdb.d/002_seed.sql

EXPOSE 5432