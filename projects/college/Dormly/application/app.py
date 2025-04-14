from flask import Flask, abort, json, render_template, jsonify, request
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

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        # Handle form submission (e.g., authenticate user)
        email = request.form['email']
        password = request.form['password']
        # Add logic for authenticating the user here
        return "Login successful"  # Replace with redirect or error message

    return render_template('login.html')

@app.route('/about/<name>')
def about_member(name):
    member = team_data[name]
    if member:
        return render_template("about.html", member=member)
    else:
        abort(404)

# Tailwind CSS build command

# def build_tailwind():
#     try:
#         subprocess.run(
#             ["./node_modules/.bin/tailwindcss", "-i", "./static/styles/style.css", "-o", "./static/styles/output.css", "--minify"],
#             check=True,
#             shell =True
#         )
#         print("✅ Tailwind CSS built successfully!")
#     except subprocess.CalledProcessError as e:
#         print(f"❌ Error building Tailwind CSS: {e}")

@app.route('/search/<search>')
def search_without_category(search):
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM Listings WHERE title LIKE '%{search}%' OR item_description LIKE '%{search}%';")
    rows = cursor.fetchall()

    # Get column names
    columns = [desc[0] for desc in cursor.description]

    # Convert to list of Listings
    listings = [dict(zip(columns, row)) for row in rows]

    return jsonify(listings)

@app.route('/search_with_category/<int:category_id>/<search>')
def search_with_category(category_id, search):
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

@app.route('/')
def home():
    catalog_items = search_without_category("").get_json()
    return render_template('index.html', catalog_items=catalog_items, search="", item_count=len(catalog_items))

@app.route('/home/<int:category_id>')
def home_search_only_category(category_id):

    search = ""

    if category_id == 0:
        catalog_items = search_without_category(search).get_json()
    else:
        catalog_items = search_with_category(category_id, search).get_json()

    return render_template('index.html', catalog_items=catalog_items, search=search, item_count=len(catalog_items))


@app.route('/home/<int:category_id>/<search>')
def home_search_with_category(category_id, search):

    if category_id == 0:
        catalog_items = search_without_category(search).get_json()
    else:
        catalog_items = search_with_category(category_id, search).get_json()

    return render_template('index.html', catalog_items=catalog_items, search=search, item_count=len(catalog_items))

if __name__ == "__main__":
    # build_tailwind()
    app.run(debug=True)
