import os
from flask import Flask, abort, flash, json, render_template, jsonify, request, redirect, session
from sqlalchemy.testing.pickleable import User
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from datetime import datetime
import time

import scripts.db as db
from events import sfsu_events
from data.messages import messages_data, contacts_data 
import re

print('from app')

app = Flask(__name__)
app.secret_key = 'temp'
conn = db.setup(app)
print('Successfully Loaded database!')


# Load team data from JSON file
def load_team_data():
    with open('./data/team.json') as f:
        return json.load(f)
    
def clean_catalog_items(catalog_items):
    for item in catalog_items:
        image_path = os.path.join('static', item["image_path"])

        if not os.path.isfile(image_path):
            item["image_path"] = os.path.join('images', 'notfound.png')

        if 'created_at' in item:
            # Check if 'created_at' is already a datetime object
            if isinstance(item["created_at"], datetime):
                created_at = item["created_at"]
            else:
                # Adjust the format to match the 'Sat, 10 May 2025 07:45:50 GMT' structure
                created_at = datetime.strptime(item["created_at"], '%a, %d %b %Y %H:%M:%S GMT')
                
            days_ago = (datetime.now() - created_at).days

            if days_ago <= 0:
                item['days_ago'] = "Today"
            elif days_ago == 1:
                item['days_ago'] = "Yesterday"
            else:
                item['days_ago'] = f"{days_ago} Days Ago"
        else:
            item['days_ago'] = None  # If no 'created_at' field, set to None
    
    return catalog_items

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
        cursor.execute("SELECT user_id, username, password_hash, profile_pic FROM Users WHERE email = %s;", (email,))
        user = cursor.fetchone()

        if user and check_password_hash(user[2], password):
            session['user_id'] = user[0]
            session['username'] = user[1]
            session['email'] = email
            session['profile_pic'] = user[3]  # Add profile_pic to session
            return redirect(f"/home/0")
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
        username = request.form['username']
        password = request.form['password']
        confirm_password = request.form['confirm_password']
        terms_accepted = request.form.get('terms')

        # Validation checks
        if not is_valid_sfsu_email(email):
            return render_template('register.html', error="Please use a valid SFSU email address.")
        if not terms_accepted:
            return render_template('register.html', error="You must accept the terms and conditions.")
        if len(password) < 6:
            return render_template('register.html', error="Password must be at least 6 characters.")
        if password != confirm_password:
            return render_template('register.html', error="Passwords do not match.")

        password_hash = generate_password_hash(password)
        default_profile_pic = 'static/profiles/frog3.jpg'

        max_retries = 3
        for attempt in range(max_retries):
            try:
                print(f'Trying to add to database (Attempt {attempt + 1})...')
                with conn.cursor() as cursor:
                    cursor.execute(
                        "INSERT INTO Users (email, username, password_hash, profile_pic) VALUES (%s, %s, %s, %s);",
                        (email, username.strip(), password_hash, default_profile_pic)
                    )
                conn.commit()
                print('Registration successful!')
                return redirect('/login')
            except Exception as e:
                conn.rollback()
                print(f"Registration error on attempt {attempt + 1}: {e}")
                if 'Lock wait timeout' in str(e):
                    time.sleep(1)  # brief pause before retry
                    continue
                return render_template('register.html', error="Email or username may already be registered.")

        # If all attempts fail
        return render_template('register.html', error="Server is busy. Please try again in a moment.")

    return render_template('register.html')

@app.route('/about/<name>')
def about_member(name):
    member = team_data[name]
    if member:
        return render_template("about.html", member=member, user_logged_in=True)
    else:
        abort(404)

@app.route('/friends')
def messages():

    if 'user_id' not in session:
        return redirect('/login')

    current_user_id = session['user_id']

    all_messages = db.get_all_messages_from_id(conn, current_user_id)
    contacts = db.get_contacts_list(conn, current_user_id, all_messages)

    return render_template("messages.html",
                           contacts=contacts,
                           listing=None,
                           user_logged_in=True)

