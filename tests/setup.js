// Cada test arranca con un body limpio para evitar contaminación
// entre tests que hacen document.body.appendChild(el).
beforeEach(() => {
  document.body.innerHTML = "";
});
