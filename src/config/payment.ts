import { calendarVariants, formatCOP } from "@data/calendarVariants";
import type { OrderReceipt } from "@stores/currentOrder";

export const normalizeWhatsAppNumber = (value: string): string => {
  if (!/^[+\d\s().-]+$/.test(value)) return "";
  const digits = value.replace(/\D/g, "");
  const number = digits.length === 10 ? `57${digits}` : digits;
  return /^[1-9]\d{7,14}$/.test(number) ? number : "";
};

const whatsappUrl = (number: string, message: string): string => {
  const normalized = normalizeWhatsAppNumber(number);
  if (!normalized) throw new Error("Invalid WhatsApp number.");
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
};

export const buildWhatsAppOrderUrl = (
  order: OrderReceipt,
  number: string,
): string => {
  const lines = [
    `Hola, quiero confirmar mi pedido #${order.orderId}.`,
    ...(order.syncStatus === "fallback"
      ? ["Mi pedido necesita registro manual por una conexión temporalmente interrumpida."]
      : []),
    `Nombre: ${order.customer.fullName}`,
    `Formato: ${calendarVariants[order.variant].name}`,
    `Cantidad: ${order.quantity}`,
    ...(order.syncStatus === "fallback"
      ? [
          `Subtotal: ${formatCOP(order.subtotal)}`,
          `Envío: ${formatCOP(order.shippingCost)}`,
        ]
      : []),
    `Total a pagar: ${formatCOP(order.total)}`,
    ...(order.syncStatus === "fallback"
      ? [
          `Celular: ${order.customer.phone}`,
          `Correo: ${order.customer.email}`,
          `Cédula: ${order.customer.documentId}`,
          `Dirección: ${order.shipping.address}`,
          `Barrio / vereda: ${order.shipping.neighborhood}`,
          `Complemento: ${order.shipping.complement || "No indicado"}`,
          `Ciudad / municipio: ${order.shipping.city}`,
          `Departamento: ${order.shipping.department}`,
          "País: Colombia",
          `Notas de entrega: ${order.shipping.deliveryNotes || "No indicadas"}`,
        ]
      : []),
    "Enviaré mi comprobante de pago por este medio.",
  ];
  return whatsappUrl(number, lines.join("\n"));
};

export const buildWhatsAppSupportUrl = (number: string): string =>
  whatsappUrl(number, "Hola, necesito ayuda con mi pedido del calendario 2027.");