@app.route('/messages/<int:message_id>', methods=['GET', 'POST'])
def messages_with_id(message_id):

    if 'user_id' not in session:
        return redirect('/login')

    current_user_id = session['user_id']
    cursor = conn.cursor()
    all_messages = db.get_all_messages_from_id(conn, current_user_id)
    contacts = db.get_contacts_list(conn, current_user_id, all_messages)

    current_contact = None
    if message_id == 0:
        current_contact = contacts[-1]

    else:
        for contact in contacts:
            if contact['id'] == str(message_id):
                current_contact =contact
                break

    #print("DEBUG: message_id =", message_id)
    #print("DEBUG: Available contact IDs:", [contact['id'] for contact in contacts])

    if not current_contact:
        flash("Invalid conversation.")
        return redirect('/friends')  # or wherever makes sense

    messages_data = []

    for message in all_messages:
        if message[3] == current_contact['item_number'] and \
                (message[1] == current_contact["user_id"] or\
                message[2] == current_contact["user_id"]):

            message_type = 'user' if message[1] == current_user_id else 'other'

            messages_data.append({
                "text": message[5],
                "sender": message_type
            })

    #if not messages_data:
    #    welcome_message = "Hi there! Just reaching out to start a conversation."
    #    item_id = current_contact["item_number"]
#
    #    cursor.execute("""
    #            INSERT INTO Messages (sender, receiver, item, content, created_at)
    #            VALUES (%s, %s, %s, %s, NOW());
    #        """, (current_user_id, current_contact["user_id"], item_id, welcome_message))
    #    conn.commit()
#
    #    # Append this message to messages_data manually
    #    messages_data.append({
    #        "text": welcome_message,
    #        "sender": "user"
    #    })

    listing = db.get_listing_info(conn, current_contact["item_number"])
    #print("Seller ID in listing:", listing["seller"])

    if request.method == 'POST':
        content = request.form['content']
        item_id = current_contact["item_number"]

        cursor.execute("""
                INSERT INTO Messages (sender, receiver, item, content, created_at)
                VALUES (%s, %s, %s, %s, NOW());
            """, (current_user_id, current_contact["user_id"], item_id, content))
        conn.commit()
        return redirect(f'/messages/{message_id}')

    return render_template("messages.html",
                           contacts=contacts,
                           contact=current_contact,
                           messages=messages_data,
                           listing=listing,
                           user_logged_in=True
                           )

@app.route('/start-convo/<int:listing_id>', methods=['POST'])
def start_conversation(listing_id):
    if 'user_id' not in session:
        return redirect('/login')

    current_user_id = session['user_id']
    cursor = conn.cursor()

    # Step 1: Get the seller for this listing
    cursor.execute("SELECT seller FROM Listings WHERE listing_id = %s", (listing_id,))
    result = cursor.fetchone()
    if not result:
        abort(404)
    seller_id = result[0]

    if seller_id == current_user_id:
        return "You cannot message yourself.", 400

    # Step 2: Check if message already exists for this user/listing
    cursor.execute("""
        SELECT message_id FROM Messages 
        WHERE sender = %s AND receiver = %s AND item = %s
        LIMIT 1
    """, (current_user_id, seller_id, listing_id))
    message = cursor.fetchone()

    # Step 3: Send a default message if none exist
    if not message:
        cursor.execute("""
            INSERT INTO Messages (sender, receiver, item, content, created_at)
            VALUES (%s, %s, %s, %s, NOW())
        """, (current_user_id, seller_id, listing_id, "Hi, I’m interested in your listing!"))
        conn.commit()

    # Step 4: Redirect to the conversation
    return redirect(f"/messages/0")


