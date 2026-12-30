import crypto from 'crypto';
import {
  and,
  asc,
  desc,
  eq,
  gt,
  ilike,
  inArray,
  or,
  sql,
} from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminSessions,
  adminUsers,
  categories,
  mediaAssets,
  orderItems,
  orders,
  products,
  storeSettings,
} from './schema.ts';
import {
  DEFAULT_STORE_SETTINGS,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  getDiscountedPrice,
  type AdminStats,
  type Category,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Product,
  type StoreSettings,
} from '../shared/types.ts';
import {
  generateSessionToken,
  hashToken,
  isSafeImageUrl,
  sanitizeDigits,
  slugify,
} from '../lib/security.ts';

function toNumber(val: string | number | null | undefined): number {
  const n = typeof val === 'number' ? val : Number(val ?? 0);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

function serializeProduct(
  row: typeof products.$inferSelect,
  categoryName: string | null,
): Product {
  const price = toNumber(row.price);
  const discountPercent = Math.min(99, Math.max(0, row.discountPercent ?? 0));
  const safeImages = Array.isArray(row.images)
    ? row.images.filter((u) => typeof u === 'string' && isSafeImageUrl(u))
    : [];

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price,
    discountPercent,
    finalPrice: getDiscountedPrice(price, discountPercent),
    stock: row.stock,
    sku: row.sku,
    categoryId: row.categoryId,
    categoryName,
    images: safeImages,
    isPublished: row.isPublished,
    isFeatured: row.isFeatured,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeOrderItem(row: typeof orderItems.$inferSelect): OrderItem {
  return {
    id: row.id,
    orderId: row.orderId,
    productId: row.productId,
    productName: row.productName,
    unitPrice: toNumber(row.unitPrice),
    discountPercent: row.discountPercent,
    finalUnitPrice: toNumber(row.finalUnitPrice),
    quantity: row.quantity,
    lineTotal: toNumber(row.lineTotal),
    imageUrl: row.imageUrl,
  };
}

function serializeOrder(
  row: typeof orders.$inferSelect,
  items: OrderItem[],
  whatsappNumber?: string,
  includeWhatsApp = false,
): Order {
  const base: Order = {
    id: row.id,
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    deliveryAddress: row.deliveryAddress,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    notes: row.notes,
    subtotal: toNumber(row.subtotal),
    discountTotal: toNumber(row.discountTotal),
    totalAmount: toNumber(row.totalAmount),
    status: row.status as OrderStatus,
    paymentMethod: row.paymentMethod,
    items,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };

  if (includeWhatsApp) {
    const msg = buildWhatsAppOrderMessage({
      ...base,
      items: items.map((i) => ({
        productName: i.productName,
        quantity: i.quantity,
        finalUnitPrice: i.finalUnitPrice,
        unitPrice: i.unitPrice,
        discountPercent: i.discountPercent,
        lineTotal: i.lineTotal,
      })),
    });
    base.whatsappMessage = msg;
    base.whatsappUrl = buildWhatsAppUrl(
      whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber,
      msg,
    );
  }

  return base;
}

/* ---------------- Store Settings ---------------- */

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const rows = await db.select().from(storeSettings);
    const map = new Map<string, string>();
    for (const r of rows) map.set(r.key, r.value);

    const whatsappNumber =
      sanitizeDigits(map.get('whatsapp_number') ?? '') ||
      DEFAULT_STORE_SETTINGS.whatsappNumber;
    const whatsappDisplay =
      map.get('whatsapp_display')?.trim() ||
      DEFAULT_STORE_SETTINGS.whatsappDisplay;

    const thresholdRaw = Number(map.get('free_delivery_threshold'));

    return {
      storeName: map.get('store_name')?.trim() || DEFAULT_STORE_SETTINGS.storeName,
      whatsappNumber,
      whatsappDisplay,
      storeEmail: map.get('store_email')?.trim() || DEFAULT_STORE_SETTINGS.storeEmail,
      storeAddress: map.get('store_address')?.trim() || DEFAULT_STORE_SETTINGS.storeAddress,
      businessHours:
        map.get('business_hours')?.trim() || DEFAULT_STORE_SETTINGS.businessHours,
      freeDeliveryThreshold: Number.isFinite(thresholdRaw)
        ? Math.max(0, thresholdRaw)
        : DEFAULT_STORE_SETTINGS.freeDeliveryThreshold,
      deliveryNote:
        map.get('delivery_note')?.trim() || DEFAULT_STORE_SETTINGS.deliveryNote,
    };
  } catch (error) {
    console.error('Failed to fetch store settings:', error);
    throw new Error('Could not load store settings.', { cause: error });
  }
}

