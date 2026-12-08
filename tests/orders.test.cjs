const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");

function createBrowser(storage = new Map()) {
  const events = new EventTarget();
  return {
    sessionStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    addEventListener: events.addEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events),
    setTimeout,
    clearTimeout,
  };
}

function createLoader() {
  const modules = new Map();
  function load(file) {
    const filename = path.resolve(root, file);
    if (modules.has(filename)) return modules.get(filename).exports;
    const source = fs.readFileSync(filename, "utf8");
    const code = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
    const module = { exports: {} };
    modules.set(filename, module);
    const localRequire = (specifier) => {
      if (specifier.startsWith("@assets/")) return { default: {} };
      if (specifier.startsWith("@data/"))
        return load(`src/data/${specifier.slice(6)}.ts`);
      if (specifier.startsWith("@stores/"))
        return load(`src/stores/${specifier.slice(8)}.ts`);
      if (specifier.startsWith("@utils/"))
        return load(`src/utils/${specifier.slice(7)}.ts`);
      if (specifier.startsWith("."))
        return load(
          path.relative(
            root,
            path.resolve(path.dirname(filename), `${specifier}.ts`),
          ),
        );
      return require(specifier);
    };
    vm.runInThisContext(`(function(require, module, exports) { ${code}\n})`, {
      filename,
    })(localRequire, module, module.exports);
    return module.exports;
  }
  return load;
}

function setup(storage) {
  global.window = createBrowser(storage);
  const load = createLoader();
  const stores = load("src/stores/orderStore.ts");
  const cart = load("src/stores/cartStore.ts");
  const receipt = load("src/stores/currentOrder.ts");
  const service = load("src/services/orderService.ts");
  cart.setSelectedVariant("wall-2027");
  stores.setQuantity(2);
  stores.$shippingDepartment.set("Bogotá D.C.");
  stores.$shippingCity.set("Bogotá");
  stores.setShippingAddressField("address", "Calle 123");
  stores.setShippingAddressField("neighborhood", "Centro");
  stores.setCustomerContactField("fullName", "Ana Perez");
  stores.setCustomerContactField("phone", "3001234567");
  stores.setCustomerContactField("email", "ana@example.test");
  stores.setCustomerContactField("documentId", "12345678");
  stores.$customerContact.setKey("acceptedPrivacy", true);
  return { stores, cart, receipt, service, load };
}

test("sends real prices and emits and persists a confirmed receipt", async () => {
  const storage = new Map();
  const { receipt, service } = setup(storage);
  let eventReceipt;
  window.addEventListener("order:created", (event) => {
    eventReceipt = event.detail;
  });
  let request;
  global.fetch = async (url, options) => {
    request = { url, ...options };
    const body = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ ok: true, orderId: body.orderId }),
    };
  };
  const result = await service.createConsolidatedOrder();
  assert.match(result.orderId, /^CL27-[A-HJ-NP-Z2-9]{10}$/);
  assert.equal(result.syncStatus, "synced");
  assert.equal(result.unitPrice, 85000);
  assert.equal(result.subtotal, 170000);
  assert.equal(result.shippingCost, 10000);
  assert.equal(result.total, 180000);
  assert.equal(request.headers["Content-Type"], "application/json");
  assert.equal(JSON.parse(request.body).orderId, result.orderId);
  assert.deepEqual(eventReceipt, result);
  assert.deepEqual(JSON.parse(storage.get("calendar-current-order")), result);
  await service.createConsolidatedOrder();
  assert.equal(receipt.$currentOrder.get().orderId, result.orderId);
  assert.equal(request.url, "/api/orders");
});

test("fallback retries the same ID and snapshot and can become synced", async () => {
  const storage = new Map();
  const { service, receipt, stores } = setup(storage);
  const requests = [];
  global.fetch = async (_url, options) => {
    requests.push(JSON.parse(options.body));
    if (requests.length === 1) throw new Error("offline");
    return {
      ok: true,
      json: async () => ({
        ok: true,
        orderId: requests.at(-1).orderId,
        duplicate: true,
      }),
    };
  };
  const fallback = await service.createConsolidatedOrder();
  assert.equal(fallback.syncStatus, "fallback");
  const synced = await service.createConsolidatedOrder();
  assert.equal(synced.syncStatus, "synced");
  assert.equal(synced.orderId, fallback.orderId);
  assert.deepEqual(requests[0], requests[1]);
  await service.createConsolidatedOrder();
  assert.equal(requests.length, 2);
  stores.setQuantity(3);
  assert.equal(service.isCurrentOrderForCheckout(), false);
  const next = await service.createConsolidatedOrder();
  assert.notEqual(next.orderId, synced.orderId);
  assert.equal(receipt.$currentOrder.get().shippingCost, 0);
  assert.equal(next.syncStatus, "synced");
});

