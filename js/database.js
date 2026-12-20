/* ============================================================================
 * Data layer. Two repositories with the same methods:
 *   LocalRepo - demo mode. Stores data in this browser only.
 *   LiveRepo  - real accounts. Stores data in Supabase (PostgreSQL).
 * The app picks one at start-up and never mixes them, so demo records can
 * never reach the real database.
 * ========================================================================== */
let repo = null;

function fail(field, message) {
  throw Object.assign(new Error(message), { field });
}

// Turns database and network errors into messages a person can act on.
function friendlyError(e) {
  const msg = (e && e.message) || '';
  const code = e && e.code;
  if (code === '23505') {
    if (/sku/i.test(msg)) return 'This SKU is already used by another product';
    if (/supplier/i.test(msg)) return 'A supplier with this name already exists';
    if (/categor/i.test(msg)) return 'A category with this name already exists';
    return 'That record already exists';
  }
  if (code === '23503') {
    if (/insert or update/i.test(msg) && /products_category_fk/.test(msg)) return 'That category is not in your account';
    if (/insert or update/i.test(msg) && /products_supplier_fk/.test(msg)) return 'That supplier is not in your account';
    return 'This is still used by products. Reassign or delete those products first';
  }
  if (/row-level security|permission denied/i.test(msg)) return 'You do not have permission to change this record';
  if (code === '23514' || code === '42501' || code === '22023' || code === 'P0002' || code === 'P0001') return msg;
  if (/Failed to fetch|NetworkError/i.test(msg)) return 'Could not reach Supabase. Check your internet connection and js/config.js';
  return msg || 'Something went wrong. Please try again';
}

/* ---------------------------- Demo repository ---------------------------- */
const LocalRepo = {
  name: 'demo',

  async saveProduct(rec, existing) {
    if (existing) {
      const { qty, ...meta } = rec;
      const changed = qty !== existing.qty;
      Object.assign(existing, meta, { updated: today() });
      if (changed) await this.recordMovement(existing.id, 'adjust', qty, 'Edited on product form');
      return existing.id;
    }
    const id = uid();
    db.products.unshift({ id, ...rec, qty: 0, archived: false, created: today(), updated: today() });
    if (rec.qty > 0) await this.recordMovement(id, 'in', rec.qty, 'Opening stock');
    return id;
  },

  async recordMovement(productId, type, qty, reason) {
    const p = db.products.find(x => x.id === productId);
    if (!p) throw new Error('Product not found');
    if (!['in', 'out', 'adjust'].includes(type)) throw new Error('Invalid movement type');
    if (!Number.isInteger(qty) || qty < 0) fail('qty', 'Quantity must be zero or more');
    if (type !== 'adjust' && qty < 1) fail('qty', 'Enter at least 1');
    if (!reason || !reason.trim()) fail('reason', 'Reason is required');
    const next = type === 'in' ? p.qty + qty : type === 'out' ? p.qty - qty : qty;
    if (next < 0) fail('qty', `Only ${nf(p.qty)} in stock. Stock cannot go negative.`);
    db.moves.unshift({
      id: uid(), productId, type,
      qty: type === 'adjust' ? Math.abs(next - p.qty) : qty,
      prev: p.qty, next, reason: reason.trim(), at: today(),
    });
    p.qty = next;
    p.updated = today();
  },

  async setArchived(id, archived) {
    const p = db.products.find(x => x.id === id);
    if (!p) throw new Error('Product not found');
    p.archived = archived;
    p.updated = today();
  },

  async deleteProduct(id) {
    db.products = db.products.filter(x => x.id !== id);
    db.moves = db.moves.filter(m => m.productId !== id);
  },

  async saveCategory(name, existing) {
    if (existing) existing.name = name;
    else db.categories.push({ id: uid(), name });
  },
  async deleteCategory(id) { db.categories = db.categories.filter(c => c.id !== id); },

  async saveSupplier(data, existing) {
    if (existing) Object.assign(existing, data);
    else db.suppliers.push({ id: uid(), ...data });
  },
  async deleteSupplier(id) { db.suppliers = db.suppliers.filter(s => s.id !== id); },
};

/* ---------------------------- Live repository ---------------------------- */
const productRow = p => ({
  name: p.name,
  sku: p.sku,
  description: p.desc || null,
  category_id: p.categoryId || null,
  supplier_id: p.supplierId || null,
  purchase_cost: p.cost,
  selling_price: p.price,
  reorder_threshold: p.reorder,
  image_data: p.img || null,
});

