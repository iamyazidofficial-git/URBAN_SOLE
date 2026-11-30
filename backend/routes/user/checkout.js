const express=require("express")
const router=express.Router()
const { userAuth } = require("../../middleware/user/auth")
const {fetchCheckout,applyCoupon,placeOrder,verifyPayment,retryPayment}=require("../../controllers/user/checkout")

router.get("/fetchCheckout/",userAuth,fetchCheckout)
router.post("/applyCoupon",userAuth,applyCoupon)
router.post("/placeOrder",userAuth,placeOrder)
router.post("/verify-payment",userAuth, verifyPayment)
router.post("/retry-payment",userAuth, retryPayment);
module.exports=router