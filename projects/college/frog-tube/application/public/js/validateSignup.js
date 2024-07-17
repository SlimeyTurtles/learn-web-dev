document.getElementById('signup-form').addEventListener('submit', function(event) {
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm_password').value;
    const is13Plus = document.getElementById('13_plus').checked;
    const tosAccepted = document.getElementById('tos_privacy').checked;

    // Validate username: starts with a-z or A-Z and is 3 or more alphanumeric characters
    const usernamePattern = /^[a-zA-Z][a-zA-Z0-9]{2,}$/;
    if (!usernamePattern.test(username)) {
        alert('Username must start with a letter and be at least 3 characters long.');
        event.preventDefault();
        return;
    }

    // Validate password: 8 or more characters, at least 1 uppercase, 1 lowercase, 1 number, and 1 special character
    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    if (!passwordPattern.test(password)) {
        alert('Password must be at least 8 characters long and include at least 1 uppercase letter, 1 lowercase letter, 1 number, and 1 special character.');
        event.preventDefault();
        return;
    }

    // Validate that passwords match
    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        event.preventDefault();
        return;
    }

    // Validate age and TOS acceptance
    if (!is13Plus) {
        alert('You must be 13 years or older to sign up.');
        event.preventDefault();
        return;
    }

    if (!tosAccepted) {
        alert('You must accept the Terms of Service and Privacy Rules.');
        event.preventDefault();
        return;
    }
});