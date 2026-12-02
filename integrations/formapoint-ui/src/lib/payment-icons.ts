export function paymentIcon(method: { code: string; icon_url?: string | null }): string | null {
  return method.icon_url || (method.code === 'aircash' ? '/formapoint-ui/payment-icons/aircash.jpg' : null);
}
