from flask import Flask, render_template

app = Flask(__name__)

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/about/matthew')
def about_matthew():
    return "About Matthew Bush"

@app.route('/about/avinh')
def about_avinh():
    return "About Avinh"

@app.route('/about/jermaine')
def about_jermaine():
    return "About Jermaine"

@app.route('/about/andrew')
def about_andrew():
    return "About Andrew"

@app.route('/about/gabriel')
def about_gabriel():
    return "About Gabriel"

if __name__ == "__main__":
    app.run(debug=True)
