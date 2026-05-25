beforeAll(async () => {
  await import("../src/components/user-card.js");
});

const mount = (attrs = {}) => {
  const el = document.createElement("user-card");
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.appendChild(el);
  return el;
};

const $part = (el, part) =>
  el.shadowRoot.querySelector(`[part="${part}"]`);

describe("user-card", () => {
  describe("registro", () => {
    it("queda registrado como custom element", () => {
      expect(customElements.get("user-card")).toBeDefined();
    });

    it("declara name/role/avatar como observedAttributes", () => {
      const Ctor = customElements.get("user-card");
      expect(Ctor.observedAttributes).toEqual(["name", "role", "avatar"]);
    });
  });

  describe("valores por defecto", () => {
    it("usa 'Usuario' e 'Invitado' cuando no se pasan atributos", () => {
      const el = mount();
      expect(el.name).toBe("Usuario");
      expect(el.role).toBe("Invitado");
      expect($part(el, "name").textContent).toBe("Usuario");
      expect($part(el, "role").textContent).toBe("Invitado");
    });

    it("genera avatar dinámico usando ui-avatars cuando no se pasa avatar", () => {
      const el = mount({ name: "Ana" });
      const img = $part(el, "avatar");
      expect(img.getAttribute("src")).toContain("ui-avatars.com");
      expect(img.getAttribute("src")).toContain("name=Ana");
    });

    it("encodea correctamente nombres con espacios en el avatar generado", () => {
      const el = mount({ name: "Juan Pérez" });
      const img = $part(el, "avatar");
      expect(img.getAttribute("src")).toContain("Juan%20P%C3%A9rez");
    });
  });

  describe("render desde atributos iniciales", () => {
    it("muestra name y role provistos por atributo", () => {
      const el = mount({ name: "Alonso", role: "Profesor" });
      expect($part(el, "name").textContent).toBe("Alonso");
      expect($part(el, "role").textContent).toBe("Profesor");
    });

    it("usa avatar custom cuando se provee", () => {
      const el = mount({
        name: "Ana",
        avatar: "https://example.com/ana.jpg",
      });
      expect($part(el, "avatar").getAttribute("src")).toBe(
        "https://example.com/ana.jpg",
      );
    });

    it("agrega alt accesible al avatar", () => {
      const el = mount({ name: "Carla" });
      expect($part(el, "avatar").getAttribute("alt")).toBe("Avatar de Carla");
    });

    it("renderiza el botón 'Saludar'", () => {
      const el = mount();
      const btn = $part(el, "action");
      expect(btn).not.toBeNull();
      expect(btn.tagName).toBe("BUTTON");
      expect(btn.textContent).toBe("Saludar");
    });
  });

  describe("getters/setters reactivos", () => {
    it("el setter name actualiza el atributo y re-renderiza", () => {
      const el = mount({ name: "Old" });
      el.name = "New";
      expect(el.getAttribute("name")).toBe("New");
      expect(el.name).toBe("New");
      expect($part(el, "name").textContent).toBe("New");
    });

    it("el setter role actualiza el atributo y re-renderiza", () => {
      const el = mount({ role: "Estudiante" });
      el.role = "Profesor";
      expect(el.getAttribute("role")).toBe("Profesor");
      expect(el.role).toBe("Profesor");
      expect($part(el, "role").textContent).toBe("Profesor");
    });

    it("attributeChangedCallback ignora cambios donde oldValue === newValue", () => {
      const el = mount({ name: "Sam" });
      const initialHTML = el.shadowRoot.innerHTML;
      el.attributeChangedCallback("name", "Sam", "Sam");
      expect(el.shadowRoot.innerHTML).toBe(initialHTML);
    });

    it("re-renderiza el avatar generado cuando cambia el name", () => {
      const el = mount({ name: "A" });
      el.name = "B";
      expect($part(el, "avatar").getAttribute("src")).toContain("name=B");
    });

    it("cae a defaults cuando se remueve un atributo (newValue null)", () => {
      const el = mount({ name: "Sam", role: "Dev" });
      el.removeAttribute("name");
      el.removeAttribute("role");
      expect(el.name).toBe("Usuario");
      expect(el.role).toBe("Invitado");
      expect($part(el, "name").textContent).toBe("Usuario");
      expect($part(el, "role").textContent).toBe("Invitado");
    });
  });

  describe("evento user-card:greet", () => {
    it("dispara el evento al click del botón", () => {
      const el = mount({ name: "Alonso" });
      const listener = vi.fn();
      el.addEventListener("user-card:greet", listener);

      const btn = $part(el, "action");
      btn.click();

      expect(listener).toHaveBeenCalledOnce();
    });

    it("el evento incluye el name actual en detail", () => {
      const el = mount({ name: "Alonso" });
      const listener = vi.fn();
      el.addEventListener("user-card:greet", listener);

      $part(el, "action").click();

      expect(listener.mock.calls[0][0].detail).toEqual({ name: "Alonso" });
    });

    it("el evento bubblea fuera del host", () => {
      const el = mount({ name: "Alonso" });
      const listener = vi.fn();
      document.body.addEventListener("user-card:greet", listener);

      $part(el, "action").click();

      expect(listener).toHaveBeenCalledOnce();
    });

    it("el evento atraviesa el shadow boundary (composed: true)", () => {
      const el = mount({ name: "Alonso" });
      let captured = null;
      document.body.addEventListener("user-card:greet", (e) => {
        captured = e;
      });

      $part(el, "action").click();

      expect(captured).not.toBeNull();
      expect(captured.composed).toBe(true);
      expect(captured.bubbles).toBe(true);
    });

    it("emite el name actualizado tras un cambio de setter", () => {
      const el = mount({ name: "Original" });
      el.name = "Renamed";

      const listener = vi.fn();
      el.addEventListener("user-card:greet", listener);
      $part(el, "action").click();

      expect(listener.mock.calls[0][0].detail.name).toBe("Renamed");
    });
  });

  describe("shadow DOM", () => {
    it("usa shadow root en modo open", () => {
      const el = mount();
      expect(el.shadowRoot).not.toBeNull();
      expect(el.shadowRoot.mode).toBe("open");
    });

    it("adopta la stylesheet del componente", () => {
      const el = mount();
      expect(el.shadowRoot.adoptedStyleSheets.length).toBeGreaterThan(0);
    });
  });
});
