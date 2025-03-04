from flask import Flask, abort, json, render_template, jsonify
import subprocess

import scripts.db as db

print('from app')

app = Flask(__name__)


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




@app.route('/db_test')
def db_test():
    conn = db.connection()
    cursor = conn.cursor(dictionary=True)  # Fetch rows as dictionaries
    cursor.execute("SELECT * FROM about_me")  # Replace with your table name
    users = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify(users)

if __name__ == "__main__":
    app.run(debug=True)
