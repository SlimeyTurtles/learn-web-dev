from flask import Flask, abort, json, render_template, jsonify
import subprocess

import scripts.db as db

print('from app')

app = Flask(__name__)
<<<<<<< Updated upstream

=======
conn = db.setup(app)
>>>>>>> Stashed changes

# Load team data from JSON file
def load_team_data():
    with open('data/team.json') as f:
        return json.load(f)

team_data = load_team_data()


# Routes
@app.route('/')
def home():
   return render_template('index.html')

@app.route('/about/<name>')
def about_member(name):
    member = team_data[name]
    if member:
        return render_template("about.html", member=member)
    else:
        abort(404)




<<<<<<< Updated upstream
@app.route('/db_test')
def db_test():
    conn = db.connection()
    cursor = conn.cursor(dictionary=True)  # Fetch rows as dictionaries
    cursor.execute("SELECT * FROM about_me")  # Replace with your table name
    users = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(users)
=======
@app.route('/db_test_search/<search>')
def db_test(search):
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM Listings WHERE title LIKE '%{search}%' OR item_description LIKE '%{search}%';")
    rows = cursor.fetchall()

    # Optional: Get column names
    columns = [desc[0] for desc in cursor.description]

    # Convert to list of dictionaries
    listings = [dict(zip(columns, row)) for row in rows]

    return listings


@app.route('/db_test_search_cat/<search>')
def db_test_cat(search):
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM Listings WHERE title LIKE '%{search}%' OR item_description LIKE '%{search}%';")
    rows = cursor.fetchall()

    # Optional: Get column names
    columns = [desc[0] for desc in cursor.description]

    # Convert to list of dictionaries
    listings = [dict(zip(columns, row)) for row in rows]

    return listings



@app.route('/db_test_cat')
def db_get_cat():
    '''
    :return: All the diffrent cats in the database
    '''
    cursor = conn.cursor()
    #cursor.execute(f"SELECT * FROM Listings WHERE title LIKE '%{search}%' OR item_description LIKE '%{search}%';")
    rows = cursor.fetchall()

    # Optional: Get column names
    columns = [desc[0] for desc in cursor.description]

    # Convert to list of dictionaries
    listings = [dict(zip(columns, row)) for row in rows]

    return listings

>>>>>>> Stashed changes

if __name__ == "__main__":
    app.run(debug=True)
