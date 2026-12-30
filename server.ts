import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import { adminUsers } from './src/db/schema.ts';
import {
  countAdminUsers,
  createAdminSession,
  createCategory,
  createOrder,
  createProduct,
  deleteAdminSession,
  deleteCategory,
  deleteOrder,
  deleteProduct,
  getAdminStats,
  getMediaAsset,
  getProductBySlug,
  getStoreSettings,
  listAllOrdersAdmin,
  listCategories,
  listProducts,
  lookupCustomerOrders,
  saveMediaAsset,
  toggleProductFlag,
  updateCategory,
  updateOrderStatus,
  updateProduct,
  updateStoreSettings,
} from './src/db/queries.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  detectImageMime,
  hashPassword,
  safeEqualString,
  verifyPassword,
} from './src/lib/security.ts';
import { requireAdmin, type AdminRequest } from './src/middleware/auth.ts';
import { ORDER_STATUSES } from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per file
    files: 8,
  },
});

/* ---------------- Validation Schemas ---------------- */

const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(140),
  description: z.string().trim().max(4000).default(''),
  price: z.coerce.number().positive('Price must be greater than zero.').max(10000000),
  discountPercent: z.coerce.number().int().min(0).max(99).default(0),
  stock: z.coerce.number().int().min(0).max(1000000).default(0),
  sku: z.string().trim().max(64).optional().default(''),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  images: z.array(z.string().trim().min(1).max(1000)).max(10).default([]),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required.').max(80),
  description: z.string().trim().max(500).optional().default(''),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  customerPhone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 10, 'Please enter a valid 10-digit mobile number.'),
  deliveryAddress: z
    .string()
    .trim()
    .min(6, 'Please enter your complete delivery address.')
    .max(500),
  city: z.string().trim().min(2, 'Please enter your city.').max(80),
  state: z.string().trim().min(2, 'Please enter your state.').max(80),
  pincode: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length === 6, 'Please enter a valid 6-digit PIN code.'),
  notes: z.string().trim().max(400).optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1, 'Your cart is empty.')
    .max(50),
});

const orderLookupSchema = z.object({
  orderNumber: z.string().trim().max(40).optional(),
  customerPhone: z.string().trim().max(20).optional(),
  references: z
    .array(
      z.object({
        orderNumber: z.string().trim().min(1).max(40),
        lookupToken: z.string().trim().min(1).max(120),
      }),
    )
    .max(20)
    .optional(),
});

const setupAdminSchema = z.object({
  name: z.string().trim().min(2).max(80).default('Store Admin'),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128),
});

const loginAdminSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  password: z.string().min(1, 'Please enter your password.').max(128),
});

const settingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80).optional(),
  whatsappNumber: z.string().trim().min(10).max(20).optional(),
  whatsappDisplay: z.string().trim().min(10).max(25).optional(),
  storeEmail: z.string().trim().email().max(120).optional(),
  storeAddress: z.string().trim().min(2).max(240).optional(),
  businessHours: z.string().trim().min(2).max(120).optional(),
  freeDeliveryThreshold: z.coerce.number().min(0).max(100000).optional(),
  deliveryNote: z.string().trim().max(300).optional(),
});

function formatZodError(err: z.ZodError): string {
  return err.issues[0]?.message || 'Invalid input provided.';
}

function getHttpStatus(error: unknown): number {
  if (
    error &&
    typeof error === 'object' &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
  ) {
    return (error as { statusCode: number }).statusCode;
  }
  return 500;
}

/* =====================================================================
 *  PUBLIC STOREFRONT API ROUTES
 * ===================================================================== */

app.get('/api/store/settings', async (_req, res) => {
  try {
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/categories', async (_req, res) => {
  try {
    const items = await listCategories(true);
    res.json({ categories: items });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
    const categorySlug =
      typeof req.query['category'] === 'string' ? req.query['category'] : undefined;
    const featured = req.query['featured'] === 'true';
    const sort = typeof req.query['sort'] === 'string' ? req.query['sort'] : undefined;

    const items = await listProducts({
      search,
      categorySlug,
      featured,
      publishedOnly: true,
      sort,
    });
    res.json({ products: items });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const product = await getProductBySlug(req.params.slug, true);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/media/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!/^[a-f0-9-]{8,64}$/i.test(id)) {
      res.status(400).send('Invalid media identifier');
      return;
    }
    const asset = await getMediaAsset(id);
    if (!asset) {
      res.status(404).send('Image not found');
      return;
    }
    const buffer = Buffer.from(asset.dataBase64, 'base64');
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(buffer);
  } catch {
    res.status(500).send('Failed to load image');
  }
});

app.post('/api/orders', async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }

  try {
    const result = await createOrder(parsed.data);
    res.status(201).json(result);
  } catch (error) {
    const status = getHttpStatus(error);
    res.status(status).json({
      error: error instanceof Error ? error.message : 'Could not place order.',
    });
  }
});

