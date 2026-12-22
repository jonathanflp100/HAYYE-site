import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import {
  History,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { getProductImageUrl, supabase } from '../../lib/supabase';
import { formatBRL, formatDateTimeBR } from '../../lib/format';
import { slugify, uploadFileToBucket } from '../../lib/adminHelpers';
import type { Category } from '../../types';
import { Button } from '../../components/ui/button';
import { Checkbox } from '../../components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import { DataTable } from '../../components/admin/DataTable';
import { StatusText } from '../../components/admin/StatusText';

interface AdminProductRow {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  ingredients: string | null;
  usage_info: string | null;
  category_id: string | null;
  images: string[] | null;
  badge: string | null;
  is_featured: boolean;
  is_new: boolean;
  active: boolean;
  stock: number;
  public_price: number;
  commission_eligible: boolean;
  professional_price?: number | null;
}

interface PriceHistoryRow {
  id: string;
  product_id: string;
  public_price?: number | null;
  professional_price?: number | null;
  old_public_price?: number | null;
  new_public_price?: number | null;
  old_professional_price?: number | null;
  new_professional_price?: number | null;
  changed_at?: string;
  created_at?: string;
}

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [usageInfo, setUsageInfo] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [images, setImages] = useState<string[]>([]);
  const [badge, setBadge] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [active, setActive] = useState(true);
  const [stock, setStock] = useState('0');
  const [publicPrice, setPublicPrice] = useState('0');
  const [professionalPrice, setProfessionalPrice] = useState('0');
  const [commissionEligible, setCommissionEligible] = useState(true);

  // Price history modal
  const [historyProduct, setHistoryProduct] = useState<AdminProductRow | null>(null);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSortOrder, setCatSortOrder] = useState('0');
  const [savingCat, setSavingCat] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [prodRes, priceRes, catRes] = await Promise.all([
        supabase.from('products').select('*').order('name', { ascending: true }),
        supabase.from('product_prices').select('*'),
        supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      ]);

      if (prodRes.error) {
        toast.error(prodRes.error.message || 'Erro ao carregar produtos.');
      }

      const priceMap = new Map<string, number>();
      if (Array.isArray(priceRes.data)) {
        priceRes.data.forEach((row) => {
          const r = row as { product_id: string; professional_price?: number };
          if (r.product_id && typeof r.professional_price === 'number') {
            priceMap.set(r.product_id, r.professional_price);
          }
        });
      }

      const prodList = (Array.isArray(prodRes.data) ? prodRes.data : []).map((p) => {
        const item = p as AdminProductRow;
        return {
          ...item,
          professional_price: priceMap.get(item.id) ?? null,
        };
      });

      setProducts(prodList);
      setCategories(Array.isArray(catRes.data) ? (catRes.data as Category[]) : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.sku, p.slug].filter(Boolean).join(' ').toLowerCase().includes(q)
    );
  }, [products, search]);

  const openNewProduct = () => {
    setEditingProductId(null);
    setSku('');
    setName('');
    setSlug('');
    setDescription('');
    setIngredients('');
    setUsageInfo('');
    setCategoryId(categories[0]?.id || '');
    setImages([]);
    setBadge('');
    setIsFeatured(false);
    setIsNew(false);
    setActive(true);
    setStock('0');
    setPublicPrice('0');
    setProfessionalPrice('0');
    setCommissionEligible(true);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: AdminProductRow) => {
    setEditingProductId(p.id);
    setSku(p.sku || '');
    setName(p.name || '');
    setSlug(p.slug || '');
    setDescription(p.description || '');
    setIngredients(p.ingredients || '');
    setUsageInfo(p.usage_info || '');
    setCategoryId(p.category_id || '');
    setImages(Array.isArray(p.images) ? p.images : []);
    setBadge(p.badge || '');
    setIsFeatured(Boolean(p.is_featured));
    setIsNew(Boolean(p.is_new));
    setActive(p.active !== false);
    setStock(String(p.stock ?? 0));
    setPublicPrice(String(p.public_price ?? 0));
    setProfessionalPrice(String(p.professional_price ?? p.public_price ?? 0));
    setCommissionEligible(p.commission_eligible !== false);
    setProductModalOpen(true);
  };

  const handleUploadProductImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await uploadFileToBucket('product-images', file, 'products');
      if ('error' in res) {
        toast.error(res.error);
        return;
      }
      setImages((prev) => [...prev, res.path]);
      toast.success('Imagem enviada!');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const payload = {
      sku: sku.trim(),
      name: name.trim(),
      slug: (slug.trim() || slugify(name)).trim(),
      description: description.trim() || null,
      ingredients: ingredients.trim() || null,
      usage_info: usageInfo.trim() || null,
      category_id: categoryId || null,
      images,
      badge: badge.trim() || null,
      is_featured: isFeatured,
      is_new: isNew,
      active,
      stock: Math.max(0, Number.parseInt(stock, 10) || 0),
      public_price: Math.max(0, Number.parseFloat(publicPrice) || 0),
      commission_eligible: commissionEligible,
    };

    if (!payload.name || !payload.sku || !payload.slug) {
      toast.error('SKU, nome e slug são obrigatórios.');
      return;
    }

    setSavingProduct(true);
    try {
      let productId = editingProductId;
      if (editingProductId) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', editingProductId);
        if (error) {
          toast.error(error.message || 'Erro ao atualizar produto.');
          return;
        }
      } else {
        const { data, error } = await supabase
          .from('products')
          .insert(payload)
          .select('id')
          .single();
        if (error || !data) {
          toast.error(error?.message || 'Erro ao criar produto.');
          return;
        }
        productId = (data as { id: string }).id;
      }

      if (productId) {
        const profVal = Math.max(0, Number.parseFloat(professionalPrice) || 0);
        const { error: priceError } = await supabase
          .from('product_prices')
          .upsert(
            {
              product_id: productId,
              professional_price: profVal,
            },
            { onConflict: 'product_id' }
          );
        if (priceError) {
          toast.warning(`Produto salvo, mas falha ao atualizar preço profissional: ${priceError.message}`);
        }
      }

      toast.success(editingProductId ? 'Produto atualizado!' : 'Produto criado!');
      setProductModalOpen(false);
      await loadData();
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (p: AdminProductRow) => {
    if (!supabase) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) {
      toast.error(error.message || 'Não foi possível remover o produto.');
      return;
    }
    toast.success('Produto removido.');
    await loadData();
  };

  const openPriceHistory = async (p: AdminProductRow) => {
    setHistoryProduct(p);
    setPriceHistory([]);
    if (!supabase) return;
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('product_price_history')
        .select('*')
        .eq('product_id', p.id)
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        setPriceHistory(data as PriceHistoryRow[]);
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  const openNewCategory = () => {
    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatSortOrder('0');
    setCatModalOpen(true);
  };

  const openEditCategory = (c: Category) => {
    setEditingCatId(c.id);
    setCatName(c.name);
    setCatSlug(c.slug);
    setCatSortOrder(String(c.sort_order ?? 0));
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const payload = {
      name: catName.trim(),
      slug: (catSlug.trim() || slugify(catName)).trim(),
      sort_order: Number.parseInt(catSortOrder, 10) || 0,
    };
    if (!payload.name || !payload.slug) {
      toast.error('Nome e slug da categoria são obrigatórios.');
      return;
    }
    setSavingCat(true);
    try {
      const { error } = editingCatId
        ? await supabase.from('categories').update(payload).eq('id', editingCatId)
        : await supabase.from('categories').insert(payload);

      if (error) {
        toast.error(error.message || 'Erro ao salvar categoria.');
        return;
      }
      toast.success(editingCatId ? 'Categoria atualizada!' : 'Categoria criada!');
      setCatModalOpen(false);
      await loadData();
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (c: Category) => {
    if (!supabase) return;
    const { error } = await supabase.from('categories').delete().eq('id', c.id);
    if (error) {
      toast.error(error.message || 'Não foi possível excluir a categoria.');
      return;
    }
    toast.success('Categoria removida.');
    await loadData();
  };

  const productColumns = useMemo<ColumnDef<AdminProductRow, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Produto',
        cell: ({ row }) => {
          const thumb = getProductImageUrl(row.original.images?.[0]);
          return (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-[#F6EFE3] border border-[#163A2B]/10 overflow-hidden shrink-0">
                {thumb && (
                  <img
                    src={thumb}
                    alt={row.original.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-[#163A2B] truncate">{row.original.name}</p>
                <p className="text-[11px] font-mono text-[#163A2B]/60">{row.original.sku}</p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'category_id',
        header: 'Categoria',
        cell: ({ row }) =>
          (row.original.category_id && categoryNameMap.get(row.original.category_id)) || '—',
      },
      {
        accessorKey: 'public_price',
        header: 'Preço público',
        cell: ({ row }) => (
          <span className="tabular-nums font-medium">{formatBRL(row.original.public_price)}</span>
        ),
      },
      {
        accessorKey: 'professional_price',
        header: 'Preço prof.',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.professional_price !== null &&
            row.original.professional_price !== undefined
              ? formatBRL(row.original.professional_price)
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'stock',
        header: 'Estoque',
        cell: ({ row }) => (
          <span
            className={`tabular-nums font-semibold ${
              row.original.stock <= 5 ? 'text-amber-700' : 'text-[#163A2B]'
            }`}
          >
            {row.original.stock}
          </span>
        ),
      },
      {
        accessorKey: 'active',
        header: 'Status',
        cell: ({ row }) => (
          <StatusText
            label={row.original.active ? 'Ativo' : 'Inativo'}
            tone={row.original.active ? 'success' : 'neutral'}
          />
        ),
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openEditProduct(row.original)}
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="Histórico de preços"
              onClick={() => void openPriceHistory(row.original)}
            >
              <History className="w-3.5 h-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="Excluir produto"
              onClick={() => void handleDeleteProduct(row.original)}
              className="text-red-700 hover:text-red-800 hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [categoryNameMap]
  );

  const categoryColumns = useMemo<ColumnDef<Category, unknown>[]>(
    () => [
      { accessorKey: 'name', header: 'Nome' },
      {
        accessorKey: 'slug',
        header: 'Slug',
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.slug}</span>,
      },
      {
        accessorKey: 'sort_order',
        header: 'Ordem',
        cell: ({ row }) => <span className="tabular-nums">{row.original.sort_order}</span>,
      },
      {
        id: 'actions',
        header: 'Ações',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openEditCategory(row.original)}
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleDeleteCategory(row.original)}
              className="text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const priceHistoryColumns = useMemo<ColumnDef<PriceHistoryRow, unknown>[]>(
    () => [
      {
        accessorKey: 'created_at',
        header: 'Data',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatDateTimeBR(row.original.changed_at || row.original.created_at)}
          </span>
        ),
      },
      {
        accessorKey: 'public_price',
        header: 'Preço público',
        cell: ({ row }) => {
          const v = row.original.new_public_price ?? row.original.public_price;
          return <span className="tabular-nums">{v != null ? formatBRL(v) : '—'}</span>;
        },
      },
      {
        accessorKey: 'professional_price',
        header: 'Preço profissional',
        cell: ({ row }) => {
          const v =
            row.original.new_professional_price ?? row.original.professional_price;
          return <span className="tabular-nums">{v != null ? formatBRL(v) : '—'}</span>;
        },
      },
    ],
    []
  );

  return (
    <Tabs defaultValue="produtos" className="space-y-4">
      <TabsList>
        <TabsTrigger value="produtos">Produtos ({products.length})</TabsTrigger>
        <TabsTrigger value="categorias">Categorias ({categories.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="produtos">
        <DataTable
          data={filteredProducts}
          columns={productColumns}
          csvFilename="produtos_hayye"
          loading={loading}
          toolbarExtra={
            <>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#163A2B]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar produto ou SKU..."
                  className="pl-8"
                />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
              <Button type="button" variant="gold" size="sm" onClick={openNewProduct}>
                <Plus className="w-3.5 h-3.5" />
                Novo produto
              </Button>
            </>
          }
        />
      </TabsContent>

      <TabsContent value="categorias">
        <DataTable
          data={categories}
          columns={categoryColumns}
          csvFilename="categorias_hayye"
          loading={loading}
          toolbarExtra={
            <Button type="button" variant="gold" size="sm" onClick={openNewCategory}>
              <Plus className="w-3.5 h-3.5" />
              Nova categoria
            </Button>
          }
        />
      </TabsContent>

      {/* Modal Produto */}
      <Dialog open={productModalOpen} onOpenChange={setProductModalOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingProductId ? 'Editar produto' : 'Novo produto'}
            </DialogTitle>
            <DialogDescription>
              Dados do catálogo, imagens no bucket product-images e preço profissional em product_prices.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prod-sku">SKU *</Label>
                <Input
                  id="prod-sku"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="prod-name">Nome *</Label>
                <Input
                  id="prod-name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingProductId) setSlug(slugify(e.target.value));
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prod-slug">Slug *</Label>
                <Input
                  id="prod-slug"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Categoria</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod-badge">Selo / Destaque (badge)</Label>
                <Input
                  id="prod-badge"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="Ex.: Mais vendido"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prod-pub-price">Preço público (R$) *</Label>
                <Input
                  id="prod-pub-price"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={publicPrice}
                  onChange={(e) => setPublicPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod-prof-price">Preço profissional (R$)</Label>
                <Input
                  id="prod-prof-price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={professionalPrice}
                  onChange={(e) => setProfessionalPrice(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod-stock">Estoque *</Label>
                <Input
                  id="prod-stock"
                  type="number"
                  min="0"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="prod-desc">Descrição</Label>
              <Textarea
                id="prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="prod-ing">Ingredientes</Label>
                <Textarea
                  id="prod-ing"
                  rows={2}
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="prod-usage">Modo de uso</Label>
                <Textarea
                  id="prod-usage"
                  rows={2}
                  value={usageInfo}
                  onChange={(e) => setUsageInfo(e.target.value)}
                />
              </div>
            </div>

            {/* Upload de imagens */}
            <div className="space-y-2">
              <Label>Imagens (bucket product-images)</Label>
              <div className="flex flex-wrap items-center gap-3">
                {images.map((img, idx) => {
                  const url = getProductImageUrl(img);
                  return (
                    <div
                      key={`${img}-${idx}`}
                      className="relative w-16 h-16 rounded-lg border border-[#163A2B]/15 overflow-hidden bg-[#F6EFE3]"
                    >
                      {url && (
                        <img
                          src={url}
                          alt={`Imagem ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-red-700 text-white text-[10px] flex items-center justify-center cursor-pointer"
                        title="Remover imagem"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
                <label className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[#163A2B]/20 bg-[#FBF8F2] text-xs font-medium cursor-pointer hover:bg-[#F3ECE0]">
                  {uploadingImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Enviar imagem
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingImage}
                    onChange={handleUploadProductImage}
                  />
                </label>
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Switch checked={active} onCheckedChange={setActive} />
                Ativo no catálogo
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={isFeatured}
                  onCheckedChange={(v) => setIsFeatured(Boolean(v))}
                />
                Destaque (featured)
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={isNew}
                  onCheckedChange={(v) => setIsNew(Boolean(v))}
                />
                Novidade
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={commissionEligible}
                  onCheckedChange={(v) => setCommissionEligible(Boolean(v))}
                />
                Gera comissão
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setProductModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingProduct}>
                {savingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
                Salvar produto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Histórico de Preços (somente leitura) */}
      <Dialog open={Boolean(historyProduct)} onOpenChange={(o) => !o && setHistoryProduct(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Histórico de preços · {historyProduct?.name}
            </DialogTitle>
            <DialogDescription>
              Registro automático somente leitura gravado pelo banco em product_price_history.
            </DialogDescription>
          </DialogHeader>
          <DataTable
            data={priceHistory}
            columns={priceHistoryColumns}
            csvFilename={`historico_precos_${historyProduct?.slug || 'produto'}`}
            loading={loadingHistory}
            initialPageSize={10}
            emptyTitle="Sem alterações registradas"
            emptyDescription="Alterações de preço ficam gravadas automaticamente aqui."
          />
        </DialogContent>
      </Dialog>

      {/* Modal Categoria */}
      <Dialog open={catModalOpen} onOpenChange={setCatModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCatId ? 'Editar categoria' : 'Nova categoria'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCategory} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="cat-name">Nome *</Label>
              <Input
                id="cat-name"
                required
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  if (!editingCatId) setCatSlug(slugify(e.target.value));
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-slug">Slug *</Label>
              <Input
                id="cat-slug"
                required
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="cat-order">Ordem de exibição</Label>
              <Input
                id="cat-order"
                type="number"
                value={catSortOrder}
                onChange={(e) => setCatSortOrder(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatModalOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={savingCat}>
                {savingCat && <Loader2 className="w-4 h-4 animate-spin" />}
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
};
