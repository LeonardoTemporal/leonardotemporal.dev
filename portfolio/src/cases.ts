export const cases = [
  {
    title: "Tensor Node", stack: "RAG / PostgreSQL / n8n",
    url: "https://node.tensorlabsai.com/",
    es: [
      "Un asistente de WhatsApp que, si duda del producto, pregunta antes de cotizar",
      "Un negocio reportó una cotización incorrecta por WhatsApp. Dos modelos tenían nombres parecidos y solo uno figuraba en la lista. El precio dependía de la categoría del producto.",
      "Separé la clasificación de la consulta de precios. Si el modelo no reconoce la categoría, pide una aclaración. El precio debe venir del documento del negocio. Añadí referencias para rastrear cada fragmento recuperado hasta su fuente.",
      "Comparé versiones con 11 escenarios. Preferí una que a veces ofrecía pocas opciones frente a otra que podía cotizar un producto desconocido. Esa diferencia importa más que contar aciertos sin distinguir el costo de cada error."
    ],
    en: [
      "A WhatsApp assistant that asks before quoting when it isn’t sure of the product",
      "A business reported an incorrect WhatsApp quote. Two product names looked similar and only one appeared in the list. The price depended on the product category.",
      "I separated classification from price retrieval. When the category is unclear, the assistant asks a follow-up question. Prices must come from the business document. I added references linking each retrieved passage to its source.",
      "I compared versions across 11 scenarios. I chose a version that sometimes listed too few options over one that could quote an unknown product. The cost of each error informed that decision."
    ]
  },
  {
    title: "Omni POS", stack: "TypeScript / PostgreSQL / Vision LLM",
    url: "https://commerce.tensorlabsai.com/",
    es: [
      "Un inventario que se llena con la foto del ticket y la confirmación del dueño",
      "Capturar una compra a mano toma tiempo. Un producto mal asignado ensucia existencias, costos y ganancias sin que nadie lo note.",
      "Un modelo de visión lee el ticket y otro propone el producto del catálogo. Los códigos de barras y los que la tienda ya enseñó pesan más que la IA, y nada se mueve hasta que una persona confirma.",
      "Al principio la propuesta del modelo ganaba al código de barras y podía elegir el producto equivocado. Invertí el orden: primero lo exacto, después la IA y al final la persona."
    ],
    en: [
      "Stock that fills in from a photo of the receipt and the owner’s confirmation",
      "Typing in a purchase takes time. One mismatched product quietly spoils stock, costs and margins.",
      "A vision model reads the receipt and another proposes the catalog product. Barcodes and codes the store has already taught it outweigh the AI, and nothing moves until a person confirms.",
      "At first the model’s proposal won over the barcode and could pick the wrong product. I reversed the order: exact data first, then the AI and finally the person."
    ]
  },
  {
    title: "GlowSync", stack: "React / TypeScript / PostgreSQL",
    es: [
      "Una agenda que nunca asigna dos citas a la misma persona a la misma hora",
      "Dos personas pueden abrir la agenda de un spa mientras el mismo horario sigue libre. Si ambas lo eligen, la interfaz por sí sola no puede decidir quién consiguió la cita.",
      "Implementé una restricción de exclusión GiST en PostgreSQL. Compara los intervalos de las citas apartadas o confirmadas por negocio y recurso. Dos citas consecutivas pueden compartir el instante de cierre y apertura.",
      "Si se pierde la respuesta, la interfaz vuelve a consultar la cita. En la versión local con datos de prueba, una prueba de Playwright verifica que al volver a la agenda ya no se ofrezca el horario confirmado."
    ],
    en: [
      "A booking calendar that never gives one staff member two appointments at once",
      "Two people can open a spa schedule while the same slot is still free. If both request it, the interface alone cannot tell which booking succeeded.",
      "I added a PostgreSQL GiST exclusion constraint on held and confirmed time ranges per business and resource. One appointment can start at the exact instant another ends.",
      "After a lost response, the interface checks the appointment again. A Playwright test on the local version with sample data verifies that the booked slot disappears when the visitor returns."
    ]
  },
  {
    title: "Tensor Ledger", stack: "Python / SGD / PostgreSQL",
    es: [
      "Un núcleo fiscal donde las reglas calculan, el modelo propone y lo dudoso va a una persona",
      "Un impuesto mal calculado parece correcto hasta que alguien lo revisa. Un modelo ayuda a leer descripciones de productos, pero no debe decidir una cifra.",
      "Separé tres capas: un clasificador lineal que propone, un motor de reglas deterministas que calcula y una explicación, aún en diseño. Entrené el clasificador con regresión logística y regularización L2; un umbral decide qué acepta y qué deja a una persona.",
      "El clasificador acertó 4,533 de 5,277 productos (85.9 %); elegir siempre la clase más frecuente habría dado 34.9 %. Con el umbral acepta 3,472 y falla 18. Hay 244 textos repetidos entre particiones, así que falta medir sin ellos y con documentos reales."
    ],
    en: [
      "A tax core where rules calculate, the model proposes and doubtful cases go to a person",
      "A wrong tax figure looks right until someone checks it. A model helps read product descriptions, but it shouldn’t decide a figure.",
      "I separated three layers: a linear classifier that proposes, an engine of deterministic rules that calculates and an explanation layer, still being designed. I trained the classifier with L2-regularized logistic regression; a threshold decides what it accepts and what it leaves to a person.",
      "The classifier got 4,533 of 5,277 products right (85.9%); always picking the most frequent class would have scored 34.9%. With the threshold it accepts 3,472 and gets 18 wrong. There are 244 texts shared across partitions, so it still needs testing without them and on real documents."
    ]
  },
  {
    title: "Mejora CLI", stack: "Rust / JSON Schema / CLI",
    es: [
      "Un entorno para programar con agentes donde el riesgo decide cuánto se verifica",
      "Un agente puede decir que terminó sin haberlo hecho, y una actualización de su herramienta puede romper una tanda de tareas. Revisar todo igual cuesta de más; revisar poco deja pasar errores en dinero o permisos.",
      "Un clasificador sin IA propone cuánta verificación pide cada cambio. La terminal, escrita en Rust, prueba cada versión de un agente antes de usarla, limita dónde puede escribir y su tiempo, y compara el disco para saber qué cambió de verdad.",
      "En 60 casos escritos sin ver el clasificador, acertó 53; la versión anterior, hecha para otra guía, 20. El siguiente experimento es comparar tiempo, consumo y tareas correctas. Aún no atribuyo un ahorro al sistema."
    ],
    en: [
      "A setup for coding with agents where risk decides how much gets verified",
      "An agent can say it finished when it didn’t, and an update to its tool can break a batch of tasks. Reviewing everything equally costs too much; reviewing too little lets mistakes through in money or permissions.",
      "A classifier with no AI proposes how much verification each change needs. The terminal tool, written in Rust, tests every version of an agent before using it, limits where it can write and how long it runs, and compares the disk to see what really changed.",
      "On 60 cases written without seeing the classifier, it got 53 right; the previous version, built for a different guide, got 20. My next experiment is to compare time, usage and successful tasks. Savings have yet to be established."
    ]
  },
  {
    title: "GachaLabs", stack: "Next.js / TypeScript / LLM",
    url: "https://gachalabs.tensorlabsai.com/",
    es: [
      "Consejos para un videojuego donde el código decide y la IA solo redacta",
      "Un modelo de lenguaje puede sonar convincente y recomendar un personaje que el jugador ya tiene, o uno que no está disponible.",
      "El código lee la cuenta, arma los equipos y ordena las opciones. El modelo recibe esos datos ya calculados y los redacta. Un validador revisa nombres y cifras antes de mostrar la respuesta y, si algo no coincide, pide una corrección.",
      "En una evaluación pequeña, tras ajustar las validaciones, los aciertos pasaron de 9 a 10 en 11 consultas. Quedan detalles del juego que el validador no puede comprobar."
    ],
    en: [
      "Advice for a video game where code decides and AI only does the writing",
      "A language model can sound convincing and recommend a character the player already owns, or one that isn’t available.",
      "The code reads the account, builds the teams and ranks the options. The model receives that data already worked out and puts it into words. A validator checks names and figures before the answer is shown and asks for a correction if something doesn’t match.",
      "In a small evaluation, after adjusting the checks, correct answers rose from 9 to 10 on 11 queries. Some game details remain beyond what the validator can check."
    ]
  },
  {
    title: "Tickets", stack: "Fan Sale / QR / PWA",
    es: [
      "El análisis de una boletera para no vender dos veces el mismo asiento (solo documentación)",
      "Una reserva vence justo antes de recibir la confirmación de pago. Si el asiento ya está en venta de nuevo, confirmar el pedido automáticamente podría venderlo dos veces.",
      "Documenté criterios de aceptación por actor y propuse conciliar reservas, pagos tardíos e inventario. Para el acceso sin red, propuse registrar lecturas de QR provisionales y detectar duplicados al sincronizar.",
      "La política para resolver conflictos entre puertas y los pagos tardíos requiere acuerdo con el organizador. El diseño final, la implementación y las pruebas en recinto siguen pendientes."
    ],
    en: [
      "The analysis behind a ticketing platform that never sells a seat twice (documentation only)",
      "A seat reservation expires just before the payment confirmation arrives. If the seat is already back on sale, automatically accepting the payment could sell it twice.",
      "I drafted acceptance criteria for each user role and proposed reconciling late payments with holds and inventory. For offline entry I proposed provisional QR scans and duplicate detection during synchronization.",
      "Conflicts between entrances and late payments still require a policy agreed with the organizer. Final design, implementation and venue testing are pending."
    ]
  }
];
