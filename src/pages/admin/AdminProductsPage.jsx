import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Input, Modal, Select } from '@/components/ui';
import { deleteProduct, getAdminCategories, getAdminProducts } from '@/services/adminService';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { formatCurrency } from '@/utils/formatCurrency';

export default function AdminProductsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [products, categoryResult] = await Promise.all([
        getAdminProducts({ search, categoryId, status, page, pageSize }),
        getAdminCategories({ pageSize: 100 }),
      ]);
      setItems(products.items); setTotalCount(products.totalCount); setCategories(categoryResult.items);
    } catch (error) { toast.error(error.message || 'Unable to load products.'); }
    finally { setLoading(false); }
  }, [categoryId, page, pageSize, search, status]);

  useEffect(() => { load(); }, [load]);

  const confirmDelete = async () => {
    try {
      await deleteProduct(deleteTarget.id); toast.success('Product deleted.'); setDeleteTarget(null); load();
    } catch (error) { toast.error(error.message || 'Unable to delete product.'); }
  };

  return (
    <>
      <SeoHead title="Manage Products" noindex />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Catalogue</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">Products</h1></div>
        <Link to={ROUTE_PATHS.ADMIN_PRODUCT_NEW}><Button><Plus className="h-4 w-4" />Add Product</Button></Link>
      </div>

      <Card className="mt-6 p-0 overflow-hidden">
        <div className="grid gap-3 border-b border-white/45 p-4 md:grid-cols-[minmax(220px,1fr)_200px_180px]"><div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" /><Input className="pl-10" placeholder="Search name, SKU, or slug" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} /></div><Select value={categoryId} onChange={(e) => { setPage(1); setCategoryId(e.target.value); }}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select><Select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></Select></div>
        {loading ? <LoadingState label="Loading products…" /> : items.length === 0 ? <EmptyState title="No products found" description="Create a product or adjust filters." /> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-white/50 bg-white/35 text-xs uppercase text-ink opacity-75"><tr><th className="px-5 py-3">Product</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Pricing</th><th className="px-5 py-3 text-right">Price</th><th className="px-5 py-3 text-right">Cost</th><th className="px-5 py-3 text-right">Profit</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-white/35">{items.map((product) => { const sell = product.pricing_mode === 'fixed' ? Number(product.sale_price ?? product.base_price) : null; const cost = product.cost_price !== null && product.cost_price !== undefined ? Number(product.cost_price) : null; const profit = sell !== null && cost !== null ? sell - cost : null; return (<tr key={product.id} className="hover:bg-white/25"><td className="px-5 py-4"><p className="font-semibold text-ink">{product.name}</p><p className="text-xs text-muted">SKU: {product.sku}</p></td><td className="px-5 py-4 text-muted">{product.category?.name || 'Uncategorised'}</td><td className="px-5 py-4"><Badge variant={product.pricing_mode === 'fixed' ? 'success' : 'accent'}>{product.pricing_mode === 'fixed' ? 'Fixed' : 'Quotation'}</Badge></td><td className="px-5 py-4 text-right font-medium text-ink">{sell !== null ? formatCurrency(sell) : '—'}</td><td className="px-5 py-4 text-right text-ink opacity-80">{cost !== null ? formatCurrency(cost) : '—'}</td><td className={`px-5 py-4 text-right font-semibold ${profit === null ? 'text-muted' : profit >= 0 ? 'text-success' : 'text-danger'}`}>{profit !== null ? formatCurrency(profit) : '—'}</td><td className="px-5 py-4"><Badge variant={product.is_active ? 'success' : 'danger'}>{product.is_active ? 'Active' : 'Inactive'}</Badge></td><td className="px-5 py-4"><div className="flex justify-end gap-1"><Link to={`/admin/products/${product.id}/edit`}><button type="button" aria-label={`Edit ${product.name}`} className="rounded-control p-2 text-muted hover:bg-white/45 hover:text-ink"><Pencil className="h-4 w-4" /></button></Link><button type="button" aria-label={`Delete ${product.name}`} onClick={() => setDeleteTarget(product)} className="rounded-control p-2 text-muted hover:bg-danger-soft hover:text-danger"><Trash2 className="h-4 w-4" /></button></div></td></tr>); })}</tbody></table></div>
        )}
        {totalCount > pageSize && <div className="flex justify-end gap-2 border-t border-border p-4"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="outline" disabled={page * pageSize >= totalCount} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </Card>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Product" description="This action requires confirmation."><p className="text-sm text-muted">Delete <strong className="text-ink">{deleteTarget?.name}</strong> and its variants, options, and image records?</p><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={confirmDelete}><Trash2 className="h-4 w-4" />Delete</Button></div></Modal>
    </>
  );
}