test("clearing checkout preserves the receipt, and clearing the receipt leaves checkout alone", async () => {
  const storage = new Map();
  const { stores, cart, receipt, service } = setup(storage);
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const order = await service.createConsolidatedOrder();
  stores.clearCheckoutSession();
  assert.equal(cart.selectedVariant.get(), "desk-2027");
  assert.equal(stores.$itemQuantity.get(), 1);
  assert.equal(stores.$shippingDepartment.get(), "");
  assert.equal(stores.$shippingCity.get(), "");
  assert.equal(stores.$shippingAddress.get().address, "");
  assert.equal(stores.$customerContact.get().fullName, "");
  assert.equal(stores.$customerContact.get().acceptedPrivacy, false);
  assert.equal(storage.has("calendar-checkout"), false);
  assert.deepEqual(receipt.$currentOrder.get(), order);
  assert.deepEqual(JSON.parse(storage.get("calendar-current-order")), order);
  stores.setQuantity(2);
  assert.equal(receipt.clearCurrentOrder(), true);
  assert.equal(receipt.$currentOrder.get(), null);
  assert.equal(storage.has("calendar-current-order"), false);
  assert.equal(stores.$itemQuantity.get(), 2);
});

test("clearing the current order during SSR does not mutate the shared store", async () => {
  const { receipt, service } = setup(new Map());
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const order = await service.createConsolidatedOrder();
  const browser = global.window;

  try {
    global.window = undefined;
    assert.equal(receipt.clearCurrentOrder(), false);
    assert.deepEqual(receipt.$currentOrder.get(), order);
  } finally {
    global.window = browser;
  }

  assert.deepEqual(
    JSON.parse(global.window.sessionStorage.getItem("calendar-current-order")),
    order,
  );
});

test("WhatsApp links normalize the destination and include the right order details", async () => {
  const { service, load } = setup();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const fallback = await service.createConsolidatedOrder();
  const payment = load("src/config/payment.ts");
  assert.equal(payment.normalizeWhatsAppNumber("300 123-4567"), "573001234567");
  assert.equal(
    payment.normalizeWhatsAppNumber("+57 (300) 123-4567"),
    "573001234567",
  );
  assert.equal(payment.normalizeWhatsAppNumber("not-a-number"), "");
  assert.throws(() => payment.buildWhatsAppSupportUrl(""), /Invalid WhatsApp/);
  const syncedUrl = new URL(
    payment.buildWhatsAppOrderUrl(
      { ...fallback, syncStatus: "synced" },
      "3001234567",
    ),
  );
  const synced = syncedUrl.searchParams.get("text");
  assert.equal(
    syncedUrl.origin + syncedUrl.pathname,
    "https://wa.me/573001234567",
  );
  assert.match(synced, new RegExp(`#${fallback.orderId}`));
  assert.match(synced, /Ana Perez/);
  assert.match(synced, /Pared/);
  assert.match(synced, /180[.\s]000/);
  assert.match(synced, /comprobante/i);
  assert.doesNotMatch(synced, /Cédula|Calle 123|registro manual/);
  const recovery = new URL(
    payment.buildWhatsAppOrderUrl(fallback, "+57 300 123 4567"),
  ).searchParams.get("text");
  for (const text of [
    "registro manual",
    "Subtotal:",
    "Envío:",
    "Total a pagar:",
    "Celular: 3001234567",
    "Correo: ana@example.test",
    "Cédula: 12345678",
    "Calle 123",
    "Centro",
    "Bogotá",
    "Colombia",
    "Complemento:",
    "Notas de entrega:",
  ])
    assert.ok(recovery.includes(text), text);
  assert.match(
    new URL(payment.buildWhatsAppSupportUrl("3001234567")).searchParams.get(
      "text",
    ),
    /ayuda/i,
  );
});

test("unavailable service, rate limiting, bad responses and timeout preserve an unconfirmed receipt", async () => {
  for (const kind of [
    "unavailable",
    "rate-limit",
    "http",
    "invalid",
    "malformed",
    "opaque",
    "timeout",
  ]) {
    const { service } = setup();
    let timer;
    if (kind === "timeout") {
      window.setTimeout = (callback, delay) => {
        assert.equal(delay, 8000);
        timer = callback;
        return 1;
      };
      window.clearTimeout = () => {};
    }
    global.fetch = async (_url, options) => {
      if (kind === "timeout") {
        return new Promise((_resolve, reject) => {
          options.signal.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
        });
      }
      if (["unavailable", "rate-limit", "http", "opaque"].includes(kind)) {
        return { ok: false, json: async () => ({ ok: false, error: kind }) };
      }
      if (kind === "malformed")
        return {
          ok: true,
          json: async () => {
            throw new SyntaxError("bad JSON");
          },
        };
      return { ok: true, json: async () => ({ ok: true, orderId: "wrong" }) };
    };
    const pending = service.createConsolidatedOrder();
    if (timer) timer();
    const result = await pending;
    assert.equal(result.syncStatus, "fallback", kind);
    assert.match(result.orderId, /^CL27-[A-HJ-NP-Z2-9]{10}$/);
  }
});

