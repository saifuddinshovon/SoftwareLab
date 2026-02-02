const CART_KEY = "bondor_cart";

export function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to load cart", err);
    return [];
  }
}

export function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items || []));
}

export function addToCart(item) {
  if (!item || !item.id || !item.type) return loadCart();
  const cart = loadCart();
  const index = cart.findIndex((c) => c.id === item.id && c.type === item.type);
  if (index >= 0) {
    cart[index].qty = (cart[index].qty || 1) + (item.qty || 1);
  } else {
    cart.push({ ...item, qty: item.qty || 1 });
  }
  saveCart(cart);
  return cart;
}

export function removeFromCart(id, type) {
  const cart = loadCart().filter((c) => !(c.id === id && c.type === type));
  saveCart(cart);
  return cart;
}

export function clearCart() {
  localStorage.removeItem(CART_KEY);
}

export function cartTotal(cart) {
  return (cart || []).reduce((sum, item) => {
    const price = Number(item.price);
    const qty = Number(item.qty || 1);
    if (!Number.isFinite(price) || !Number.isFinite(qty)) return sum;
    return sum + price * qty;
  }, 0);
}