export async function updateStoreSettings(
  input: Partial<StoreSettings>,
): Promise<StoreSettings> {
  try {
    const entries: Array<[string, string]> = [];
    if (typeof input.storeName === 'string') entries.push(['store_name', input.storeName.trim()]);
    if (typeof input.whatsappNumber === 'string') {
      const clean = sanitizeDigits(input.whatsappNumber);
      if (clean.length >= 10) entries.push(['whatsapp_number', clean]);
    }
    if (typeof input.whatsappDisplay === 'string') {
      entries.push(['whatsapp_display', input.whatsappDisplay.trim()]);
    }
    if (typeof input.storeEmail === 'string') entries.push(['store_email', input.storeEmail.trim()]);
    if (typeof input.storeAddress === 'string') entries.push(['store_address', input.storeAddress.trim()]);
    if (typeof input.businessHours === 'string') entries.push(['business_hours', input.businessHours.trim()]);
    if (typeof input.freeDeliveryThreshold === 'number' && Number.isFinite(input.freeDeliveryThreshold)) {
      entries.push(['free_delivery_threshold', String(Math.max(0, Math.round(input.freeDeliveryThreshold)))]);
    }
    if (typeof input.deliveryNote === 'string') entries.push(['delivery_note', input.deliveryNote.trim()]);

    await db.transaction(async (tx) => {
      for (const [key, value] of entries) {
        await tx
          .insert(storeSettings)
          .values({ key, value, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: storeSettings.key,
            set: { value, updatedAt: new Date() },
          });
      }
    });

    return await getStoreSettings();
  } catch (error) {
    console.error('Failed to update store settings:', error);
    throw new Error('Could not save store settings.', { cause: error });
  }
}

/* ---------------- Categories ---------------- */

export async function listCategories(includeCounts = false): Promise<Category[]> {
  try {
    const rows = await db.select().from(categories).orderBy(asc(categories.name));
    if (!includeCounts) {
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        description: r.description,
        createdAt: r.createdAt.toISOString(),
      }));
    }

    const counts = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .groupBy(products.categoryId);

    const countMap = new Map<number, number>();
    for (const c of counts) {
      if (c.categoryId !== null) countMap.set(c.categoryId, c.count);
    }

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      productCount: countMap.get(r.id) ?? 0,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Failed to list categories:', error);
    throw new Error('Could not load categories.', { cause: error });
  }
}

export async function createCategory(data: {
  name: string;
  description?: string;
}): Promise<Category> {
  try {
    const cleanName = data.name.trim();
    const baseSlug = slugify(cleanName);
    const existing = await db
      .select()
      .from(categories)
      .where(or(eq(categories.slug, baseSlug), ilike(categories.name, cleanName)))
      .limit(1);

    if (existing[0]) {
      throw Object.assign(new Error('A category with this name already exists.'), {
        statusCode: 409,
      });
    }

    const [created] = await db
      .insert(categories)
      .values({
        name: cleanName,
        slug: baseSlug,
        description: (data.description ?? '').trim(),
      })
      .returning();

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      description: created.description,
      productCount: 0,
      createdAt: created.createdAt.toISOString(),
    };
  } catch (error: unknown) {
    if (error instanceof Error && 'statusCode' in error) throw error;
    console.error('Failed to create category:', error);
    throw new Error('Could not create category.', { cause: error });
  }
}

export async function updateCategory(
  id: number,
  data: { name: string; description?: string },
): Promise<Category | null> {
  try {
    const cleanName = data.name.trim();
    const newSlug = slugify(cleanName);

    const [updated] = await db
      .update(categories)
      .set({
        name: cleanName,
        slug: newSlug,
        description: (data.description ?? '').trim(),
      })
      .where(eq(categories.id, id))
      .returning();

    if (!updated) return null;
    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description,
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('Failed to update category:', error);
    throw new Error('Could not update category.', { cause: error });
  }
}

export async function deleteCategory(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete category:', error);
    throw new Error('Could not delete category.', { cause: error });
  }
}

/* ---------------- Products ---------------- */