test("restores receipt from session storage and rejects corrupt data", async () => {
  const storage = new Map();
  let context = setup(storage);
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const saved = await context.service.createConsolidatedOrder();
  context = setup(storage);
  assert.deepEqual(context.receipt.$currentOrder.get(), saved);
  const historical = {
    ...saved,
    unitPrice: 80000,
    subtotal: 160000,
    total: 170000,
  };
  storage.set("calendar-current-order", JSON.stringify(historical));
  context = setup(storage);
  assert.deepEqual(context.receipt.$currentOrder.get(), historical);
  storage.set(
    "calendar-current-order",
    JSON.stringify({ ...saved, orderId: "invalid" }),
  );
  context = setup(storage);
  assert.equal(context.receipt.$currentOrder.get(), null);
  storage.set(
    "calendar-current-order",
    JSON.stringify({ orderId: saved.orderId }),
  );
  context = setup(storage);
  assert.equal(context.receipt.$currentOrder.get(), null);
});

test("surfaces an explicit ID conflict rather than claiming success", async () => {
  const { service } = setup();
  global.fetch = async () => ({
    ok: false,
    json: async () => ({ ok: false, error: "ORDER_ID_CONFLICT" }),
  });
  await assert.rejects(service.createConsolidatedOrder(), /conflicts/);
});