const LiveRepo = {
  name: 'live',
  client: null,

  connect() {
    const cfg = window.STOCKEASE_CONFIG;
    if (!window.supabase) throw new Error('The Supabase library could not load. Check your internet connection.');
    this.client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    return this.client;
  },

  // Converts a database error into an error that names the form field, when possible.
  toField(e) {
    const msg = friendlyError(e);
    const field = /SKU/.test(msg) ? 'sku'
      : /category/i.test(msg) ? 'categoryId'
      : /supplier/i.test(msg) ? 'supplierId'
      : /in stock|quantity/i.test(msg) ? 'qty'
      : undefined;
    return Object.assign(new Error(msg), { field });
  },

  async load() {
    const c = this.client;
    const [cat, sup, prod, mov] = await Promise.all([
      c.from('categories').select('id,name').order('name'),
      c.from('suppliers').select('id,name,contact_person,email,phone,address').order('name'),
      c.from('products').select('*').order('name'),
      c.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(500),
    ]);
    const bad = [cat, sup, prod, mov].find(r => r.error);
    if (bad) throw bad.error;
    return {
      demo: false,
      workspace: 'Your workspace',
      categories: cat.data,
      suppliers: sup.data.map(s => ({ id: s.id, name: s.name, contact: s.contact_person || '', email: s.email || '', phone: s.phone || '', address: s.address || '' })),
      products: prod.data.map(r => ({
        id: r.id, name: r.name, sku: r.sku, desc: r.description || '',
        categoryId: r.category_id || '', supplierId: r.supplier_id || '',
        cost: Number(r.purchase_cost), price: Number(r.selling_price), qty: r.quantity,
        reorder: r.reorder_threshold, img: r.image_data || '', archived: r.archived,
        created: r.created_at, updated: r.updated_at,
      })),
      moves: mov.data.map(r => ({
        id: r.id, productId: r.product_id, type: r.type, qty: r.quantity,
        prev: r.previous_quantity, next: r.updated_quantity, reason: r.reason, at: r.created_at,
      })),
    };
  },

  async saveProduct(rec, existing) {
    if (existing) {
      const { qty, ...meta } = rec;
      const changed = qty !== existing.qty;
      const { error } = await this.client.from('products').update(productRow(meta)).eq('id', existing.id);
      if (error) throw this.toField(error);
      if (changed) await this.recordMovement(existing.id, 'adjust', qty, 'Edited on product form');
      return existing.id;
    }
    // One database function creates the product and its opening stock in one transaction.
    const { data, error } = await this.client.rpc('create_product', {
      p_name: rec.name, p_sku: rec.sku, p_category_id: rec.categoryId || null,
      p_supplier_id: rec.supplierId || null, p_purchase_cost: rec.cost, p_selling_price: rec.price,
      p_quantity: rec.qty, p_reorder_threshold: rec.reorder,
      p_description: rec.desc || null, p_image_data: rec.img || null,
    });
    if (error) throw this.toField(error);
    return data;
  },

  // Stock never changes with a plain UPDATE; the database function does it atomically.
  async recordMovement(productId, type, qty, reason) {
    const { error } = await this.client.rpc('record_stock_movement', {
      p_product_id: productId, p_type: type, p_qty: qty, p_reason: reason,
    });
    if (error) throw this.toField(error);
  },

  async setArchived(id, archived) {
    const { error } = await this.client.from('products').update({ archived }).eq('id', id);
    if (error) throw error;
  },
  async deleteProduct(id) {
    const { error } = await this.client.from('products').delete().eq('id', id);
    if (error) throw error;
  },

  async saveCategory(name, existing) {
    const q = existing
      ? this.client.from('categories').update({ name }).eq('id', existing.id)
      : this.client.from('categories').insert({ name });
    const { error } = await q;
    if (error) throw this.toField(error);
  },
  async deleteCategory(id) {
    const { error } = await this.client.from('categories').delete().eq('id', id);
    if (error) throw error;
  },

  async saveSupplier(d, existing) {
    const row = { name: d.name, contact_person: d.contact, email: d.email, phone: d.phone, address: d.address };
    const q = existing
      ? this.client.from('suppliers').update(row).eq('id', existing.id)
      : this.client.from('suppliers').insert(row);
    const { error } = await q;
    if (error) throw this.toField(error);
  },
  async deleteSupplier(id) {
    const { error } = await this.client.from('suppliers').delete().eq('id', id);
    if (error) throw error;
  },
};
