// Babel solo lo usa Jest; Vite compila la app con su propio plugin de React

// Jest no entiende import.meta: reemplaza import.meta.env.BASE_URL por '/' (base local de Vite)
const baseUrlDeVite = ({ types: t }) => ({
  visitor: {
    MemberExpression(ruta) {
      if (ruta.matchesPattern('import.meta.env.BASE_URL')) ruta.replaceWith(t.stringLiteral('/'))
    },
  },
})

module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  plugins: [baseUrlDeVite],
}
