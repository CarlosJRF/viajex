// Flujos del usuario en Viajex, de punta a punta en el navegador

describe('Explorar destinos', () => {
  it('lista los destinos y abre el detalle de uno', () => {
    cy.visit('/')
    cy.contains('h1', 'Explora destinos')
    cy.get('main a[href^="/destinos/"]').should('have.length', 5)

    cy.contains('a', 'Cancún').click()
    cy.location('pathname').should('eq', '/destinos/d2')
    cy.contains('h1', 'Cancún')
    cy.contains('México')
    cy.contains('h2', 'Vuelos').next().find('button').should('have.length', 3)
    cy.contains('h2', 'Hoteles').next().find('button').should('have.length', 2)
    cy.contains('h2', 'Tours').next().find('button').should('have.length', 2)
  })
})

describe('Crear una reserva', () => {
  it('no deja confirmar sin servicios ni con fechas inválidas', () => {
    cy.abrirDestino('Madrid')
    cy.contains('button', 'Confirmar reserva').click()
    cy.get('[role="alert"]')
      .should('contain', 'Selecciona al menos un servicio para crear la reserva')
      .and('contain', 'Indica las fechas de salida y regreso')

    cy.contains('button', 'Hostal Sol').click()
    // Editar un campo del formulario limpia los errores mostrados
    cy.contains('label', 'Fecha de salida').find('input').type('2027-06-10')
    cy.get('[role="alert"]').should('not.exist')
    cy.contains('label', 'Fecha de regreso').find('input').type('2027-06-05')
    cy.contains('button', 'Confirmar reserva').click()
    cy.get('[role="alert"]').should('contain', 'La fecha de regreso debe ser posterior a la de salida')
    cy.location('pathname').should('eq', '/destinos/d4')
  })

  it('arma la reserva con total en vivo y la ve en Mis reservas', () => {
    cy.abrirDestino('Cusco')
    // El vuelo rellena las fechas: 7 noches
    cy.contains('button', 'LATAM').click().should('have.attr', 'aria-pressed', 'true')
    cy.contains('label', 'Fecha de salida').find('input').should('have.value', '2027-03-10')
    cy.contains('label', 'Fecha de regreso').find('input').should('have.value', '2027-03-17')
    cy.contains('button', 'Casa Andina Cusco').click()
    cy.contains('button', 'Valle Sagrado clásico').click()
    cy.contains('label', 'Pasajeros').find('input').type('{selectall}2').should('have.value', '2')
    // 389.000×2 + 68.000×7 + 89.000×2 = 1.432.000
    cy.contains('p', 'Total:').should('contain', '1.432.000')

    cy.contains('button', 'Confirmar reserva').click()
    cy.location('pathname').should('eq', '/reservas')
    cy.contains('h1', 'Mis reservas')
    cy.get('article')
      .should('have.length', 1)
      .and('contain', 'Cusco')
      .and('contain', '10/03/2027 al 17/03/2027')
      .and('contain', '2 pasajeros')
      .and('contain', 'Vuelo LATAM')
      .and('contain', 'Hotel Casa Andina Cusco')
      .and('contain', 'Tour Valle Sagrado clásico')
      .and('contain', '1.432.000')
  })
})

describe('Gestionar reservas', () => {
  it('modifica una reserva y el cambio se conserva al recargar', () => {
    cy.reservarCusco()
    cy.contains('a', 'Ver / modificar').click()
    cy.contains('h1', 'Cusco')

    cy.contains('button', 'Casa Andina Cusco').click().should('have.attr', 'aria-pressed', 'false')
    cy.contains('button', 'Palacio del Inka').click()
    cy.contains('button', 'Guardar cambios').click()
    // 389.000 + 210.000×7 = 1.859.000
    cy.contains('Reserva actualizada. Nuevo total:').should('contain', '1.859.000')

    cy.reload()
    cy.contains('button', 'Palacio del Inka').should('have.attr', 'aria-pressed', 'true')
    cy.contains('nav a', 'Mis reservas').click()
    cy.get('article').should('contain', 'Hotel Palacio del Inka').and('contain', '1.859.000')
  })

  it('elimina una reserva solo después de confirmar', () => {
    cy.reservarCusco()
    cy.get('article').should('have.length', 1)

    // Primero cancela el diálogo (la reserva sigue ahí) y luego lo acepta
    cy.window().then((ventana) => {
      cy.stub(ventana, 'confirm').as('confirmar').onFirstCall().returns(false).onSecondCall().returns(true)
    })
    cy.contains('button', 'Eliminar').click()
    cy.get('@confirmar').should('have.been.calledWith', '¿Eliminar esta reserva?')
    cy.get('article').should('have.length', 1)

    cy.contains('button', 'Eliminar').click()
    cy.get('article').should('not.exist')
    cy.contains('Aún no tienes reservas')
    cy.contains('a', 'Ver destinos').click()
    cy.contains('h1', 'Explora destinos')
  })
})

describe('Navegación', () => {
  it('muestra la página no encontrada y vuelve al inicio', () => {
    cy.visit('/ruta-que-no-existe')
    cy.contains('No encontramos esta página.')
    cy.contains('a', 'Volver al inicio').click()
    cy.contains('h1', 'Explora destinos')
  })
})
