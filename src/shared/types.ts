export const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  productCount?: number;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPercent: number;
  finalPrice: number;
  stock: number;
  sku: string;
  categoryId: number | null;
  categoryName: string | null;
  images: string[];
  isPublished: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number | null;
  productName: string;
  unitPrice: number;
  discountPercent: number;
  finalUnitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: string;
  whatsappUrl?: string;
  whatsappMessage?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  whatsappDisplay: string;
  storeEmail: string;
  storeAddress: string;
  businessHours: string;
  freeDeliveryThreshold: number;
  deliveryNote: string;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  price: number;
  discountPercent: number;
  finalPrice: number;
  stock: number;
  quantity: number;
  imageUrl: string;
  categoryName: string | null;
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface AdminStats {
  totalProducts: number;
  publishedProducts: number;
  outOfStockProducts: number;
  totalCategories: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
}

export function getDiscountedPrice(price: number, discountPercent: number): number {
  const safePrice = Number.isFinite(price) ? Math.max(0, price) : 0;
  const safeDiscount = Math.min(99, Math.max(0, Math.round(discountPercent || 0)));
  const discounted = safePrice * (1 - safeDiscount / 100);
  return Math.round(discounted * 100) / 100;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function formatDateIN(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function buildWhatsAppOrderMessage(order: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  notes?: string;
  subtotal: number;
  discountTotal: number;
  totalAmount: number;
  items: Array<{
    productName: string;
    quantity: number;
    finalUnitPrice: number;
    unitPrice: number;
    discountPercent: number;
    lineTotal: number;
  }>;
}): string {
  const addressParts = [
    order.deliveryAddress,
    order.city,
    order.state,
    order.pincode ? `PIN - ${order.pincode}` : '',
  ].filter(Boolean);

  const itemLines = order.items.map((item, idx) => {
    const discountNote =
      item.discountPercent > 0
        ? ` (MRP ${formatINR(item.unitPrice)}, ${item.discountPercent}% off)`
        : '';
    return `${idx + 1}. ${item.productName}\n   Qty: ${item.quantity} x ${formatINR(item.finalUnitPrice)}${discountNote} = ${formatINR(item.lineTotal)}`;
  });

  const lines: string[] = [
    `Hello KB MART! I would like to place an order.`,
    ``,
    `Order ID: ${order.orderNumber}`,
    ``,
    `Customer Details:`,
    `Name: ${order.customerName}`,
    `Mobile: ${order.customerPhone}`,
    `Delivery Address: ${addressParts.join(', ')}`,
  ];

  if (order.notes && order.notes.trim()) {
    lines.push(`Note: ${order.notes.trim()}`);
  }

  lines.push(``);
  lines.push(`Ordered Products:`);
  lines.push(...itemLines);
  lines.push(``);
  lines.push(`Subtotal: ${formatINR(order.subtotal)}`);
  if (order.discountTotal > 0) {
    lines.push(`Discount Savings: -${formatINR(order.discountTotal)}`);
  }
  lines.push(`Total Amount: ${formatINR(order.totalAmount)}`);
  lines.push(`Payment: Confirm on WhatsApp / No online payment`);
  lines.push(``);
  lines.push(`Please confirm availability and delivery timeline. Thank you!`);

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '918238545206';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'KB MART',
  whatsappNumber: '918238545206',
  whatsappDisplay: '+91 8238545206',
  storeEmail: 'support@kbmart.in',
  storeAddress: 'Gujarat, India',
  businessHours: 'Mon – Sat, 9:30 AM – 8:00 PM IST',
  freeDeliveryThreshold: 999,
  deliveryNote: 'Orders confirmed directly on WhatsApp. No online payment required at checkout.',
};
