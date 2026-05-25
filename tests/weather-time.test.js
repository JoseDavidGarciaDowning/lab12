beforeAll(async () => {
  await import("../src/components/weather-time.js");
});

const mount = () => {
  const el = document.createElement("weather-time");
  document.body.appendChild(el);
  return el;
};

const $ = (el, sel) => el.shadowRoot.querySelector(sel);

const mockFetchOnce = (payload, { ok = true } = {}) => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    json: () => Promise.resolve(payload),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

// El componente hace fetch → await response.json() → setTimeout(1000) → #update.
// Con fake timers, vi.runAllTimersAsync resuelve todas las cadenas pendientes.
const flushWeather = async () => {
  await vi.runAllTimersAsync();
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("weather-time", () => {
  describe("registro y render inicial", () => {
    it("queda registrado como custom element", () => {
      expect(customElements.get("weather-time")).toBeDefined();
    });

    it("crea shadow root abierto", () => {
      mockFetchOnce({ temperature: "20°C", description: "Soleado" });
      const el = mount();
      expect(el.shadowRoot).not.toBeNull();
      expect(el.shadowRoot.mode).toBe("open");
    });

    it("renderiza estructura inicial con city='Liberia' y temperatura placeholder", () => {
      mockFetchOnce({ temperature: "20°C", description: "Soleado" });
      const el = mount();

      expect($(el, '[part="city"]').textContent).toBe("Liberia");
      expect($(el, '[part="temperature"]').textContent).toBe("···");
      expect($(el, '[part="condition"]').textContent).toBe("");
    });

    it("adopta la stylesheet del componente", () => {
      mockFetchOnce({ temperature: "20°C", description: "Soleado" });
      const el = mount();
      expect(el.shadowRoot.adoptedStyleSheets.length).toBeGreaterThan(0);
    });
  });

  describe("fetch del clima", () => {
    it("llama al endpoint correcto de goweather.xyz", async () => {
      const fetchMock = mockFetchOnce({
        temperature: "25°C",
        description: "Soleado",
      });
      mount();
      await flushWeather();

      expect(fetchMock).toHaveBeenCalledOnce();
      const url = fetchMock.mock.calls[0][0];
      expect(url).toBe(
        "https://goweather.xyz/v2/weather/liberia+guanacaste",
      );
    });

    it("pasa el AbortSignal al fetch", async () => {
      const fetchMock = mockFetchOnce({
        temperature: "25°C",
        description: "Soleado",
      });
      mount();
      await flushWeather();

      const options = fetchMock.mock.calls[0][1];
      expect(options).toHaveProperty("signal");
      expect(options.signal).toBeInstanceOf(AbortSignal);
    });

    it("actualiza temperature y condition con la respuesta", async () => {
      mockFetchOnce({ temperature: "25 °C", description: "Soleado" });
      const el = mount();
      await flushWeather();

      expect($(el, '[part="temperature"]').textContent).toBe("25 °C");
      expect($(el, '[part="condition"]').textContent).toBe("Soleado");
    });

    it("muestra '···' cuando la respuesta no trae temperature", async () => {
      mockFetchOnce({ description: "Soleado" });
      const el = mount();
      await flushWeather();

      expect($(el, '[part="temperature"]').textContent).toBe("···");
      expect($(el, '[part="condition"]').textContent).toBe("Soleado");
    });

    it("muestra '' cuando la respuesta no trae description", async () => {
      mockFetchOnce({ temperature: "30°C" });
      const el = mount();
      await flushWeather();

      expect($(el, '[part="temperature"]').textContent).toBe("30°C");
      expect($(el, '[part="condition"]').textContent).toBe("");
    });

    it("no actualiza el DOM antes de que pase el delay de 1000ms", async () => {
      mockFetchOnce({ temperature: "25°C", description: "Soleado" });
      const el = mount();

      // Avanzar el microtask del fetch pero no el setTimeout
      await Promise.resolve();
      await Promise.resolve();
      await vi.advanceTimersByTimeAsync(500);

      expect($(el, '[part="temperature"]').textContent).toBe("···");
    });
  });

  describe("ciclo de vida y cancelación", () => {
    it("aborta el fetch cuando se desmonta el componente", async () => {
      let capturedSignal;
      vi.stubGlobal(
        "fetch",
        vi.fn((_url, options) => {
          capturedSignal = options.signal;
          return new Promise((_resolve, reject) => {
            options.signal.addEventListener("abort", () =>
              reject(
                Object.assign(new Error("aborted"), { name: "AbortError" }),
              ),
            );
          });
        }),
      );

      const el = mount();
      await Promise.resolve();
      el.remove();

      expect(capturedSignal.aborted).toBe(true);
    });

    it("no loguea errores cuando el error es AbortError", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      vi.stubGlobal(
        "fetch",
        vi.fn(() => {
          const err = new Error("aborted");
          err.name = "AbortError";
          return Promise.reject(err);
        }),
      );

      mount();
      await flushWeather();

      expect(consoleSpy).not.toHaveBeenCalled();
    });

    it("loguea errores reales (no-AbortError) con prefijo 'WeatherTime:'", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.reject(new TypeError("boom"))),
      );

      mount();
      await flushWeather();

      expect(consoleSpy).toHaveBeenCalled();
      expect(consoleSpy.mock.calls[0][0]).toBe("WeatherTime:");
    });

    it("no actualiza el DOM cuando el fetch falla", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.reject(new TypeError("boom"))),
      );
      vi.spyOn(console, "error").mockImplementation(() => {});

      const el = mount();
      await flushWeather();

      expect($(el, '[part="temperature"]').textContent).toBe("···");
      expect($(el, '[part="condition"]').textContent).toBe("");
    });
  });
});
