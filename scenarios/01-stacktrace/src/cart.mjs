export function checkoutTotal(items, discountRate, taxRate) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = Math.round(subtotal * discountRate);
  const tax = Math.round(subtotal * taxRate);
  return subtotal - discount + tax;
}
