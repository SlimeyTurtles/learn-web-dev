from flask_mysqldb import MySQL
import json

def setup(app):
    with open("scripts/config.json") as config_file:
        config = json.load(config_file)

    app.config['MYSQL_HOST'] = config["MYSQL_HOST"]
    app.config['MYSQL_USER'] = config["MYSQL_USER"]
    app.config['MYSQL_PASSWORD'] = config["MYSQL_PASSWORD"]
    app.config['MYSQL_DB'] = config["MYSQL_DB"]

    return MySQL(app)


