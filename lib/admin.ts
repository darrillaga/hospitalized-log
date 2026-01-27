// Admin configuration
// Only these emails can access admin features
export const ADMIN_EMAILS = ["damian.arrillaga@gmail.com"];

// Emails that should automatically receive premium status on sign-in
export const PREMIUM_EMAILS = ["damian.arrillaga@gmail.com"];

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
}

export function isPremiumEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return PREMIUM_EMAILS.includes(email.toLowerCase());
}
