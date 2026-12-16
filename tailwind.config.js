// Config de Tailwind. Para regenerar css/site.css después de cambiar clases en el HTML:
//   npx tailwindcss@3 -i css/tailwind.input.css -o css/site.css --minify
module.exports = {
  content: ['./*.html', './js/*.js'],
  theme: {
    extend: {
      colors: {
        primary: '#8292A0',
        gold: '#C8A96A',
        ink: '#0B0B0B',
        cream: '#F3EEE6'
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        serif: ['"DM Serif Display"', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui']
      }
    }
  }
};
