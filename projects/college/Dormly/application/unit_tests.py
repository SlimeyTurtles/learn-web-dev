import unittest
from app import app, is_valid_sfsu_email

class FlaskAppTestCase(unittest.TestCase):

    def setUp(self):
        app.config['TESTING'] = True
        app.config['WTF_CSRF_ENABLED'] = False
        self.client = app.test_client()
        self.app_context = app.app_context()
        self.app_context.push()

    def tearDown(self):
        self.app_context.pop()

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
        self.assertIn(b'register', response.data)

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




if __name__ == '__main__':
    unittest.main()