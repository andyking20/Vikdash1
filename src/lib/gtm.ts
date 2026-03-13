/**
 * Google Tag Manager tracking utility
 */

export const GTM_ID = 'GTM-5PPSGHC6';

declare global {
  interface Window {
    dataLayer: any[];
  }
}

/**
 * Push a custom event to the Data Layer
 */
export const pushToDataLayer = (event: string, data?: Record<string, any>) => {
  if (typeof window !== 'undefined') {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event,
      ...data,
    });
  }
};

/**
 * Track user login
 */
export const trackLogin = (userId: string) => {
  pushToDataLayer('login', { user_id: userId });
};

/**
 * Track user signup
 */
export const trackSignup = (userId: string) => {
  pushToDataLayer('signup', { user_id: userId });
};

/**
 * Track dashboard visit
 */
export const trackDashboardVisit = (userId: string) => {
  pushToDataLayer('dashboard_visit', { user_id: userId });
};

/**
 * Track generic button click
 */
export const trackButtonClick = (buttonName: string) => {
  pushToDataLayer('button_click', { button_name: buttonName });
};
