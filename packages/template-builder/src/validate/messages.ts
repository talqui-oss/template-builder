import type { Code } from "./codes";
import type { IssueParams } from "./types";

/** Languages the validation messages come in. */
export type Locale = "en" | "pt_BR" | "es";

/** One message per code, built from the issue's `params`. */
export type Messages = Record<Code, (params: IssueParams) => string>;

const plural = (count: unknown, one: string, many: string) =>
  count === 1 ? one : many;

const en: Messages = {
  SCHEMA_INVALID: (p) =>
    ({
      object: "A template must be an object.",
      string: `"${p.field}" must be a string.`,
      category: "category must be MARKETING, UTILITY or AUTHENTICATION.",
      otpButton:
        'Authentication templates need one button: { type: "OTP", otpType }.',
      buttons: "buttons must be an array of objects with a type.",
    })[String(p.reason)] ?? "The template has an invalid shape.",
  NAME_REQUIRED: () => "Give the template a name.",
  NAME_INVALID: () =>
    "The template name can only use lowercase letters, numbers and underscores, e.g. order_shipped.",
  NAME_TOO_LONG: (p) => `The name can have at most ${p.max} characters.`,
  LANGUAGE_INVALID: () => 'Use a locale code such as "en_US", "pt_BR" or "es".',
  CATEGORY_MISMATCH: (p) =>
    ({
      limitedTimeOffer:
        "Limited-time offer templates must use the MARKETING category.",
      carousel: "Carousel templates must use the MARKETING category.",
      copyCode:
        "Templates with a COPY_CODE button must use the MARKETING category.",
    })[String(p.reason)] ?? "This template must use another category.",
  TTL_OUT_OF_RANGE: (p) =>
    `For ${p.category} templates the TTL must be between ${p.min} and ${p.max} seconds.`,

  PLACEHOLDER_INVALID: (p) =>
    `"${p.placeholder}" is not a valid variable. Use a name with lowercase letters, numbers and underscores (up to 32), e.g. {{first_name}}.`,
  PLACEHOLDER_DUPLICATED: (p) =>
    `"${p.placeholder}" appears twice in the same text. Use a second variable instead.`,
  VARIABLE_NOT_DECLARED: (p) => `Add an example for "${p.name}" in variables.`,
  VARIABLE_MISSING_EXAMPLE: (p) => `Add an example value for "${p.name}".`,
  VARIABLE_UNUSED: (p) =>
    `"${p.name}" is declared but not used in the template.`,
  PARAM_RATIO_TOO_HIGH: (p) =>
    `Too many variables for the amount of text: ${p.count} ${plural(p.count, "variable", "variables")} in ${p.words} words. Each variable needs at least 3 other words.`,
  PARAM_ADJACENT: () =>
    "Two variables cannot be next to each other. Put some text between them.",
  PARAM_AT_EDGE: () => "The body cannot start or end with a variable.",

  HEADER_TEXT_REQUIRED: () => "Header text is required, or remove the header.",
  HEADER_TOO_LONG: (p) =>
    `Header text can have at most ${p.max} characters; this one has ${p.length}.`,
  HEADER_TOO_MANY_PARAMS: () => "A text header can have at most one variable.",
  HEADER_NEWLINE: () => "Header text cannot have line breaks.",
  HEADER_EMOJI: () => "Header text cannot have emojis.",
  HEADER_FORMATTING: () =>
    "Header text cannot use formatting such as *bold* or a literal asterisk.",
  HEADER_MEDIA_URL_INVALID: () => "Add a public https:// URL to a sample file.",

  BODY_REQUIRED: () => "Body text is required.",
  BODY_TOO_LONG: (p) =>
    `Body text can have at most ${p.max} characters; this one has ${p.length}.`,
  BODY_MULTIPLE_NEWLINES: () =>
    "Body text cannot have more than one blank line in a row.",
  BODY_EMOJI_LIMIT: (p) =>
    `${p.category} templates can have at most ${p.max} emojis in the body; this one has ${p.count}.`,

  FOOTER_TOO_LONG: (p) =>
    `Footer text can have at most ${p.max} characters; this one has ${p.length}.`,
  FOOTER_PARAMETER: () => "Footer text cannot contain variables.",
  FOOTER_NEWLINE: () => "Footer text cannot have line breaks.",
  FOOTER_EMOJI: () => "Footer text cannot have emojis.",
  COMPONENT_NOT_ALLOWED: (p) =>
    ({
      limitedTimeOfferFooter:
        "Limited-time offer templates cannot have a footer.",
      limitedTimeOfferHeader:
        "Limited-time offer templates only accept an IMAGE or VIDEO header.",
      carousel: `Carousel templates cannot have a top-level ${p.field}; put it in the cards.`,
    })[String(p.reason)] ?? "This part is not allowed in this template.",
  FOOTER_OPT_OUT_MISSING: () =>
    'Marketing templates are less likely to be blocked with an opt-out footer, e.g. "Reply STOP to opt out".',

  BUTTONS_TOO_MANY: (p) =>
    `A template can have at most ${p.max} buttons; this one has ${p.count}.`,
  BUTTONS_TYPE_LIMIT: (p) =>
    `At most ${p.max} ${p.type} ${plural(p.max, "button", "buttons")} per template; found ${p.count}.`,
  QUICK_REPLIES_NOT_GROUPED: () =>
    "Quick reply buttons must be next to each other, all before or all after the other buttons.",
  BUTTONS_PARTLY_HIDDEN: () =>
    'With more than 3 buttons, WhatsApp shows 2 and puts the rest behind "See all options".',
  BUTTONS_DESKTOP_UNSUPPORTED: () =>
    "Templates with 4 or more buttons, or quick replies mixed with other buttons, are not shown on WhatsApp Desktop.",
  BUTTON_LABEL_REQUIRED: () => "Button text is required.",
  BUTTON_LABEL_TOO_LONG: (p) =>
    `Button text can have at most ${p.max} characters; this one has ${p.length}.`,
  BUTTON_LABEL_PARAMETER: () => "Button text cannot contain variables.",
  BUTTON_LABEL_FORMATTING: () =>
    "Button text cannot contain *, _, ~ or ` characters.",
  BUTTON_LABEL_DUPLICATED: (p) =>
    `"${p.label}" is already used by button ${p.index}. Labels must be unique.`,
  BUTTON_URL_INVALID: (p) =>
    p.reason === "protocol"
      ? "URL buttons only accept http and https links."
      : "Enter a full URL starting with https:// or http://.",
  BUTTON_URL_TOO_LONG: (p) => `URLs can have at most ${p.max} characters.`,
  BUTTON_URL_PARAM_POSITION: () =>
    "A URL button can have one variable, and only at the very end.",
  BUTTON_URL_WHATSAPP_DIRECT: () =>
    "Links that open a WhatsApp chat (wa.me, whatsapp.com) are not allowed in URL buttons.",
  BUTTON_URL_SHORTENED: (p) =>
    `Shortened links (${p.host}) are rejected. Use the full destination URL.`,
  BUTTON_URL_REDIRECT: () =>
    "Links that redirect to another site through a query parameter are rejected. Link to the final page.",
  BUTTON_PHONE_INVALID: () =>
    "Use the international format with country code, e.g. +15550100.",
  BUTTON_COPY_CODE_EXAMPLE_REQUIRED: () => "Add a sample coupon code.",
  BUTTON_COPY_CODE_EXAMPLE_TOO_LONG: (p) =>
    `Coupon codes can have at most ${p.max} characters.`,

  LTO_TEXT_REQUIRED: () => "Add the offer headline.",
  LTO_TEXT_TOO_LONG: (p) =>
    `The offer headline can have at most ${p.max} characters.`,
  LTO_URL_BUTTON_REQUIRED: () =>
    "Limited-time offer templates need a URL button.",

  CAROUSEL_CARDS_COUNT: (p) =>
    `A carousel needs ${p.min} to ${p.max} cards; this one has ${p.count}.`,
  CAROUSEL_CARDS_MISMATCH: () =>
    "Every card needs the same header type, the same parts and the same buttons, in the same order.",
  CAROUSEL_CARD_MEDIA_URL_INVALID: () =>
    "Add a public https:// URL to a sample image or video.",
  CAROUSEL_CARD_BODY_REQUIRED: () => "Each card needs body text.",
  CAROUSEL_CARD_BODY_TOO_LONG: (p) =>
    `Card text can have at most ${p.max} characters.`,
  CAROUSEL_CARD_BODY_NEWLINES: (p) =>
    `Card text can have at most ${p.max} line breaks.`,
  CAROUSEL_CARD_BUTTONS_REQUIRED: () => "Each card needs at least one button.",
  CAROUSEL_CARD_BUTTONS_TOO_MANY: (p) =>
    `Each card can have at most ${p.max} buttons.`,

  CALL_PERMISSION_NOT_COMBINABLE: () =>
    "Call permission requests cannot be combined with buttons, carousels or limited-time offers.",
  ORDER_DETAILS_MISMATCH: () =>
    'Order details templates need `displayFormat: "ORDER_DETAILS"` and exactly one ORDER_DETAILS button.',
  BUTTON_ORDER_DETAILS_TEXT: (p) =>
    `The ORDER_DETAILS button text is fixed by WhatsApp: use "${p.text}".`,

  OTP_CODE_EXPIRATION_RANGE: () =>
    "The code expiration must be a whole number of minutes from 1 to 90.",
  OTP_BUTTON_TEXT_TOO_LONG: (p) =>
    `OTP button text can have at most ${p.max} characters.`,
  OTP_BUTTON_TEXT_URL: () => "OTP button text cannot contain a link.",
  OTP_SUPPORTED_APPS_REQUIRED: (p) =>
    `${p.otpType} buttons need at least one Android app (package name and signature hash).`,
  OTP_SUPPORTED_APPS_TOO_MANY: (p) =>
    `An OTP button can list at most ${p.max} apps.`,
  OTP_SUPPORTED_APP_DUPLICATED: () => "This app is listed twice.",
  OTP_PACKAGE_NAME_INVALID: () =>
    "Use the Android package name, e.g. com.example.app (at most 224 characters).",
  OTP_SIGNATURE_HASH_INVALID: () =>
    "The app signature hash has exactly 11 characters (letters, numbers, +, / or =).",
  OTP_ZERO_TAP_TERMS_NOT_ACCEPTED: () =>
    "Zero-tap buttons require `zeroTapTermsAccepted: true` to accept Meta's zero-tap terms.",
};

