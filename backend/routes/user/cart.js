const express = require("express");
const router = express.Router();
const { userAuth } = require("../../middleware/user/auth")
const { addToCart, getCart, increaseQuantity, decreaseQuantity, deleteItem } = require("../../controllers/user/cart");

router.post("/addToCart", userAuth,addToCart);
router.get("/getCart",userAuth, getCart);
router.delete("/deleteItem/:_id", userAuth,deleteItem); 
router.patch("/increaseQuantity/:_id", userAuth,increaseQuantity);
router.patch("/decreaseQuantity/:_id",userAuth, decreaseQuantity); 

module.exports = router;