test("Netlify validates orders and forwards only confirmed webhook responses", async () => {
  const { service, load } = setup();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const order = await service.createConsolidatedOrder();
  const { default: handler, config } = load("netlify/functions/orders.ts");
  assert.equal(config.path, "/api/orders");
  assert.deepEqual(config.rateLimit, {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  });
  const originalUrl = process.env.ORDERS_WEBHOOK_URL;
  const post = (body) =>
    handler(
      new Request("https://site.test/api/orders", {
        method: "POST",
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
  try {
    delete process.env.ORDERS_WEBHOOK_URL;
    assert.equal((await post(order)).status, 503);
    process.env.ORDERS_WEBHOOK_URL = "https://example.test/exec";
    let upstreamCalls = 0;
    global.fetch = async (url, options) => {
      upstreamCalls++;
      assert.equal(url, "https://example.test/exec");
      assert.equal(options.headers["Content-Type"], "application/json");
      const sent = JSON.parse(options.body);
      assert.equal(sent.orderId, order.orderId);
      assert.equal(sent.extra, undefined);
      assert.equal(sent.customer.extra, undefined);
      return {
        ok: true,
        json: async () => ({
          ok: true,
          orderId: order.orderId,
          duplicate: true,
        }),
      };
    };
    const success = await post({
      ...order,
      extra: "ignored",
      customer: { ...order.customer, extra: "ignored" },
    });
    assert.equal(success.status, 200);
    assert.deepEqual(await success.json(), {
      ok: true,
      orderId: order.orderId,
      duplicate: true,
    });
    const deskOrder = {
      ...order,
      variant: "desk-2027",
      unitPrice: 65000,
      subtotal: 130000,
      total: 140000,
    };
    assert.equal((await post(deskOrder)).status, 200);

    for (const invalid of [
      { ...order, unitPrice: 1, subtotal: 2, total: 10002 },
      { ...order, shippingCost: 0, total: order.subtotal },
      { ...order, quantity: 11 },
      { ...order, variant: "constructor" },
      { ...order, orderId: "invalid" },
      { ...order, createdAt: "2027-01-01" },
      { ...order, shipping: { ...order.shipping, address: null } },
      { ...order, customer: { ...order.customer, phone: "123" } },
      { ...order, shipping: { ...order.shipping, department: "Desconocido" } },
    ]) {
      assert.equal((await post(invalid)).status, 400);
    }
    assert.equal(upstreamCalls, 2);
    assert.equal((await post("{")).status, 400);
    assert.equal((await post("x".repeat(16_385))).status, 413);
    assert.equal(
      (await handler(new Request("https://site.test/api/orders"))).status,
      405,
    );

    global.fetch = async () => ({
      ok: true,
      json: async () => ({ ok: false, error: "ORDER_ID_CONFLICT" }),
    });
    assert.equal((await post(order)).status, 409);
    global.fetch = async () => ({
      ok: true,
      json: async () => ({ ok: true, orderId: "other" }),
    });
    assert.equal((await post(order)).status, 502);
    global.fetch = async () => {
      throw new Error("offline");
    };
    assert.equal((await post(order)).status, 502);

    const warnings = [];
    const originalWarn = console.warn;
    try {
      console.warn = (message) => warnings.push(message);
      global.fetch = async () => ({
        ok: true,
        json: async () => ({ ok: false, error: "INVALID_SHEET" }),
      });
      assert.equal((await post(order)).status, 502);
      global.fetch = async () => ({
        ok: true,
        json: async () => ({ ok: false, error: "untrusted details" }),
      });
      assert.equal((await post(order)).status, 502);
    } finally {
      console.warn = originalWarn;
    }
    assert.deepEqual(warnings, [
      "Orders webhook rejected the order: INVALID_SHEET.",
      "Orders webhook rejected the order: UNKNOWN_ERROR.",
    ]);
  } finally {
    if (originalUrl === undefined) delete process.env.ORDERS_WEBHOOK_URL;
    else process.env.ORDERS_WEBHOOK_URL = originalUrl;
  }
});

test("Netlify aborts a slow upstream request before the browser timeout", async () => {
  const { service, load } = setup();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const order = await service.createConsolidatedOrder();
  const handler = load("netlify/functions/orders.ts").default;
  const originalUrl = process.env.ORDERS_WEBHOOK_URL;
  const originalSetTimeout = global.setTimeout;
  const originalClearTimeout = global.clearTimeout;
  const mockedTimeout = Symbol("orders timeout");
  let triggerTimeout;
  try {
    process.env.ORDERS_WEBHOOK_URL = "https://example.test/exec";
    global.setTimeout = (callback, delay, ...args) => {
      if (delay !== 7000) return originalSetTimeout(callback, delay, ...args);
      triggerTimeout = callback;
      return mockedTimeout;
    };
    global.clearTimeout = (timeout) => {
      if (timeout !== mockedTimeout) originalClearTimeout(timeout);
    };
    global.fetch = async (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener("abort", () =>
          reject(new Error("aborted")),
        );
      });
    const pending = handler(
      new Request("https://site.test/api/orders", {
        method: "POST",
        body: JSON.stringify(order),
      }),
    );
    await new Promise(setImmediate);
    assert.equal(typeof triggerTimeout, "function");
    triggerTimeout();
    assert.equal((await pending).status, 502);
  } finally {
    global.setTimeout = originalSetTimeout;
    global.clearTimeout = originalClearTimeout;
    if (originalUrl === undefined) delete process.env.ORDERS_WEBHOOK_URL;
    else process.env.ORDERS_WEBHOOK_URL = originalUrl;
  }
});

function setupCheckout(storage) {
  const context = setup(storage);
  const form = new EventTarget();
  const checkoutFields = { disabled: false };
  const checkoutSection = { hidden: false };
  const classes = () => ({
    values: new Set(),
    toggle(name, force) {
      if (force) this.values.add(name);
      else this.values.delete(name);
    },
    contains(name) {
      return this.values.has(name);
    },
  });
  const button = Object.assign(new EventTarget(), {
    textContent: "Continuar al pago",
    disabled: false,
    attributes: {},
    classList: classes(),
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
  });
  const continueButton = Object.assign(new EventTarget(), {
    classList: classes(),
  });
  const contingency = { hidden: true };
  const status = { textContent: "" };
  form.querySelector = (selector) =>
    ({
      "#checkout-submit-btn": button,
      "[data-order-status]": status,
      "[data-order-contingency]": contingency,
      "[data-order-continue]": continueButton,
      '[aria-invalid="true"]': null,
    })[selector];
  form.closest = (selector) =>
    ({
      "[data-checkout-fields]": checkoutFields,
      "#checkout": checkoutSection,
    })[selector] ?? null;
  global.document = { querySelector: () => form };
  const navigations = [];
  window.location = { assign: (url) => navigations.push(url) };

  const source = fs
    .readFileSync(
      path.join(root, "src/components/calendar/checkout/Checkout.astro"),
      "utf8",
    )
    .match(/<script>([\s\S]*?)<\/script>/)[1];
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const localRequire = (specifier) => {
    if (specifier === "../../../services/orderService")
      return context.load("src/services/orderService.ts");
    if (specifier.startsWith("@stores/"))
      return context.load(`src/stores/${specifier.slice(8)}.ts`);
    if (specifier.startsWith("@data/"))
      return context.load(`src/data/${specifier.slice(6)}.ts`);
    throw new Error(`Unexpected import: ${specifier}`);
  };
  vm.runInThisContext(`(function(require, exports) { ${code}\n})`)(
    localRequire,
    {},
  );
  return {
    ...context,
    form,
    button,
    status,
    contingency,
    continueButton,
    checkoutFields,
    checkoutSection,
    navigations,
  };
}

test("checkout disables duplicate submissions and promotes WhatsApp after two failures", async () => {
  const {
    form,
    button,
    status,
    contingency,
    continueButton,
    checkoutFields,
    checkoutSection,
    navigations,
    stores,
    receipt,
  } = setupCheckout();
  const requests = [];
  let rejectFirst;
  global.fetch = async (_url, options) => {
    requests.push(JSON.parse(options.body));
    if (requests.length === 1)
      return new Promise((_resolve, reject) => {
        rejectFirst = reject;
      });
    return { ok: false, json: async () => ({ ok: false }) };
  };
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  assert.equal(button.disabled, true);
  assert.equal(button.attributes["aria-busy"], "true");
  assert.equal(button.textContent, "Generando tu pedido...");
  assert.equal(checkoutFields.disabled, true);
  assert.match(status.textContent, /los datos no se pueden cambiar/);
  window.dispatchEvent(new CustomEvent("checkout:valid"));
  assert.equal(requests.length, 1);
  rejectFirst(new Error("offline"));
  await new Promise(setImmediate);
  assert.equal(button.disabled, false);
  assert.equal(button.attributes["aria-busy"], "false");
  assert.equal(checkoutFields.disabled, false);
  assert.equal(button.textContent, "Reintentar");
  assert.match(status.textContent, /No pudimos confirmar el registro/);
  assert.match(status.textContent, new RegExp(requests[0].orderId));
  assert.equal(contingency.hidden, false);
  assert.deepEqual(navigations, []);
  assert.equal(stores.$itemQuantity.get(), 2);

  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].orderId, requests[0].orderId);
  assert.equal(button.classList.contains("button-secondary"), true);
  assert.equal(continueButton.classList.contains("button-secondary"), false);
  continueButton.dispatchEvent(new Event("click"));
  assert.deepEqual(navigations, ["/calendario/confirmacion"]);
  assert.equal(checkoutSection.hidden, true);
  assert.equal(stores.$itemQuantity.get(), 1);
  assert.equal(receipt.$currentOrder.get().syncStatus, "fallback");
});