const PT_CATEGORY: Record<string, string> = {
  MARKETING: "Marketing",
  UTILITY: "Utilidade",
  AUTHENTICATION: "Autenticação",
};

const pt_BR: Messages = {
  SCHEMA_INVALID: (p) =>
    ({
      object: "O modelo precisa ser um objeto.",
      string: `"${p.field}" precisa ser um texto.`,
      category: "A categoria precisa ser MARKETING, UTILITY ou AUTHENTICATION.",
      otpButton:
        'Modelos de autenticação precisam de um botão: { type: "OTP", otpType }.',
      buttons: "buttons precisa ser uma lista de objetos com type.",
    })[String(p.reason)] ?? "O modelo tem um formato inválido.",
  NAME_REQUIRED: () => "Dê um nome ao modelo.",
  NAME_INVALID: () =>
    "O nome do modelo só pode ter letras minúsculas, números e _, por exemplo pedido_enviado.",
  NAME_TOO_LONG: (p) => `O nome pode ter no máximo ${p.max} caracteres.`,
  LANGUAGE_INVALID: () =>
    'Use um código de idioma como "en_US", "pt_BR" ou "es".',
  CATEGORY_MISMATCH: (p) =>
    ({
      limitedTimeOffer:
        "Modelos de oferta por tempo limitado precisam da categoria Marketing.",
      carousel: "Modelos em carrossel precisam da categoria Marketing.",
      copyCode:
        "Modelos com botão de copiar código precisam da categoria Marketing.",
    })[String(p.reason)] ?? "Este modelo precisa de outra categoria.",
  TTL_OUT_OF_RANGE: (p) =>
    `Em modelos de ${PT_CATEGORY[String(p.category)] ?? p.category}, a validade precisa ficar entre ${p.min} e ${p.max} segundos.`,

  PLACEHOLDER_INVALID: (p) =>
    `"${p.placeholder}" não é uma variável válida. Use um nome com letras minúsculas, números e _ (até 32), por exemplo {{primeiro_nome}}.`,
  PLACEHOLDER_DUPLICATED: (p) =>
    `"${p.placeholder}" aparece duas vezes no mesmo texto. Use uma segunda variável.`,
  VARIABLE_NOT_DECLARED: (p) => `Adicione um exemplo para "${p.name}".`,
  VARIABLE_MISSING_EXAMPLE: (p) =>
    `Adicione um valor de exemplo para "${p.name}".`,
  VARIABLE_UNUSED: (p) =>
    `"${p.name}" foi declarada mas não aparece no modelo.`,
  PARAM_RATIO_TOO_HIGH: (p) =>
    `Variáveis demais para o tamanho do texto: ${p.count} ${plural(p.count, "variável", "variáveis")} em ${p.words} palavras. Cada variável precisa de pelo menos 3 outras palavras.`,
  PARAM_ADJACENT: () =>
    "Duas variáveis não podem ficar juntas. Coloque algum texto entre elas.",
  PARAM_AT_EDGE: () =>
    "A mensagem não pode começar nem terminar com uma variável.",

  HEADER_TEXT_REQUIRED: () =>
    "Escreva o texto do cabeçalho ou remova o cabeçalho.",
  HEADER_TOO_LONG: (p) =>
    `O cabeçalho pode ter no máximo ${p.max} caracteres; este tem ${p.length}.`,
  HEADER_TOO_MANY_PARAMS: () =>
    "O cabeçalho de texto pode ter no máximo uma variável.",
  HEADER_NEWLINE: () => "O cabeçalho não pode ter quebras de linha.",
  HEADER_EMOJI: () => "O cabeçalho não pode ter emojis.",
  HEADER_FORMATTING: () =>
    "O cabeçalho não pode ter formatação como *negrito* nem asterisco.",
  HEADER_MEDIA_URL_INVALID: () =>
    "Adicione um arquivo de exemplo com endereço público https://.",

  BODY_REQUIRED: () => "Escreva a mensagem.",
  BODY_TOO_LONG: (p) =>
    `A mensagem pode ter no máximo ${p.max} caracteres; esta tem ${p.length}.`,
  BODY_MULTIPLE_NEWLINES: () =>
    "A mensagem não pode ter mais de uma linha em branco seguida.",
  BODY_EMOJI_LIMIT: (p) =>
    `Modelos de ${PT_CATEGORY[String(p.category)] ?? p.category} podem ter no máximo ${p.max} emojis na mensagem; esta tem ${p.count}.`,

  FOOTER_TOO_LONG: (p) =>
    `O rodapé pode ter no máximo ${p.max} caracteres; este tem ${p.length}.`,
  FOOTER_PARAMETER: () => "O rodapé não pode ter variáveis.",
  FOOTER_NEWLINE: () => "O rodapé não pode ter quebras de linha.",
  FOOTER_EMOJI: () => "O rodapé não pode ter emojis.",
  COMPONENT_NOT_ALLOWED: (p) =>
    ({
      limitedTimeOfferFooter:
        "Modelos de oferta por tempo limitado não podem ter rodapé.",
      limitedTimeOfferHeader:
        "Modelos de oferta por tempo limitado só aceitam cabeçalho de imagem ou vídeo.",
      carousel: `Modelos em carrossel não podem ter ${p.field} fora dos cartões; coloque nos cartões.`,
    })[String(p.reason)] ?? "Esta parte não é permitida neste modelo.",
  FOOTER_OPT_OUT_MISSING: () =>
    'Modelos de marketing são menos bloqueados com um rodapé de descadastro, por exemplo "Responda SAIR para não receber mais".',

  BUTTONS_TOO_MANY: (p) =>
    `O modelo pode ter no máximo ${p.max} botões; este tem ${p.count}.`,
  BUTTONS_TYPE_LIMIT: (p) =>
    `No máximo ${p.max} ${plural(p.max, "botão", "botões")} do tipo ${p.type} por modelo; há ${p.count}.`,
  QUICK_REPLIES_NOT_GROUPED: () =>
    "Os botões de resposta rápida precisam ficar juntos, todos antes ou todos depois dos outros botões.",
  BUTTONS_PARTLY_HIDDEN: () =>
    'Com mais de 3 botões, o WhatsApp mostra 2 e coloca o resto em "Ver todas as opções".',
  BUTTONS_DESKTOP_UNSUPPORTED: () =>
    "Modelos com 4 ou mais botões, ou com resposta rápida misturada a outros botões, não aparecem no WhatsApp Desktop.",
  BUTTON_LABEL_REQUIRED: () => "Escreva o texto do botão.",
  BUTTON_LABEL_TOO_LONG: (p) =>
    `O texto do botão pode ter no máximo ${p.max} caracteres; este tem ${p.length}.`,
  BUTTON_LABEL_PARAMETER: () => "O texto do botão não pode ter variáveis.",
  BUTTON_LABEL_FORMATTING: () =>
    "O texto do botão não pode ter os caracteres *, _, ~ ou `.",
  BUTTON_LABEL_DUPLICATED: (p) =>
    `"${p.label}" já é usado no botão ${p.index}. Cada botão precisa de um texto diferente.`,
  BUTTON_URL_INVALID: (p) =>
    p.reason === "protocol"
      ? "Botões de link só aceitam endereços http e https."
      : "Digite o endereço completo, começando com https:// ou http://.",
  BUTTON_URL_TOO_LONG: (p) =>
    `O endereço pode ter no máximo ${p.max} caracteres.`,
  BUTTON_URL_PARAM_POSITION: () =>
    "O botão de link pode ter uma variável, e só no final do endereço.",
  BUTTON_URL_WHATSAPP_DIRECT: () =>
    "Links que abrem uma conversa no WhatsApp (wa.me, whatsapp.com) não são aceitos em botões de link.",
  BUTTON_URL_SHORTENED: (p) =>
    `Links encurtados (${p.host}) são recusados. Use o endereço final completo.`,
  BUTTON_URL_REDIRECT: () =>
    "Links que redirecionam para outro site por um parâmetro são recusados. Use o endereço da página final.",
  BUTTON_PHONE_INVALID: () =>
    "Use o formato internacional com o código do país, por exemplo +5511999990000.",
  BUTTON_COPY_CODE_EXAMPLE_REQUIRED: () => "Adicione um código de exemplo.",
  BUTTON_COPY_CODE_EXAMPLE_TOO_LONG: (p) =>
    `O código pode ter no máximo ${p.max} caracteres.`,

  LTO_TEXT_REQUIRED: () => "Escreva o título da oferta.",
  LTO_TEXT_TOO_LONG: (p) =>
    `O título da oferta pode ter no máximo ${p.max} caracteres.`,
  LTO_URL_BUTTON_REQUIRED: () =>
    "Modelos de oferta por tempo limitado precisam de um botão de link.",

  CAROUSEL_CARDS_COUNT: (p) =>
    `O carrossel precisa de ${p.min} a ${p.max} cartões; este tem ${p.count}.`,
  CAROUSEL_CARDS_MISMATCH: () =>
    "Todos os cartões precisam do mesmo tipo de cabeçalho, das mesmas partes e dos mesmos botões, na mesma ordem.",
  CAROUSEL_CARD_MEDIA_URL_INVALID: () =>
    "Adicione uma imagem ou vídeo de exemplo com endereço público https://.",
  CAROUSEL_CARD_BODY_REQUIRED: () => "Cada cartão precisa de texto.",
  CAROUSEL_CARD_BODY_TOO_LONG: (p) =>
    `O texto do cartão pode ter no máximo ${p.max} caracteres.`,
  CAROUSEL_CARD_BODY_NEWLINES: (p) =>
    `O texto do cartão pode ter no máximo ${p.max} quebras de linha.`,
  CAROUSEL_CARD_BUTTONS_REQUIRED: () =>
    "Cada cartão precisa de pelo menos um botão.",
  CAROUSEL_CARD_BUTTONS_TOO_MANY: (p) =>
    `Cada cartão pode ter no máximo ${p.max} botões.`,

  CALL_PERMISSION_NOT_COMBINABLE: () =>
    "Pedidos de permissão para ligar não podem ter botões, carrossel nem oferta por tempo limitado.",
  ORDER_DETAILS_MISMATCH: () =>
    "Modelos de detalhes do pedido precisam do formato ORDER_DETAILS e de exatamente um botão de detalhes do pedido.",
  BUTTON_ORDER_DETAILS_TEXT: (p) =>
    `O texto do botão de detalhes do pedido é fixo no WhatsApp: use "${p.text}".`,

  OTP_CODE_EXPIRATION_RANGE: () =>
    "A validade do código precisa ser um número inteiro de minutos, de 1 a 90.",
  OTP_BUTTON_TEXT_TOO_LONG: (p) =>
    `O texto do botão pode ter no máximo ${p.max} caracteres.`,
  OTP_BUTTON_TEXT_URL: () => "O texto do botão não pode ter link.",
  OTP_SUPPORTED_APPS_REQUIRED: (p) =>
    `Botões ${p.otpType} precisam de pelo menos um app Android (nome do pacote e hash de assinatura).`,
  OTP_SUPPORTED_APPS_TOO_MANY: (p) =>
    `O botão de código pode listar no máximo ${p.max} apps.`,
  OTP_SUPPORTED_APP_DUPLICATED: () => "Este app aparece duas vezes.",
  OTP_PACKAGE_NAME_INVALID: () =>
    "Use o nome do pacote Android, por exemplo com.exemplo.app (no máximo 224 caracteres).",
  OTP_SIGNATURE_HASH_INVALID: () =>
    "O hash de assinatura do app tem exatamente 11 caracteres (letras, números, +, / ou =).",
  OTP_ZERO_TAP_TERMS_NOT_ACCEPTED: () =>
    "Botões zero-tap exigem `zeroTapTermsAccepted: true` para aceitar os termos de zero-tap da Meta.",
};

