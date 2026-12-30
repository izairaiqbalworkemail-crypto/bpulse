// All amounts are integer cents. This shop applies a flat 10% tax after discounts.
export function orderTotal({ price, discount }) {
  const net = price - discount;
  return net + Math.round(net / 10);
}
