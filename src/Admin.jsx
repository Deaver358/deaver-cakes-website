import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

const emptyForm = {
  name: "",
  category: "Cakes",
  price: "",
  description: "",
  tag: "",
  is_available: true,
};

export default function Admin() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState([]);
const [existingImages, setExistingImages] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      setSession(data.session);
      if (data.session) await verifyAdmin(data.session.user.id);
      else setChecking(false);
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!mounted) return;
        setSession(nextSession);
        setIsAdmin(false);

        if (nextSession) await verifyAdmin(nextSession.user.id);
        else {
          setProducts([]);
          setChecking(false);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function verifyAdmin(userId) {
    setChecking(true);
    const { data, error } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      setMessage(error.message);
      setIsAdmin(false);
      setChecking(false);
      return;
    }

    const allowed = Boolean(data);
    setIsAdmin(allowed);
    setChecking(false);

    if (allowed) await loadProducts();
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setMessage(error.message);
    else setProducts(data || []);
  }

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) setMessage(error.message);
    setBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
    setProducts([]);
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function startEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      category: product.category || "Cakes",
      price: String(product.price ?? ""),
      description: product.description || "",
      tag: product.tag || "",
      is_available: Boolean(product.is_available),
    });
    setExistingImages(
  Array.isArray(product.image_urls) && product.image_urls.length
    ? product.image_urls
    : product.image_url
      ? [product.image_url]
      : []
);
setImages([]);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
  setEditingId(null);
  setForm(emptyForm);
  setImages([]);
  setExistingImages([]);
}

  async function saveProduct(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const uploadedImageUrls = [];

for (const image of images) {
  const safeName = image.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const path = `${session.user.id}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("product-images")
    .upload(path, image, { upsert: false });

  if (uploadError) throw uploadError;

  const { data: publicData } = supabase.storage
    .from("product-images")
    .getPublicUrl(path);

  uploadedImageUrls.push(publicData.publicUrl);
}

const allImageUrls = [...existingImages, ...uploadedImageUrls].slice(0, 5);
const imageUrl = allImageUrls[0] || "";

      const productData = {
  name: form.name.trim(),
  category: form.category,
  price: Number(form.price),
  description: form.description.trim(),
  tag: form.tag.trim() || null,
  is_available: form.is_available,
  image_urls: allImageUrls,
  image_url: imageUrl || null,
};

      if (!productData.name || !Number.isFinite(productData.price) || productData.price <= 0) {
        throw new Error("Enter a product name and a valid price.");
      }

      if (editingId) {
        const { error } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);

        if (error) throw error;
        setMessage("Product updated.");
      } else {
        const { data, error } = await supabase.from("products").insert(productData).select().single();
        if (error) throw error;
        setMessage("Product added. ID: " + data.id);
      }

      resetForm();
      await loadProducts();
    } catch (error) {
      setMessage(error.message || "Could not save product.");
    }

    setBusy(false);
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;

    setBusy(true);
    const { error } = await supabase.from("products").delete().eq("id", product.id);

    if (error) setMessage(error.message);
    else {
      setMessage("Product deleted.");
      await loadProducts();
    }

    setBusy(false);
  }

  if (checking) {
    return <main style={styles.page}><p>Checking admin access…</p></main>;
  }

  if (!session) {
    return (
      <main style={styles.page}>
        <form style={styles.panel} onSubmit={signIn}>
          <h1>Deaver Admin</h1>
          <p>Sign in with your admin account.</p>
          <label style={styles.label}>Email</label>
          <input style={styles.input} type="email" value={email}
            onChange={(event) => setEmail(event.target.value)} required />
          <label style={styles.label}>Password</label>
          <input style={styles.input} type="password" value={password}
            onChange={(event) => setPassword(event.target.value)} required />
          <button style={styles.primary} disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          {message && <p>{message}</p>}
        </form>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main style={styles.page}>
        <section style={styles.panel}>
          <h1>Admin access required</h1>
          <p>This account is not on the admin allowlist.</p>
          <button style={styles.secondary} onClick={signOut}>Sign out</button>
          {message && <p>{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1>Deaver Admin</h1>
          <p>Manage your public catalogue</p>
        </div>
        <button style={styles.secondary} onClick={signOut}>Sign out</button>
      </header>

      <form style={styles.panel} onSubmit={saveProduct}>
        <h2>{editingId ? "Edit product" : "Add a product"}</h2>

        <label style={styles.label}>Product name</label>
        <input style={styles.input} name="name" value={form.name}
          onChange={updateField} required />

        <label style={styles.label}>Category</label>
        <select style={styles.input} name="category" value={form.category}
          onChange={updateField}>
          <option>Cakes</option>
          <option>Cupcakes</option>
          <option>Pastries</option>
        </select>

        <label style={styles.label}>Price (?)</label>
        <input style={styles.input} name="price" type="number" min="1"
          value={form.price} onChange={updateField} required />

        <label style={styles.label}>Description</label>
        <textarea style={styles.input} name="description" rows="3"
          value={form.description} onChange={updateField} />

        <label style={styles.label}>Tag (optional)</label>
        <input style={styles.input} name="tag" value={form.tag}
          onChange={updateField} placeholder="e.g. Bestseller" />

        <label style={styles.label}>Product images (up to 5 total)</label>

<div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "10px 0" }}>
  {existingImages.map((url, index) => (
    <div key={`${url}-${index}`} style={{ position: "relative" }}>
      <img src={url} alt={`Current product image ${index + 1}`} style={styles.image} />
      <button
        type="button"
        onClick={() => setExistingImages((current) => current.filter((_, i) => i !== index))}
        aria-label={`Remove current image ${index + 1}`}
        style={{
          position: "absolute", top: 2, right: 2, border: 0,
          borderRadius: "50%", width: 24, height: 24,
          background: "#b42318", color: "#fff", cursor: "pointer",
          fontWeight: "bold",
        }}
      >×</button>
    </div>
  ))}

  {images.map((file, index) => (
    <div key={`${file.name}-${index}`} style={{ position: "relative", padding: "8px 30px 8px 10px", border: "1px solid #f0c7d5", borderRadius: 8 }}>
      <span style={{ fontSize: 13 }}>{file.name}</span>
      <button
        type="button"
        onClick={() => setImages((current) => current.filter((_, i) => i !== index))}
        aria-label={`Remove selected file ${file.name}`}
        style={{
          position: "absolute", top: 2, right: 2, border: 0,
          borderRadius: "50%", width: 24, height: 24,
          background: "#b42318", color: "#fff", cursor: "pointer",
          fontWeight: "bold",
        }}
      >×</button>
    </div>
  ))}
</div>

<label style={{ ...styles.secondary, display: "inline-block", marginTop: 6 }}>
  Add images
  <input
    type="file"
    accept="image/*"
    multiple
    disabled={existingImages.length + images.length >= 5}
    style={{ display: "none" }}
    onChange={(event) => {
      const selected = Array.from(event.target.files || []);
      const remaining = Math.max(0, 5 - existingImages.length - images.length);
      setImages((current) => [...current, ...selected.slice(0, remaining)]);
      event.target.value = "";
    }}
  />
</label>

<p style={{ marginTop: 6, fontSize: 13 }}>
  {existingImages.length + images.length} of 5 images selected. You can use 1–5 images.
</p>

        <label style={styles.checkLabel}>
          <input type="checkbox" name="is_available"
            checked={form.is_available} onChange={updateField} />
          Available in catalogue
        </label>

        <div style={styles.actions}>
          <button style={styles.primary} disabled={busy}>
            {busy ? "Saving…" : editingId ? "Save changes" : "Add product"}
          </button>
          {editingId && (
            <button type="button" style={styles.secondary} onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>
        {message && <p>{message}</p>}
      </form>

      <section style={styles.panel}>
        <h2>Catalogue products ({products.length})</h2>
        {products.length === 0 && <p>No products have been added yet.</p>}
        <div style={styles.productList}>
          {products.map((product) => (
            <article key={product.id} style={styles.product}>
              {(product.image_urls?.[0] || product.image_url) && (
  <img
    src={product.image_urls?.[0] || product.image_url}
    alt={product.name}
    style={styles.image}
  />
)}
              <div style={{ flex: 1 }}>
                <strong>{product.name}</strong>
                <p>{product.category} · ?{Number(product.price).toLocaleString()}</p>
                <small>{product.is_available ? "Available" : "Hidden from catalogue"}</small>
              </div>
              <button style={styles.secondary} onClick={() => startEdit(product)}>Edit</button>
              <button style={styles.danger} disabled={busy}
                onClick={() => deleteProduct(product)}>Delete</button>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#fff7fa",
    color: "#35101c",
    padding: "28px 16px",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    maxWidth: 900,
    margin: "0 auto 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  panel: {
    maxWidth: 900,
    margin: "0 auto 22px",
    padding: 24,
    background: "#fff",
    border: "1px solid #f0c7d5",
    borderRadius: 16,
    boxShadow: "0 8px 24px #5b173010",
  },
  label: { display: "block", margin: "14px 0 6px", fontWeight: 600 },
  input: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: 11,
    border: "1px solid #d9a6b8",
    borderRadius: 8,
    font: "inherit",
  },
  checkLabel: { display: "flex", gap: 8, alignItems: "center", margin: "16px 0" },
  actions: { display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 },
  primary: {
    padding: "11px 18px",
    border: 0,
    borderRadius: 8,
    background: "#9f1239",
    color: "#fff",
    cursor: "pointer",
  },
  secondary: {
    padding: "10px 14px",
    border: "1px solid #9f1239",
    borderRadius: 8,
    background: "#fff",
    color: "#9f1239",
    cursor: "pointer",
  },
  danger: {
    padding: "10px 14px",
    border: 0,
    borderRadius: 8,
    background: "#b42318",
    color: "#fff",
    cursor: "pointer",
  },
  productList: { display: "grid", gap: 12 },
  product: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    flexWrap: "wrap",
    padding: 12,
    border: "1px solid #f0c7d5",
    borderRadius: 10,
  },
  image: { width: 76, height: 76, objectFit: "cover", borderRadius: 8 },
};




