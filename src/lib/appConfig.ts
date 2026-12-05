export const themes = {
  "paper-light": "Paper Light",
  "terminal-dark": "Terminal Dark",
  "tactile-pop": "Tactile Pop",
  "editorial-warm": "Editorial Warm",
  "midnight-indigo": "Midnight Indigo",
} as const;

export type Theme = keyof typeof themes;

export const APP_CONFIG = {
  APP_ID: "86",
  APP_SLUG: "fuellog",
  APP_NAME: "Fuel Mileage & Trip Cost Log",
  APP_SHORT_NAME: "FuelLog",
  APP_TAGLINE: "Track tank-to-tank km/l mileage, EV charging ₹/km cost, and split highway trip fuel expenses offline.",
  CATEGORY: "utilities",
  DEFAULT_THEME: "paper-light" as Theme,
};