test("checkout resets failure promotion when the order changes", async () => {
  const { form, button, continueButton, stores } = setupCheckout();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(button.classList.contains("button-secondary"), true);
  stores.setQuantity(3);
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(button.classList.contains("button-secondary"), false);
  assert.equal(continueButton.classList.contains("button-secondary"), true);
});

test("checkout retains the failure count for the same order after reload", async () => {
  const storage = new Map();
  let context = setupCheckout(storage);
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  context.form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  const orderId = context.receipt.$currentOrder.get().orderId;
  context = setupCheckout(storage);
  assert.equal(context.contingency.hidden, false);
  context.form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(context.receipt.$currentOrder.get().orderId, orderId);
  assert.equal(context.button.classList.contains("button-secondary"), true);
});

test("checkout hides the fallback action if a retry reports an ID conflict", async () => {
  const { form, contingency, status, receipt } = setupCheckout();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(contingency.hidden, false);
  global.fetch = async () => ({
    ok: false,
    json: async () => ({ error: "ORDER_ID_CONFLICT" }),
  });
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(contingency.hidden, true);
  assert.equal(receipt.$currentOrder.get(), null);
  assert.match(status.textContent, /No pudimos generar tu pedido/);
});

test("checkout locks fields while syncing and preserves external changes made during a request", async () => {
  let context = setupCheckout();
  let resolveChanged;
  const requests = [];
  global.fetch = async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return new Promise((resolve) => {
      resolveChanged = resolve;
    });
  };
  context.form.dispatchEvent(new Event("submit", { cancelable: true }));
  assert.equal(context.checkoutFields.disabled, true);
  context.stores.setQuantity(3);
  resolveChanged({
    ok: true,
    json: async () => ({ ok: true, orderId: requests.at(-1).orderId }),
  });
  await new Promise(setImmediate);
  assert.match(context.status.textContent, /datos del formulario cambiaron/);
  assert.equal(context.stores.$itemQuantity.get(), 3);
  assert.deepEqual(context.navigations, []);

  context = setupCheckout();
  global.fetch = async (_url, options) => {
    const order = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ ok: true, orderId: order.orderId }),
    };
  };
  context.form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.deepEqual(context.navigations, ["/calendario/confirmacion"]);
  assert.equal(context.checkoutSection.hidden, true);
  assert.equal(context.stores.$itemQuantity.get(), 1);
  assert.equal(context.receipt.$currentOrder.get().syncStatus, "synced");
});

