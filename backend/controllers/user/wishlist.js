const Wishlist = require("../../models/wishlist")
const Cart = require("../../models/cart")
const jwt = require("jsonwebtoken")
const Product=require("../../models/product")

/*--------------------------------------GET WISHLIST---------------------------------------*/

const getWishlist = async (req, res) => {
  try {
    let token = req.headers.authorization;
    if (!token) {
      return res.status(401).json({ success: false, message: "No token provided" });
    }

    if (token.startsWith("Bearer ")) {
      token = token.split(" ")[1];
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    const userId = decoded._id || decoded.id;

    let wishlist = await Wishlist.findOne({ user: userId });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: userId, products: [] });
    }

    if (!wishlist.products || wishlist.products.length === 0) {
      return res.status(200).json({
        success: true,
        data: { ...wishlist.toObject(), products: [] }
      });
    }

    const productIds = wishlist.products.map((p) =>
      p._id ? p._id.toString() : p.toString()
    );

    // Active ആയ പ്രോഡക്റ്റുകളും അവയുടെ variants + inventory-യും എടുക്കുന്നു
    const products = await Product.find({
      _id: { $in: productIds },
      isListed: true,
      status: "Active"
    })
      .populate({
        path: "vartiant",
        select: "inventory"
      })
      .lean();

    // ഏതെങ്കിലും ഒരു variant-ന്റെ ഏതെങ്കിലും ഒരു size-ൽ quantity > 0 ഉണ്ടോ എന്ന് നോക്കുന്നു
    const validProductIds = products
      .filter((product) => {
        if (!Array.isArray(product.vartiant) || product.vartiant.length === 0) {
          return false;
        }

        return product.vartiant.some((variant) =>
          Array.isArray(variant.inventory) &&
          variant.inventory.some((item) => Number(item.quantity) > 0)
        );
      })
      .map((product) => product._id);

    const validIdSet = new Set(validProductIds.map((id) => id.toString()));
    const hasChanged =
      validProductIds.length !== productIds.length ||
      productIds.some((id) => !validIdSet.has(id));

    if (hasChanged) {
      wishlist.products = validProductIds;
      await wishlist.save();
    }

    const populatedWishlist = await Wishlist.findOne({ user: userId })
      .populate({
        path: "products",
        select: "name price offer brand category vartiant image status isListed",
        populate: [
          { path: "category", select: "name" },
          { path: "brand", select: "name" },
          { path: "vartiant", select: "images colour inventory" }
        ]
      })
      .lean();

    return res.status(200).json({ success: true, data: populatedWishlist });
  } catch (error) {
    console.log("Get Wishlist Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};




/*---------------------------------ADD WISHLIST-------------------------------------*/

const addToWishlist = async (req, res) => {
    try {
        let token = req.headers.authorization
        if (!token) return res.status(401).json({ success: false, message: "No token provided" })

        if (token.startsWith("Bearer ")) {
            token = token.split(" ")[1]
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        const userId = decoded._id || decoded.id
        const { productId } = req.body

        if(!productId){
            return res.status(400).json({
                success:false,
                message:"Product Id is not passed"
            })
        }

        const existingProduct=await Product.findOne({_id:productId})

        if(!existingProduct||existingProduct.status=="InActive"||existingProduct.isListed==false){
              return res.status(400).json({
                success:false,
                message:"Product is not found"
            })
        }

        const existingWishlist=await Wishlist.findOne({user:userId})

        if(existingWishlist){
            const existingItem=existingWishlist?.products.find(item=>item==productId)

            if(existingItem){
                return res.status(400).json({
                    success:false,
                    message:"Product allready exists in you wishlist"
                })
            }

            const existingCart=await Cart.findOne({user:userId})
            const isCartProduct=existingCart?.items?.find(item=>item.product==productId)

            console.log("existingCart",existingCart)
            console.log("ISCART",isCartProduct)

            if(isCartProduct){
                return res.status(400).json({
                    success:false,
                    message:"This Product allready in your cart"
                })
            }


            existingWishlist.products.push(productId)
            await existingWishlist.save()

            return res.status(200).json({
                success:true,
                message:"Added to product successfully",
                data:existingWishlist
            })

        }
        else{

            const existingCart=await Cart.findOne({user:userId})
            const isCartProduct=existingCart?.items?.find(item=>item==productId)

            if(isCartProduct){
                return res.status(400).json({
                    success:false,
                    message:"This Product allready in your cart"
                })
            }

           const newWishList=await Wishlist.create({user:userId,products:[productId]})

           return res.status(200).json({
            success:true,
            message:"Added to wishlist successfully",
            data:newWishList
           })

        }

    } catch (error) {
        console.log("Add Wishlist Error:", error)
        return res.status(500).json({ success: false, message: "Internal server error" })
    }
}




/*--------------------------------------REMOVE---------------------------------------*/

const removeFromWishlist = async (req, res) => {
    try {
        let token = req.headers.authorization
        if (!token) return res.status(401).json({ success: false, message: "No token provided" })

        if (token.startsWith("Bearer ")) {
            token = token.split(" ")[1]
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        const userId = decoded._id || decoded.id
        const { productId } = req.body

        let wishlist = await Wishlist.findOne({ user: userId })
        if (wishlist) {
            wishlist.products = wishlist.products.filter(id => id.toString() !== productId)
            await wishlist.save()
        }

        const updatedWishlist = await Wishlist.findOne({ user: userId }).populate({
            path: "products",
            populate: [
                { path: "brand" },
                { path: "category" },
                { path: "vartiant" }
            ]
        })

        return res.status(200).json({ success: true, message: "Removed from wishlist", data: updatedWishlist })
    } catch (error) {
        console.log("Remove Wishlist Error:", error.message)
        return res.status(500).json({ success: false, message: "Internal server error" })
    }
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist }