const express=require("express")
const { userAuth } = require("../../middleware/user/auth")
const router=express.Router()
const {getOrder,trackOrder,cancelOrder,cancelProduct,returnOrder,returnProduct}=require("../../controllers/user/order")

router.get("/getOrder",userAuth,getOrder)
router.get("/trackOrder/:orderId",userAuth,trackOrder)
router.patch("/cancelOrder/:orderId/:reason",userAuth,cancelOrder)
router.patch("/cancelProduct/:orderId/:productId/:reason/:size/:colour",userAuth,cancelProduct)
router.patch("/returnOrder/:orderId",userAuth,returnOrder)
router.patch("/returnProduct/:orderId/:productId/:size/:colour",userAuth,returnProduct)

module.exports=router