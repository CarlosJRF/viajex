import '@testing-library/jest-dom'
import { server } from './src/mocks/server.js'

// MSW atiende REST y GraphQL en todas las pruebas; una petición sin handler es un error
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
// Quita los handlers agregados con server.use() en una prueba
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
