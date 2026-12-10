import { defineConfig } from 'cypress'

// Pruebas E2E sobre la app en el servidor de desarrollo de Vite; la API la atiende MSW en el navegador
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    video: false,
  },
})