async function ensureUniqueProductSlug(name: string, excludeId?: number): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let attempt = 1;
  while (attempt <= 20) {
    const rows = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, candidate))
      .limit(1);

    if (!rows[0] || (excludeId !== undefined && rows[0].id === excludeId)) {
      return candidate;
    }
    attempt += 1;
    candidate = `${base}-${attempt}`;
  }
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

export interface ProductFilters {
  search?: string;
  categorySlug?: string;
  categoryId?: number;
  featured?: boolean;
  publishedOnly?: boolean;
  sort?: string;
}

export async function listProducts(filters: ProductFilters = {}): Promise<Product[]> {
  try {
    const conditions = [];
    if (filters.publishedOnly) {
      conditions.push(eq(products.isPublished, true));
    }
    if (filters.featured) {
      conditions.push(eq(products.isFeatured, true));
    }
    if (filters.search && filters.search.trim()) {
      const pattern = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(products.name, pattern),
          ilike(products.description, pattern),
          ilike(products.sku, pattern),
        ),
      );
    }
    if (typeof filters.categoryId === 'number' && Number.isFinite(filters.categoryId)) {
      conditions.push(eq(products.categoryId, filters.categoryId));
    }
    if (filters.categorySlug && filters.categorySlug.trim() && filters.categorySlug !== 'all') {
      conditions.push(eq(categories.slug, filters.categorySlug.trim()));
    }

    let orderByClause;
    switch (filters.sort) {
      case 'price_asc':
        orderByClause = asc(products.price);
        break;
      case 'price_desc':
        orderByClause = desc(products.price);
        break;
      case 'discount':
        orderByClause = desc(products.discountPercent);
        break;
      case 'name':
        orderByClause = asc(products.name);
        break;
      default:
        orderByClause = desc(products.createdAt);
        break;
    }

    const query = db
      .select({
        product: products,
        categoryName: categories.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id));

    const rows =
      conditions.length > 0
        ? await query.where(and(...conditions)).orderBy(orderByClause)
        : await query.orderBy(orderByClause);

    return rows.map((r) => serializeProduct(r.product, r.categoryName));
  } catch (error) {
    console.error('Failed to list products:', error);
    throw new Error('Could not load products.', { cause: error });
  }
}

export async function getProductBySlug(
  slug: string,
  publishedOnly = true,
): Promise<Product | null> {
  try {
    const conditions = [eq(products.slug, slug.trim())];
    if (publishedOnly) conditions.push(eq(products.isPublished, true));

    const rows = await db
      .select({
        product: products,
        categoryName: categories.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...conditions))
      .limit(1);

    if (!rows[0]) return null;
    return serializeProduct(rows[0].product, rows[0].categoryName);
  } catch (error) {
    console.error('Failed to fetch product by slug:', error);
    throw new Error('Could not load product details.', { cause: error });
  }
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  discountPercent: number;
  stock: number;
  sku?: string;
  categoryId?: number | null;
  images: string[];
  isPublished: boolean;
  isFeatured: boolean;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  try {
    const slug = await ensureUniqueProductSlug(input.name);
    const safeImages = input.images.filter(isSafeImageUrl).slice(0, 10);

    const [created] = await db
      .insert(products)
      .values({
        name: input.name.trim(),
        slug,
        description: input.description.trim(),
        price: input.price.toFixed(2),
        discountPercent: Math.min(99, Math.max(0, Math.round(input.discountPercent))),
        stock: Math.max(0, Math.round(input.stock)),
        sku: (input.sku ?? '').trim(),
        categoryId: input.categoryId ?? null,
        images: safeImages,
        isPublished: input.isPublished,
        isFeatured: input.isFeatured,
        updatedAt: new Date(),
      })
      .returning();

    let categoryName: string | null = null;
    if (created.categoryId) {
      const cat = await db
        .select({ name: categories.name })
        .from(categories)
        .where(eq(categories.id, created.categoryId))
        .limit(1);
      categoryName = cat[0]?.name ?? null;
    }

    return serializeProduct(created, categoryName);
  } catch (error) {
    console.error('Failed to create product:', error);
    throw new Error('Could not save product.', { cause: error });
  }
}

