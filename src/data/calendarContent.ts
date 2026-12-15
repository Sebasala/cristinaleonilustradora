export const authorTrustContent = {
  imageAlt: "Cristina León dibujando en su estudio",
  title: "Cristina León",
  role: "Artista plástica, ilustradora y docente colombiana.",
  bio: "Su trabajo transita entre la pintura, la ilustración y la enseñanza. Su universo creativo nace de la observación y la sensibilidad, y explora los límites entre la realidad y la fantasía para crear imágenes que evocan, sugieren y despiertan nuevas miradas. Para ella, crear imágenes es también una manera de observar, detenerse y estar en el mundo.",
  highlights: [
    "Arte y conciencia ambiental",
    "Exposiciones en Bogotá y Barcelona",
    "EINA · Uniandes · U. El Bosque",
  ],
} as const;

export const calendarFaqContent = {
  title: "¿Dudas antes de pedir?",
  subtitle:
    "Resolvemos tus preguntas sobre el calendario, tiempos de entrega en diciembre y pagos por Nequi o Bre-B.",
  items: [
    {
      question:
        "¿Cuál es la diferencia entre el Calendario de Escritorio y el de Pared?",
      answer:
        "El de Escritorio es formato pequeño con base triangular argollada (13 láminas + portada), ideal para tu mesa de trabajo o estudio. El de Pared es formato grande con argollado y colgador metálico Wire-O, pensado para lucir el arte de Cristina como pieza protagonista en casa o en la oficina.",
    },
    {
      question: "¿Se puede escribir encima? ¿Qué tal es la calidad del papel?",
      answer:
        "Sí. Ambos formatos están impresos en papel de alta calidad apto para escribir encima con comodidad, sin que la tinta se corra ni traspase fácilmente. Están pensados para acompañarte en el día a día anotando tus fechas importantes mientras disfrutas cada ilustración.",
    },
    {
      question:
        "¿Es preventa o ya está disponible? ¿Cuándo llega en diciembre?",
      answer:
        "No es preventa: es una Edición Limitada 2027 (sin reimpresión) que ya está impresa y con stock físico listo para salir. Despachamos de 1 a 2 días hábiles tras confirmar tu pago. En temporada de diciembre, la entrega estimada es de 2 a 5 días hábiles en Bogotá y Sabana, y de 5 a 10 días hábiles a otras ciudades y municipios.",
    },
    {
      question: "¿Cuánto cuesta el envío y cómo consigo envío gratis?",
      answer:
        "El envío es gratis automático ($0 COP) al llevar 3 o más unidades (Para combinar Escritorio y Pared en el mismo pedido escríbenos por WhatsApp). Para 1 o 2 unidades, la tarifa local es de $10.000 COP en Bogotá D.C. y Sabana (Chía, Cajicá, Cota, Soacha, Zipaquirá, Funza, Mosquera, Madrid, La Calera, Sopó, Tabio y Tenjo), y $16.000 COP al resto de Colombia, incluyendo municipios intermedios y veredas.",
    },
    {
      question:
        "¿Cómo pago si solo tienen Nequi y Bre-B? ¿Puedo usar Bancolombia u otro banco?",
      answer:
        "¡Claro! Al generar tu pedido recibirás un código único (CL27-...) y nuestros datos de Nequi y llave Bre-B, con 0% de comisiones. Si manejas Bancolombia puedes transferir sin costo adicional hacia Nequi desde la app, o desde cualquier banco usando la llave Bre-B, y enviarnos el comprobante por WhatsApp.",
    },
    {
      question:
        "¿Por cuánto tiempo reservan mis unidades y cómo sigo mi envío?",
      answer:
        "Una vez generas tu orden en la web, reservamos tus calendarios durante 24 horas mientras transfieres y envías el comprobante por WhatsApp. Apenas validamos el pago y despachamos tu paquete, te enviamos el número de guía por WhatsApp para que sigas el recorrido.",
    },
    {
      question: "¿Qué pasa si la transportadora llega a dañar mi calendario?",
      answer:
        "Cuidamos cada paquete al detalle, pero si ocurriera algún daño comprobado durante el transporte, escríbenos de inmediato por WhatsApp con fotos del empaque y del calendario. Te daremos atención directa para resolverlo sin complicaciones.",
    },
    {
      question:
        "¿Puedo pedir más de 10 unidades para regalos corporativos o mi empresa?",
      answer:
        "En la web puedes pedir de 1 a 10 unidades por compra (y desde 3 el envío ya es gratis). Si buscas más de 10 calendarios para clientes, equipos de trabajo o regalos empresariales de fin de año, escríbenos directo por WhatsApp y coordinamos tu pedido.",
    },
  ],
  closing:
    "¿Tienes otra pregunta sobre tu envío o pedido? Escríbenos por WhatsApp y te respondemos directo.",
  whatsappLabel: "Escríbenos por WhatsApp",
} as const;

