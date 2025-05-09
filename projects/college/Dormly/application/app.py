import os
from flask import Flask, abort, json, render_template, jsonify, request, redirect, session
from sqlalchemy.testing.pickleable import User
from werkzeug.security import generate_password_hash, check_password_hash
import scripts.db as db
from events import sfsu_events
from data.messages import messages_data, contacts_data 
import re

print('from app')

app = Flask(__name__)
app.secret_key = 'temp'
conn = db.setup(app)

# Load team data from JSON file
def load_team_data():
    with open('./data/team.json') as f:
        return json.load(f)

team_data = load_team_data()

# Routes
@app.context_processor
def inject_user():
    return dict(user_logged_in='user_id' in session, current_user_email=session.get('email'))

@app.route('/terms')
def terms():
    return render_template('terms.html')

@app.route('/forgot-password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'POST':
        # Handle Logic for resetting the password
        return "Password has been reset"
    return render_template('forgot-password.html', user_logged_in=True)


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']

        cursor = conn.cursor()
        cursor.execute("SELECT user_id, username, password_hash FROM Users WHERE email = %s;", (email,))
        user = cursor.fetchone()

        if user and check_password_hash(user[2], password):
            session['user_id'] = user[0]  # Store user in session
            session['username'] = user[1] # to get the username
            session['email'] = email
            return redirect(f"/home/0")  # or wherever you want to redirect
        else:
            return render_template('login.html', error="Invalid credentials")

    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect('/login')

# Helper Function to determine if the registering users email ends with '@sfsu'
def is_valid_sfsu_email(email):
    return email.endswith('@sfsu.edu')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']
        password_hash = generate_password_hash(password)
        username = request.form['username']

        terms_accepted = request.form.get('terms')

        if not is_valid_sfsu_email(email):
            return render_template('register.html', error="Please use a valid SFSU email address.")
        if not terms_accepted:
            return render_template('register.html', error="You must accept the terms and conditions.")

        cursor = conn.cursor()
        try:
            cursor.execute("INSERT INTO Users (email,username, password_hash) VALUES (%s,%s, %s);", (email,username, password_hash))
            conn.commit()
            return redirect('/login')
        except Exception as e:
            print("Registration error:", e)
            return render_template('register.html', error="Email already registered")

    return render_template('register.html')

    

    #if request.method == 'POST':
    #    # Handle form submission (e.g., authenticate user)
    #    email = request.form['email']
    #    password = request.form['password']
    #    terms_accepted = request.form.get('terms')
#
    #    # Check for email validation
    #    if not is_valid_sfsu_email(email):
    #        abort(400, description="Email must be an sfsu.edu address.")
#
    #    # Check for terms validation
    #    if not terms_accepted:
    #        abort(400, description="You must accept the terms and conditions.")
    #
    #    # Add logic for authenticating the user here
    #    return "Login successful"  # Replace with redirect or error message
#
    #return render_template('register.html')

@app.route('/about/<name>')
def about_member(name):
    member = team_data[name]
    if member:
        return render_template("about.html", member=member, user_logged_in=True)
    else:
        abort(404)

@app.route('/friends')
def messages():
    dummy_listing = {
        "title": "Nice Book",
        "description": "Really nice book. Only used on weekends.",
        "price": 120.00,
        "image_url": "images/book.jpg" 
    }
    return render_template("messages.html",
                           contacts=contacts_data,
                           listing=dummy_listing,
                           user_logged_in=True
                          )

@app.route('/messages/<int:message_id>')
def messages_with_id(message_id):
    dummy_listing = {
        "title": "Nice Book",
        "description": "Really nice book. Only used on weekends.",
        "price": 120.00,
        "image_url": "images/book.jpg" 
    }

    return render_template("messages.html",
                           contacts=contacts_data,
                           contact=contacts_data[message_id-1],
                           messages=messages_data[str(message_id)],
                           listing=dummy_listing,
                           user_logged_in=True
                           )

@app.route('/listing/<int:listing_id>')
def listing(listing_id):
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM Listings WHERE listing_id = %s;", (listing_id,))
    row = cursor.fetchone()

    if row:
        columns = [desc[0] for desc in cursor.description]
        listing = dict(zip(columns, row))

        # Adds the not found image if the image path is not found
        image_path = os.path.join('static', listing["image_path"])

        if not os.path.isfile(image_path):
            listing["image_path"] = os.path.join('images', 'notfound.png')

        return render_template("listing.html", item=listing, user_logged_in=True)
    else:
        abort(404)

@app.route('/create-listing', methods=['GET', 'POST'])
def create_listing():
    if request.method == 'POST':
        try:
            # Form data
            title = request.form['title']
            price = float(request.form['price'])
            description = request.form['description']
            location = request.form['location']
            category = request.form['tags']
            seller = "example@sfsu.edu"  # Replace with session-based user
            is_sold = 0
            image_path = '/static/images/notfound.png'
            # Hold off on Image handling
            # image_file = request.files['image']
            # if image_file and image_file.filename:
            #     filename = secure_filename(image_file.filename)
            #     upload_dir = os.path.join('static', 'images')
            #     os.makedirs(upload_dir, exist_ok=True)
            #     image_path = os.path.join('uploads', filename)  # store relative path
            #     image_file.save(os.path.join('static', image_path))
            # else:
            #     image_path = 'images/notfound.png'  # default fallback if needed

            # Save to DB
            cursor = conn.cursor()
            query = """
                    INSERT INTO Listings (category, seller, title, item_description, price, image_path, created_at, is_sold)
                    VALUES (%s, %s, %s, %s, %s, %s, NOW(), %s)
                """
            cursor.execute(query, (1, 1, title, description, price, image_path, is_sold))
            conn.commit()
            cursor.close()

            return redirect('/home/0')

        except Exception as e:
            print("Error creating listing:", e)
            return "An error occurred while creating the listing.", 500

    return render_template("create-listing.html", user_logged_in=True)

@app.route('/mark-sold/<int:listing_id>', methods=['POST'])
def mark_sold(listing_id):
    cursor = conn.cursor()
    cursor.execute("UPDATE Listings SET is_sold = TRUE WHERE listing_id = %s", (listing_id,))
    conn.commit()
    cursor.close()
    return redirect(request.referrer or '/')


@app.route("/settings", methods=["GET", "POST"])
def settings():
    if "user_id" not in session:
        return redirect('/login')

    user_id = session["user_id"]

    if request.method == 'POST':
        # Get form data
        email = request.form['email']
        username = request.form['username']
        password = request.form['password']

        # Use current session values if fields are empty
        if not email:
            email = session["email"]
        if not username:
            username = session["username"]

        cursor = conn.cursor()

        if password:
            password_hashed = generate_password_hash(password)
            update_query = """
                UPDATE Users 
                SET email = %s, username = %s, password_hash = %s
                WHERE user_id = %s
            """
            cursor.execute(update_query, (email, username, password_hashed, user_id))
            session["password_hash"] = password_hashed  # Update session
        else:
            update_query = """
                UPDATE Users 
                SET email = %s, username = %s
                WHERE user_id = %s
            """
            cursor.execute(update_query, (email, username, user_id))

        conn.commit()
        cursor.close()

        # Update session values
        session["email"] = email
        session["username"] = username

        return redirect('/settings')

    return render_template("settings.html", user=user_id, user_logged_in=True)

# SEARCH AND HOME FUNCTIONS

# Helper Function for ensuring not more than 40 characters

def validate_search_query(query):
    if len(query) > 40:
        return None
    # This allows letters, numbers, and spaces ONLY
    if not re.fullmatch(r'[A-Za-z0-9 ]*', query): 
        return None
    return query.strip()

@app.route('/search/<search>')
def search_without_category(search):
    validated_search = validate_search_query(search)
    if validated_search is None:
        return jsonify({"error": "Invalid search input"}), 400
    
    cursor = conn.cursor()
    search_pattern = f"%{validated_search}%"
    cursor.execute("SELECT * FROM Listings WHERE title LIKE %s OR item_description LIKE %s;", (search_pattern, search_pattern))
    rows = cursor.fetchall()

    columns = [desc[0] for desc in cursor.description]

    listings = [dict(zip(columns, row)) for row in rows]

    return jsonify(listings)

@app.route('/search_with_category/<int:category_id>/<search>')
def search_with_category(category_id, search):
    validated_search = validate_search_query(search)
    if validated_search is None:
        return jsonify({"error": "Invalid search input"}), 400
    
    cursor = conn.cursor()

    if validated_search:
        query = """
            SELECT * FROM Listings
            WHERE category = %s AND (title LIKE %s OR item_description LIKE %s);
        """
        search_pattern = f"%{validated_search}%"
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
    return home_search_with_category(0, "")

@app.route('/home/<int:category_id>')
def home_search_only_category(category_id):
    return home_search_with_category(category_id, "")


@app.route('/home/<int:category_id>/<search>')
def home_search_with_category(category_id, search):
    events = sfsu_events()
    # Adds the category id (enum where 0 is all categories)
    if category_id == 0:
        catalog_items = search_without_category(search).get_json()
    else:
        catalog_items = search_with_category(category_id, search).get_json()

    # Adds the not found image if the image path is not found
    for item in catalog_items:
        image_path = os.path.join('static', item["image_path"])

        if not os.path.isfile(image_path):
            item["image_path"] = os.path.join('images', 'notfound.png')

    return render_template('index.html', 
                            catalog_items=catalog_items, 
                            search=search, 
                            category_id=category_id, 
                            item_count=len(catalog_items),
                            events=events,
                            user_logged_in=True
                           )

@app.route('/popular')
def popular():
    category_id = 0
    search = "a"

    events = sfsu_events()
    # Adds the category id (enum where 0 is all categories)
    if category_id == 0:
        catalog_items = search_without_category(search).get_json()
    else:
        catalog_items = search_with_category(category_id, search).get_json()

    # Adds the not found image if the image path is not found
    for item in catalog_items:
        image_path = os.path.join('static', item["image_path"])

        if not os.path.isfile(image_path):
            item["image_path"] = os.path.join('images', 'notfound.png')

    return render_template('index.html', 
                            catalog_items=catalog_items, 
                            search=search, 
                            category_id=category_id, 
                            item_count=len(catalog_items),
                            events=events,
                            user_logged_in=True
                           )

@app.route('/saved')
def saved():
    category_id = 0
    search = "w"

    catalog_items = search_without_category(search).get_json()

    # Adds the not found image if the image path is not found
    for item in catalog_items:
        image_path = os.path.join('static', item["image_path"])

        if not os.path.isfile(image_path):
            item["image_path"] = os.path.join('images', 'notfound.png')

    return render_template('saved.html', 
                            catalog_items=catalog_items, 
                            search=search, 
                            category_id=category_id, 
                            item_count=len(catalog_items),
                            user_logged_in=True
                           )

    
@app.route('/test_unregistered')
def test_unregistered():
    events = sfsu_events()
    # Adds the category id (enum where 0 is all categories)
    catalog_items = search_without_category("").get_json()

    # Adds the not found image if the image path is not found
    for item in catalog_items:
        image_path = os.path.join('static', item["image_path"])

        if not os.path.isfile(image_path):
            item["image_path"] = os.path.join('images', 'notfound.png')

    return render_template('index.html', 
                            catalog_items=catalog_items, 
                            search="", 
                            category_id=0, 
                            item_count=len(catalog_items),
                            events=events,
                            user_logged_in=False
                           )

@app.route('/event_test')
def show_events():
    events = sfsu_events()
    return render_template('components/sfsu_events.html', events=events)

if __name__ == "__main__":
    # build_tailwind()
    app.run(debug=True)
