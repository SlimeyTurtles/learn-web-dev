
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

def get_username_by_id(conn, user_id):
    cursor = conn.cursor()
    cursor.execute("SELECT username FROM Users WHERE user_id = %s;", (user_id,))
    result = cursor.fetchone()
    return result[0] if result[0] is not None else "Anonymous"

def get_pic_by_id(conn, user_id):
    cursor = conn.cursor()
    cursor.execute("SELECT profile_pic FROM Users WHERE user_id = %s;", (user_id,))
    result = cursor.fetchone()
    return result[0] if result[0] is not None else "profiles/frog3.jpg"



def get_listing_info(conn, listing_id):
    cursor = conn.cursor()
    cursor.execute("""
        SELECT seller, title, item_description, price, image_path
        FROM Listings
        WHERE listing_id = %s;
    """, (listing_id,))

    result = cursor.fetchone()

    if result:
        return {
            "seller": result[0],
            "title": result[1],
            "description": result[2],
            "price": result[3],
            "image_url": result[4]  # usually 'images/foo.jpg'
        }
    else:
        return None




def get_all_messages_from_id(conn, user_id):
    cursor = conn.cursor()

    cursor.execute("""
            SELECT *
            FROM csc648_db.Messages 
            WHERE sender = %s OR receiver = %s
            ORDER BY created_at ASC;
        """, (user_id, user_id))

    return cursor.fetchall()


def get_contacts_list(conn, user_id, messages):
    contacts = []

    for message in messages:

        other_person_id = message[1] if message[1] != user_id else message[2]

        current_message = {
            "id": str(len(contacts) + 1),
            "name": get_username_by_id(conn, other_person_id),
            "user_id": other_person_id,
            "profile_pic": get_pic_by_id(conn,other_person_id).replace('static/', ''),
            "item_number": message[3],
            "item_title": get_listing_info(conn, message[3])['title'],
            "preview": message[5],
            "time": message[4]
        }

        all_ready_in = False
        for contact in contacts:

            if contact["user_id"] == current_message["user_id"] and \
                    contact["item_number"] == current_message["item_number"]:
                all_ready_in = True

                contact["time"] = message[4]
                break

        if not all_ready_in:
            contacts.append(current_message)

    return contacts


if __name__ == '__main__':
    print('Running DB file...')

