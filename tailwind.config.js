module.exports = {
 content: ['./content/**/*.html', './public/storefront.js', './app/**/*.js'],
 darkMode: 'class',
 theme: { extend: {
  fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'] },
  colors: { obsidian: '#09090b', surface: '#111114', card: '#18181b', ember: '#f97316', emberDark: '#ea580c' }
 } }, plugins: []
};