@app.route('/rate/<int:seller_id>', methods=['POST'])
def rate_seller(seller_id):
    buyer_id = session.get('user_id')
    rating = int(request.form['rating'])
    comments = request.form.get('comments', '')

    # Safety check: make sure the seller exists
    cursor = conn.cursor()
    cursor.execute("SELECT 1 FROM Users WHERE user_id = %s", (seller_id,))
    if not cursor.fetchone():
        flash("Invalid seller.")
        return redirect("/home/0")

    # Prevent rating yourself
    if buyer_id == seller_id:
        flash("You can't rate yourself.")
        return redirect("/friends")

    try:
        cursor.execute("""
            INSERT INTO Reviews (buyer, seller, rating, comments)
            VALUES (%s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE
            rating = VALUES(rating),
            comments = VALUES(comments),
            created_at = CURRENT_TIMESTAMP;
        """, (buyer_id, seller_id, rating, comments))
        conn.commit()
        flash("Rating submitted.")
    except Exception as e:
        conn.rollback()
        flash(f"Error saving rating: {e}")
    
    return redirect("/friends")

@app.route('/listing/<int:listing_id>')
def listing(listing_id):
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM Listings WHERE listing_id = %s;", (listing_id,))
    row = cursor.fetchone()

    if row:
        columns = [desc[0] for desc in cursor.description]
        listing = dict(zip(columns, row))

        cursor.execute("""
            SELECT ROUND(AVG(rating), 1) AS avg_rating, COUNT(*) AS review_count
            FROM Reviews
            WHERE seller = %s;
        """, (listing["seller"],))
        rating_row = cursor.fetchone()
        avg_rating = rating_row[0] if rating_row[0] else 0
        review_count = rating_row[1]

        listing["avg_rating"] = avg_rating
        listing["review_count"] = review_count
        listing["username"] = db.get_username_by_id(conn,listing["seller"])
        listing["profile_pic"] = db.get_pic_by_id(conn,listing["seller"])

        # Image fallback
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
            # Get form inputs
            title = request.form['title']
            price = float(request.form['price'])
            description = request.form['description']
            category = request.form['tags']

            # Map category to ID
            tag_to_id = {
                'Rent': 1,
                'Furniture': 2,
                'Clothes': 3,
                'Electronics': 4,
                'Entertainment': 5,
                'Events': 6
            }
            category_id = tag_to_id.get(category)
            if category_id is None:
                flash("Invalid category selected.", "error")
                return "Invalid category selected.", 400

            seller = session['user_id']
            is_sold = 0
            is_approved = 0

            # Handle image upload
            image_file = request.files.get('image')
            image_path = 'images/default.jpg'  # fallback image path

            if image_file and image_file.filename:
                filename = secure_filename(image_file.filename)

                if filename.lower().endswith(('.jpg', '.jpeg')):
                    upload_dir = os.path.join('static', 'images')
                    os.makedirs(upload_dir, exist_ok=True)

                    saved_path = os.path.join(upload_dir, filename)
                    image_file.save(saved_path)

                    # Store image path using forward slash for URL compatibility
                    image_path = f'images/{filename}'
                else:
                    flash("Only .jpg or .jpeg files are allowed.", "error")
                    return "Only .jpg or .jpeg files are allowed.", 400
            else:
                flash("Image upload is required.", "error")
                return "Image upload is required.", 400

            # Save listing to database
            cursor = conn.cursor()
            query = """
                INSERT INTO Listings (category, seller, title, item_description, price, image_path, created_at, is_sold, is_approved)
                VALUES (%s, %s, %s, %s, %s, %s, NOW(), %s, %s)
            """
            cursor.execute(query, (category_id, seller, title, description, price, image_path, is_sold, is_approved))
            conn.commit()
            cursor.close()

            flash("Listing created successfully!", "success")
            return redirect('/home/0')

        except Exception as e:
            conn.rollback()
            print("Error creating listing:", e)
            flash("An error occurred while creating the listing.", "error")
            return "Error creating listing", 500

    return render_template('create-listing.html')

@app.route('/edit/<int:listing_id>', methods=['GET'])
def edit_listing(listing_id):
    if 'user_id' not in session:
        return redirect('/login')

    cursor = conn.cursor()
    cursor.execute("SELECT * FROM Listings WHERE listing_id = %s;", (listing_id,))
    row = cursor.fetchone()

    if row:
        columns = [desc[0] for desc in cursor.description]
        listing = dict(zip(columns, row))

        # Check if the user is the seller of the listing
        if listing["seller"] != session["user_id"]:
            abort(403)

        return render_template("edit.html", item=listing, user_logged_in=True)
    else:
        abort(404)

