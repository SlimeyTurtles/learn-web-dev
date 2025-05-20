import unittest
from app import app, is_valid_sfsu_email
import scripts.db as db

class FlaskAppTestCase(unittest.TestCase):

    def setUp(self):
        app.config['TESTING'] = True
        app.config['WTF_CSRF_ENABLED'] = False
        self.client = app.test_client()
        self.app_context = app.app_context()
        self.app_context.push()

        # Setup test DB connection
        self.conn = db.setup(app)
        self.cursor = self.conn.cursor()

        # Create a temporary users table
        self.cursor.execute('''
            CREATE TABLE IF NOT EXISTS usersTest (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100),
                email VARCHAR(100),
                password VARCHAR(255)
            )
        ''')
        self.conn.commit()

        # Create a temporary listings table
        self.cursor.execute('''
            CREATE TABLE IF NOT EXISTS listings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255),
                description TEXT
            )
        ''')
        self.conn.commit()

        # Insert mock data
        self.cursor.execute("INSERT INTO listings (title, description) VALUES (%s, %s)", 
                            ('Test Item', 'This is a test item'))
        self.cursor.execute("INSERT INTO listings (title, description) VALUES (%s, %s)", 
                            ('Another Thing', 'Something else'))
        self.conn.commit()

    def tearDown(self):
        # Drop users table after each test
        self.cursor.execute('DROP TABLE IF EXISTS usersTest')
        self.cursor.execute('DROP TABLE IF EXISTS listings')
        self.conn.commit()
        self.cursor.close()
        self.conn.close()
        self.app_context.pop()

    
    def test_user_insertion_and_query(self):
        self.cursor.execute('''
            INSERT INTO usersTest (username, email, password)
            VALUES (%s, %s, %s)
        ''', ('testuser', 'test@sfsu.edu', 'hashedpass123'))
        self.conn.commit()

        self.cursor.execute('SELECT * FROM usersTest WHERE email=%s', ('test@sfsu.edu',))
        result = self.cursor.fetchone()
        self.assertIsNotNone(result)
        self.assertEqual(result[1], 'testuser')  # index 1 is username
        self.assertEqual(result[2], 'test@sfsu.edu')  # index 2 is email


    def test_home_route_redirects_logged_out(self):
        response = self.client.get('/home/0', follow_redirects=False)
        self.assertEqual(response.status_code, 200)

    def test_login_get(self):
        response = self.client.get('/login')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Login', response.data)

    def test_register_get(self):
        response = self.client.get('/register')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Register', response.data)

    def test_terms_page(self):
        response = self.client.get('/terms')
        self.assertEqual(response.status_code, 200)

    def test_member_page(self):
        response = self.client.get('/about/matthew')
        self.assertEqual(response.status_code, 200)

        self.assertIn(b'Matthew', response.data)

    def test_invalid_email_check(self):
        self.assertFalse(is_valid_sfsu_email("user@gmail.com"))
        self.assertTrue(is_valid_sfsu_email("student@sfsu.edu"))

    def test_forgot_password_get(self):
        response = self.client.get('/forgot-password')
        self.assertEqual(response.status_code, 200)
        print(response)
        self.assertIn(b'forgot-password', response.data)

    def test_invalid_search(self):
        response = self.client.get('/search/' + '!' * 50)
        self.assertEqual(response.status_code, 400)
    
    def test_search_found(self):
        response = self.client.get('/search/Test')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Test Item', response.data)




if __name__ == '__main__':
    unittest.main()