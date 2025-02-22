from flask import Flask, abort, json, render_template

app = Flask(__name__)

# Load team data from JSON file
def load_team_data():
    with open('application/data/team.json') as f:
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

if __name__ == "__main__":
    app.run(debug=True)
