import messages from "@/messages/es.json";

type Messages = typeof messages;
type Namespace = keyof Messages;

/**
 * Server-side translation function for use in API routes and backend commands.
 * Mirrors the next-intl `useTranslations` API but works outside React context.
 */
export function getServerTranslations<N extends Namespace>(namespace: N) {
  const nsMessages = messages[namespace] as Record<string, string>;

  return function t(key: keyof Messages[N], params?: Record<string, string | number>): string {
    const message = nsMessages[key as string];
    if (!message) return key as string;
    if (!params) return message;

    return Object.entries(params).reduce(
      (result, [paramKey, paramValue]) => result.replace(`{${paramKey}}`, String(paramValue)),
      message
    );
  };
}
