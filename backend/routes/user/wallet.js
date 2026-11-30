const express = require("express");
const router = express.Router();
const authMiddleware= require("../../middleware/user/auth.js");
const { userAuth } = require("../../middleware/user/auth")
const { getWalletDetails, getTransactions, createOrder, verifyTopup } =require("../../controllers/user/wallet.js")


router.get("/getWallet", userAuth, getWalletDetails);
router.get("/getTransactions", userAuth, getTransactions);
router.post("/createOrder", userAuth, createOrder); 
router.post("/verify-topup", userAuth, verifyTopup);

module.exports = router;