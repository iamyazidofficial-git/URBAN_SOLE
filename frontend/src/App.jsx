import { BrowserRouter, Routes, Route } from "react-router-dom"
import MinimalToastContainer from "./partials/Toast/MinimalToast";

/****************************USER SIDE********************************/

import Signup from "./pages/user/Signup/signup"
import Home from "./pages/user/Home/Home"
import Login from "./pages/user/Login/Login"
import VerifyOTP from "./pages/user/VerifyOTP/VerifyOTP"
import Profile from "./pages/user/Profile/Profile"
import ChangeEmail from "./pages/user/changeEmail/changeEmail"
import ChangePassword from "./pages/user/ChangePassword/ChangePassword";
import Adress from "./pages/user/Address/Address"
import ForgottPassword from "./pages/user/ForgottPassword/ForgottPassword"
import ResetPassword from "./pages/user/ResetPassword/ResetPassword"
import Men from "./pages/user/Men/Men"
import Women from "./pages/user/Women/Women";
import ProductDetails from "./pages/user/ProductDetails/ProductDetails";
import Cart from "./pages/user/Cart/Cart"
import Wishlist from "./pages/user/Wishlist/Wishlist";
import Checkout from "./pages/user/Checkout/Checkout"
import OrderSuccess from "./pages/user/OrderSucess/OrderSuccess";
import Orders from "./pages/user/Orders/Orders"
import TrackOrder from "./pages/user/TrackOrder/TrackOrder"
import Wallet from "./pages/user/Wallet/Wallet"
import PaymentFailed from "./pages/user/PaymentFailed/PaymentFailed";
import Reviews from "./pages/user/Reviews/Reviews";
import Referrals from "./pages/user/Referrals/Referrals"
import About from "./pages/user/About/About"
import Explore from "./pages/user/Explore/Explore"
import NotFoundPage from "./pages/user/NotFoundPage/NotFoundPage"

/****************************ADMIN SIDE********************************/

import AdminProtectedRoute from "./ProtectedRoute/AdminProtectedRoute"
import UserProtectedRoute from "./ProtectedRoute/UserProtectedRoute"
import AdminLogin from "./pages/admin/AdminLogin/AdminLogin"
import CustomerManagement from "./pages/admin/CustomerManagement.jsx/CustomerManagement"
import CategoryManagement from "./pages/admin/CategoryManagement/CategoryManagement";
import ProductManagement from "./pages/admin/Product/ProductManagement";
import AddEditProduct from "./pages/admin/Product/AddEditProduct";
import BrandManagement from "./pages/admin/BrandManagement/BrandManagement";
import CouponManagement from "./pages/admin/CouponManagement/CouponManagement";
import OrderManagement from "./pages/admin/OrderManagement/OrderManagement";
import OrderDetails from "./pages/admin/OrderManagement/OrderDetails";
import Dashboard from "./pages/admin/Dashboard/Dashboard"
import SalesReport from "./pages/admin/SalesReport/SalesReport"

function App() {

  return (<>
    <BrowserRouter>

      <Routes>
        <Route path="/user/login" element={<Login />} />
        <Route path="/user/signup" element={<Signup />}></Route>
        <Route path="/user/verifyOTP" element={<VerifyOTP />} />
        <Route path="/user/home" element={<Home />}></Route>
        <Route path="/" element={<Home />}></Route>
        <Route path="/user/profile" element={<UserProtectedRoute><Profile /></UserProtectedRoute>} />
        <Route path="/user/changeEmail" element={<UserProtectedRoute><ChangeEmail /></UserProtectedRoute>} />
        <Route path="/user/changePassword" element={<UserProtectedRoute><ChangePassword /></UserProtectedRoute>} />
        <Route path="/user/address" element={<UserProtectedRoute><Adress /></UserProtectedRoute>} />
        <Route path="/user/forgottPassword" element={<ForgottPassword />} />
        <Route path="/user/resetPassword" element={<ResetPassword />}></Route>
        <Route path="/user/men" element={<Men />} />
        <Route path="/user/women" element={<Women />} />
        <Route path="/user/productDetails" element={<ProductDetails />} />
        <Route path="/user/cart" element={<UserProtectedRoute><Cart /></UserProtectedRoute>} />
        <Route path="/user/wishlist" element={<UserProtectedRoute><Wishlist /></UserProtectedRoute>} />
        <Route path="/user/checkout" element={<UserProtectedRoute><Checkout /></UserProtectedRoute>} />
        <Route path="/user/checkout/orderSuccess" element={<UserProtectedRoute><OrderSuccess /></UserProtectedRoute>} />
        <Route path="/user/orders" element={<UserProtectedRoute><Orders /></UserProtectedRoute>} />
        <Route path="/user/trackOrder" element={<UserProtectedRoute><TrackOrder /></UserProtectedRoute>} />
        <Route path="/user/Wallet" element={<UserProtectedRoute><Wallet /></UserProtectedRoute>} />
        <Route path="/user/paymentFailed" element={<UserProtectedRoute><PaymentFailed /></UserProtectedRoute>} />
        <Route path="/user/reviews" element={<Reviews />} />
        <Route path="/user/referrals" element={<UserProtectedRoute><Referrals /></UserProtectedRoute>} />
        <Route path="/user/about" element={<About />} />
        <Route path="/user/explore" element={<Explore />} />
        <Route path="/notfoundpage" element={<NotFoundPage />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/customerManagement" element={<AdminProtectedRoute><CustomerManagement /></AdminProtectedRoute>} />
        <Route path="/admin/categoryManagement" element={<AdminProtectedRoute><CategoryManagement /></AdminProtectedRoute>} />
        <Route path="/admin/productManagement" element={<AdminProtectedRoute><ProductManagement /></AdminProtectedRoute>} />
        <Route path="/admin/productManagement/addEditProduct" element={<AdminProtectedRoute><AddEditProduct /></AdminProtectedRoute>} />
        <Route path="/admin/productManagement/addEditProduct/:id" element={<AdminProtectedRoute><AddEditProduct /></AdminProtectedRoute>} />
        <Route path="/admin/brandManagement" element={<AdminProtectedRoute><BrandManagement /></AdminProtectedRoute>} />
        <Route path="/admin/couponManagement" element={<AdminProtectedRoute><CouponManagement /></AdminProtectedRoute>} />
        <Route path="/admin/orderManagement" element={<AdminProtectedRoute><OrderManagement /></AdminProtectedRoute>} />
        <Route path="/admin/orderManagement/orderDetails" element={<AdminProtectedRoute><OrderDetails /></AdminProtectedRoute>} />
        <Route path="/admin/dashboard" element={<AdminProtectedRoute><Dashboard /></AdminProtectedRoute>} />
        <Route path="/admin/salesReport" element={<AdminProtectedRoute><SalesReport /></AdminProtectedRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>

    <MinimalToastContainer />
  </>
  )
}

export default App


