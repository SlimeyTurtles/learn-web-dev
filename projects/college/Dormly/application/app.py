from flask import Flask, abort, json, render_template
import subprocess
import scripts.db as db


app = Flask(__name__)
mysql = db.setup(app)

# Load team data from JSON file
def load_team_data():
    with open('./data/team.json') as f:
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

# Tailwind CSS build command

#def build_tailwind():
#    try:
#        subprocess.run(
#            ["./node_modules/.bin/tailwindcss", "-i", "./static/styles/style.css", "-o", "./static/styles/output.css", "--minify"],
#            check=True
#        )
#        print("✅ Tailwind CSS built successfully!")
#    except subprocess.CalledProcessError as e:
#        print(f"❌ Error building Tailwind CSS: {e}")

@app.route('/db_test')
def db_test():
    try:
        cur = mysql.connection.cursor()
        cur.execute('SELECT * FROM about_me')
        fetchdata = cur.fetchall()
        cur.close()
        return {'users': fetchdata}
    except Exception as e:
        return {"error": str(e)}, 500

if __name__ == "__main__":
    #build_tailwind()
    app.run(debug=True)
