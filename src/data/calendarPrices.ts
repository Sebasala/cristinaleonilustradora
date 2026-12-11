export const calendarPrices = {
  "desk-2027": 65000,
  "wall-2027": 75000,
} as const;

export type CalendarVariantId = keyof typeof calendarPrices;