export const checkoutContent = {
  title: "Reserva y Compra Segura",
  subtitle:
    "Completa tus datos para confirmar tu pedido. Te contactaremos vía WhatsApp para coordinar el despacho seguro a tu dirección.",
  destinationTitle: "Datos de envío",
  shippingCosts:
    "Edición de colección hasta agotar existencias (no reimprimimos). ¡Pide 3 o más para regalar y el envío va por nuestra cuenta!",
  shippingDestination: {
    departmentLabel: "Departamento",
    departmentPlaceholder: "Selecciona un departamento",
    departmentError: "Selecciona un departamento.",
    cityLabel: "Ciudad o municipio",
    cityPlaceholder: "Escribe tu ciudad o municipio",
    cityError: "Escribe una ciudad o municipio de al menos 3 caracteres.",
    subtotalLabel: "Subtotal",
    shippingCostLabel: "Costo de envío",
    grandTotalLabel: "Total definitivo",
    freeShippingLabel: "¡Envío Gratis!",
  },
  shippingAddress: {
    addressLabel: "Dirección",
    addressPlaceholder: "Ej. Cra 15 # 85-20 o Vereda La Balsa",
    addressError: "Escribe una dirección de al menos 5 caracteres.",
    neighborhoodLabel: "Barrio / Vereda",
    neighborhoodPlaceholder: "Escribe tu barrio o vereda",
    neighborhoodError: "Escribe un barrio o vereda de al menos 2 caracteres.",
    complementLabel: "Complemento (opcional)",
    complementPlaceholder: "Apartamento, torre, casa u otra referencia",
    complementHelp:
      "Incluye detalles adicionales de la dirección, si los necesitas.",
    deliveryNotesLabel: "Notas de entrega (opcional)",
    deliveryNotesPlaceholder: "Indicaciones para la persona que entrega",
  },
  customerContact: {
    title: "Datos de contacto",
    fullNameLabel: "Nombre completo",
    fullNameError:
      "Escribe tu nombre completo con al menos dos palabras válidas.",
    phoneLabel: "Celular",
    phoneError:
      "Escribe un celular colombiano de 10 dígitos que comience por 3.",
    emailLabel: "Correo electrónico",
    emailError: "Escribe un correo electrónico válido.",
    documentIdLabel: "Cédula",
    documentIdError: "Escribe una cédula de 6 a 10 dígitos.",
    privacyLabel:
      "Autorizo el tratamiento de mis datos personales para gestionar y entregar mi pedido, de acuerdo con la",
    privacyLink: "Política de tratamiento de datos personales",
    privacyError:
      "Debes autorizar el tratamiento de tus datos personales para continuar.",
  },
  continueLabel: "Continuar al pago",
  creatingOrderLabel: "Generando tu pedido...",
  retryOrderLabel: "Reintentar",
  orderFallbackMessage:
    "No pudimos confirmar el registro. Guarda este código: {orderId}. Puedes reintentar.",
  contingencyMessage:
    "También puedes continuar al pago y enviarnos tu pedido por WhatsApp.",
  contingencyContinueLabel: "Continuar al pago y confirmar por WhatsApp",
  orderStorageErrorMessage:
    "No pudimos guardar tu pedido en esta pestaña. Revisa la configuración del navegador y vuelve a intentarlo sin cerrar esta página.",
  orderSyncedMessage: "Pedido {orderId} registrado.",
  orderChangedFallbackMessage:
    "No pudimos confirmar el pedido {orderId}. Los datos del formulario cambiaron; guarda ese código.",
  orderChangedSyncedMessage:
    "Pedido {orderId} registrado. Los datos del formulario cambiaron después de enviarlo.",
  orderErrorMessage: "No pudimos generar tu pedido. Inténtalo nuevamente.",
} as const;