@app.route('/mark-sold/<int:listing_id>', methods=['POST'])
def mark_sold(listing_id):

    cursor = conn.cursor()
    cursor.execute("SELECT seller FROM Listings WHERE listing_id = %s;", (listing_id))
    row = cursor.fetchone()

    if row:
        columns = [desc[0] for desc in cursor.description]
        listing = dict(zip(columns, row))

        # Check if the user is the seller of the listing
        if listing["seller"] != session["user_id"]:
            abort(403)

        cursor.execute("UPDATE Listings SET is_sold = TRUE WHERE listing_id = %s", (listing_id,))
        conn.commit()
        cursor.close()

        flash("Listing marked as sold!", "success")

        return redirect('/my-listings')
    else:
        abort(404)

@app.route('/delete/<int:listing_id>', methods=['POST'])
def delete_listing(listing_id):

    cursor = conn.cursor()
    cursor.execute("SELECT seller FROM Listings WHERE listing_id = %s;", (listing_id,))
    row = cursor.fetchone()

    if row:
        columns = [desc[0] for desc in cursor.description]
        listing = dict(zip(columns, row))

        # Check if the user is the seller of the listing
        if listing["seller"] != session["user_id"]:
            abort(403)

        cursor.execute("DELETE FROM Listings WHERE listing_id = %s", (listing_id,))
        conn.commit()
        cursor.close()

        flash("Listing deleted successfully!", "success")

        return redirect('/my-listings')  # Redirect to the listing page (or wherever you'd like)
    else:
        abort(404)


ALLOWED_EXTENSIONS = {'jpg', 'jpeg'}
UPLOAD_FOLDER = os.path.join('static', 'profiles')

@app.route("/settings", methods=["GET", "POST"])
def settings():
    if "user_id" not in session:
        return redirect('/login')

    user_id = session["user_id"]
    success_message = None
    error_message = None

    if request.method == 'POST':
        email = request.form.get('email') or session["email"]
        username = request.form.get('username') or session["username"]
        password = request.form.get('password')
        image_file = request.files.get('image')

        cursor = conn.cursor()

        try:
            # Update email/username/password if changed
            if password:
                password_hashed = generate_password_hash(password)
                cursor.execute("""
                    UPDATE Users SET email=%s, username=%s, password_hash=%s WHERE user_id=%s
                """, (email, username, password_hashed, user_id))
                session["password_hash"] = password_hashed
            else:
                cursor.execute("""
                    UPDATE Users SET email=%s, username=%s WHERE user_id=%s
                """, (email, username, user_id))

            # Handle image upload if a file is selected
            if image_file and image_file.filename != "":
                filename = secure_filename(image_file.filename)
                file_ext = filename.rsplit('.', 1)[1].lower()

                if file_ext in {'jpg', 'jpeg'}:
                    filename = f"user_{user_id}.jpg"
                    image_path = os.path.join('static', 'profiles', filename)
                    image_file.save(image_path)

                    profile_pic_db_path = f"static/profiles/{filename}"
                    cursor.execute("UPDATE Users SET profile_pic=%s WHERE user_id=%s", (profile_pic_db_path, user_id))
                    session["profile_pic"] = profile_pic_db_path
                    success_message = "Profile updated and image uploaded successfully!"
                else:
                    error_message = "Only JPG files are allowed."
                    return render_template("settings.html", user=session, user_logged_in=True, error=error_message)

            conn.commit()
            session["email"] = email
            session["username"] = username

            if not success_message:
                success_message = "Profile updated successfully!"

        except Exception as e:
            conn.rollback()
            error_message = f"Error updating profile: {str(e)}"
        finally:
            cursor.close()

    return render_template("settings.html", user=session, user_logged_in=True, success=success_message, error=error_message)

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
    
    price_sort = request.args.get('price_sort', '')
    date_sort = request.args.get('date_sort', '')
    
    cursor = conn.cursor()
    search_pattern = f"%{validated_search}%"
    base_query = """
        SELECT * FROM Listings
        WHERE (title LIKE %s OR item_description LIKE %s)
        AND is_sold = 0 AND is_approved = 1
    """
    
    order_clauses = []
    if price_sort == 'price_asc':
        order_clauses.append("price ASC")
    elif price_sort == 'price_desc':
        order_clauses.append("price DESC")

    if date_sort == 'date_newest':
        order_clauses.append("created_at DESC") 
    elif date_sort == 'date_oldest':
        order_clauses.append("created_at ASC")

    if order_clauses:
        base_query += " ORDER BY " + ", ".join(order_clauses)
    cursor.execute(base_query, (search_pattern, search_pattern))
    rows = cursor.fetchall()

    columns = [desc[0] for desc in cursor.description]

    listings = [dict(zip(columns, row)) for row in rows]

    return jsonify(listings)

