// Admin configuration
// Only these emails can access admin features
export const ADMIN_EMAILS = ["damian.arrillaga@gmail.com"];

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase());
}
