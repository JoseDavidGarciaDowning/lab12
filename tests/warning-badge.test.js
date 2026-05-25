beforeAll(async () => {
  await import("../src/components/warning-badge.js");
});

const mount = (html = "<warning-badge>Texto</warning-badge>") => {
  document.body.innerHTML = html;
  return document.body.firstElementChild;
};

describe("warning-badge", () => {
  describe("registro", () => {
    it("queda registrado como custom element", () => {
      expect(customElements.get("warning-badge")).toBeDefined();
    });

    it("declara 'pulsing' como observedAttribute", () => {
      const Ctor = customElements.get("warning-badge");
      expect(Ctor.observedAttributes).toEqual(["pulsing"]);
    });
  });

  describe("render", () => {
    it("crea shadow root abierto", () => {
      const el = mount();
      expect(el.shadowRoot).not.toBeNull();
      expect(el.shadowRoot.mode).toBe("open");
    });

    it("renderiza el contenedor con part='container'", () => {
      const el = mount();
      const container = el.shadowRoot.querySelector('[part="container"]');
      expect(container).not.toBeNull();
      expect(container.classList.contains("container")).toBe(true);
    });

    it("expone un <slot> para proyectar contenido", () => {
      const el = mount("<warning-badge>Mensaje</warning-badge>");
      const slot = el.shadowRoot.querySelector("slot");
      expect(slot).not.toBeNull();
      expect(el.textContent).toBe("Mensaje");
    });

    it("adopta la stylesheet del componente", () => {
      const el = mount();
      expect(el.shadowRoot.adoptedStyleSheets.length).toBeGreaterThan(0);
    });
  });

  describe("estado pulsing", () => {
    it("por defecto pulsing es false cuando no hay atributo", () => {
      const el = mount();
      expect(el.pulsing).toBe(false);
    });

    it("inicializa pulsing=true cuando el atributo está presente al conectar", () => {
      const el = mount("<warning-badge pulsing>hi</warning-badge>");
      expect(el.pulsing).toBe(true);
    });

    it("el setter pulsing=true agrega el atributo", () => {
      const el = mount();
      el.pulsing = true;
      expect(el.hasAttribute("pulsing")).toBe(true);
      expect(el.pulsing).toBe(true);
    });

    it("el setter pulsing=false remueve el atributo", () => {
      const el = mount("<warning-badge pulsing>hi</warning-badge>");
      el.pulsing = false;
      expect(el.hasAttribute("pulsing")).toBe(false);
      expect(el.pulsing).toBe(false);
    });

    it("attributeChangedCallback actualiza el estado interno", () => {
      const el = mount();
      el.setAttribute("pulsing", "");
      expect(el.pulsing).toBe(true);

      el.removeAttribute("pulsing");
      expect(el.pulsing).toBe(false);
    });

    it("no procesa cambios si oldValue === newValue (early-return)", () => {
      const el = mount("<warning-badge pulsing>hi</warning-badge>");
      // Forzar la llamada manualmente con valores iguales no debe romper nada
      el.attributeChangedCallback("pulsing", "", "");
      expect(el.pulsing).toBe(true);
    });

    it("ignora atributos fuera de observedAttributes", () => {
      const el = mount();
      el.setAttribute("data-foo", "bar");
      expect(el.pulsing).toBe(false);
    });
  });

  describe("contenido slotted", () => {
    it("preserva el texto cuando cambia pulsing dinámicamente", () => {
      const el = mount("<warning-badge>Original</warning-badge>");
      el.pulsing = true;
      expect(el.textContent).toBe("Original");
      el.pulsing = false;
      expect(el.textContent).toBe("Original");
    });
  });
});