@app.route('/search_with_category/<int:category_id>/<search>')
def search_with_category(category_id, search):
    validated_search = validate_search_query(search)
    if validated_search is None:
        return jsonify({"error": "Invalid search input"}), 400

    price_sort = request.args.get('price_sort', '')
    date_sort = request.args.get('date_sort', '')

    cursor = conn.cursor()

    base_query = """
        SELECT * FROM Listings
        WHERE category = %s 
        AND (title LIKE %s OR item_description LIKE %s)
        AND is_sold = 0 AND is_approved = 1
    """
    
    order_clauses = []
    if price_sort == 'price_asc':
        order_clauses.append("price ASC")
    elif price_sort == 'price_desc':
        order_clauses.append("price DESC")

    if date_sort == 'date_newest':
        order_clauses.append("created_at DESC")  # assuming you have this column
    elif date_sort == 'date_oldest':
        order_clauses.append("created_at ASC")

    if order_clauses:
        base_query += " ORDER BY " + ", ".join(order_clauses)

    search_pattern = f"%{validated_search}%"
    cursor.execute(base_query, (category_id, search_pattern, search_pattern))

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
    price_sort = request.args.get('price_sort', '')
    date_sort = request.args.get('date_sort', '')   
    events = sfsu_events()

    catalog_items = clean_catalog_items(
        (search_without_category(search) if category_id == 0 else search_with_category(category_id, search)).get_json())

    return render_template('index.html',  
                            catalog_items=catalog_items, 
                            search=search, 
                            category_id=category_id, 
                            item_count=len(catalog_items),
                            events=events,
                            user_logged_in=True,
                            currentprice_sort=price_sort,
                            currentdate_sort=date_sort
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

    catalog_items = clean_catalog_items(catalog_items)

    return render_template('saved.html', 
                            catalog_items=catalog_items, 
                            search=search, 
                            category_id=category_id, 
                            item_count=len(catalog_items),
                            user_logged_in=True
                           )

@app.route('/my-listings')
def mylistings():

    if ('user_id' not in session):
        return redirect('/login')

    cursor = conn.cursor()

    # Get the user's active listings
    query = """
        SELECT * FROM Listings
        WHERE seller = %s AND is_sold = FALSE;
    """
    cursor.execute(query, (session['user_id'],))
    rows = cursor.fetchall()
    columns = [desc[0] for desc in cursor.description]
    listings = [dict(zip(columns, row)) for row in rows]

    active = jsonify(listings).get_json()

    query = """
        SELECT * FROM Listings
        WHERE seller = %s AND is_sold = TRUE;
    """
    cursor.execute(query, (session['user_id'],))
    rows = cursor.fetchall()
    columns = [desc[0] for desc in cursor.description]
    listings = [dict(zip(columns, row)) for row in rows]

    archived = jsonify(listings).get_json()

    active = clean_catalog_items(active)
    archived = clean_catalog_items(archived)

    return render_template('my-listings.html', 
                            catalog_items=active,
                            archived=archived, 
                            item_count=len(active) + len(archived),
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

@app.route('/map')
def map():
    return render_template('map.html')

if __name__ == "__main__":
    # build_tailwind()
    app.run(debug=True)
