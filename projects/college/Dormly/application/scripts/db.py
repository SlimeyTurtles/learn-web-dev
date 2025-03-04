import mysql.connector
import json

def connection():
    with open("scripts/config.json") as config_file:
        config = json.load(config_file)

    db_config = {
        "host": config["MYSQL_HOST"],
        "user": config["MYSQL_USER"],
        "password": config["MYSQL_PASSWORD"],
        "database": config["MYSQL_DB"]
    }


    return mysql.connector.connect(**db_config)