test("returning from confirmation restores an empty, usable checkout", async () => {
  for (const syncStatus of ["synced", "fallback"]) {
    const context = setupCheckout();
    global.fetch = async (_url, options) => {
      if (syncStatus === "fallback")
        return { ok: false, json: async () => ({ ok: false }) };
      const order = JSON.parse(options.body);
      return {
        ok: true,
        json: async () => ({ ok: true, orderId: order.orderId }),
      };
    };
    context.form.dispatchEvent(new Event("submit", { cancelable: true }));
    await new Promise(setImmediate);
    if (syncStatus === "fallback")
      context.continueButton.dispatchEvent(new Event("click"));
    assert.equal(context.checkoutSection.hidden, true, syncStatus);

    window.dispatchEvent(new Event("pageshow"));
    assert.equal(context.checkoutSection.hidden, false, syncStatus);
    assert.equal(context.checkoutFields.disabled, false, syncStatus);
    assert.equal(context.stores.$itemQuantity.get(), 1, syncStatus);
    assert.equal(
      context.stores.$customerContact.get().fullName,
      "",
      syncStatus,
    );
    assert.equal(context.contingency.hidden, true, syncStatus);
    assert.equal(context.status.textContent, "", syncStatus);
    assert.equal(context.button.textContent, "Continuar al pago", syncStatus);

    const previousOrderId = context.receipt.$currentOrder.get().orderId;
    context.stores.setQuantity(2);
    context.stores.$shippingDepartment.set("Bogotá D.C.");
    context.stores.$shippingCity.set("Bogotá");
    context.stores.setShippingAddressField("address", "Calle 123");
    context.stores.setShippingAddressField("neighborhood", "Centro");
    context.stores.setCustomerContactField("fullName", "Otra Persona");
    context.stores.setCustomerContactField("phone", "3001234567");
    context.stores.setCustomerContactField("email", "ana@example.test");
    context.stores.setCustomerContactField("documentId", "12345678");
    context.stores.$customerContact.setKey("acceptedPrivacy", true);
    global.fetch = async () => ({
      ok: false,
      json: async () => ({ ok: false }),
    });
    context.form.dispatchEvent(new Event("submit", { cancelable: true }));
    await new Promise(setImmediate);
    assert.notEqual(
      context.receipt.$currentOrder.get().orderId,
      previousOrderId,
      syncStatus,
    );
    assert.equal(context.contingency.hidden, false, syncStatus);
    assert.equal(context.button.textContent, "Reintentar", syncStatus);
  }
});

test("checkout does not discard data when the receipt cannot be stored", async () => {
  const { form, stores, navigations, status } = setupCheckout();
  window.sessionStorage.setItem = () => {
    throw new Error("storage unavailable");
  };
  global.fetch = async (_url, options) => {
    const order = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ ok: true, orderId: order.orderId }),
    };
  };
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  assert.deepEqual(navigations, []);
  assert.equal(stores.$itemQuantity.get(), 2);
  assert.match(status.textContent, /No pudimos guardar tu pedido/);
});

test("fallback checkout can continue after session storage becomes available again", async () => {
  const { form, continueButton, stores, navigations } = setupCheckout();
  const save = window.sessionStorage.setItem;
  window.sessionStorage.setItem = () => {
    throw new Error("storage unavailable");
  };
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await new Promise(setImmediate);
  window.sessionStorage.setItem = save;
  continueButton.dispatchEvent(new Event("click"));
  assert.deepEqual(navigations, ["/calendario/confirmacion"]);
  assert.equal(stores.$itemQuantity.get(), 1);
  assert.equal(
    JSON.parse(window.sessionStorage.getItem("calendar-current-order"))
      .syncStatus,
    "fallback",
  );
});

function renderConfirmation(
  context,
  copyValue = "3001234567",
  missingSelector = null,
) {
  const elements = new Map();
  for (const selector of [
    "[data-order-id]",
    "[data-order-variant]",
    "[data-order-quantity]",
    "[data-order-subtotal]",
    "[data-order-shipping]",
    "[data-order-total]",
    "[data-order-fallback]",
    "[data-copy-status]",
    "[data-restart-error]",
  ])
    elements.set(selector, { textContent: "", hidden: true });
  const whatsapp = {};
  const restart = new EventTarget();
  elements.set("[data-order-whatsapp]", whatsapp);
  elements.set("[data-new-order]", restart);
  const copyLabel = { textContent: "Copiar" };
  const copy = Object.assign(new EventTarget(), {
    dataset: { copyValue, copyMethod: "Nequi" },
    querySelector: () => copyLabel,
    getAttribute: () => "Copiar Nequi",
  });
  const orderView = {
    hidden: true,
    querySelector: (selector) =>
      selector === missingSelector ? null : elements.get(selector),
    querySelectorAll: () => [copy],
  };
  const emptyView = { hidden: true };
  const errorView = { hidden: true };
  const rootElement = {
    dataset: { whatsappNumber: "573001234567" },
    querySelector: (selector) =>
      ({
        "[data-confirmation-order]": orderView,
        "[data-confirmation-empty]": emptyView,
        "[data-confirmation-error]": errorView,
      })[selector],
  };
  global.document = { querySelector: () => rootElement };
  const navigations = [];
  window.location = { assign: (url) => navigations.push(url) };
  const source = fs
    .readFileSync(
      path.join(root, "src/pages/calendario/confirmacion/index.astro"),
      "utf8",
    )
    .match(/<script>([\s\S]*?)<\/script>/)[1];
  const code = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const localRequire = (specifier) => {
    if (specifier === "../../../config/payment")
      return context.load("src/config/payment.ts");
    if (specifier.startsWith("@stores/"))
      return context.load(`src/stores/${specifier.slice(8)}.ts`);
    if (specifier.startsWith("@data/"))
      return context.load(`src/data/${specifier.slice(6)}.ts`);
    throw new Error(`Unexpected import: ${specifier}`);
  };
  vm.runInThisContext(`(function(require, exports) { ${code}\n})`)(
    localRequire,
    {},
  );
  return {
    orderView,
    emptyView,
    errorView,
    elements,
    whatsapp,
    restart,
    copy,
    copyLabel,
    navigations,
  };
}

