/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./templates/**/*.html", // Flask templates
    "./static/**/*.js",      // Any JavaScript in your static folder
    "./static/**/*.css"      // If you have other CSS files
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
