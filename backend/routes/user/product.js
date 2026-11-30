const express = require('express');
const router = express.Router();
const { 
  getProducts, 
  getSingleProduct,
  getTrendingProducts
} = require('../../controllers/user/product');

router.get("/getProducts", getProducts);

router.get("/getProduct/:id", getSingleProduct);

router.get("/getTrendingProducts",getTrendingProducts)

module.exports = router;