test("confirmation renders recovery data, copies payment details, and deduplicates analytics", async () => {
  const context = setup();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const order = await context.service.createConsolidatedOrder();
  const events = [];
  window.addEventListener("order:confirmed", (event) =>
    events.push(event.detail),
  );
  let copied;
  Object.defineProperty(global.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (value) => {
        copied = value;
      },
    },
  });
  let timer;
  window.setTimeout = (callback, delay) => {
    assert.equal(delay, 2000);
    timer = callback;
    return 1;
  };
  window.clearTimeout = () => {};
  const view = renderConfirmation(context);
  assert.equal(view.orderView.hidden, false);
  assert.equal(view.emptyView.hidden, true);
  assert.equal(view.elements.get("[data-order-fallback]").hidden, false);
  assert.equal(view.elements.get("[data-order-id]").textContent, order.orderId);
  assert.match(
    new URL(view.whatsapp.href).searchParams.get("text"),
    /Cédula: 12345678/,
  );
  assert.deepEqual(events, [
    {
      orderId: order.orderId,
      currency: "COP",
      value: order.total,
      shipping: order.shippingCost,
      variant: order.variant,
      quantity: order.quantity,
      syncStatus: "fallback",
    },
  ]);
  view.copy.dispatchEvent(new Event("click"));
  await new Promise(setImmediate);
  assert.equal(copied, "3001234567");
  assert.equal(view.copyLabel.textContent, "¡Copiado!");
  assert.equal(
    view.elements.get("[data-copy-status]").textContent,
    "¡Copiado! Nequi",
  );
  timer();
  assert.equal(view.copyLabel.textContent, "Copiar");
  const reloaded = renderConfirmation(context);
  assert.equal(events.length, 1);
  reloaded.restart.dispatchEvent(new Event("click"));
  assert.deepEqual(reloaded.navigations, ["/calendario"]);
  assert.equal(context.receipt.$currentOrder.get(), null);
});

test("synced confirmation shows manual-copy instructions if clipboard access fails", async () => {
  const context = setup();
  global.fetch = async (_url, options) => {
    const order = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ ok: true, orderId: order.orderId }),
    };
  };
  await context.service.createConsolidatedOrder();
  Object.defineProperty(global.navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async () => {
        throw new Error("not allowed");
      },
    },
  });
  window.setTimeout = () => 1;
  window.clearTimeout = () => {};
  const view = renderConfirmation(context, "account-123");
  document.createElement = () => {
    throw new Error("Deprecated copy fallback was called.");
  };
  view.copy.dispatchEvent(new Event("click"));
  await new Promise(setImmediate);
  assert.equal(view.elements.get("[data-order-fallback]").hidden, true);
  assert.doesNotMatch(
    new URL(view.whatsapp.href).searchParams.get("text"),
    /Cédula|registro manual/,
  );
  assert.equal(view.copyLabel.textContent, "Copiar");
  assert.match(
    view.elements.get("[data-copy-status]").textContent,
    /cópialo manualmente/,
  );
});

test("confirmation explains manual copy when the Clipboard API is unavailable", async () => {
  const context = setup();
  global.fetch = async (_url, options) => {
    const order = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ ok: true, orderId: order.orderId }),
    };
  };
  await context.service.createConsolidatedOrder();
  Object.defineProperty(global.navigator, "clipboard", {
    configurable: true,
    value: undefined,
  });
  const view = renderConfirmation(context, "account-123");
  view.copy.dispatchEvent(new Event("click"));
  await new Promise(setImmediate);
  assert.equal(view.copyLabel.textContent, "Copiar");
  assert.match(
    view.elements.get("[data-copy-status]").textContent,
    /cópialo manualmente/,
  );
});

test("confirmation without an active order shows the empty state only", () => {
  const context = setup();
  const view = renderConfirmation(context);
  assert.equal(view.orderView.hidden, true);
  assert.equal(view.emptyView.hidden, false);
});