app.post('/api/orders/lookup', async (req, res) => {
  const parsed = orderLookupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }

  try {
    const found = await lookupCustomerOrders(parsed.data);
    res.json({ orders: found });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

/* =====================================================================
 *  ADMIN AUTH ROUTES (Strictly isolated, zero credentials exposed)
 * ===================================================================== */

app.get('/api/admin/auth/status', async (_req, res) => {
  try {
    const envEmail = (process.env['ADMIN_EMAIL'] ?? '').trim();
    const envPass = (process.env['ADMIN_PASSWORD'] ?? '').trim();
    const envConfigured = Boolean(envEmail && envPass);
    const total = await countAdminUsers();
    res.json({
      needsSetup: !envConfigured && total === 0,
      envAdminConfigured: envConfigured,
    });
  } catch (error) {
    console.error('Admin auth status failed:', error);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
});

app.post('/api/admin/auth/setup', async (req, res) => {
  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }

  const envEmail = (process.env['ADMIN_EMAIL'] ?? '').trim();
  const envPass = (process.env['ADMIN_PASSWORD'] ?? '').trim();
  if (envEmail && envPass) {
    res.status(403).json({ error: 'Admin account is already configured.' });
    return;
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const passwordHash = hashPassword(parsed.data.password);

    const created = await db.transaction(async (tx) => {
      // Advisory lock prevents race condition claiming first admin
      await tx.execute(sql`SELECT pg_advisory_xact_lock(904821)`);
      const [countRow] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(adminUsers);
      if ((countRow?.total ?? 0) > 0) {
        return null;
      }

      const [row] = await tx
        .insert(adminUsers)
        .values({
          email,
          name: parsed.data.name,
          passwordHash,
          role: 'admin',
        })
        .returning({
          id: adminUsers.id,
          email: adminUsers.email,
          name: adminUsers.name,
          role: adminUsers.role,
        });
      return row;
    });

    if (!created) {
      res.status(403).json({ error: 'Admin setup is already completed. Please sign in.' });
      return;
    }

    const token = await createAdminSession(created.id);
    res.status(201).json({ token, admin: created });
  } catch (error) {
    console.error('Admin setup failed:', error);
    res.status(500).json({ error: 'Could not complete admin setup.' });
  }
});

app.post('/api/admin/auth/login', async (req, res) => {
  const parsed = loginAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const password = parsed.data.password;

    const envEmail = (process.env['ADMIN_EMAIL'] ?? '').toLowerCase().trim();
    const envPass = process.env['ADMIN_PASSWORD'] ?? '';

    // Env-configured admin overrides fallback hash
    if (envEmail && envPass) {
      if (!safeEqualString(email, envEmail) || !safeEqualString(password, envPass)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const [adminRow] = await db
        .insert(adminUsers)
        .values({ email: envEmail, name: 'Store Admin', role: 'admin' })
        .onConflictDoUpdate({
          target: adminUsers.email,
          set: { role: 'admin' },
        })
        .returning({
          id: adminUsers.id,
          email: adminUsers.email,
          name: adminUsers.name,
          role: adminUsers.role,
        });

      const token = await createAdminSession(adminRow.id);
      res.json({ token, admin: adminRow });
      return;
    }

    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    const user = rows[0];
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = await createAdminSession(user.id);
    res.json({
      token,
      admin: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Admin login failed:', error);
    res.status(500).json({ error: 'Sign in failed. Please try again.' });
  }
});

app.post('/api/admin/auth/google', async (req, res) => {
  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken.trim() : '';
  if (!idToken) {
    res.status(400).json({ error: 'Missing Google sign-in token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email ?? '').toLowerCase().trim();
    if (!email) {
      res.status(403).json({ error: 'Google account has no verified email.' });
      return;
    }

    const envEmail = (process.env['ADMIN_EMAIL'] ?? '').toLowerCase().trim();

    const adminRow = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(904821)`);
      const existingByEmail = await tx
        .select()
        .from(adminUsers)
        .where(eq(adminUsers.email, email))
        .limit(1);

      if (existingByEmail[0]) {
        const [updated] = await tx
          .update(adminUsers)
          .set({ uid: decoded.uid })
          .where(eq(adminUsers.id, existingByEmail[0].id))
          .returning({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
          });
        return updated;
      }

      if (envEmail && safeEqualString(email, envEmail)) {
        const [inserted] = await tx
          .insert(adminUsers)
          .values({
            uid: decoded.uid,
            email,
            name: decoded.name || 'Store Admin',
            role: 'admin',
          })
          .returning({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
          });
        return inserted;
      }

      const [countRow] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(adminUsers);

      if (!envEmail && (countRow?.total ?? 0) === 0) {
        const [firstAdmin] = await tx
          .insert(adminUsers)
          .values({
            uid: decoded.uid,
            email,
            name: decoded.name || 'Store Admin',
            role: 'admin',
          })
          .returning({
            id: adminUsers.id,
            email: adminUsers.email,
            name: adminUsers.name,
            role: adminUsers.role,
          });
        return firstAdmin;
      }

      return null;
    });

    if (!adminRow) {
      res.status(403).json({
        error: 'Access denied. This Google account is not authorized as KB MART admin.',
      });
      return;
    }

    const token = await createAdminSession(adminRow.id);
    res.json({ token, admin: adminRow });
  } catch (error) {
    console.error('Google admin auth failed:', error);
    res.status(401).json({ error: 'Could not verify Google sign-in.' });
  }
});

app.get('/api/admin/auth/me', requireAdmin, (req: AdminRequest, res) => {
  res.json({ admin: req.adminUser });
});

app.post('/api/admin/auth/logout', requireAdmin, async (req: AdminRequest, res) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    await deleteAdminSession(header.slice('Bearer '.length).trim());
  }
  res.json({ ok: true });
});

/* =====================================================================
 *  PROTECTED ADMIN MANAGEMENT ROUTES
 * ===================================================================== */

app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const stats = await getAdminStats();
    res.json({ stats });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
    const categorySlug =
      typeof req.query['category'] === 'string' ? req.query['category'] : undefined;
    const items = await listProducts({
      search,
      categorySlug,
      publishedOnly: false,
      sort: 'newest',
    });
    res.json({ products: items });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }

  try {
    const product = await createProduct(parsed.data);
    res.status(201).json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }

  try {
    const product = await updateProduct(id, parsed.data);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.patch('/api/admin/products/:id/toggle', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  const field = req.body?.field;
  const value = req.body?.value;
  if ((field !== 'isPublished' && field !== 'isFeatured') || typeof value !== 'boolean') {
    res.status(400).json({ error: 'Invalid toggle request.' });
    return;
  }

  try {
    const product = await toggleProductFlag(id, field, value);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid product ID.' });
    return;
  }
  try {
    const ok = await deleteProduct(id);
    if (!ok) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.post(
  '/api/admin/uploads',
  requireAdmin,
  upload.array('images', 8),
  async (req: AdminRequest, res) => {
    try {
      const files = Array.isArray(req.files) ? req.files : [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please select at least one image file.' });
        return;
      }

      const uploaded: Array<{ id: string; url: string; filename: string; sizeBytes: number }> = [];
      for (const file of files) {
        const mimeType = detectImageMime(file.buffer);
        if (!mimeType) {
          res.status(400).json({
            error: `"${file.originalname}" is not a supported image. Please upload JPEG, PNG, WEBP, or GIF files.`,
          });
          return;
        }
        const saved = await saveMediaAsset({
          filename: file.originalname,
          mimeType,
          buffer: file.buffer,
          adminUserId: req.adminUser!.id,
        });
        uploaded.push(saved);
      }

      res.status(201).json({ files: uploaded });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Could not upload images.',
      });
    }
  },
);

app.get('/api/admin/categories', requireAdmin, async (_req, res) => {
  try {
    const items = await listCategories(true);
    res.json({ categories: items });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  try {
    const category = await createCategory(parsed.data);
    res.status(201).json({ category });
  } catch (error) {
    const status = getHttpStatus(error);
    res.status(status).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid category ID.' });
    return;
  }
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  try {
    const category = await updateCategory(id, parsed.data);
    if (!category) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid category ID.' });
    return;
  }
  try {
    const ok = await deleteCategory(id);
    if (!ok) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  try {
    const items = await listAllOrdersAdmin();
    res.json({ orders: items });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.patch('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid order ID.' });
    return;
  }
  const status = req.body?.status;
  if (!ORDER_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  try {
    const order = await updateOrderStatus(id, status);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid order ID.' });
    return;
  }
  try {
    const ok = await deleteOrder(id);
    if (!ok) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.get('/api/admin/settings', requireAdmin, async (_req, res) => {
  try {
    const settings = await getStoreSettings();
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: formatZodError(parsed.error) });
    return;
  }
  try {
    const settings = await updateStoreSettings(parsed.data);
    res.json({ settings });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : 'Server error' });
  }
});

/* Error handler for multer / body parse errors */
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Image file is too large. Maximum size is 5 MB per image.'
          : err.code === 'LIMIT_FILE_COUNT'
            ? 'You can upload up to 8 images at once.'
            : 'Image upload failed.';
      res.status(400).json({ error: msg });
      return;
    }
    if (err) {
      console.error('Unhandled API error:', err);
      res.status(500).json({ error: 'Unexpected server error.' });
      return;
    }
    next();
  },
);

/* =====================================================================
 *  VITE DEV MIDDLEWARE / STATIC PRODUCTION SERVING
 * ===================================================================== */

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd && !fs.existsSync(path.join(distPath, 'index.html'))) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use('/src/assets', express.static(path.join(distPath, 'src/assets')));
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KB MART server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KB MART server:', err);
  process.exit(1);
});