export async function updateProduct(
  id: number,
  input: ProductInput,
): Promise<Product | null> {
  try {
    const existing = await db
      .select({ id: products.id, name: products.name, slug: products.slug })
      .from(products)
      .where(eq(products.id, id))
      .limit(1);

    if (!existing[0]) return null;

    const slug =
      existing[0].name === input.name.trim()
        ? existing[0].slug
        : await ensureUniqueProductSlug(input.name, id);

    const safeImages = input.images.filter(isSafeImageUrl).slice(0, 10);

    const [updated] = await db
      .update(products)
      .set({
        name: input.name.trim(),
        slug,
        description: input.description.trim(),
        price: input.price.toFixed(2),
        discountPercent: Math.min(99, Math.max(0, Math.round(input.discountPercent))),
        stock: Math.max(0, Math.round(input.stock)),
        sku: (input.sku ?? '').trim(),
        categoryId: input.categoryId ?? null,
        images: safeImages,
        isPublished: input.isPublished,
        isFeatured: input.isFeatured,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();

    let categoryName: string | null = null;
    if (updated.categoryId) {
      const cat = await db
        .select({ name: categories.name })
        .from(categories)
        .where(eq(categories.id, updated.categoryId))
        .limit(1);
      categoryName = cat[0]?.name ?? null;
    }

    return serializeProduct(updated, categoryName);
  } catch (error) {
    console.error('Failed to update product:', error);
    throw new Error('Could not update product.', { cause: error });
  }
}

export async function toggleProductFlag(
  id: number,
  field: 'isPublished' | 'isFeatured',
  value: boolean,
): Promise<Product | null> {
  try {
    const patch =
      field === 'isPublished'
        ? { isPublished: value, updatedAt: new Date() }
        : { isFeatured: value, updatedAt: new Date() };

    const [updated] = await db
      .update(products)
      .set(patch)
      .where(eq(products.id, id))
      .returning();

    if (!updated) return null;

    let categoryName: string | null = null;
    if (updated.categoryId) {
      const cat = await db
        .select({ name: categories.name })
        .from(categories)
        .where(eq(categories.id, updated.categoryId))
        .limit(1);
      categoryName = cat[0]?.name ?? null;
    }
    return serializeProduct(updated, categoryName);
  } catch (error) {
    console.error('Failed to toggle product status:', error);
    throw new Error('Could not update product visibility.', { cause: error });
  }
}

export async function deleteProduct(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete product:', error);
    throw new Error('Could not delete product.', { cause: error });
  }
}

/* ---------------- Media Assets ---------------- */

export async function saveMediaAsset(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
  adminUserId: number;
}): Promise<{ id: string; url: string; filename: string; sizeBytes: number }> {
  try {
    const id = crypto.randomUUID();
    const dataBase64 = params.buffer.toString('base64');
    await db.insert(mediaAssets).values({
      id,
      filename: params.filename.slice(0, 120),
      mimeType: params.mimeType,
      dataBase64,
      sizeBytes: params.buffer.length,
      createdBy: params.adminUserId,
    });
    return {
      id,
      url: `/api/media/${id}`,
      filename: params.filename,
      sizeBytes: params.buffer.length,
    };
  } catch (error) {
    console.error('Failed to store uploaded image:', error);
    throw new Error('Could not upload image.', { cause: error });
  }
}

export async function getMediaAsset(id: string) {
  try {
    const rows = await db
      .select({
        mimeType: mediaAssets.mimeType,
        dataBase64: mediaAssets.dataBase64,
      })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to load media asset:', error);
    throw new Error('Could not load image.', { cause: error });
  }
}

/* ---------------- Orders ---------------- */

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  notes?: string;
  items: Array<{ productId: number; quantity: number }>;
}

