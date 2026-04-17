/**
 * Imperative navigation for non-React code (e.g. Capacitor push tap handlers).
 * Registered from a client component via useRouter; falls back to location.href.
 */

let clientNavigate: ((href: string) => void) | null = null;

export function registerClientNavigate(navigate: ((href: string) => void) | null): void {
  clientNavigate = navigate;
}

export function navigateFromClient(href: string): void {
  if (typeof window === "undefined") return;
  if (clientNavigate) {
    clientNavigate(href);
    return;
  }
  window.location.href = href;
}
