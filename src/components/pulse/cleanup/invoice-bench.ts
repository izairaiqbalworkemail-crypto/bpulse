// These two functions mirror invoice.mjs before and after the sample fix.
// Work in cents, like the downloadable shop. A whole-dollar fader covers
// every discount from full price to a free order.
export function measureInvoice(discount: number) {
  const price = 12000;
  const net = price - discount * 100;
  const paid = net + Math.round(net / 10);
  const original = net + Math.round(price / 10);
  const repaired = paid;
  return { paid, original, repaired };
}