export const confirmationContent = {
  title: "Confirmación de pedido | Cristina León",
  description: "Confirma y paga tu pedido del calendario 2027.",
  orderTitle: "Gracias por tu pedido",
  keepTabOpen:
    "Te recomendamos no cerrar esta pestaña hasta completar el pago y enviar el comprobante por WhatsApp.",
  saveCodeLabel: "Este es el código de tu pedido:",
  fallbackNotice:
    "Por una conexión temporalmente interrumpida, necesitamos que nos envíes tu pedido por WhatsApp para registrarlo. Puedes realizar el pago con los datos de abajo.",
  summaryTitle: "Resumen de tu pedido",
  variantLabel: "Formato",
  quantityLabel: "Cantidad",
  subtotalLabel: "Subtotal",
  shippingLabel: "Envío",
  totalLabel: "Total a pagar",
  pendingStatus: "Pendiente de pago",
  paymentTitle: "Medios de pago",
  paymentInstructions:
    "Haz una transferencia por Nequi o Bre-B. ¿Pagas desde Bancolombia u otro banco? Puedes transferir directamente a nuestro Nequi o usar la llave Bre-B. Después de pagar, envíanos el comprobante por WhatsApp.",
  holderLabel: "Titular:",
  methods: {
    nequi: "Nequi",
    breb: "Bre-B",
  },
  unconfiguredPayment:
    "Datos de pago no configurados. Consúltanos por WhatsApp.",
  copy: {
    label: "Copiar",
    ariaLabel: "Copiar {method}",
    copiedLabel: "¡Copiado!",
    status: "¡Copiado! {method}",
    error: "No pudimos copiar el dato. Selecciónalo y cópialo manualmente.",
  },
  confirmWhatsApp: "Confirmar por WhatsApp",
  newOrder: "Hacer otro pedido",
  restartError:
    "No pudimos borrar el pedido de esta pestaña. Revisa la configuración del navegador y vuelve a intentarlo.",
  emptyTitle: "No hay un pedido activo en esta pestaña",
  emptyDescription:
    "Si ya hiciste un pedido y no lo ves aquí, es posible que haya quedado en otra pestaña o hayas cerrado la pestaña donde lo realizaste. En ese caso, te podemos ayudar por WhatsApp.",
  calendarLink: "Ir al calendario",
  supportLink: "Pedir ayuda por WhatsApp",
  renderErrorTitle: "No pudimos mostrar el detalle del pedido",
  renderError:
    "Conservamos tu pedido, pero hubo un problema al mostrarlo en esta página. Contáctanos por WhatsApp para ayudarte.",
  noScript:
    "Activa JavaScript para consultar tu pedido en esta pestaña. También puedes",
  noScriptSupportLink: "pedir ayuda por WhatsApp",
} as const;

export const calendarContent = {
  metadata: {
    title:
      "Calendario 2027 de Cristina León — Venta Directa & Edición Limitada",
    description:
      "Adquiere directamente el Calendario 2027 ilustrado por Cristina León en versiones de Escritorio y Pared. Arte botánico, fauna poética y papel de bellas artes. Envíos a toda Colombia.",
    path: "/calendario",
    ogImageAlt: "Calendario 2027 - Cristina León Ilustradora",
  },
  product: {
    name: "Calendario 2027 — Cristina León",
    brand: "Cristina León",
  },
  hero: {
    ariaLabels: {
      trust: "Garantías de compra",
    },
    badges: ["Edición Limitada 2027", "Ya impreso y listo para envío"],
    eyebrow: "Dale espacio a tu vida",
    title: "Calendario 2027",
    subtitle: "Ilustraciones de Cristina León",
    intro:
      "Más que una herramienta de organización: es una pieza única que te acompañará en cada día del 2027, decorando tu espacio y ayudándote a planificar tu año con sentido.",
    selectorLabel: "Formato:",
    quantityLabel: "Cantidad:",
    specs: {
      dimensions: "Dimensiones",
      base: "Soporte",
      paper: { label: "Papel", value: "Ecológico de alto gramaje" },
    },
    price: {
      label: "Unidad",
      unit: "COP / unidad",
    },
    subtotalLabel: "Subtotal",
    cta: {
      label: "Quiero mi Calendario",
      href: "#checkout",
    },
    trust: [
      { icon: "shield", text: "Envíos asegurados a toda Colombia" },
      { icon: "truck", text: "Despacho inmediato a partir de diciembre" },
    ],
  },
  productSpecs: {
    eyebrow: "Materialidad y formatos",
    title: "Una ficha clara para elegir tu formato",
    introduction:
      "Compara las medidas, el soporte y el uso recomendado para encontrar el calendario que mejor se adapta a tu espacio.",
    comparison: {
      title: "Comparativa de formatos",
      formatLabel: "Formato",
      dimensionsLabel: "Medidas",
      supportLabel: "Soporte y encuadernación",
      useLabel: "Uso ideal",
    },
    paper: {
      title: "Papel",
      description:
        "Papel ecológico de alto gramaje, descrito para acompañar las ilustraciones del calendario.",
    },
  },
  checkout: checkoutContent,
  confirmation: confirmationContent,
} as const;
