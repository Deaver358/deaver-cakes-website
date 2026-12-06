
import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import Admin from "./Admin";

import aboutImage from "./assets/about.jpeg";
import aboutImage2 from "./assets/about2.jpeg";
import orderImage from "./assets/order.jpeg";
import logo from "./assets/logo (2).jpeg";

const WHATSAPP_NUMBER = "2347047078092"; // Replace with your WhatsApp number, without +

const fallbackProducts = [
  {
    id: 1,
    name: "Classic Red Velvet",
    category: "Cakes",
    price: 18000,
    description: "Soft, rich red velvet layered with smooth cream cheese frosting.",
    image: "https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=900&q=85",
    tag: "Bestseller",
  },
  {
    id: 2,
    name: "Chocolate Indulgence",
    category: "Cakes",
    price: 22000,
    description: "A rich chocolate cake made for serious chocolate lovers.",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&q=85",
    tag: "Popular",
  },
  {
    id: 3,
    name: "Vanilla Celebration",
    category: "Cakes",
    price: 16000,
    description: "A beautifully finished vanilla cake for every occasion.",
    image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=900&q=85",
    tag: "",
  },
  {
    id: 4,
    name: "Strawberry Cupcakes",
    category: "Cupcakes",
    price: 8500,
    description: "Fluffy cupcakes topped with delightful strawberry frosting.",
    image: "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=900&q=85",
    tag: "Customer favourite",
  },
  {
    id: 5,
    name: "Luxury Dessert Box",
    category: "Pastries",
    price: 12000,
    description: "A lovely selection of sweet treats, perfect for sharing.",
    image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&q=85",
    tag: "",
  },
  {
    id: 6,
    name: "Celebration Treats",
    category: "Pastries",
    price: 10000,
    description: "Freshly prepared treats for parties and special moments.",
    image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=900&q=85",
    tag: "",
  },
];


const money = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

function BasketIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="23"
      height="23"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 9h18l-1.5 11h-15L3 9Z" />
      <path d="m8 9 4-6 4 6" />
      <path d="M9 13v3M15 13v3" />
    </svg>
  );
}

