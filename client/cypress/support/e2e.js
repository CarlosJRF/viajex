// Cypress limpia localStorage entre pruebas: cada una parte sin reservas guardadas

// Abre un destino desde la página de inicio, como lo haría el usuario
Cypress.Commands.add('abrirDestino', (nombre) => {
  cy.visit('/')
  cy.contains('h1', 'Explora destinos')
  cy.contains('a', nombre).click()
  cy.contains('h1', nombre)
})

// Arma y confirma una reserva en Cusco: vuelo LATAM y hotel Casa Andina, 1 pasajero
Cypress.Commands.add('reservarCusco', () => {
  cy.abrirDestino('Cusco')
  cy.contains('button', 'LATAM').click()
  cy.contains('button', 'Casa Andina Cusco').click()
  cy.contains('button', 'Confirmar reserva').click()
  cy.location('pathname').should('eq', '/reservas')
})
