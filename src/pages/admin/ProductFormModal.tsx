import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../../components/ImageWithFallback.tsx';
import {
  formatINR,
  getDiscountedPrice,
  type Category,
  type Product,
} from '../../shared/types.ts';

interface ProductFormModalProps {
  product: Product | null;
  categories: Category[];
  authToken: string;
  onClose: () => void;
  onSaved: () => void;
  onCategoryCreated: (category: Category) => void;
}

export function ProductFormModal({
  product,
  categories,
  authToken,
  onClose,
  onSaved,
  onCategoryCreated,
}: ProductFormModalProps) {
  const isEditing = Boolean(product);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [discountPercent, setDiscountPercent] = useState(
    product ? String(product.discountPercent) : '0',
  );
  const [stock, setStock] = useState(product ? String(product.stock) : '10');
  const [sku, setSku] = useState(product?.sku ?? '');
  const [categoryId, setCategoryId] = useState<string>(
    product?.categoryId ? String(product.categoryId) : '',
  );
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [isPublished, setIsPublished] = useState(product ? product.isPublished : true);
  const [isFeatured, setIsFeatured] = useState(product ? product.isFeatured : false);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const [showQuickCat, setShowQuickCat] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const numericPrice = Number(price) || 0;
  const numericDiscount = Math.min(99, Math.max(0, Math.round(Number(discountPercent) || 0)));
  const previewFinalPrice = getDiscountedPrice(numericPrice, numericDiscount);

  const inputCls =
    'w-full h-11 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20';

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      const remainingSlots = Math.max(0, 10 - images.length);
      if (remainingSlots === 0) throw new Error('Maximum of 10 images per product reached.');
      Array.from(fileList)
        .slice(0, Math.min(8, remainingSlots))
        .forEach((file) => formData.append('images', file));

      const res = await fetch('/api/admin/uploads', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image upload failed.');

      const urls = (data.files as Array<{ url: string }>).map((f) => f.url);
      setImages((prev) => [...prev, ...urls].slice(0, 10));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/api/media/')) {
      setError('Image URL must start with https:// or http://');
      return;
    }
    setError('');
    setImages((prev) => [...prev, trimmed].slice(0, 10));
    setImageUrlDraft('');
  };

  const moveImage = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleQuickAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    setAddingCategory(true);
    setError('');
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add category.');
      onCategoryCreated(data.category);
      setCategoryId(String(data.category.id));
      setNewCategoryName('');
      setShowQuickCat(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category.');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a product name.');
      return;
    }
    if (numericPrice <= 0) {
      setError('Please enter a valid price greater than zero.');
      return;
    }

    setSaving(true);
    try {
      const endpoint = isEditing ? `/api/admin/products/${product!.id}` : '/api/admin/products';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          price: numericPrice,
          discountPercent: numericDiscount,
          stock: Math.max(0, Math.round(Number(stock) || 0)),
          sku: sku.trim(),
          categoryId: categoryId ? Number(categoryId) : null,
          images,
          isPublished,
          isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product.');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit product' : 'Add new product'}
    >
      <div className="animate-kb-fade w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl bg-white dark:bg-[#111827] text-[#0A0A0B] dark:text-[#F1F5F9] shadow-2xl border border-[#E2E8F0] dark:border-[#1F2937]">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-white dark:bg-[#111827] px-6 py-4 border-b border-[#E2E8F0] dark:border-[#1F2937]">
          <h2 className="font-display text-lg font-bold">
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]"
            aria-label="Close form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="prod-name" className="block text-xs font-semibold mb-1">
              Product Name *
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Cotton Kurta Set or Stainless Steel Flask"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="prod-category" className="text-xs font-semibold">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setShowQuickCat((v) => !v)}
                  className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
                >
                  + New category
                </button>
              </div>
              {showQuickCat ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Category name"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    disabled={addingCategory}
                    onClick={handleQuickAddCategory}
                    className="h-11 px-3 rounded-lg bg-[#0A0A0B] dark:bg-[#2563EB] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {addingCategory ? '...' : 'Add'}
                  </button>
                </div>
              ) : (
                <select
                  id="prod-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label htmlFor="prod-sku" className="block text-xs font-semibold mb-1">
                SKU / Code (optional)
              </label>
              <input
                id="prod-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g., KBM-101"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold mb-1">
                MRP Price (₹) *
              </label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="999"
                className={`${inputCls} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="prod-discount" className="block text-xs font-semibold mb-1">
                Discount (%)
              </label>
              <input
                id="prod-discount"
                type="number"
                min="0"
                max="99"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>

            <div>
              <label htmlFor="prod-stock" className="block text-xs font-semibold mb-1">
                Stock Quantity *
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>

          {numericPrice > 0 && (
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              Customer selling price:{' '}
              <span className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                {formatINR(previewFinalPrice)}
              </span>
              {numericDiscount > 0 && (
                <span className="ml-2">
                  (was <span className="line-through">{formatINR(numericPrice)}</span>, {numericDiscount}% off)
                </span>
              )}
            </p>
          )}

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold mb-1">
              Product Description
            </label>
            <textarea
              id="prod-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write clear details about material, size, features, and what is included..."
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-[#0A0A0B] dark:text-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">
              Product Images ({images.length}/10)
            </label>
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={(e) => handleUploadFiles(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading || images.length >= 10}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-dashed border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/30 px-4 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/50 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                <span>{uploading ? 'Uploading...' : 'Upload Images'}</span>
              </button>

              <div className="flex flex-1 gap-2">
                <input
                  type="url"
                  value={imageUrlDraft}
                  onChange={(e) => setImageUrlDraft(e.target.value)}
                  placeholder="Or paste an https:// image URL"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="h-11 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold hover:border-[#2563EB]"
                  aria-label="Add image URL"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {images.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="group relative rounded-lg border border-[#E2E8F0] dark:border-[#334155] overflow-hidden bg-[#F8FAFC] dark:bg-[#0F172A]"
                  >
                    <div className="aspect-square">
                      <ImageWithFallback src={url} alt={`Product photo ${idx + 1}`} />
                    </div>
                    {idx === 0 && (
                      <span className="absolute top-1 left-1 bg-[#0A0A0B]/85 text-white text-[10px] font-medium px-1.5 py-0.5 rounded">
                        Cover
                      </span>
                    )}
                    <div className="flex items-center justify-between px-1 py-1 bg-white dark:bg-[#1E293B] border-t border-[#E2E8F0] dark:border-[#334155]">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, -1)}
                          className="p-1 text-[#64748B] hover:text-[#0A0A0B] dark:hover:text-white disabled:opacity-30"
                          aria-label="Move image left"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1}
                          onClick={() => moveImage(idx, 1)}
                          className="p-1 text-[#64748B] hover:text-[#0A0A0B] dark:hover:text-white disabled:opacity-30"
                          aria-label="Move image right"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                        aria-label="Remove image"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-2">
              JPEG, PNG, WEBP, or GIF up to 5 MB each. First image is used as the cover photo.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 pt-3 border-t border-[#E2E8F0] dark:border-[#1F2937]">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>Published (visible on store)</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <span>Featured on Home page</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E2E8F0] dark:border-[#1F2937]">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-semibold hover:bg-[#F8FAFC] dark:hover:bg-[#1E293B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="h-11 px-6 rounded-lg bg-[#2563EB] text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
