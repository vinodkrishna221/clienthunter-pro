/**
 * Calendly Configuration — Single Source of Truth
 *
 * All Calendly URLs and widget styling centralized here.
 * Update the slug/event names in one place if they ever change.
 */

export const CALENDLY_CONFIG = {
  /** Base URL — shows both event types for the user to choose */
  BASE_URL: 'https://calendly.com/clienthunter-pro',

  /** Individual event type URLs */
  QUICK_INTRO_URL: 'https://calendly.com/clienthunter-pro/quick-intro',
  PRODUCT_DEMO_URL: 'https://calendly.com/clienthunter-pro/product-demo',

  /**
   * Widget color customization (hex without #).
   * Matched to the Desert Mirage design system tokens.
   */
  WIDGET_COLORS: {
    backgroundColor: '12130C', // --dm-bg
    textColor: 'FAF8E5', // --dm-text-primary
    primaryColor: 'FFE566', // --dm-accent-amber
  },
} as const;
