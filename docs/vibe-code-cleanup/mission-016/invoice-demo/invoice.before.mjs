export function invoiceTotal(order) {
  const { price, discount } = order;
  const tax = Math.round(price / 10);
  return price - discount + tax;
}
