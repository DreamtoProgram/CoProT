import ssl
import pymysql
from Backend.config import (
    DB_HOST,
    DB_PORT,
    DB_USER,
    DB_PASSWORD,
    DB_DATABASE,
    DB_SSL,
    DB_SSL_CA
)

def get_db():
    db = get_connection()

    try:
        yield db  # get database connection and give it to the endpoint and wait until the endpoint fineshes it's operation..
    finally:
        db.close()


def get_connection():
    conn_kwargs = {
        "host": DB_HOST,
        "port": DB_PORT,
        "user": DB_USER,
        "password": DB_PASSWORD,
        "database": DB_DATABASE,
        "cursorclass": pymysql.cursors.DictCursor
    }

    # Enable TLS/SSL automatically when DB_SSL=true (required by TiDB Cloud & managed MySQL).
    if DB_SSL:
        if DB_SSL_CA:
            conn_kwargs["ssl"] = {"ca": DB_SSL_CA}
        else:
            conn_kwargs["ssl"] = ssl.create_default_context()

    return pymysql.connect(**conn_kwargs)
