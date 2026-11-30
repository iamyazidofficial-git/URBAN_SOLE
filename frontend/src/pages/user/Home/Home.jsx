import React, { useState, useEffect } from 'react';
import './Home.css';
import Navbar from '../../../partials/navbar/Navbar.jsx';
import UserFooter from '../../../partials/UserFooter/UserFooter';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart, getCart } from '../../../redux/slices/cartSlice';
import { addToWishlist, removeFromWishlist, fetchWishlist } from '../../../redux/slices/wishlistSlice';
import axiosInstance from '../../../utils/axiosInstance';

const Home = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [trendingProducts, setTrendingProducts] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(false);

  // Cart & Size Selection Modal State
  const [selectedProductForCart, setSelectedProductForCart] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);

  const cartState = useSelector((state) => state.cart);
  const cartItems = cartState?.cart?.items || cartState?.items || [];
  const wishlistState = useSelector((state) => state.wishlist);
  const wishlistItems = wishlistState?.wishlist?.products || [];

  // Fetch Wishlist and Cart
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      if (!wishlistState?.wishlist?.products || wishlistItems.length === 0) {
        dispatch(fetchWishlist());
      }
      if (!cartState?.cart && cartItems.length === 0) {
        dispatch(getCart());
      }
    }
  }, [dispatch]);

  // Fetch Trending Products from Backend
  useEffect(() => {
    const fetchTrendingProducts = async () => {
      try {
        setLoadingTrending(true);
        const response = await axiosInstance.get('/user/product/getTrendingProducts');
        if (response.data?.success && Array.isArray(response.data?.data) && response.data.data.length > 0) {
          setTrendingProducts(response.data.data);
        } else {
          // Fallback to active products if sales history is empty
          const fallbackRes = await axiosInstance.get('/user/product/getProducts?limit=4');
          if (fallbackRes.data?.success) {
            setTrendingProducts(fallbackRes.data.data || []);
          }
        }
      } catch (error) {
        console.error("Error fetching trending products:", error);
        try {
          const fallbackRes = await axiosInstance.get('/user/product/getProducts?limit=4');
          if (fallbackRes.data?.success) {
            setTrendingProducts(fallbackRes.data.data || []);
          }
        } catch (err) {
          console.error("Fallback error:", err);
        }
      } finally {
        setLoadingTrending(false);
      }
    };

    fetchTrendingProducts();
  }, []);

  const isProductInWishlist = (productId) => {
    return wishlistItems.some(item => (typeof item === 'string' ? item : item?._id) === productId);
  };

  const optimizeCloudinaryUrl = (url, width = 500) => {
    if (!url || typeof url !== 'string') return url;
    if (url.includes('cloudinary.com') && url.includes('/upload/')) {
      return url.replace('/upload/', `/upload/w_${width},q_auto,f_auto/`);
    }
    return url;
  };

  const handleProtectedAction = (targetPath = "/user/men") => {
    const token = localStorage.getItem("token");
    if (!token) {
      if (!toast.isActive("session-expired")) {
        toast.error("Session expired Please login", { toastId: "session-expired", autoClose: 3000 });
      }
      navigate("/user/login");
      return;
    }
    navigate(targetPath);
  };

  // ADD TO CART CLICK HANDLER (Matches Men.jsx)
  const handleOpenCartModal = (e, product) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    if (!token) {
      if (!toast.isActive("session-expired")) {
        toast.error("Session expired Please login", { toastId: "session-expired", autoClose: 3000 });
      }
      navigate("/user/login");
      return;
    }

    setSelectedProductForCart(product);
    setSelectedVariant(null);
    setSelectedSize(null);
  };

  const handleCancelCartModal = () => {
    setSelectedProductForCart(null);
    setSelectedSize(null);
    setSelectedVariant(null);
  };

  // CONFIRM ADD TO CART (Matches Men.jsx)
  const handleConfirmAddToCart = async () => {
    if (!selectedSize || !selectedVariant) return;

    // 1. Find max stock available for this specific variant & size
    let currentStock = 10;
    if (selectedVariant && selectedVariant.inventory) {
      const invItem = selectedVariant.inventory.find(i => Number(i.size) === Number(selectedSize));
      if (invItem) {
        currentStock = invItem.quantity;
      }
    }

    // 2. Calculate how many of this product (matching size & color/variant) are already in the cart
    const existingCartItem = cartItems.find(item => {
      const prodId = typeof item.product === 'object' ? item.product?._id : (item.product || item._id);
      return prodId === selectedProductForCart._id &&
             Number(item.size) === Number(selectedSize) &&
             item.colour === selectedVariant.colour;
    });

    const quantityAlreadyInCart = existingCartItem ? existingCartItem.quantity : 0;

    // 3. Apply client-side checks matching your backend rules
    if (quantityAlreadyInCart >= 5) {
      toast.warn("Already have 5 quantity its maximum", {
        position: "top-right",
        autoClose: 3000
      });
      return;
    }

    if (quantityAlreadyInCart >= currentStock) {
      toast.warn(`Already have ${quantityAlreadyInCart} its maximum stock`, {
        position: "top-right",
        autoClose: 3000
      });
      return;
    }

    try {
      const finalPrice = selectedProductForCart.offer && selectedProductForCart.offer > 0 
        ? Math.round(selectedProductForCart.price - (selectedProductForCart.price * selectedProductForCart.offer) / 100) 
        : selectedProductForCart.price;

      const resultAction = await dispatch(addToCart({
        _id: selectedProductForCart._id,
        name: selectedProductForCart.name,
        brand: selectedProductForCart.brand,
        price: finalPrice || selectedProductForCart.price,
        size: selectedSize,
        colour: selectedVariant.colour,
        img: selectedVariant?.images?.[0] || selectedProductForCart.image,
        stock: currentStock
      }));

      // Check if the createAsyncThunk was rejected or returned an error message from backend
      if (addToCart.rejected.match(resultAction)) {
        const errorMessage = resultAction.payload?.message || resultAction.payload || "Failed to add product to cart.";
        toast.warn(errorMessage, { position: "top-right", autoClose: 3000 });
        return;
      }

      toast.success("Added to cart successfully!");
    } catch (error) {
      console.error("Failed to add to cart:", error);
      toast.error(error?.message || "Failed to add product to cart.");
    } finally {
      handleCancelCartModal();
      setSelectedProductForCart(null);
      setSelectedVariant(null);
      setSelectedSize(null);
    }
  };

  // CONFIRM ADD TO WISHLIST (Matches Men.jsx)
  const handleAddToWishlist = async (product) => {
    const token = localStorage.getItem("token");
    if (!token) {
      if (!toast.isActive("session-expired")) {
        toast.error("Session expired Please login", { toastId: "session-expired", autoClose: 3000 });
      }
      navigate("/user/login");
      return;
    }

    const isInCart = cartItems.some(item => {
      const prodId = typeof item.product === 'object' ? item.product?._id : item.product;
      return prodId === product._id;
    });

    if (isInCart) {
      toast.warn("This product is already in your cart!", {
        position: "top-right",
        autoClose: 3000
      });
      return;
    }

    try {
      await dispatch(addToWishlist(product._id)).unwrap();
      toast.success("Added to wishlist successfully!");
    } catch (error) {
      console.log("Wishlist error:", error);
      toast.error(error?.message || "Failed to add to wishlist");
    }
  };

  const renderStars = (product) => {
    const avg = Number(product.averageRating) || 0;
    const count = Array.isArray(product.reviews) ? product.reviews.length : (product.totalReviews || 0);
    const starCount = avg > 0 ? Math.min(5, Math.max(1, Math.round(avg))) : 5;
    const stars = '★'.repeat(starCount) + '☆'.repeat(5 - starCount);
    return (
      <div className="us-rating">
        {stars} <span className="us-reviews">({count})</span>
      </div>
    );
  };

  return (
    <div className="us-page-wrapper">
      <Navbar/>
      <ToastContainer position="top-right" autoClose={3000} />

      <main className="us-main-content">
        {/* Hero / Banner Section */}
        <section className="us-hero-section">
          <div className="us-hero-left">
            <h1 className="us-hero-title">STEP INTO YOUR STYLE</h1>
            <p className="us-hero-subtitle">
              Elevate your journey with our meticulously curated collection of premium footwear. Where architectural precision meets unparalleled comfort, designed for those who move with purpose and define their own path.
            </p>
            <div className="us-hero-buttons">
              <a href="/user/men" className="us-btn-primary" disabled>SHOP NOW</a>
              <a href="/user/explore" className="us-btn-secondary">EXPLORE NOW</a>
            </div>
          </div>
          <div className="us-hero-right">
            <img 
              src="https://i.pinimg.com/1200x/58/32/66/5832664eb06e24648ccf17e6abc2294e.jpg" 
              alt="Hero Sneaker" 
              className="us-hero-img"
              style={{ border: "2px solid grey" }}
            />
          </div>
        </section>

        {/* Curated Categories Section */}
        <section className="us-categories-section">
          <div className="us-section-header">
            <h2>Curated Categories</h2>
          </div>
          <div className="us-categories-grid">
            <a href="/user/men" className="us-cat-card">
              <img src="https://images.pexels.com/photos/13600672/pexels-photo-13600672.jpeg" alt="Black and White Sneaker Design" loading="lazy" decoding="async" />            
              <div className="us-cat-overlay"></div>
              <h3>MEN'S</h3>
            </a>
            <div className="us-cat-right-grid">
              <a href="/user/women" className="us-cat-card">
                <img src="https://i.pinimg.com/736x/2d/3c/73/2d3c73091097588ff92a2845af0b291a.jpg" alt="Sports" loading="lazy" decoding="async" />
                <div className="us-cat-overlay"></div>
                <h3>WOMEN'S</h3>
              </a>
              <div className="us-cat-sub-grid">
                <a href="/user/explore" className="us-cat-card">
                  <img src="https://i.pinimg.com/736x/4d/e5/4c/4de54c2d3a291ff7a3e44b4df77f0354.jpg" alt="Sports" loading="lazy" decoding="async" />
                  <div className="us-cat-overlay"></div>
                  <h3>EXPLORE</h3>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Explore Brands Section */}
        <section className="us-brands-section">
          <div className="us-section-header center">
            <h2>Explore Our Brands</h2>
            <p>Shop your favorite styles from the world's most trusted footwear brands.</p>
          </div>
          <div className="us-brands-grid">
            <div className="us-brand-box"><img src="https://lh3.googleusercontent.com/aida-public/AB6AXuBmSlg1mvQcBHOGgXdgR3RXFxht9N9D6MnPDk-13zhbSDSqu4Arvp8ezDldEU4sL2MWdMBtkAeAZRB69jtag4EgZfbhw0Xdt0Sj4X2OJkQ9EDiH4fEPq9St7Ql1bJ_fOThQRCTjW-ziwIAAan5p-3Ay327x2PGuJNgrM0r0lKeZoWGS9FWjsfQWLVZP0w_QmqGVkzrOzk5u0sA3x7nkRaBCcCD3p8UISut6B6JKZWwwewY6Wr6tiA" alt="Nike" loading="lazy" decoding="async" /></div>
            <div className="us-brand-box"><img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCD3p-uaQoUTTVNN6Gx4yqPwpgJ_ZKoJCEXFMxJIIpHHaj7NaZ6EYlgTT2fC1x89NvD2_OjzLpUH7zRASeQNpLIYMkbjM1BgxQ6woCb-mrgdml1UXjw8vKuH4KQ2tMe48jBtf8ZiujSIgkcDtVir7W2oxElhy7zl5u5LRbh6IR6HrB7yAmxTH1_OvyE8VCUcAiE7GpV01FHjW2D5LKT11w5KBZ00jMWfMwBS9JPQCqgDy5lvDWjgw" alt="Skechers" loading="lazy" decoding="async" /></div>
            <div className="us-brand-box"><img src="https://lh3.googleusercontent.com/aida-public/AB6AXuDMSmkdXeiggyKBBpSINF80-WU8dzALAPl8ivVgG911J-P11LUo5h9yX3gQ6ShLiazvcNkVu8Hfyy5W4KHw-Z2o0HhZnTVGidORf36DvmysvkmNk895B1h2CDQnBZPO3Iqf4PPIfyYIwQtWS7VRB8qS5ES4NfYa9RTaNWVAsYeLq9yyI-Y6PZDhdGqNdp-DD_oTiYSQE_5CiShO-gt-9gLDDSdkvjkpNKfl1Jw2ACD6ag1A5vyDyQ" alt="Puma" loading="lazy" decoding="async" /></div>
            <div className="us-brand-box"><img src="https://lh3.googleusercontent.com/aida-public/AB6AXuAaJZU16dLpOuOPCJlPqIUlo7lKN1m6wbolo2mzP7NID34wv7DAjbKe4mwSkD23kdaEEAk0kk6KanIbAVfCJEClPkIx81AxfNUZCjrp2nJkCqMNYgIOfs4N-Vgvn_Rca2LcBflWZNmOkL11qdgoGvrTRxnAoSXi0_nFsGAcLPjEfKLXcQBEtWzNVvUwlAThFIlMqQ6Lh4F0R5awRJR2q2x0OAUBCdRpndMNSReGlbG9d8PavTsP2Q" alt="New Balance" loading="lazy" decoding="async" /></div>
            <div className="us-brand-box"><img src="https://lh3.googleusercontent.com/aida-public/AB6AXuDQYXfXtkan9nV_DCP3IrxG38zX0rWZ7eYHTooETGvsOcRJeQPBoQhS9OZzlZmoT4rgQrXdw1uV0sWTfDl4dSUfyW2GS1GN7x8MN0La7LwPvSNESKgorijNGDnwkA2PB7asY4vpWpZ4BCwLEuIyVLkjMRsmU1kEh7hbMDRVBM6GeZwgBWy78-drQwT4flKEXeYo5Jspo0GSc6F3KTzQ-kk_6dyk50kuOaDl8qUiwvZpBaNzzC8Cyg" alt="Adidas" loading="lazy" decoding="async" /></div>
          </div>
        </section>

