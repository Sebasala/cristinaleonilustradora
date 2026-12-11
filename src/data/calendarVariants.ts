import deskHeroImg from "@assets/calendar/escritorio.jpeg";
import wallHeroImg from "@assets/calendar/pared.jpeg";
import type { ImageMetadata } from "astro";
import { calendarPrices, type CalendarVariantId } from "./calendarPrices";

export type { CalendarVariantId } from "./calendarPrices";

export interface CalendarVariant {
  id: CalendarVariantId;
  name: string;
  shortName: string;
  dimensions: string;
  base: string;
  idealUse: string;
  priceCOP: number;
  badge: string;
  imageAsset: ImageMetadata;
  alt: string;
}

/**
 * Formats a monetary value into Colombian Pesos (es-CO).
 */
export const formatCOP = (amount: number): string => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(amount);
};

export const calendarVariants: Record<CalendarVariantId, CalendarVariant> = {
  "desk-2027": {
    alt: "Calendario de Escritorio 2027 - Cristina León",
    badge: "Ideal para el escritorio",
    base: "Base triangular plegable",
    dimensions: "17 × 23 cm",
    id: "desk-2027",
    imageAsset: deskHeroImg,
    idealUse: "Escritorio de trabajo o estudio personal",
    name: "Calendario de Escritorio 2027",
    priceCOP: calendarPrices["desk-2027"],
    shortName: "Escritorio",
  },
  "wall-2027": {
    alt: "Calendario de Pared 2027 con Wire-O - Cristina León",
    badge: "Formato lámina decorativa",
    base: "Argollado Wire-O metálico con colgador central",
    dimensions: "28 × 39 cm",
    id: "wall-2027",
    imageAsset: wallHeroImg,
    idealUse: "Pared de sala o estudio creativo",
    name: "Calendario de Pared 2027",
    priceCOP: calendarPrices["wall-2027"],
    shortName: "Pared",
  },
};

export const calendarVariantsList: CalendarVariant[] =
  Object.values(calendarVariants);

export const DEFAULT_VARIANT_ID: CalendarVariantId = "desk-2027";