const ES_CATEGORY: Record<string, string> = {
  MARKETING: "Marketing",
  UTILITY: "Utilidad",
  AUTHENTICATION: "Autenticación",
};

const es: Messages = {
  SCHEMA_INVALID: (p) =>
    ({
      object: "La plantilla debe ser un objeto.",
      string: `"${p.field}" debe ser un texto.`,
      category: "La categoría debe ser MARKETING, UTILITY o AUTHENTICATION.",
      otpButton:
        'Las plantillas de autenticación necesitan un botón: { type: "OTP", otpType }.',
      buttons: "buttons debe ser una lista de objetos con type.",
    })[String(p.reason)] ?? "La plantilla tiene un formato inválido.",
  NAME_REQUIRED: () => "Dé un nombre a la plantilla.",
  NAME_INVALID: () =>
    "El nombre de la plantilla solo puede tener letras minúsculas, números y _, por ejemplo pedido_enviado.",
  NAME_TOO_LONG: (p) =>
    `El nombre puede tener como máximo ${p.max} caracteres.`,
  LANGUAGE_INVALID: () =>
    'Use un código de idioma como "en_US", "pt_BR" o "es".',
  CATEGORY_MISMATCH: (p) =>
    ({
      limitedTimeOffer:
        "Las plantillas de oferta por tiempo limitado deben usar la categoría Marketing.",
      carousel: "Las plantillas en carrusel deben usar la categoría Marketing.",
      copyCode:
        "Las plantillas con botón de copiar código deben usar la categoría Marketing.",
    })[String(p.reason)] ?? "Esta plantilla debe usar otra categoría.",
  TTL_OUT_OF_RANGE: (p) =>
    `En plantillas de ${ES_CATEGORY[String(p.category)] ?? p.category}, la validez debe estar entre ${p.min} y ${p.max} segundos.`,

  PLACEHOLDER_INVALID: (p) =>
    `"${p.placeholder}" no es una variable válida. Use un nombre con letras minúsculas, números y _ (hasta 32), por ejemplo {{primer_nombre}}.`,
  PLACEHOLDER_DUPLICATED: (p) =>
    `"${p.placeholder}" aparece dos veces en el mismo texto. Use una segunda variable.`,
  VARIABLE_NOT_DECLARED: (p) => `Agregue un ejemplo para "${p.name}".`,
  VARIABLE_MISSING_EXAMPLE: (p) =>
    `Agregue un valor de ejemplo para "${p.name}".`,
  VARIABLE_UNUSED: (p) =>
    `"${p.name}" está declarada pero no aparece en la plantilla.`,
  PARAM_RATIO_TOO_HIGH: (p) =>
    `Demasiadas variables para el largo del texto: ${p.count} ${plural(p.count, "variable", "variables")} en ${p.words} palabras. Cada variable necesita al menos 3 palabras más.`,
  PARAM_ADJACENT: () =>
    "Dos variables no pueden ir juntas. Ponga algo de texto entre ellas.",
  PARAM_AT_EDGE: () =>
    "El mensaje no puede empezar ni terminar con una variable.",

  HEADER_TEXT_REQUIRED: () =>
    "Escriba el texto del encabezado o quite el encabezado.",
  HEADER_TOO_LONG: (p) =>
    `El encabezado puede tener como máximo ${p.max} caracteres; este tiene ${p.length}.`,
  HEADER_TOO_MANY_PARAMS: () =>
    "El encabezado de texto puede tener como máximo una variable.",
  HEADER_NEWLINE: () => "El encabezado no puede tener saltos de línea.",
  HEADER_EMOJI: () => "El encabezado no puede tener emojis.",
  HEADER_FORMATTING: () =>
    "El encabezado no puede tener formato como *negrita* ni asteriscos.",
  HEADER_MEDIA_URL_INVALID: () =>
    "Agregue un archivo de ejemplo con una dirección pública https://.",

  BODY_REQUIRED: () => "Escriba el mensaje.",
  BODY_TOO_LONG: (p) =>
    `El mensaje puede tener como máximo ${p.max} caracteres; este tiene ${p.length}.`,
  BODY_MULTIPLE_NEWLINES: () =>
    "El mensaje no puede tener más de una línea en blanco seguida.",
  BODY_EMOJI_LIMIT: (p) =>
    `Las plantillas de ${ES_CATEGORY[String(p.category)] ?? p.category} pueden tener como máximo ${p.max} emojis en el mensaje; este tiene ${p.count}.`,

  FOOTER_TOO_LONG: (p) =>
    `El pie puede tener como máximo ${p.max} caracteres; este tiene ${p.length}.`,
  FOOTER_PARAMETER: () => "El pie no puede tener variables.",
  FOOTER_NEWLINE: () => "El pie no puede tener saltos de línea.",
  FOOTER_EMOJI: () => "El pie no puede tener emojis.",
  COMPONENT_NOT_ALLOWED: (p) =>
    ({
      limitedTimeOfferFooter:
        "Las plantillas de oferta por tiempo limitado no pueden tener pie.",
      limitedTimeOfferHeader:
        "Las plantillas de oferta por tiempo limitado solo aceptan encabezado de imagen o video.",
      carousel: `Las plantillas en carrusel no pueden tener ${p.field} fuera de las tarjetas; póngalo en las tarjetas.`,
    })[String(p.reason)] ?? "Esta parte no está permitida en esta plantilla.",
  FOOTER_OPT_OUT_MISSING: () =>
    'Las plantillas de marketing se bloquean menos con un pie para darse de baja, por ejemplo "Responda SALIR para no recibir más".',

  BUTTONS_TOO_MANY: (p) =>
    `La plantilla puede tener como máximo ${p.max} botones; esta tiene ${p.count}.`,
  BUTTONS_TYPE_LIMIT: (p) =>
    `Como máximo ${p.max} ${plural(p.max, "botón", "botones")} de tipo ${p.type} por plantilla; hay ${p.count}.`,
  QUICK_REPLIES_NOT_GROUPED: () =>
    "Los botones de respuesta rápida deben ir juntos, todos antes o todos después de los demás botones.",
  BUTTONS_PARTLY_HIDDEN: () =>
    'Con más de 3 botones, WhatsApp muestra 2 y pone el resto en "Ver todas las opciones".',
  BUTTONS_DESKTOP_UNSUPPORTED: () =>
    "Las plantillas con 4 o más botones, o con respuesta rápida mezclada con otros botones, no se muestran en WhatsApp Desktop.",
  BUTTON_LABEL_REQUIRED: () => "Escriba el texto del botón.",
  BUTTON_LABEL_TOO_LONG: (p) =>
    `El texto del botón puede tener como máximo ${p.max} caracteres; este tiene ${p.length}.`,
  BUTTON_LABEL_PARAMETER: () => "El texto del botón no puede tener variables.",
  BUTTON_LABEL_FORMATTING: () =>
    "El texto del botón no puede tener los caracteres *, _, ~ o `.",
  BUTTON_LABEL_DUPLICATED: (p) =>
    `"${p.label}" ya se usa en el botón ${p.index}. Cada botón necesita un texto distinto.`,
  BUTTON_URL_INVALID: (p) =>
    p.reason === "protocol"
      ? "Los botones de enlace solo aceptan direcciones http y https."
      : "Escriba la dirección completa, empezando con https:// o http://.",
  BUTTON_URL_TOO_LONG: (p) =>
    `La dirección puede tener como máximo ${p.max} caracteres.`,
  BUTTON_URL_PARAM_POSITION: () =>
    "El botón de enlace puede tener una variable, y solo al final de la dirección.",
  BUTTON_URL_WHATSAPP_DIRECT: () =>
    "Los enlaces que abren un chat de WhatsApp (wa.me, whatsapp.com) no se aceptan en botones de enlace.",
  BUTTON_URL_SHORTENED: (p) =>
    `Los enlaces acortados (${p.host}) se rechazan. Use la dirección final completa.`,
  BUTTON_URL_REDIRECT: () =>
    "Los enlaces que redirigen a otro sitio mediante un parámetro se rechazan. Use la dirección de la página final.",
  BUTTON_PHONE_INVALID: () =>
    "Use el formato internacional con el código del país, por ejemplo +5215550100.",
  BUTTON_COPY_CODE_EXAMPLE_REQUIRED: () => "Agregue un código de ejemplo.",
  BUTTON_COPY_CODE_EXAMPLE_TOO_LONG: (p) =>
    `El código puede tener como máximo ${p.max} caracteres.`,

  LTO_TEXT_REQUIRED: () => "Escriba el título de la oferta.",
  LTO_TEXT_TOO_LONG: (p) =>
    `El título de la oferta puede tener como máximo ${p.max} caracteres.`,
  LTO_URL_BUTTON_REQUIRED: () =>
    "Las plantillas de oferta por tiempo limitado necesitan un botón de enlace.",

  CAROUSEL_CARDS_COUNT: (p) =>
    `El carrusel necesita de ${p.min} a ${p.max} tarjetas; este tiene ${p.count}.`,
  CAROUSEL_CARDS_MISMATCH: () =>
    "Todas las tarjetas necesitan el mismo tipo de encabezado, las mismas partes y los mismos botones, en el mismo orden.",
  CAROUSEL_CARD_MEDIA_URL_INVALID: () =>
    "Agregue una imagen o video de ejemplo con una dirección pública https://.",
  CAROUSEL_CARD_BODY_REQUIRED: () => "Cada tarjeta necesita texto.",
  CAROUSEL_CARD_BODY_TOO_LONG: (p) =>
    `El texto de la tarjeta puede tener como máximo ${p.max} caracteres.`,
  CAROUSEL_CARD_BODY_NEWLINES: (p) =>
    `El texto de la tarjeta puede tener como máximo ${p.max} saltos de línea.`,
  CAROUSEL_CARD_BUTTONS_REQUIRED: () =>
    "Cada tarjeta necesita al menos un botón.",
  CAROUSEL_CARD_BUTTONS_TOO_MANY: (p) =>
    `Cada tarjeta puede tener como máximo ${p.max} botones.`,

  CALL_PERMISSION_NOT_COMBINABLE: () =>
    "Las solicitudes de permiso para llamar no pueden tener botones, carrusel ni oferta por tiempo limitado.",
  ORDER_DETAILS_MISMATCH: () =>
    "Las plantillas de detalles del pedido necesitan el formato ORDER_DETAILS y exactamente un botón de detalles del pedido.",
  BUTTON_ORDER_DETAILS_TEXT: (p) =>
    `El texto del botón de detalles del pedido es fijo en WhatsApp: use "${p.text}".`,

  OTP_CODE_EXPIRATION_RANGE: () =>
    "La validez del código debe ser un número entero de minutos, de 1 a 90.",
  OTP_BUTTON_TEXT_TOO_LONG: (p) =>
    `El texto del botón puede tener como máximo ${p.max} caracteres.`,
  OTP_BUTTON_TEXT_URL: () => "El texto del botón no puede tener enlaces.",
  OTP_SUPPORTED_APPS_REQUIRED: (p) =>
    `Los botones ${p.otpType} necesitan al menos una app Android (nombre del paquete y hash de firma).`,
  OTP_SUPPORTED_APPS_TOO_MANY: (p) =>
    `El botón de código puede listar como máximo ${p.max} apps.`,
  OTP_SUPPORTED_APP_DUPLICATED: () => "Esta app aparece dos veces.",
  OTP_PACKAGE_NAME_INVALID: () =>
    "Use el nombre del paquete Android, por ejemplo com.ejemplo.app (como máximo 224 caracteres).",
  OTP_SIGNATURE_HASH_INVALID: () =>
    "El hash de firma de la app tiene exactamente 11 caracteres (letras, números, +, / o =).",
  OTP_ZERO_TAP_TERMS_NOT_ACCEPTED: () =>
    "Los botones zero-tap requieren `zeroTapTermsAccepted: true` para aceptar los términos de zero-tap de Meta.",
};

/** Validation messages by locale. */
export const MESSAGES: Record<Locale, Messages> = { en, pt_BR, es };
