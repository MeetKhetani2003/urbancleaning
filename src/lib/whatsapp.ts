export const DEFAULT_WHATSAPP_NUMBER = "7366910851";

export type ServiceDraftMetadata = {
  title: string;
  slug?: string;
  category?: string;
  price?: string;
  whatWeClean?: string[];
  whatsappDraft?: string;
};

export type BookingDraftDetails = {
  service: string;
  price?: string;
  packageName?: string;
  name?: string;
  phone?: string;
  email?: string;
  property?: string;
  bhk?: string;
  date?: string;
  time?: string;
  address?: string;
  notes?: string;
};

/**
 * Normalize a phone/WhatsApp number to international digits-only format for wa.me links.
 * Defaults to 917366910851 when blank or placeholder.
 */
export function formatWhatsappNumber(raw?: string | null): string {
  const digits = (raw || "").replace(/[^0-9]/g, "");
  if (!digits || /^91?0+$/.test(digits) || digits.length < 10) {
    return `91${DEFAULT_WHATSAPP_NUMBER}`;
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function formatWhatsappDisplay(raw?: string | null): string {
  const normalized = formatWhatsappNumber(raw);
  if (normalized.length === 12 && normalized.startsWith("91")) {
    return `+91 ${normalized.slice(2)}`;
  }
  return `+${normalized}`;
}

const SLUG_PERSONALIZED_INTROS: Record<string, string> = {
  "full-home-cleaning":
    "I would like to book *{{service}}* for a complete refresh of our home (living area, bedrooms, kitchen & bathrooms).",
  "bathroom-cleaning":
    "I would like to book deep *{{service}}* for descaling and sanitising tiles, washbasin, toilet, shower area & fixtures.",
  "kitchen-cleaning":
    "I would like to book *{{service}}* for degreasing and cleaning countertops, cooktop area, cabinet exteriors, sink & wall tiles.",
  "sofa-cleaning":
    "I would like to book *{{service}}* to deep-clean our sofa cushions, backrest, armrests & upholstery fabric.",
  "mattress-cleaning":
    "I would like to book *{{service}}* for deep sanitising and dust/stain care for our mattress.",
  "office-cleaning":
    "We would like to schedule *{{service}}* for our workstations, shared desks, reception & common office spaces.",
  "meeting-room-cleaning":
    "We would like to book *{{service}}* for our meeting/conference room tables, seating & glass surfaces.",
  "balcony-cleaning":
    "I would like to book *{{service}}* to wash and clean our balcony floor, railings, glass panels & corners.",
  "gas-stove-cleaning":
    "I would like to book specialised *{{service}}* for grease & residue removal around the stove top, burners & knobs.",
  "exhaust-fan-cleaning":
    "I would like to book specialised *{{service}}* to remove oil and dust buildup from the exhaust fan blades, grill & cover.",
  "ceiling-fan-cleaning":
    "I would like to book *{{service}}* for thorough dust-free cleaning of our ceiling fan blades, motor housing & fittings.",
  "window-cleaning":
    "I would like to book *{{service}}* for streak-free cleaning of glass panels, frames, sliding tracks & sills.",
  "window-and-slider-cleaning":
    "I would like to book *{{service}}* for streak-free cleaning of glass panels, frames, sliding tracks & sills.",
  "garden-cleaning":
    "I would like to book *{{service}}* for tidying and cleaning our garden pathways, planter exteriors & outdoor seating.",
  "appliance-cleaning":
    "I would like to book *{{service}}* for careful exterior and control-panel cleaning of our home appliances.",
};

/**
 * Generates a personalized default WhatsApp booking template for any dynamic service.
 */
export function getDefaultServiceWhatsappDraft(service: ServiceDraftMetadata): string {
  const slugKey = (service.slug || "")
    .toLowerCase()
    .trim();
  const intro =
    SLUG_PERSONALIZED_INTROS[slugKey] ||
    (service.whatWeClean && service.whatWeClean.length > 0
      ? `I would like to book *{{service}}* (covering ${service.whatWeClean.slice(0, 4).join(", ")}).`
      : `I would like to book *{{service}}*${service.category ? ` (${service.category})` : ""} with Urban Shine Cleaning.`);

  const lines = [
    "Hello Urban Shine Cleaning! 👋",
    intro,
    "• Service Price: {{price}}",
    "• Selected Package: {{package}}",
    "",
    "*Booking Details:*",
    "• Name: {{name}}",
    "• Mobile: {{phone}}",
    "• Email: {{email}}",
    "• Property Type: {{property}}",
    "• Home Size: {{bhk}}",
    "• Preferred Date: {{date}}",
    "• Preferred Time: {{time}}",
    "• Address: {{address}}",
    "• Notes: {{notes}}",
    "",
    "Please confirm slot availability and share the final estimate. Thank you!",
  ];

  return lines.join("\n");
}

/**
 * Interpolates placeholders in a service's WhatsApp draft template (or falls back to a personalized default)
 * and strips out lines whose optional placeholders are blank.
 */
export function buildWhatsappMessage(
  serviceMeta: ServiceDraftMetadata | undefined,
  details: BookingDraftDetails
): string {
  const serviceTitle = details.service || serviceMeta?.title || "Cleaning Service";
  const template =
    serviceMeta?.whatsappDraft && serviceMeta.whatsappDraft.trim().length > 0
      ? serviceMeta.whatsappDraft
      : getDefaultServiceWhatsappDraft({
          title: serviceTitle,
          slug: serviceMeta?.slug,
          category: serviceMeta?.category,
          price: details.price || serviceMeta?.price,
          whatWeClean: serviceMeta?.whatWeClean,
        });

  const replacements: Record<string, string> = {
    service: serviceTitle,
    price: (details.price || serviceMeta?.price || "").trim(),
    package: (details.packageName || "").trim(),
    name: (details.name || "").trim(),
    phone: (details.phone || "").trim(),
    email: (details.email || "").trim(),
    property: (details.property || "").trim(),
    bhk: (details.bhk || "").trim(),
    date: (details.date || "").trim(),
    time: (details.time || "").trim(),
    address: (details.address || "").trim(),
    notes: (details.notes || "").trim(),
  };

  const processedLines: string[] = [];

  for (const rawLine of template.split(/\r?\n/)) {
    const tokensInLine = Array.from(rawLine.matchAll(/\{\{(\w+)\}\}/g)).map((m) => m[1]);
    if (tokensInLine.length > 0) {
      const hasAnyValue = tokensInLine.some((key) => Boolean(replacements[key]));
      // If every placeholder on a detail line is empty, skip that line so the message stays clean
      if (!hasAnyValue) {
        continue;
      }
    }

    let line = rawLine.replace(/\{\{(\w+)\}\}/g, (_, key: string) => replacements[key] ?? "");
    // Clean up empty parentheses like "()" if an inline optional placeholder was empty
    line = line.replace(/\(\s*\)/g, "").replace(/\s{2,}/g, " ").trimEnd();
    processedLines.push(line);
  }

  // Collapse multiple consecutive blank lines to a single blank line
  return processedLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function buildWhatsappUrl(phoneNumber: string | null | undefined, message: string): string {
  const formatted = formatWhatsappNumber(phoneNumber);
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}
