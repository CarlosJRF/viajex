// Jest + React Testing Library; MSW intercepta las peticiones en Node (jest.setup.js)
module.exports = {
  // jsdom con fetch, streams y TextEncoder de Node, que MSW necesita
  testEnvironment: 'jest-fixed-jsdom',
  testEnvironmentOptions: { url: 'http://localhost/' },
  // Varias dependencias de MSW solo se publican como ESM (archivos .mjs y until-async):
  // Babel las pasa a CommonJS; el resto de node_modules se carga tal cual
  transform: { '^.+\\.m?jsx?$': 'babel-jest' },
  transformIgnorePatterns: ['/node_modules/(?!until-async/).+\\.(?!mjs$)[^.]+$'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: ['<rootDir>/src/**/*.test.{js,jsx}'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    // Arranque del navegador: top-level await y service worker, no aplica en Node
    '!src/main.jsx',
    '!src/mocks/browser.js',
    '!src/**/*.test.{js,jsx}',
    '!src/test/**',
  ],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: { statements: 50, functions: 50, lines: 50 },
  },
}
