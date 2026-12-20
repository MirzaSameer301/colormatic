import { useCallback, useEffect, useState } from 'react';
import { FolderPlus, Pencil, Search, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, LoadingState, SeoHead } from '@/components/common';
import { Badge, Button, Card, Input, Modal, Textarea } from '@/components/ui';
import { deleteCategory, getAdminCategories, saveCategory, slugify } from '@/services/adminService';
import { resolveCatalogImageUrl, uploadAdminCatalogImage } from '@/services/storageService';

const emptyCategory = { name: '', slug: '', description: '', image_path: '', display_order: 0, is_active: true, seo_title: '', seo_description: '' };

export default function AdminCategoriesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [editor, setEditor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminCategories({ search, page, pageSize });
      setItems(result.items); setTotalCount(result.totalCount);
    } catch (error) { toast.error(error.message || 'Unable to load categories.'); }
    finally { setLoading(false); }
  }, [page, pageSize, search]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => setEditor({ ...emptyCategory });
  const openEdit = (category) => setEditor({ ...category });

  const save = async () => {
    if (editor.name.trim().length < 2) { toast.error('Category name must have at least 2 characters.'); return; }
    setSaving(true);
    try {
      await saveCategory(editor, editor.id || null);
      toast.success(editor.id ? 'Category updated.' : 'Category created.');
      setEditor(null); load();
    } catch (error) { toast.error(error.message || 'Unable to save category.'); }
    finally { setSaving(false); }
  };

  const handleImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const path = await uploadAdminCatalogImage(file, 'categories');
      setEditor((current) => ({ ...current, image_path: path }));
      toast.success('Category image uploaded.');
    } catch (error) { toast.error(error.message || 'Unable to upload image.'); }
    finally { event.target.value = ''; setUploading(false); }
  };

  const confirmDelete = async () => {
    try {
      await deleteCategory(deleteTarget.id);
      toast.success('Category deleted.'); setDeleteTarget(null); load();
    } catch (error) { toast.error(error.message || 'Unable to delete category.'); }
  };

  return (
    <>
      <SeoHead title="Manage Categories" noindex />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Catalogue</p><h1 className="mt-1 font-heading text-2xl font-extrabold text-ink sm:text-3xl">Categories</h1></div>
        <Button onClick={openNew}><FolderPlus className="h-4 w-4" />Add Category</Button>
      </div>

      <Card className="mt-6 p-0 overflow-hidden">
        <div className="border-b border-border p-4"><div className="relative max-w-md"><Search className="absolute left-3 top-3 h-4 w-4 text-muted" /><Input className="pl-9" placeholder="Search categories" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} /></div></div>
        {loading ? <LoadingState label="Loading categories…" /> : items.length === 0 ? <EmptyState title="No categories found" description="Create a category or adjust your search." /> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-white/50 bg-white/35 text-xs uppercase text-ink/75"><tr><th className="px-5 py-3">Category</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Order</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-white/35">{items.map((category) => (
            <tr key={category.id} className="hover:bg-white/25"><td className="px-5 py-4"><div className="flex items-center gap-3"><img src={resolveCatalogImageUrl(category.image_path)} alt="" className="h-10 w-10 rounded-control border border-white/50 object-cover" /><div><p className="font-semibold text-ink">{category.name}</p><p className="text-xs text-muted">/{category.slug}</p></div></div></td><td className="px-5 py-4"><Badge variant={category.is_active ? 'success' : 'danger'}>{category.is_active ? 'Active' : 'Inactive'}</Badge></td><td className="px-5 py-4 text-muted">{category.display_order}</td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button type="button" aria-label={`Edit ${category.name}`} onClick={() => openEdit(category)} className="rounded-control p-2 text-muted hover:bg-white/45 hover:text-ink"><Pencil className="h-4 w-4" /></button><button type="button" aria-label={`Delete ${category.name}`} onClick={() => setDeleteTarget(category)} className="rounded-control p-2 text-muted hover:bg-danger-soft hover:text-danger"><Trash2 className="h-4 w-4" /></button></div></td></tr>
          ))}</tbody></table></div>
        )}
        {totalCount > pageSize && <div className="flex justify-end gap-2 border-t border-border p-4"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="outline" disabled={page * pageSize >= totalCount} onClick={() => setPage(page + 1)}>Next</Button></div>}
      </Card>

      <Modal open={Boolean(editor)} onClose={() => setEditor(null)} title={editor?.id ? 'Edit Category' : 'Create Category'} size="lg">
        {editor && <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Input label="Category Name" required value={editor.name} onChange={(e) => setEditor({ ...editor, name: e.target.value, slug: editor.id ? editor.slug : slugify(e.target.value) })} /><Input label="Slug" required value={editor.slug} onChange={(e) => setEditor({ ...editor, slug: slugify(e.target.value) })} /></div><Textarea label="Description" rows={3} value={editor.description || ''} onChange={(e) => setEditor({ ...editor, description: e.target.value })} /><div className="grid gap-4 sm:grid-cols-2"><Input label="SEO Title" value={editor.seo_title || ''} onChange={(e) => setEditor({ ...editor, seo_title: e.target.value })} /><Input label="Display Order" type="number" value={editor.display_order} onChange={(e) => setEditor({ ...editor, display_order: Number(e.target.value) })} /></div><Textarea label="SEO Description" rows={2} value={editor.seo_description || ''} onChange={(e) => setEditor({ ...editor, seo_description: e.target.value })} /><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editor.is_active} onChange={(e) => setEditor({ ...editor, is_active: e.target.checked })} />Active</label><div><label className="mb-2 block text-sm font-medium text-ink">Category Image</label>{editor.image_path && <img src={resolveCatalogImageUrl(editor.image_path)} alt="" className="mb-3 h-28 w-full rounded-control border border-border object-cover" />}<label className="inline-flex cursor-pointer items-center gap-2 rounded-control border border-border px-3 py-2 text-sm font-medium hover:bg-surface-muted"><Upload className="h-4 w-4" />{uploading ? 'Uploading…' : 'Upload Image'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={handleImage} /></label></div><div className="flex justify-end gap-2 border-t border-border pt-4"><Button variant="outline" onClick={() => setEditor(null)}>Cancel</Button><Button loading={saving} onClick={save}>Save Category</Button></div></div>}
      </Modal>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Category" description="This action requires confirmation."><p className="text-sm text-muted">Delete <strong className="text-ink">{deleteTarget?.name}</strong>? Categories with linked products will be protected.</p><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button><Button variant="danger" onClick={confirmDelete}><Trash2 className="h-4 w-4" />Delete</Button></div></Modal>
    </>
  );
}