<section id="trending-now">
    <h2></h2>
</section> 

        {/* Trending Now Section */}
        <section className="us-trending-section">
          <div className="us-section-header center">
            <h2>TRENDING NOW</h2>
            <p>Discover the most sought-after silhouettes defining global street culture right now.</p>
         </div>
          <div className="us-products-grid">
            {trendingProducts && trendingProducts.length > 0 ? (
              trendingProducts.map((product) => {
                const firstVariantImage = product.vartiant?.[0]?.images?.[0] || product.image || "https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg";
                const inWishlist = isProductInWishlist(product._id);
                const brandName = typeof product.brand === 'object' ? product.brand?.name : product.brand;
                const catName = typeof product.category === 'object' ? product.category?.name : product.category;
                const finalPrice = product.offer && product.offer > 0 
                  ? Math.round(product.price - (product.price * product.offer) / 100) 
                  : product.price;

                return (
                  <div 
                    className="us-product-card" 
                    key={product._id || product.id}
                    onClick={() => navigate("/user/productDetails", { state: { product: product } })}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="us-product-img-box">
                      <img 
                        src={optimizeCloudinaryUrl(firstVariantImage, 500)} 
                        alt={product.name} 
                        loading="lazy" 
                        decoding="async" 
                      />
                      <button 
                        className={`us-card-fav ${inWishlist ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (inWishlist) {
                            dispatch(removeFromWishlist(product._id));
                            toast.info("Removed from wishlist");
                          } else {
                            handleAddToWishlist(product);
                          }
                        }}
                        style={{ color: inWishlist ? '#000000' : '#5d5f5f' }}
                      >
                        <span 
                          className="material-symbols-outlined"
                          style={{ fontVariationSettings: inWishlist ? "'FILL' 1" : "'FILL' 0" }}
                        >
                          favorite
                        </span>
                      </button>
                    </div>
                    <div className="us-product-info">
                      <div className="us-product-title-price">
                        <h4>{brandName} {product.name}</h4>
                        <span>₹{finalPrice}</span>
                      </div>
                      <p className="us-product-cat">{catName}</p>
                      {renderStars(product)}
                    </div>
                    <button 
                      className="us-add-cart-btn" 
                      onClick={(e) => handleOpenCartModal(e, product)}
                    >
                      ADD TO CART
                    </button>
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: '40px 0', color: '#5d5f5f' }}>
                {loadingTrending ? 'Loading trending products...' : 'No trending products available right now.'}
              </div>
            )}
          </div>
        </section>

        {/* Where Architecture Meets Motion Section */}
        <section className="us-editorial-section">
          <div className="us-editorial-header">
            <span className="us-editorial-tag">EDITORIAL CAMPAIGN • EDITION 2024 / ARCHIVE</span>
            <h2>WHERE ARCHITECTURE MEETS MOTION</h2>
            <p>Explorations in brutalist geometry, premium ergonomics, and all-day metropolitan cadence.</p>
          </div>
          <div className="us-specs-bar">
            <span>[ SPEC 01: VIBRAM® TRACTION ]</span>
            <span>[ SPEC 02: CALF-GRAIN LEATHER ]</span>
            <span>[ SPEC 03: DUAL-DENSITY FOAM ]</span>
            <span className="us-spec-coords">[ 52.5200° N, 13.4050° E ]</span>
          </div>
          <div className="us-editorial-grid">
            <div className="us-editorial-card">
              <div className="us-editorial-img-wrap">
                <img src="https://i.pinimg.com/1200x/7f/88/de/7f88defeff341c5eb9039ae12d1057e5.jpg" alt="The Brutalist Runner" />
                <div className="us-editorial-badge">SERIES 01 // FORM & STRUCTURE</div>
              </div>
              <h3>THE BRUTALIST RUNNER</h3>
              <p>Sculpted off-white leather with obsidian accents, engineered for architectural stability.</p>
            </div>

            <div className="us-editorial-card">
              <div className="us-editorial-img-wrap">
                <img src="https://i.pinimg.com/1200x/23/d7/25/23d725cf1e771219f523810361cda04c.jpg" alt="Urban Movement" />
                <div className="us-editorial-badge">SERIES 02 // METROPOLITAN KINETICS</div>
              </div>
              <h3>URBAN MOVEMENT</h3>
              <p>Dynamic street-level ergonomics crafted for uninterrupted city traversal.</p>
            </div>
          </div>
        </section>

        {/* Color & Size Selection Modal */}
        {selectedProductForCart && (
          <div className="aep-modal-overlay" onClick={handleCancelCartModal}>
            <div className="aep-modal" onClick={(e) => e.stopPropagation()}>
              <div className="aep-modal-header">
                <h3 className="aep-modal-title">SELECT COLOR & SIZE</h3>
                <button type="button" className="aep-icon-btn" onClick={handleCancelCartModal}>✕</button>
              </div>
              
              <div className="aep-modal-body">
                <p style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px', color: '#111827' }}>
                  {typeof selectedProductForCart.brand === 'object' ? selectedProductForCart.brand?.name : selectedProductForCart.brand} {selectedProductForCart.name}
                </p>

                {/* COLOR / VARIANT SELECTION */}
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', display: 'block', marginBottom: '8px' }}>
                    SELECT COLOR: {selectedVariant?.colour ? `(${selectedVariant.colour.toUpperCase()})` : ''}
                  </label>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {selectedProductForCart.vartiant?.map((variant, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          setSelectedVariant(variant);
                          setSelectedSize(null);
                        }}
                        style={{
                          width: '35px',
                          height: '35px',
                          borderRadius: '50%',
                          backgroundColor: variant.colourHex || variant.colour || '#000',
                          border: selectedVariant?.colour === variant.colour ? '3px solid #000' : '1px solid #d1d5db',
                          cursor: 'pointer',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        }}
                        title={variant.colour}
                      />
                    ))}
                  </div>
                </div>

                {/* SIZE SELECTION */}
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#6b7280', display: 'block', marginBottom: '8px' }}>
                    SELECT SIZE (US):
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                    {[6, 7, 8, 9, 10, 11, 12].map((size) => {
                      let isAvailable = false;
                      let stockQty = 0;

                      if (selectedVariant && selectedVariant.inventory && Array.isArray(selectedVariant.inventory)) {
                        const invItem = selectedVariant.inventory.find(i => Number(i.size) === Number(size));
                        if (invItem && invItem.quantity > 0) {
                          isAvailable = true;
                          stockQty = invItem.quantity;
                        }
                      }

                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!isAvailable}
                          style={{
                            padding: '12px 0',
                            border: selectedSize === size ? '2px solid #000' : '1px solid #e5e7eb',
                            backgroundColor: !isAvailable ? '#f3f4f6' : (selectedSize === size ? '#000' : '#fff'),
                            color: !isAvailable ? '#9ca3af' : (selectedSize === size ? '#fff' : '#111827'),
                            fontWeight: '600',
                            borderRadius: '6px',
                            cursor: !isAvailable ? 'not-allowed' : 'pointer',
                            fontSize: '14px',
                            opacity: !isAvailable ? 0.5 : 1
                          }}
                          onClick={() => isAvailable && setSelectedSize(size)}
                          title={!isAvailable ? 'Out of stock' : `${stockQty} in stock`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="aep-modal-footer">
                <button type="button" className="aep-btn-secondary" onClick={handleCancelCartModal}>
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="aep-save-btn" 
                  onClick={handleConfirmAddToCart}
                  style={{ opacity: (!selectedVariant || !selectedSize) ? 0.6 : 1 }}
                  disabled={!selectedVariant || !selectedSize}
                >
                  Confirm & Add to Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <UserFooter />
    </div>
  );
};

export default Home;
