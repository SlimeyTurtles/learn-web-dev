from flask import Flask, abort, json, render_template, jsonify
import subprocess

import scripts.db as db

print('from app')

app = Flask(__name__)

conn = db.setup(app)

# Load team data from JSON file
def load_team_data():
    with open('./data/team.json') as f:
        return json.load(f)

team_data = load_team_data()

# Routes

@app.route('/about/<name>')
def about_member(name):
    member = team_data[name]
    if member:
        return render_template("about.html", member=member)
    else:
        abort(404)

# Tailwind CSS build command

def build_tailwind():
    try:
        subprocess.run(
            ["./node_modules/.bin/tailwindcss", "-i", "./static/styles/style.css", "-o", "./static/styles/output.css", "--minify"],
            check=True,
            shell =True
        )
        print("✅ Tailwind CSS built successfully!")
    except subprocess.CalledProcessError as e:
        print(f"❌ Error building Tailwind CSS: {e}")

@app.route('/db_test_search/<search>/<category>')
def search_with_categories(search, category):
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM Listings WHERE category = '%{category}%' AND title LIKE '%{search}%' OR item_description LIKE '%{search}%';")
    rows = cursor.fetchall()

    # Get column names
    columns = [desc[0] for desc in cursor.description]

    # Convert to list of Listings
    listings = [dict(zip(columns, row)) for row in rows]

    return jsonify(listings)


@app.route('/db_test_search/<search>')
def db_test(search):
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM Listings WHERE title LIKE '%{search}%' OR item_description LIKE '%{search}%';")
    rows = cursor.fetchall()

    # Get column names
    columns = [desc[0] for desc in cursor.description]

    # Convert to list of Listings
    listings = [dict(zip(columns, row)) for row in rows]

    return jsonify(listings)


from flask import request, jsonify

@app.route('/db_test_search_cat/<int:category_id>')
def db_test_cat(category_id):
    search = request.args.get('search', default=None, type=str)
    cursor = conn.cursor()

    if search:
        query = """
            SELECT * FROM Listings
            WHERE category = %s AND (title LIKE %s OR item_description LIKE %s);
        """
        search_pattern = f"%{search}%"
        cursor.execute(query, (category_id, search_pattern, search_pattern))
    else:
        query = "SELECT * FROM Listings WHERE category = %s;"
        cursor.execute(query, (category_id,))

    rows = cursor.fetchall()
    columns = [desc[0] for desc in cursor.description]
    listings = [dict(zip(columns, row)) for row in rows]

    return jsonify(listings)

@app.route('/db_test_cat')
def db_get_cat():
    '''
    :return: All the different cats in the database
    '''
    cursor = conn.cursor()
    cursor.execute("SELECT DISTINCT category FROM Listings;")
    rows = cursor.fetchall()

    # Extract categories from rows
    categories = [row[0] for row in rows]

    return {"categories": categories} # gives: "categories": [1, 2, 3, 4, 5]
    #return categories #gives [1, 2, 3, 4, 5]

@app.route('/')
def home():
    catalog_items = db_test("").get_json()
    return render_template('index.html', catalog_items=catalog_items, search="")

@app.route('/search/<search>')
def home_search(search):
    catalog_items = db_test(search).get_json()
    return render_template('index.html', catalog_items=catalog_items, search=search)

if __name__ == "__main__":
    # build_tailwind()
    app.run(debug=True)