function ProductImageCarousel({ product, images, addToCart, showConfirmation, confirmationKey }) {
  const [activeImage, setActiveImage] = useState(0);

  const imageList = images?.length ? images : [product.image].filter(Boolean);
  const imageCount = imageList.length;

  const previousImage = () => {
    setActiveImage((current) => (current - 1 + imageCount) % imageCount);
  };

  const nextImage = () => {
    setActiveImage((current) => (current + 1) % imageCount);
  };

  return (
    <div className="product-image-wrap">
      {imageCount > 0 && (
        <img
          key={imageList[activeImage]}
          src={imageList[activeImage]}
          alt={`${product.name} - image ${activeImage + 1}`}
          loading="lazy"
        />
      )}

      {product.tag && (
        <span className="product-tag">{product.tag}</span>
      )}

      {imageCount > 1 && (
        <>
          <button
            type="button"
            className="product-carousel-arrow product-carousel-prev"
            onClick={previousImage}
            aria-label={`Previous image of ${product.name}`}
          >
            &#8249;
          </button>

          <button
            type="button"
            className="product-carousel-arrow product-carousel-next"
            onClick={nextImage}
            aria-label={`Next image of ${product.name}`}
          >
            &#8250;
          </button>

          <span className="product-image-count">
            {activeImage + 1} / {imageCount}
          </span>
        </>
      )}

      {showConfirmation && (
        <span
          key={confirmationKey}
          className="product-add-confirmation"
          aria-label="Added to basket"
          role="status"
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="20" />
            <path d="M14 24.5 L21 31 L34 17" />
          </svg>
        </span>
      )}

      <button
        type="button"
        className="quick-add"
        onClick={() => addToCart(product)}
        aria-label={`Add ${product.name} to basket`}
      >
        + Add to basket
      </button>
    </div>
  );
}
function Storefront() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      console.log("Loading Deaver catalogue from Supabase...");

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_available", true)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("SUPABASE CATALOGUE ERROR:", error);
        setProducts([]);
        return;
      }

      console.log("SUPABASE PRODUCTS RECEIVED:", data);
      console.log("PRODUCT COUNT:", data?.length ?? 0);

      setProducts((data || []).map((product) => ({
        ...product,
        image: product.image_url || "",
        image_urls: Array.isArray(product.image_urls) && product.image_urls.length
          ? product.image_urls.filter(Boolean).slice(0, 5)
          : product.image_url
            ? [product.image_url]
            : [],
      })));
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const categories = [
    "All",
    ...new Set(products.map((product) => product.category).filter(Boolean)),
  ];



  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartConfirmation, setCartConfirmation] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);


  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [activeCategory, products]);

  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setCartOpen(false);
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  const visibleProducts = useMemo(
    () =>
      activeCategory === "All"
        ? products
        : products.filter((product) => product.category === activeCategory),
    [activeCategory, products]
  );

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const addToCart = (product) => {
    setCartConfirmation((previous) => ({
      id: product.id,
      key: (previous?.key || 0) + 1,
    }));

    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { ...product, quantity: 1 }];
    });
  };

  const changeQuantity = (id, change) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((current) => current.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    if (window.confirm("Are you sure you want to clear your entire basket?")) {
      setCart([]);
    }
  };

  const checkout = () => {
    if (!cart.length) return;

    if (!/^\d{10,15}$/.test(WHATSAPP_NUMBER)) {
      alert("Please add your correct WhatsApp number in src/App.jsx first.");
      return;
    }

    const orderLines = cart
      .map(
        (item) =>
          `• ${item.name} x ${item.quantity} — ${money(
            item.price * item.quantity
          )}`
      )
      .join("\n");

    const message = [
      "Hello Deaver Cakes & Pastries! I would like to place an order.",
      "",
      "MY ORDER:",
      orderLines,
      "",
      `TOTAL: ${money(cartTotal)}`,
      "",
      "Please help me confirm availability and delivery details.",
      "My name:",
      "Preferred date:",
      "Delivery location:",
    ].join("\n");

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message
    )}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>


      <header className="site-header">
        <nav className="navbar">
          <a href="#home" className="brand" onClick={closeMenu}>
            <img src={logo} alt="Deaver Cakes and Pastries" />
            <span>
              DEAVER
              <small>CAKES &amp; PASTRIES</small>
            </span>
          </a>

          <button
            className="menu-toggle"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? "×" : "☰"}
          </button>

          <div className={`nav-links ${menuOpen ? "open" : ""}`}>
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#catalogue" onClick={closeMenu}>Catalogue</a>
            <a href="#about" onClick={closeMenu}>Our Story</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>
          </div>

          <button
            className="basket-button"
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping basket, ${cartCount} items`}
          >
            <BasketIcon />
            <span className="basket-label">Basket</span>
            <span className="basket-count">{cartCount}</span>
          </button>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-overlay" />
          <div className="hero-cake" aria-hidden="true">
  <img
  src="https://misterbaker.com/cdn/shop/products/pink_rose_ombre_cake_1024x1024.png?v=1675924977"
  alt=""
/>
</div>
          <div className="hero-bubbles" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>

          <div className="hero-content">
            <p className="eyebrow hero-eyebrow">TASTE THE TRADITION...</p>
            <h1>
              Every moment 
              <br />
              deserves a little
              <em> sweetness.</em>
            </h1>
            <p className="hero-description">
              Beautifully crafted cakes and pastries, made with love for
              life's sweetest celebrations.
            </p>
            <div className="hero-actions">
              <a className="button button-light" href="#catalogue">
                Explore Catalogue <span>↗</span>
              </a>
              <a className="button button-ghost" href="#about">
                Discover Deaver
              </a>
            </div>
          </div>

          <div className="hero-bottom">
            <span>MADE WITH LOVE</span>
            <span>BAKED FOR YOUR MOMENTS</span>
            <span>01 — DEAVER COLLECTION</span>
          </div>
        </section>

        <section className="catalogue section" id="catalogue">
          <div className="section-heading reveal">
            <div>
              <p className="eyebrow">THE DEAVER COLLECTION</p>
              <h2>Find your <em>sweetness.</em></h2>
            </div>
            <p className="section-intro">
              Explore our collection of cakes and treats, thoughtfully made
              for every kind of celebration.
            </p>
          </div>

          <div className="catalogue-toolbar reveal">
            <div className="category-filters" aria-label="Filter products">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={
                    activeCategory === category
                      ? "category-button active"
                      : "category-button"
                  }
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <span className="product-count">
              {visibleProducts.length} PRODUCTS
            </span>
          </div>

          <div className="product-grid">
            {visibleProducts.map((product, index) => (
              <article
                className="product-card reveal"
                key={product.id}
                style={{ transitionDelay: `${(index % 3) * 100}ms` }}
              >
                <ProductImageCarousel
                  product={product}
                  images={product.image_urls}
                  addToCart={addToCart}
                  showConfirmation={cartConfirmation?.id === product.id}
                  confirmationKey={cartConfirmation?.key}
                />

                <div className="product-details">
                  <div>
                    <span className="product-category">{product.category}</span>
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                  </div>
                  <div className="product-card-bottom">
                    <strong>{money(product.price)}</strong>
                    <button
                      className="add-button"
                      type="button"
                      onClick={() => addToCart(product)}
                    >
                      Add <span>+</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <p className="catalogue-note">
            Looking for something custom? <a href="#contact">Talk to us.</a>
          </p>
        </section>

        <section className="about-section" id="about">
          <div className="about-layout">
            <div className="about-photos reveal">
              <img
                className="about-photo-main"
                src={aboutImage}
                alt="Deaver cake creation"
                loading="lazy"
              />
              <img
                className="about-photo-small"
                src={aboutImage2}
                alt="Freshly prepared pastries"
                loading="lazy"
              />
              <span className="about-photo-caption">
                A LITTLE JOY IN EVERY BITE
              </span>
            </div>

            <div className="about-copy reveal">
              <p className="eyebrow">A LITTLE ABOUT US</p>
              <h2>Made to be shared. <em>Made to be remembered.</em></h2>
              <p>
                At Deaver Cakes &amp; Pastries, we believe the sweetest
                moments deserve something special. Every creation is an
                opportunity to bring people together and make celebrations
                even more memorable.
              </p>
              <p>
                From everyday treats to special celebration cakes, there's
                something lovely waiting for you in our collection.
              </p>
              <a className="button button-red" href="#catalogue">
                Browse our catalogue <span>↗</span>
              </a>
            </div>
          </div>
        </section>

        <section
          className="order-banner"
          style={{ backgroundImage: `linear-gradient(90deg, rgba(52,4,21,.94), rgba(105,8,40,.72)), url("${orderImage}")` }}
        >
          <div className="order-banner-content reveal">
            <p className="eyebrow">SOMETHING SPECIAL?</p>
            <h2>Your occasion.<br /><em>Our creation.</em></h2>
            <p>
              Have a special request or need a custom cake? Let's talk about it.
            </p>
            <a className="button button-light" href="#contact">
              Make an enquiry <span>↗</span>
            </a>
          </div>
        </section>

        <section className="contact-section section" id="contact">
          <div className="contact-copy reveal">
            <p className="eyebrow">LET'S TALK CAKE</p>
            <h2>We'd love to hear <em>from you.</em></h2>
            <p>
              Questions about our products, custom orders or a special
              celebration? Send us a message and let's make it sweet.
            </p>
          </div>

          <div className="contact-card reveal">
            <div className="contact-card-top">
              <span>GET IN TOUCH</span>
              <span className="contact-star">✳</span>
            </div>
            <h3>Let's make something lovely.</h3>
            <p>Reach out directly on WhatsApp to enquire or place an order.</p>
            <a
              className="contact-whatsapp"
              href="https://wa.me/message/KIBPZG5BHNIXA1"
              target="_blank"
              rel="noreferrer"
            >
              <span>Message us on WhatsApp</span>
              <span>↗</span>
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <a href="#home" className="footer-brand">
            DEAVER
            <small>CAKES &amp; PASTRIES</small>
          </a>
          <p>Taste the tradition. Celebrate every moment.</p>
          <div className="footer-links">
            <a href="#catalogue">Catalogue</a>
            <a href="#about">Our Story</a>
            <a href="#contact">Contact</a>
            <button type="button" onClick={() => setCartOpen(true)}>
              Your Basket ({cartCount})
            </button>
          </div>

          <div className="footer-socials">
            <a
              href="https://www.instagram.com/deaver_cakes.and.pastries/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              title="Instagram"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" />
              </svg>
            </a>

            <a
              href="https://www.tiktok.com/@deaver_xx"
              target="_blank"
              rel="noreferrer"
              aria-label="TikTok"
              title="TikTok"
            >
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.6 7.1a6.9 6.9 0 0 1-4.2-1.5v9.1a6.1 6.1 0 1 1-6.1-6.1c.4 0 .8 0 1.2.1v3.4a2.8 2.8 0 1 0 1.5 2.6V2h3.4c.3 2.2 1.9 3.9 4.2 4.2v.9Z" />
              </svg>
            </a>

            <a
              href="https://mail.google.com/mail/u/0/?view=cm&fs=1&to=deavercakesandpastries@gmail.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Email Deaver Cakes and Pastries"
              title="Email"
            >
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path stroke="#4285F4" d="M3 7v10" />
                <path stroke="#34A853" d="M3 17V7l9 7" />
                <path stroke="#EA4335" d="M3 7l9 7 9-7" />
                <path stroke="#FBBC04" d="M21 7v10" />
                <path stroke="#4285F4" d="M21 17v-6" />
              </svg>
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Deaver Cakes &amp; Pastries.</span>
          <a href="#home">BACK TO TOP ↑</a>
        </div>
      </footer>

      {cartOpen && (
        <div
          className="cart-backdrop"
          onClick={() => setCartOpen(false)}
          role="presentation"
        />
      )}

      <aside
        className={`cart-drawer ${cartOpen ? "cart-open" : ""}`}
        aria-hidden={!cartOpen}
        aria-label="Shopping basket"
      >
        <div className="cart-header">
          <div>
            <span className="eyebrow">YOUR SELECTION</span>
            <div className="cart-heading-row">
              <h2>Your Basket <span>({cartCount})</span></h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  className="cart-clear-button"
                  onClick={clearCart}
                  aria-label="Clear entire basket"
                  title="Clear entire basket"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="m19 6-1 14H6L5 6" />
                    <path d="M10 11v5M14 11v5" />
                  </svg>
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            className="cart-close"
            onClick={() => setCartOpen(false)}
            aria-label="Close basket"
          >
            ×
          </button>
        </div>

        <div className="cart-content">
          {cart.length === 0 ? (
            <div className="empty-cart">
              <BasketIcon />
              <h3>Your basket is empty.</h3>
              <p>Find something sweet in our catalogue.</p>
              <button
                type="button"
                className="button button-red"
                onClick={() => {
                  setCartOpen(false);
                  document.getElementById("catalogue")?.scrollIntoView({
                    behavior: "smooth",
                  });
                }}
              >
                Explore catalogue
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.id}>
                <img src={item.image} alt={item.name} />
                <div className="cart-item-info">
                  <div className="cart-item-title-row">
                    <h3>{item.name}</h3>
                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remove ${item.name} from basket`}
                      title="Remove product"
                    >
                      ×
                    </button>
                  </div>
                  <span>{money(item.price)}</span>
                  <div className="quantity-controls">
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.id, -1)}
                      aria-label={`Remove one ${item.name}`}
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.id, 1)}
                      aria-label={`Add one ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>
                <strong className="cart-item-total">
                  {money(item.price * item.quantity)}
                </strong>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-footer">
            <div className="cart-total">
              <span>Order total</span>
              <strong>{money(cartTotal)}</strong>
            </div>
            <p className="cart-disclaimer">
              Delivery fees, if applicable, will be confirmed on WhatsApp.
            </p>
            <button
              type="button"
              className="checkout-button"
              onClick={checkout}
            >
              <span>Checkout on WhatsApp</span>
              <span>↗</span>
            </button>
            <button
              type="button"
              className="continue-shopping"
              onClick={() => setCartOpen(false)}
            >
              Continue shopping
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

export default function App() {
  if (window.location.pathname === "/admin") {
    return <Admin />;
  }

  return <Storefront />;
}












