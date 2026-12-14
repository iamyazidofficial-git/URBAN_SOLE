import React, { useState,useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom"; 
import "./Navbar.css";
import { logoutUser } from "../../redux/slices/authSlice";
import { useDispatch, useSelector } from "react-redux";
import { getCart } from "../../redux/slices/cartSlice";
import { fetchWishlist } from "../../redux/slices/wishlistSlice"; 
import { toast } from "react-toastify"; 
import axiosInstance from "../../utils/axiosInstance";


const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation(); 

  const [showAccount, setShowAccount] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const [profileUser, setProfileUser] = useState(null);

  const mobileMenuOpen = menuOpenPath === location.pathname;
  const closeMobileMenu = () => setMenuOpenPath(null);

  const reduxUser = useSelector((state) => state.auth?.user || state.authSlice?.user);
  const user = profileUser || reduxUser;

const cartData = useSelector((state) => state.cart?.cart || state.cart?.items || []); 
const cartCount = Array.isArray(cartData) 
  ? cartData.length 
  : (cartData?.items?.length || 0);

  const wishlistState = useSelector((state) => state.wishlist?.wishlist);
  
  const wishlistItems = Array.isArray(wishlistState) 
    ? wishlistState 
    : (wishlistState?.products || wishlistState?.items || wishlistState?.wishlist || []);
    
  const wishlistCount = Array.isArray(wishlistItems) ? wishlistItems.length : 0;

  const token = localStorage.getItem("token");

useEffect(() => {
  if (token) {
    dispatch(getCart());
    dispatch(fetchWishlist());
    axiosInstance
      .get("/user/profile/getUser")
      .then((res) => {
        if (res?.data?.success) {
          setProfileUser(res.data.data);
        }
      })
      .catch(() => {});
  } else {
    setProfileUser(null);
  }
}, [dispatch, token]);


  const handleAccountClick = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      if (!toast.isActive("session-expired")) {
        toast.error("Session expired Please login", { toastId: "session-expired", autoClose: 3000 });
      }
      navigate("/user/login");
      return;
    }

    setShowAccount((prev) => !prev);
  };

  const handleWishlistClick = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      if (!toast.isActive("session-expired")) {
        toast.error("Session expired Please login", { toastId: "session-expired", autoClose: 3000 });
      }
      navigate("/user/login");
      return;
    }
    navigate("/user/wishlist");
  };

  const handleCartClick = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      if (!toast.isActive("session-expired")) {
        toast.error("Session expired Please login", { toastId: "session-expired", autoClose: 3000 });
      }
      navigate("/user/login");
      return;
    }
    navigate("/user/cart");
  };

  // Trigger Logout Modal
  const handleLogoutClick = () => {
    setShowAccount(false);
    setShowLogoutModal(true);
  };

  // Perform Actual Logout
  const confirmLogout = () => {
    setShowLogoutModal(false);
    setProfileUser(null);
    dispatch(logoutUser({ role: "user" }));
    navigate("/user/home", { replace: true });
  };

  // Cancel Logout
  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  // User initials
  const getInitials = () => {
    if (!user?.name) {
      return "U";
    }

    return user.name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <>
      {/* ================= NAVBAR ================= */}
      <nav className="navbar">
        <div className="navbar-container">

          {/* ================= LEFT SIDE ================= */}
          <div className="navbar-left">
            {/* Mobile & Tablet Hamburger Button */}
            <button
              type="button"
              className="navbar-menu-toggle"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => {
                setShowAccount(false);
                setMenuOpenPath((prev) => (prev === location.pathname ? null : location.pathname));
              }}
            >
              {mobileMenuOpen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              )}
            </button>

            {/* Logo */}
            <div
              className="navbar-logo"
              onClick={() => {
                closeMobileMenu();
                navigate("/user/home");
              }}
            >
              URBAN SOLE
            </div>

            {/* Navigation Links */}
            <ul className="navbar-links">
              <li>
                <button
                  className={`nav-link ${location.pathname.includes("/user/home") || location.pathname === "/" ? "active" : ""}`}
                  onClick={() => navigate("/user/home")}
                >
                  HOME
                </button>
              </li>

              <li>
                <button
                  className={`nav-link ${location.pathname.includes("/user/men") ? "active" : ""}`}
                  onClick={() => navigate("/user/men")}
                >
                  MEN'S
                </button>
              </li>

              <li>
                <button 
                  className={`nav-link ${location.pathname.includes("/user/women") ? "active" : ""}`}
                  onClick={() => navigate("/user/women")}
                >
                  WOMEN'S
                </button>
              </li>

              <li>
                <button 
                  className={`nav-link ${location.pathname.includes("/user/explore") ? "active" : ""}`}
                  onClick={() => navigate("/user/explore")}
                >
                  EXPLORE
                </button>
              </li>

              <li>
                <button 
                  className={`nav-link ${location.pathname.includes("/user/about") ? "active" : ""}`}
                  onClick={() => navigate("/user/about")}
                >
                  ABOUT US
                </button>
              </li>
            </ul>
          </div>

          {/* ================= RIGHT SIDE ================= */}
          <div className="navbar-actions">

           {/* WISHLIST */}
<button 
  className="navbar-icon-btn wishlist-button"
  aria-label="Wishlist"
  onClick={() => {
    closeMobileMenu();
    handleWishlistClick();
  }}
