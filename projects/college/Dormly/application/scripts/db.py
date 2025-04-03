
from sshtunnel import SSHTunnelForwarder
import pymysql

import json

def setup(app):
    with open("scripts/config.json") as config_file:
        config = json.load(config_file)

    try:
        # Try local connection first
        conn = pymysql.connect(
            host="127.0.0.1",
            user=config["MYSQL_USER"],
            password=config["MYSQL_PASSWORD"],
            db=config["MYSQL_DB"],
            connect_timeout=2  # short timeout for local failover
        )
        print("Connected locally to MySQL")
        app.config['MYSQL_CONN'] = conn
        return conn

    except Exception as local_error:

        server = SSHTunnelForwarder(
            (config["SSH_HOST"], 22),
            ssh_username=config["SSH_USERNAME"],
            ssh_pkey=config["SSH_KEY_FILE"],
            remote_bind_address=('127.0.0.1', 3306)
        )
        server.start()

        # Save the tunnel info to the app for later use or cleanup
        app.config['SSH_TUNNEL'] = server

        # Setup pymysql connection info with forwarded port
        app.config['MYSQL_CONN'] = pymysql.connect(
            host='127.0.0.1',
            port=server.local_bind_port,
            user=config["MYSQL_USER"],
            password=config["MYSQL_PASSWORD"],
            db=config["MYSQL_DB"]
        )

        return app.config['MYSQL_CONN']



if __name__ == '__main__':
    print('Running DB file...')