test("confirmation fails softly when required receipt markup is missing", async () => {
  const context = setup();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  await context.service.createConsolidatedOrder();
  const originalError = console.error;
  console.error = () => {};
  try {
    const view = renderConfirmation(
      context,
      "3001234567",
      "[data-order-total]",
    );
    assert.equal(view.orderView.hidden, true);
    assert.equal(view.emptyView.hidden, true);
    assert.equal(view.errorView.hidden, false);
  } finally {
    console.error = originalError;
  }
});

function scriptHarness() {
  const headers = [
    "ID Orden",
    "Fecha",
    "Estado",
    "Formato",
    "Cantidad",
    "Subtotal",
    "Envío",
    "Total",
    "Nombre",
    "Cédula",
    "Celular",
    "Email",
    "Departamento",
    "Municipio",
    "Dirección",
    "Barrio",
    "Complemento",
    "Notas",
    "# Guía",
  ];
  const rows = [headers];
  const formats = new Map();
  let locked = false;
  const sheet = {
    getLastColumn: () => 19,
    getLastRow: () => rows.length,
    getRange: (row, column, height = 1, width = 1) => ({
      getValues: () =>
        rows
          .slice(row - 1, row - 1 + height)
          .map((values) => values.slice(column - 1, column - 1 + width)),
      setNumberFormat: (format) =>
        formats.set(`${row},${column},${height},${width}`, format),
      setValues: (values) => {
        assert.equal(locked, true);
        assert.equal(column, 1);
        assert.equal(height, 1);
        assert.equal(width, 19);
        assert.equal(formats.get(`${row},2,1,1`), "yyyy/MM/dd HH:mm");
        rows[row - 1] = Array.from(values[0]);
      },
    }),
  };
  const context = {
    console,
    LockService: {
      getScriptLock: () => ({
        tryLock: () => {
          locked = true;
          return true;
        },
        releaseLock: () => {
          locked = false;
        },
      }),
    },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }),
      flush: () => {},
    },
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }),
    },
  };
  vm.createContext(context);
  vm.runInContext(
    fs.readFileSync(
      path.join(root, "docs/google-apps-script/orders-webhook.gs"),
      "utf8",
    ),
    context,
  );
  return {
    rows,
    formats,
    post: (data) =>
      context.doPost({ postData: { contents: JSON.stringify(data) } }),
    isLocked: () => locked,
  };
}

test("Apps Script escapes formulas and deduplicates under a lock", async () => {
  const { service } = setup();
  global.fetch = async () => ({ ok: false, json: async () => ({ ok: false }) });
  const order = await service.createConsolidatedOrder();
  order.shipping.address = ' \t=HYPERLINK("bad")';
  order.shipping.deliveryNotes = "+formula";
  const app = scriptHarness();
  assert.equal(app.post(order).ok, true);
  assert.equal(app.rows.length, 2);
  assert.equal(app.rows[1][1].getTime(), Date.parse(order.createdAt));
  assert.equal(app.formats.get("2,1,1,1"), "@");
  assert.equal(app.formats.get("2,2,1,1"), "yyyy/MM/dd HH:mm");
  assert.equal(app.rows[1][2], "Pendiente de pago");
  assert.equal(app.rows[1][14], '\' \t=HYPERLINK("bad")');
  assert.equal(app.rows[1][17], "'+formula");
  assert.equal(app.post(order).duplicate, true);
  assert.equal(app.rows.length, 2);
  app.formats.set("2,2,1,1", "dd/MM/yyyy HH:mm:ss");
  assert.equal(app.post(order).duplicate, true);
  assert.equal(app.formats.get("2,2,1,1"), "dd/MM/yyyy HH:mm:ss");
  const dateValue = app.rows[1][1];
  app.rows[1][1] = order.createdAt;
  const legacyDateRetry = app.post(order);
  assert.equal(
    legacyDateRetry.duplicate,
    true,
    JSON.stringify(legacyDateRetry),
  );
  app.rows[1][1] = dateValue;
  app.rows[1][2] = "Pagado";
  app.rows[1][18] = "123";
  assert.equal(app.post(order).duplicate, true);
  assert.equal(
    app.post({ ...order, quantity: 1, subtotal: 85000, total: 95000 }).error,
    "ORDER_ID_CONFLICT",
  );
  assert.equal(app.post({ ...order, total: 0 }).error, "INVALID_ORDER");
  assert.equal(app.isLocked(), false);
  for (const prefix of ["=", "+", "-", "@"]) {
    assert.equal(
      app.post({
        ...order,
        orderId: `CL27-ABCDEFGH${prefix === "=" ? "22" : prefix === "+" ? "23" : prefix === "-" ? "24" : "25"}`,
        shipping: { ...order.shipping, address: `${prefix}formula` },
      }).ok,
      true,
    );
    assert.equal(app.rows.at(-1)[14], `'${prefix}formula`);
  }
});