>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
  
  {/* Wishlist Count Badge */}
  {wishlistCount > 0 && (
    <span className="cart-count wishlist-count">
      {wishlistCount}
    </span>
  )}
</button>

            {/* CART */}
            <button
              className="navbar-icon-btn cart-button"
              aria-label="Shopping bag"
              onClick={() => {
                closeMobileMenu();
                handleCartClick();
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            {cartCount > 0 && (
  <span className="cart-count">
    {cartCount}
  </span>
)}
            </button>

            {/* ACCOUNT */}
            <div className={`account-wrapper ${showAccount ? "account-open" : ""}`}>
              <button
                className="navbar-icon-btn"
                aria-label="Account"
                onClick={() => {
                  closeMobileMenu();
                  handleAccountClick();
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>

              {/* ACCOUNT DROPDOWN */}
              {showAccount && token && (
                <div className="account-dropdown">
                  <div className="account-header">
                    <div className="account-avatar" style={{ overflow: "hidden" }}>
                      {user?.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt={user?.name || "User"}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        getInitials()
                      )}
                    </div>
                    <div className="account-user-info">
                      <h3>
                        {user?.name || "User"}
                      </h3>
                      <p>
                        {user?.email || ""}
                      </p>
                    </div>
                  </div>

                  <div className="account-menu">
                    <button
                      className="account-menu-item"
                      onClick={() => {
                        setShowAccount(false);
                        navigate("/user/profile");
                      }}
                    >
                      <span className="material-symbols-outlined">person</span>
                      <span className="account-menu-title">MY PROFILE</span>
                      <span className="material-symbols-outlined arrow">chevron_right</span>
                    </button>

                    <button
                      className="account-menu-item"
                      onClick={() => {
                        setShowAccount(false);
                        navigate("/user/orders");
                      }}
                    >
                      <span className="material-symbols-outlined">shopping_bag</span>
                      <span className="account-menu-title">MY ORDERS</span>
                      <span className="material-symbols-outlined arrow">chevron_right</span>
                    </button>

                    <button
                      className="account-menu-item"
                      onClick={() => {setShowAccount(false);
                        navigate("/user/reviews")
                      }}
                    >
                      <span className="material-symbols-outlined">reviews</span>
                      <span className="account-menu-title">MY REVIEWS</span>
                      <span className="material-symbols-outlined arrow">chevron_right</span>
                    </button>

                    <button
                      className="account-menu-item"
                      onClick={() => {
                        setShowAccount(false);
                        navigate("/user/address");
                      }}
                    >
                      <span className="material-symbols-outlined">location_on</span>
                      <span className="account-menu-title">ADDRESSES</span>
                      <span className="material-symbols-outlined arrow">chevron_right</span>
                    </button>

                    <button
                      className="account-menu-item"
                      onClick={() => {
                        setShowAccount(false);
                        navigate("/user/wallet");
                      }}
                    >
                      <span className="material-symbols-outlined">account_balance_wallet</span>
                      <span className="account-menu-title">WALLET</span>
                      <span className="material-symbols-outlined arrow">chevron_right</span>
                    </button>

                    <button
                      className="account-menu-item"
                      onClick={() => {setShowAccount(false);navigate("/user/referrals")}}
                    >
                      <span className="material-symbols-outlined">redeem</span>
                      <span className="account-menu-title">REFER & EARN</span>
                      <span className="material-symbols-outlined arrow">chevron_right</span>
                    </button>
                  </div>

                  <div className="account-logout-section">
                    <button
                      className="account-logout"
                      onClick={handleLogoutClick}
                    >
                      <span className="material-symbols-outlined">logout</span>
                      <span>LOGOUT</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* MOBILE & TABLET NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => closeMobileMenu()}
        >
          <div
            className="mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <ul className="mobile-drawer-links">
              <li>
                <button
                  type="button"
                  className={`mobile-drawer-link ${location.pathname.includes("/user/home") || location.pathname === "/" ? "active" : ""}`}
                  onClick={() => {
                    closeMobileMenu();
                    navigate("/user/home");
                  }}
                >
                  <span>HOME</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`mobile-drawer-link ${location.pathname.includes("/user/men") ? "active" : ""}`}
                  onClick={() => {
                    closeMobileMenu();
                    navigate("/user/men");
                  }}
                >
                  <span>MEN'S</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`mobile-drawer-link ${location.pathname.includes("/user/women") ? "active" : ""}`}
                  onClick={() => {
                    closeMobileMenu();
                    navigate("/user/women");
                  }}
                >
                  <span>WOMEN'S</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`mobile-drawer-link ${location.pathname.includes("/user/explore") ? "active" : ""}`}
                  onClick={() => {
                    closeMobileMenu();
                    navigate("/user/explore");
                  }}
                >
                  <span>EXPLORE</span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  className={`mobile-drawer-link ${location.pathname.includes("/user/about") ? "active" : ""}`}
                  onClick={() => {
                    closeMobileMenu();
                    navigate("/user/about");
                  }}
                >
                  <span>ABOUT US</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* CONFIRM LOGOUT MODAL */}
      {showLogoutModal && (
        <div className="modal-overlay" onClick={cancelLogout}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirm Logout</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to log out of your account?</p>
            </div>
            <div className="modal-actions">
              <button className="modal-btn cancel-btn" onClick={cancelLogout}>
                Cancel
              </button>
              <button className="modal-btn confirm-btn" onClick={confirmLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;