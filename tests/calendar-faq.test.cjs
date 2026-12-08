const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dist = path.resolve(__dirname, "../dist");

function readPage(route) {
  return fs.readFileSync(path.join(dist, route, "index.html"), "utf8");
}

function faqSection(page) {
  const section = page.match(/<section class="faq(?: [^"]*)?"[^>]*>[\s\S]*?<\/section>/);
  assert.ok(section, "Expected a rendered FAQ section; run the Astro build first.");
  return section[0];
}

test("calendar renders the official FAQ after checkout with a secure support link", () => {
  const page = readPage("calendario");
  const faq = faqSection(page);
  assert.ok(page.indexOf('id="checkout"') < page.indexOf(faq));
  assert.match(faq, /¿Dudas antes de pedir\?/);
  assert.match(faq, /Resolvemos tus preguntas sobre el calendario, tiempos de entrega en diciembre y pagos por Nequi o Bre-B\./);
  assert.equal((faq.match(/<details\b/g) || []).length, 8);
  assert.equal((faq.match(/<summary\b/g) || []).length, 8);
  assert.equal((faq.match(/<details[^>]*name="faq"/g) || []).length, 8);
  assert.match(faq, /combinar Escritorio y Pared en el mismo pedido escríbenos por WhatsApp/);
  assert.match(faq, /¿Tienes otra pregunta sobre tu envío o pedido\?/);
  assert.doesNotMatch(faq, /<img\b/);

  const link = faq.match(/<a\b[^>]*class="calendar-faq__link"[^>]*>/);
  assert.ok(link);
  assert.match(link[0], /href="https:\/\/wa\.me\/[1-9]\d{7,14}\?text=[^"]+"/);
  assert.match(link[0], /target="_blank"/);
  assert.match(link[0], /rel="noopener noreferrer"/);
  const url = new URL(link[0].match(/href="([^"]+)"/)[1]);
  assert.equal(url.searchParams.get("text"), "Hola, necesito ayuda con mi pedido del calendario 2027.");
});

test("workshop retains its image and accordion without the calendar closing", () => {
  const faq = faqSection(readPage("talleres/ilustracion-poetica"));
  assert.match(faq, /<img\b/);
  assert.match(faq, /<details\b/);
  assert.doesNotMatch(faq, /calendar-faq__footer|¿Tienes otra pregunta sobre tu envío o pedido\?/);
});