export async function createOrder(payload: CreateOrderPayload): Promise<{
  order: Order;
  lookupToken: string;
}> {
  const settings = await getStoreSettings();
  const productIds = Array.from(new Set(payload.items.map((i) => i.productId)));

  try {
    const result = await db.transaction(async (tx) => {
      const dbProducts = await tx
        .select()
        .from(products)
        .where(
          and(
            inArray(products.id, productIds),
            eq(products.isPublished, true),
          ),
        );

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      // Validate every item & aggregate duplicate productIds
      const qtyByProduct = new Map<number, number>();
      for (const item of payload.items) {
        const current = qtyByProduct.get(item.productId) ?? 0;
        qtyByProduct.set(item.productId, current + item.quantity);
      }

      let subtotal = 0;
      let totalAmount = 0;

      const preparedItems: Array<{
        productId: number;
        productName: string;
        unitPrice: number;
        discountPercent: number;
        finalUnitPrice: number;
        quantity: number;
        lineTotal: number;
        imageUrl: string;
      }> = [];

      for (const [productId, quantity] of qtyByProduct.entries()) {
        const prod = productMap.get(productId);
        if (!prod) {
          throw Object.assign(
            new Error('One or more products in your cart are no longer available.'),
            { statusCode: 400 },
          );
        }
        if (prod.stock < quantity) {
          throw Object.assign(
            new Error(
              prod.stock <= 0
                ? `"${prod.name}" is currently out of stock.`
                : `Only ${prod.stock} unit(s) of "${prod.name}" are available.`,
            ),
            { statusCode: 400 },
          );
        }

        const unitPrice = toNumber(prod.price);
        const discountPercent = Math.min(99, Math.max(0, prod.discountPercent));
        const finalUnitPrice = getDiscountedPrice(unitPrice, discountPercent);
        const lineMrp = Math.round(unitPrice * quantity * 100) / 100;
        const lineTotal = Math.round(finalUnitPrice * quantity * 100) / 100;

        subtotal += lineMrp;
        totalAmount += lineTotal;

        const imgs = Array.isArray(prod.images) ? prod.images : [];
        preparedItems.push({
          productId: prod.id,
          productName: prod.name,
          unitPrice,
          discountPercent,
          finalUnitPrice,
          quantity,
          lineTotal,
          imageUrl: imgs[0] ?? '',
        });

        // Decrement stock safely
        const updated = await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${quantity}`,
            updatedAt: new Date(),
          })
          .where(and(eq(products.id, prod.id), gt(products.stock, quantity - 1)))
          .returning({ id: products.id });

        if (!updated.length) {
          throw Object.assign(
            new Error(`Insufficient stock for "${prod.name}". Please refresh your cart.`),
            { statusCode: 409 },
          );
        }
      }

      subtotal = Math.round(subtotal * 100) / 100;
      totalAmount = Math.round(totalAmount * 100) / 100;
      const discountTotal = Math.max(0, Math.round((subtotal - totalAmount) * 100) / 100);

      const year = new Date().getFullYear();
      const suffix = crypto.randomInt(10000, 99999).toString();
      const orderNumber = `KBM-${year}-${suffix}`;
      const lookupToken = crypto.randomBytes(18).toString('hex');

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          customerName: payload.customerName.trim(),
          customerPhone: sanitizeDigits(payload.customerPhone).slice(-10),
          deliveryAddress: payload.deliveryAddress.trim(),
          city: payload.city.trim(),
          state: payload.state.trim(),
          pincode: sanitizeDigits(payload.pincode).slice(0, 6),
          notes: (payload.notes ?? '').trim(),
          subtotal: subtotal.toFixed(2),
          discountTotal: discountTotal.toFixed(2),
          totalAmount: totalAmount.toFixed(2),
          status: 'Pending',
          paymentMethod: 'WhatsApp Order',
          lookupToken,
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          preparedItems.map((i) => ({
            orderId: createdOrder.id,
            productId: i.productId,
            productName: i.productName,
            unitPrice: i.unitPrice.toFixed(2),
            discountPercent: i.discountPercent,
            finalUnitPrice: i.finalUnitPrice.toFixed(2),
            quantity: i.quantity,
            lineTotal: i.lineTotal.toFixed(2),
            imageUrl: i.imageUrl,
          })),
        )
        .returning();

      const serialized = serializeOrder(
        createdOrder,
        insertedItems.map(serializeOrderItem),
        settings.whatsappNumber,
        true,
      );

      return { order: serialized, lookupToken };
    });

    return result;
  } catch (error: unknown) {
    if (error instanceof Error && 'statusCode' in error) throw error;
    console.error('Failed to create order:', error);
    throw new Error('Could not place your order. Please try again.', { cause: error });
  }
}

export async function lookupCustomerOrders(params: {
  orderNumber?: string;
  customerPhone?: string;
  references?: Array<{ orderNumber: string; lookupToken: string }>;
}): Promise<Order[]> {
  try {
    const settings = await getStoreSettings();
    let orderRows: Array<typeof orders.$inferSelect> = [];

    if (params.orderNumber && params.customerPhone) {
      const cleanPhone = sanitizeDigits(params.customerPhone).slice(-10);
      orderRows = await db
        .select()
        .from(orders)
        .where(
          and(
            ilike(orders.orderNumber, params.orderNumber.trim()),
            eq(orders.customerPhone, cleanPhone),
          ),
        )
        .orderBy(desc(orders.createdAt));
    } else if (params.references && params.references.length > 0) {
      const refNumbers = params.references.slice(0, 20).map((r) => r.orderNumber);
      const tokenByNumber = new Map(
        params.references.map((r) => [r.orderNumber.toUpperCase(), r.lookupToken]),
      );
      const candidates = await db
        .select()
        .from(orders)
        .where(inArray(orders.orderNumber, refNumbers))
        .orderBy(desc(orders.createdAt));

      orderRows = candidates.filter((row) => {
        const expected = tokenByNumber.get(row.orderNumber.toUpperCase());
        return Boolean(expected && expected === row.lookupToken);
      });
    }

    if (orderRows.length === 0) return [];

    const ids = orderRows.map((o) => o.id);
    const itemsRows = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, ids));

    const itemsMap = new Map<number, OrderItem[]>();
    for (const row of itemsRows) {
      const list = itemsMap.get(row.orderId) ?? [];
      list.push(serializeOrderItem(row));
      itemsMap.set(row.orderId, list);
    }

    return orderRows.map((o) =>
      serializeOrder(o, itemsMap.get(o.id) ?? [], settings.whatsappNumber, true),
    );
  } catch (error) {
    console.error('Failed to look up orders:', error);
    throw new Error('Could not look up orders.', { cause: error });
  }
}

export async function listAllOrdersAdmin(): Promise<Order[]> {
  try {
    const settings = await getStoreSettings();
    const orderRows = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));

    if (orderRows.length === 0) return [];

    const ids = orderRows.map((o) => o.id);
    const itemsRows = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, ids));

    const itemsMap = new Map<number, OrderItem[]>();
    for (const row of itemsRows) {
      const list = itemsMap.get(row.orderId) ?? [];
      list.push(serializeOrderItem(row));
      itemsMap.set(row.orderId, list);
    }

    return orderRows.map((o) =>
      serializeOrder(o, itemsMap.get(o.id) ?? [], settings.whatsappNumber, false),
    );
  } catch (error) {
    console.error('Failed to list admin orders:', error);
    throw new Error('Could not load orders.', { cause: error });
  }
}

export async function updateOrderStatus(
  id: number,
  status: OrderStatus,
): Promise<Order | null> {
  try {
    const [updated] = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();

    if (!updated) return null;

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, updated.id));

    return serializeOrder(updated, items.map(serializeOrderItem));
  } catch (error) {
    console.error('Failed to update order status:', error);
    throw new Error('Could not update order status.', { cause: error });
  }
}

export async function deleteOrder(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(orders)
      .where(eq(orders.id, id))
      .returning({ id: orders.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete order:', error);
    throw new Error('Could not delete order.', { cause: error });
  }
}

/* ---------------- Admin Stats & Sessions ---------------- */

export async function getAdminStats(): Promise<AdminStats> {
  try {
    const [prodStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        published: sql<number>`count(*) filter (where ${products.isPublished} = true)::int`,
        outOfStock: sql<number>`count(*) filter (where ${products.stock} <= 0)::int`,
      })
      .from(products);

    const [catStats] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(categories);

    const [orderStats] = await db
      .select({
        total: sql<number>`count(*)::int`,
        pending: sql<number>`count(*) filter (where ${orders.status} = 'Pending')::int`,
        revenue: sql<string>`coalesce(sum(${orders.totalAmount}) filter (where ${orders.status} <> 'Cancelled'), 0)::text`,
      })
      .from(orders);

    return {
      totalProducts: prodStats?.total ?? 0,
      publishedProducts: prodStats?.published ?? 0,
      outOfStockProducts: prodStats?.outOfStock ?? 0,
      totalCategories: catStats?.total ?? 0,
      totalOrders: orderStats?.total ?? 0,
      pendingOrders: orderStats?.pending ?? 0,
      totalRevenue: toNumber(orderStats?.revenue),
    };
  } catch (error) {
    console.error('Failed to compute admin stats:', error);
    throw new Error('Could not load dashboard metrics.', { cause: error });
  }
}

export async function createAdminSession(adminUserId: number): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7); // 7 days

  await db.insert(adminSessions).values({
    tokenHash,
    adminUserId,
    expiresAt,
  });

  return token;
}

export async function deleteAdminSession(rawToken: string): Promise<void> {
  try {
    const tokenHash = hashToken(rawToken);
    await db.delete(adminSessions).where(eq(adminSessions.tokenHash, tokenHash));
  } catch (error) {
    console.error('Failed to revoke admin session:', error);
  }
}

export async function countAdminUsers(): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(adminUsers);
  return row?.total ?? 0;
}
