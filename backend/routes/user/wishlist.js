const express = require("express");
const router = express.Router();
const { userAuth } = require("../../middleware/user/auth")
const { 
    getWishlist, 
    addToWishlist, 
    removeFromWishlist 
} = require("../../controllers/user/wishlist");

router.get("/getWishlist",userAuth, getWishlist);
router.post("/addToWishlist",userAuth, addToWishlist); 
router.post("/removeFromWishlist",userAuth, removeFromWishlist);

module.exports = router;