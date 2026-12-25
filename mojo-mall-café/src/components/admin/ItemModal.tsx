import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { LIMITS, type Category, type MenuItem, type MenuItemInput } from '../../types/menu';
import { uploadCafeImage } from '../../services/menuService';
import { MenuArtwork } from '../common/MenuArtwork';

interface ItemModalProps {
  open: boolean;
  editingItem: MenuItem | null;
  categories: Category[];
  currency: string;
  onClose: () => void;
  onSave: (input: MenuItemInput, editingId: string | null) => Promise<void>;
}

export const ItemModal: React.FC<ItemModalProps> = ({
  open,
  editingItem,
  categories,
  currency,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('450');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [badge, setBadge] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [published, setPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setUploadProgress(0);
    if (editingItem) {
      setName(editingItem.name);
      setDescription(editingItem.description);
      setPrice(String(editingItem.price));
      setCategoryId(editingItem.categoryId);
      setImageUrl(editingItem.imageUrl || '');
      setBadge(editingItem.badge || '');
      setPrepTime(editingItem.prepTime || '');
      setAvailable(editingItem.available);
      setFeatured(editingItem.featured);
      setPublished(editingItem.published);
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setCategoryId(categories[0]?.id || '');
      setImageUrl('');
      setBadge('');
      setPrepTime('');
      setAvailable(true);
      setFeatured(false);
      setPublished(true);
    }
  }, [open, editingItem, categories]);

  const selectedCategory = categories.find((c) => c.id === categoryId) || categories[0];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const downloadUrl = await uploadCafeImage(file, 'menu', (pct) => setUploadProgress(pct));
      setImageUrl(downloadUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedPrice = Number(price);
    if (!name.trim()) {
      setError('Please enter a dish or drink name.');
      return;
    }
    if (!description.trim()) {
      setError('Please add a short appetizing description.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > LIMITS.ITEM_PRICE_MAX) {
      setError(`Price must be between 1 and ${LIMITS.ITEM_PRICE_MAX.toLocaleString()} ${currency}.`);
      return;
    }
    if (!selectedCategory) {
      setError('Please create a category first before adding menu items.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          description: description.trim(),
          price: parsedPrice,
          categoryId: selectedCategory.id,
          categoryName: selectedCategory.name,
          imageUrl: imageUrl.trim(),
          available,
          featured,
          published,
          badge: badge.trim(),
          prepTime: prepTime.trim(),
        },
        editingItem ? editingItem.id : null
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save menu item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 28 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl bg-[#16110D] border border-[#F5EFE6]/15 rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#F5EFE6]/10 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#F5EFE6]">
                  {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
                </h2>
                <p className="text-xs text-[#A89882]">
                  Changes sync immediately to the live customer menu.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="w-9 h-9 rounded-lg text-[#B9AA98] hover:text-[#F5EFE6] hover:bg-[#261C15] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
              {error && (
                <div className="rounded-lg border border-[#D48A7E]/40 bg-[#3B1E1A]/40 px-4 py-3 text-sm text-[#F2B7AE]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
                <div className="sm:col-span-5 space-y-3">
                  <MenuArtwork
                    src={imageUrl}
                    alt={name || 'Menu item preview'}
                    categorySlug={selectedCategory?.slug || 'coffee'}
                    categoryName={selectedCategory?.name || 'Menu'}
                    aspectClass="aspect-[4/3]"
                    className="rounded-xl border border-[#F5EFE6]/10"
                  />

                  <label className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#C99B4E]/45 text-[#E3C48A] text-xs font-semibold hover:bg-[#C99B4E]/15 transition-colors cursor-pointer">
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Uploading {uploadProgress}%
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-4 h-4" />
                        Upload Food Photo
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </label>

                  <div>
                    <label className="block text-xs text-[#A89882] mb-1">Or paste image URL</label>
                    <input
                      type="text"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      maxLength={LIMITS.ITEM_IMAGE_URL_MAX}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-xs text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-4">
                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Item Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={LIMITS.ITEM_NAME_MAX}
                      placeholder="e.g., Special Mojo Burger"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#C8BAA6] mb-1.5">Price ({currency})</label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={LIMITS.ITEM_PRICE_MAX}
                        step="1"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="450"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] tabular-nums placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C8BAA6] mb-1.5">Category</label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] focus:outline-none focus:border-[#C99B4E]"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8BAA6] mb-1.5">Description</label>
                    <textarea
                      required
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      maxLength={LIMITS.ITEM_DESC_MAX}
                      placeholder="Short, appetizing description for guests..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#C8BAA6] mb-1.5">Highlight Label</label>
                      <input
                        type="text"
                        value={badge}
                        onChange={(e) => setBadge(e.target.value)}
                        maxLength={LIMITS.ITEM_BADGE_MAX}
                        placeholder="Popular, Signature..."
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C8BAA6] mb-1.5">Prep Time</label>
                      <input
                        type="text"
                        value={prepTime}
                        onChange={(e) => setPrepTime(e.target.value)}
                        maxLength={LIMITS.ITEM_PREP_MAX}
                        placeholder="e.g., 15 min"
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/15 text-sm text-[#F5EFE6] placeholder:text-[#6E6050] focus:outline-none focus:border-[#C99B4E]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F5EFE6]/10">
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/10 cursor-pointer">
                  <span className="text-xs font-medium text-[#E5DAC9]">Available</span>
                  <input
                    type="checkbox"
                    checked={available}
                    onChange={(e) => setAvailable(e.target.checked)}
                    className="accent-[#C99B4E] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/10 cursor-pointer">
                  <span className="text-xs font-medium text-[#E5DAC9]">Featured</span>
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-[#C99B4E] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#0F0B09] border border-[#F5EFE6]/10 cursor-pointer">
                  <span className="text-xs font-medium text-[#E5DAC9]">Published</span>
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="accent-[#C99B4E] w-4 h-4"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 min-h-[44px] rounded-lg border border-[#F5EFE6]/15 text-sm text-[#C8BAA6] hover:text-[#F5EFE6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-lg bg-[#C99B4E] text-[#0F0B09] text-sm font-semibold hover:bg-[#D6AF66] disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingItem ? 'Save Changes' : 'Add to Menu'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
