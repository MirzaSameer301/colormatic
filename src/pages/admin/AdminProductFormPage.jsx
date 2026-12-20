import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { LoadingState, SeoHead } from '@/components/common';
import { Button, Card, Input, Select, Textarea } from '@/components/ui';
import { getAdminCategories, getAdminProduct, saveProduct, slugify } from '@/services/adminService';
import { resolveCatalogImageUrl, uploadAdminCatalogImage } from '@/services/storageService';
import { ROUTE_PATHS } from '@/routes/routePaths';

import { formatCurrency } from '@/utils/formatCurrency';

const initial = {
  name: '', slug: '', sku: '', category_id: '', short_description: '', description: '', pricing_mode: 'fixed', base_price: '', sale_price: '', cost_price: '',
  min_order_quantity: 1, quantity_step: 1, availability_status: 'made_to_order', requires_artwork: false,
  is_featured: false, is_best_seller: false, is_new_arrival: false, is_active: true, badges: [], specs: {}, seo_title: '', seo_description: '',
  variants: [], customization_options: [], images: [], previous_base_price: null,
};

export default function AdminProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(initial);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminCategories({ pageSize: 100 }).then((result) => active && setCategories(result.items)).catch((error) => toast.error(error.message));
    if (id) getAdminProduct(id).then((product) => {
      if (!active) return;
      setForm({
        ...initial, ...product, base_price: product.base_price ?? '', sale_price: product.sale_price ?? '', cost_price: product.cost_price ?? '',
        previous_base_price: product.base_price, variants: (product.product_variants || []).map((v) => ({ ...v, sale_price: v.sale_price ?? '', cost_price: v.cost_price ?? '' })), customization_options: product.product_customization_options || [],
        images: product.product_images || [], category_id: product.category_id || '',
      });
    }).catch((error) => toast.error(error.message)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const handleImage = async (event) => {
    const files = [...event.target.files];
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of files) uploaded.push({ storage_path: await uploadAdminCatalogImage(file, 'products'), alt_text: form.name || file.name });
      setForm((current) => ({ ...current, images: [...current.images, ...uploaded] }));
      toast.success(`${uploaded.length} image${uploaded.length === 1 ? '' : 's'} uploaded.`);
    } catch (error) { toast.error(error.message || 'Unable to upload images.'); }
    finally { event.target.value = ''; setUploading(false); }
  };

  const addVariant = () => setForm((current) => ({ ...current, variants: [...current.variants, { label: '', sku: '', size: '', material: '', price: '', sale_price: '', cost_price: '', tier_pricing: [], is_default: false, is_active: true }] }));
  const addOption = () => setForm((current) => ({ ...current, customization_options: [...current.customization_options, { option_key: '', label: '', input_type: 'select', choices: [], is_required: false, applies_to: 'both', validation_rules: {} }] }));

  const submit = async () => {
    if (form.name.trim().length < 2) { toast.error('Product name is required.'); return; }
    if (form.sku.trim().length < 2) { toast.error('SKU is required.'); return; }
    if (!form.slug.trim()) setField('slug', slugify(form.name));
    setSaving(true);
    try {
      await saveProduct({ ...form, slug: form.slug || slugify(form.name) }, id || null);
      toast.success(id ? 'Product updated.' : 'Product created.'); navigate(ROUTE_PATHS.ADMIN_PRODUCTS);
    } catch (error) { toast.error(error.message || 'Unable to save product.'); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingState fullScreen label="Loading product…" />;

  return (
    <>
      <SeoHead title={id ? 'Edit Product' : 'Create Product'} noindex />
      <div className="flex items-end justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Catalogue</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">{id ? 'Edit Product' : 'Create Product'}</h1></div><div className="flex gap-2"><Button variant="outline" onClick={() => navigate(ROUTE_PATHS.ADMIN_PRODUCTS)}>Cancel</Button><Button loading={saving} onClick={submit}>Save Product</Button></div></div>

      <div className="mt-6 grid gap-6 xl:grid-cols-12"><div className="space-y-6 xl:col-span-8">
        <Card className="space-y-4"><h2 className="font-heading text-lg font-bold text-ink">Basic Information</h2><div className="grid gap-4 sm:grid-cols-2"><Input label="Product Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: id ? form.slug : slugify(e.target.value) })} /><Input label="SKU" required value={form.sku} onChange={(e) => setField('sku', e.target.value)} /><Input label="Slug" required value={form.slug} onChange={(e) => setField('slug', slugify(e.target.value))} /><Select label="Category" value={form.category_id} onChange={(e) => setField('category_id', e.target.value)}><option value="">Uncategorised</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div><Input label="Short Description" value={form.short_description || ''} onChange={(e) => setField('short_description', e.target.value)} /><Textarea label="Description" rows={5} value={form.description || ''} onChange={(e) => setField('description', e.target.value)} /></Card>

        <Card className="space-y-4"><div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-ink">Variants</h2><Button variant="outline" size="sm" onClick={addVariant}><Plus className="h-4 w-4" />Add Variant</Button></div>{form.variants.map((variant, index) => { const varSell = Number(variant.sale_price !== '' && variant.sale_price !== null ? variant.sale_price : variant.price) || 0; const varCost = Number(variant.cost_price) || 0; const varProfit = varSell - varCost; return <div key={index} className="rounded-control border border-white/50 bg-white/30 p-4"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Input label="Label" value={variant.label || ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, label: e.target.value } : v) }))} /><Input label="SKU" value={variant.sku || ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, sku: e.target.value } : v) }))} /><Input label="Size / Dimension" value={variant.size || ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, size: e.target.value } : v) }))} /><Input label="Material" value={variant.material || ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, material: e.target.value } : v) }))} /><Input label="Price" type="number" min="0" value={variant.price ?? ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, price: e.target.value } : v) }))} /><Input label="Sale Price" type="number" min="0" value={variant.sale_price ?? ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, sale_price: e.target.value } : v) }))} /><Input label="Actual Cost (Admin only)" type="number" min="0" step="0.01" placeholder="0" value={variant.cost_price ?? ''} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, cost_price: e.target.value } : v) }))} /></div><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-4"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={variant.is_active !== false} onChange={(e) => setForm((c) => ({ ...c, variants: c.variants.map((v, i) => i === index ? { ...v, is_active: e.target.checked } : v) }))} />Active</label>{varSell > 0 && variant.cost_price !== '' && variant.cost_price !== null && <span className={`text-xs font-semibold ${varProfit >= 0 ? 'text-success' : 'text-danger'}`}>Unit profit: {formatCurrency(varProfit)}</span>}</div><button type="button" onClick={() => setForm((c) => ({ ...c, variants: c.variants.filter((_, i) => i !== index) }))} className="rounded-control p-2 text-danger hover:bg-danger-soft"><Trash2 className="h-4 w-4" /></button></div></div>; })}</Card>

        <Card className="space-y-4"><div className="flex items-center justify-between"><h2 className="font-heading text-lg font-bold text-ink">Customization Options</h2><Button variant="outline" size="sm" onClick={addOption}><Plus className="h-4 w-4" />Add Option</Button></div>{form.customization_options.map((option, index) => <div key={index} className="rounded-control border border-border p-4"><div className="grid gap-3 sm:grid-cols-2"><Input label="Option Key" value={option.option_key || ''} onChange={(e) => setForm((c) => ({ ...c, customization_options: c.customization_options.map((v, i) => i === index ? { ...v, option_key: e.target.value } : v) }))} /><Input label="Label" value={option.label || ''} onChange={(e) => setForm((c) => ({ ...c, customization_options: c.customization_options.map((v, i) => i === index ? { ...v, label: e.target.value } : v) }))} /><Select label="Input Type" value={option.input_type} onChange={(e) => setForm((c) => ({ ...c, customization_options: c.customization_options.map((v, i) => i === index ? { ...v, input_type: e.target.value } : v) }))}><option value="select">Select</option><option value="radio">Radio</option><option value="swatch">Swatch</option><option value="checkbox">Checkbox</option><option value="dimensions">Dimensions</option><option value="number">Number</option><option value="text">Text</option><option value="textarea">Textarea</option><option value="file">File</option></Select><Select label="Applies To" value={option.applies_to || 'both'} onChange={(e) => setForm((c) => ({ ...c, customization_options: c.customization_options.map((v, i) => i === index ? { ...v, applies_to: e.target.value } : v) }))}><option value="both">Both</option><option value="fixed">Fixed Price</option><option value="quotation">Quotation</option></Select></div><Textarea label="Choices JSON" hint='Example: [{"value":"a4","label":"A4","modifier_type":"flat","price_modifier":0}]' rows={4} value={JSON.stringify(option.choices || [], null, 2)} onChange={(e) => { try { const parsed = JSON.parse(e.target.value); if (Array.isArray(parsed)) setForm((c) => ({ ...c, customization_options: c.customization_options.map((v, i) => i === index ? { ...v, choices: parsed } : v) })); } catch { /* Keep the last valid choices until JSON is complete. */ } }} /><div className="mt-3 flex items-center justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(option.is_required)} onChange={(e) => setForm((c) => ({ ...c, customization_options: c.customization_options.map((v, i) => i === index ? { ...v, is_required: e.target.checked } : v) }))} />Required</label><button type="button" onClick={() => setForm((c) => ({ ...c, customization_options: c.customization_options.filter((_, i) => i !== index) }))} className="rounded-control p-2 text-danger hover:bg-danger-soft"><Trash2 className="h-4 w-4" /></button></div></div>)}</Card>
      </div>

      <div className="space-y-6 xl:col-span-4"><Card className="space-y-4"><h2 className="font-heading text-lg font-bold text-ink">Pricing & Availability</h2><Select label="Pricing Type" value={form.pricing_mode} onChange={(e) => setField('pricing_mode', e.target.value)}><option value="fixed">Fixed Price</option><option value="quotation">Quotation Required</option></Select>{form.pricing_mode === 'fixed' && <><Input label="Base Price (PKR)" type="number" min="0" value={form.base_price} onChange={(e) => setField('base_price', e.target.value)} /><Input label="Sale Price (PKR)" type="number" min="0" value={form.sale_price} onChange={(e) => setField('sale_price', e.target.value)} /></>}<Input label="Actual Cost (PKR — Admin only)" type="number" min="0" step="0.01" placeholder="0" hint="Never shown to customers. Used to calculate profit." value={form.cost_price} onChange={(e) => setField('cost_price', e.target.value)} />{form.pricing_mode === 'fixed' && (() => { const sell = Number(form.sale_price !== '' && form.sale_price !== null ? form.sale_price : form.base_price) || 0; const cost = Number(form.cost_price) || 0; if (!sell && !cost) return null; const profit = sell - cost; const margin = sell > 0 ? Math.round((profit / sell) * 100) : 0; return <div className="rounded-control border border-white/50 bg-white/45 p-3 text-xs"><div className="flex justify-between"><span className="text-muted">Selling price</span><span className="font-semibold text-ink">{formatCurrency(sell)}</span></div><div className="mt-1 flex justify-between"><span className="text-muted">Actual cost</span><span className="font-semibold text-ink">{formatCurrency(cost)}</span></div><div className="mt-1.5 flex justify-between border-t border-white/50 pt-1.5 font-bold"><span className="text-ink">Unit profit</span><span className={profit >= 0 ? 'text-success' : 'text-danger'}>{formatCurrency(profit)} ({margin}%)</span></div></div>; })()}<div className="grid grid-cols-2 gap-3"><Input label="Minimum Qty" type="number" min="1" value={form.min_order_quantity} onChange={(e) => setField('min_order_quantity', Number(e.target.value))} /><Input label="Quantity Step" type="number" min="1" value={form.quantity_step} onChange={(e) => setField('quantity_step', Number(e.target.value))} /></div><Select label="Availability" value={form.availability_status} onChange={(e) => setField('availability_status', e.target.value)}><option value="in_stock">In Stock</option><option value="made_to_order">Made to Order</option><option value="out_of_stock">Out of Stock</option></Select></Card>

      <Card className="space-y-3"><h2 className="font-heading text-lg font-bold text-ink">Visibility</h2>{[['is_featured','Featured'],['is_best_seller','Best Seller'],['is_new_arrival','New Arrival'],['is_active','Active'],['requires_artwork','Requires Artwork']].map(([key,label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form[key])} onChange={(e) => setField(key, e.target.checked)} />{label}</label>)}</Card>

      <Card className="space-y-3"><h2 className="font-heading text-lg font-bold text-ink">Images</h2><div className="grid grid-cols-2 gap-2">{form.images.map((image, index) => <div key={image.id || image.storage_path || index} className="space-y-2"><div className="relative"><img src={resolveCatalogImageUrl(image.storage_path)} alt={image.alt_text || ''} className="h-24 w-full rounded-control border border-border object-cover" /><button type="button" aria-label="Remove image" onClick={() => setForm((c) => ({ ...c, images: c.images.filter((_, i) => i !== index) }))} className="absolute right-1 top-1 rounded-control bg-surface p-1 text-danger"><Trash2 className="h-3.5 w-3.5" /></button></div><Input label="Alt Text" value={image.alt_text || ''} onChange={(e) => setForm((c) => ({ ...c, images: c.images.map((v, i) => i === index ? { ...v, alt_text: e.target.value } : v) }))} /></div>)}</div><label className="flex cursor-pointer items-center justify-center gap-2 rounded-control border border-dashed border-border-strong px-3 py-5 text-sm font-medium text-muted hover:bg-surface-muted"><Upload className="h-4 w-4" />{uploading ? 'Uploading…' : 'Upload Images'}<input type="file" multiple accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={handleImage} /></label></Card>

      <Card className="space-y-3"><h2 className="font-heading text-lg font-bold text-ink">SEO</h2><Input label="SEO Title" value={form.seo_title || ''} onChange={(e) => setField('seo_title', e.target.value)} /><Textarea label="SEO Description" rows={3} value={form.seo_description || ''} onChange={(e) => setField('seo_description', e.target.value)} /></Card></div></div>
    </>
  );
}
