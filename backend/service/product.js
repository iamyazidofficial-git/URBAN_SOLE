/***************************************IMPORTS*****************************************/

const mongoose = require("mongoose")
const Product = require("../models/product")
const Brand = require("../models/brand")
const Variant = require("../models/variant")
const SubCategory = require("../models/category")
const cloudinary = require("../config/cloudinary")
const streamifier = require('streamifier')
const Order=require("../models/order")

/*--------------------------------UPLOAD PHOTO---------------------------------*/

const uploadPhotoService = (fileBuffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'ecommerce-products' },
      (error, result) => {
        if (result) {
          resolve(result.secure_url)
        } else {
          reject(error)
        }
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(uploadStream)
  });
};




/*---------------------------------ADD PRODUCT------------------------------*/

const addProductService = async (productData, files) => {

  const { name, description, regularPrice, status, category, subCategory, countryOfOrgin, brand, offer, offerExpiry } = productData

  const variants = typeof productData.variants === 'string' 
    ? JSON.parse(productData.variants) 
    : productData.variants

  const cleanName = name?.trim()
  const cleanDescription = description?.trim()
  const cleanCategory = category?.trim() 
  const cleanSubCategory = subCategory?.trim()
  const cleanCountryOfOrgin = countryOfOrgin?.trim()
  const cleanBrand = brand?.trim()

  /**********************Validations*******************/

  if (!cleanName) throw new Error("Name is required")
  if ((cleanName.match(/[a-zA-Z]/g) || []).length < 4) throw new Error("Name must contain at least 4 letters")
  if (!/^[a-zA-Z0-9 ]+$/.test(cleanName)) throw new Error("Name must contain only letters and numbers")

  if (!cleanDescription || cleanDescription.replace(/\s/g, '').length < 25) {
    throw new Error("Description must contain at least 25 characters")
  }

  const priceNum = Number(regularPrice)
  if (!regularPrice || isNaN(priceNum) || priceNum < 1 || priceNum > 10000000) {
    throw new Error("Price must be between 1 and 10,000,000")
  }

  if (!cleanCategory || !['Men', 'Women'].includes(cleanCategory)) throw new Error("Valid category is required");
  if (!cleanSubCategory) throw new Error("Sub Category is required");
  if (!cleanBrand) throw new Error("Brand is required");

  if (!cleanCountryOfOrgin || cleanCountryOfOrgin.length < 3 || !/^[A-Za-z ]+$/.test(cleanCountryOfOrgin)) {
    throw new Error("Origin must contain at least 3 letters");
  }

  if (offer !== undefined && offer !== null && Number(offer)!==0 && String(offer).trim() !== '') {
    const offerNum = Number(offer)
    if (isNaN(offerNum) || offerNum < 10 || offerNum > 90) {
      throw new Error("Offer percentage must be between 10 and 90")
    }
    if (!offerExpiry || offerExpiry === "null") {
      throw new Error("Add Offer Expiry")
    }
    const expiryDate = new Date(offerExpiry) 
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (expiryDate < today) {
      throw new Error("Expiry date cannot be in the past")
    }
  }

  if (files && files.length > 0) {
const invalidFile = files.find(file => !file.mimetype.startsWith('image/'))
if (invalidFile) {
throw new Error("Only image files are allowed.")
}
}

  if (!variants || !Array.isArray(variants) || variants.length === 0) {
    throw new Error("First variant is required")
  }

  const colorSet = new Set()
  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i]
    const trimmedColor = variant.colour?.trim()

   const colorRegex = /^[A-Za-z]+( [A-Za-z]+)*$/
if (!trimmedColor || !colorRegex.test(trimmedColor) || trimmedColor.length < 3) {
throw new Error(`Variant ${i + 1}: Colour name must contain atleast 3 letters`)
}

    const lowerColor = trimmedColor.toLowerCase();
    if (colorSet.has(lowerColor)) {
      throw new Error(`Duplicate color "${trimmedColor}" found. Duplicate colors are not allowed.`)
    }
    colorSet.add(lowerColor)

    const existingImagesCount = variant.images ? variant.images.length : 0
    const variantFiles = files ? files.filter(
      file => file.fieldname === `variants[${i}][images]` || file.fieldname === 'images'
    ) : []

    const totalVariantImages = existingImagesCount + variantFiles.length
    if (totalVariantImages !== 4) {
      throw new Error(`Variant "${trimmedColor}": Exactly 4 photos are required.`)
    }
  }


  const existingBrand = await Brand.findOne({ name: cleanBrand })
  if (!existingBrand) throw new Error("Brand Not Available")

  const existingSubCategory = await SubCategory.findOne({ name: cleanSubCategory })
  if (!existingSubCategory) throw new Error("SubCategory Not Available")

const existingProduct = await Product.findOne({
  name: { $regex: `^${cleanName}$`, $options: "i" }
})
  if (existingProduct) throw new Error("Product already exists")

  /**********************Variant Creation*******************/

  const processedVariants = []
  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i];
    let imageUrls = variant.images || [];

    if (files && files.length > 0) {
      const variantFiles = files.filter(
        file => file.fieldname === `variants[${i}][images]` || file.fieldname === 'images'
      );

      for (const file of variantFiles) {
        const uploadedUrl = await uploadPhotoService(file.buffer);
        imageUrls.push(uploadedUrl);
      }
    }

    processedVariants.push({
      colour: variant.colour.trim(),
      colourHex: variant.colourHex || "#000000",
      inventory: variant.inventory,
      images: imageUrls,
    })
  }

  const createdVariants = await Variant.insertMany(processedVariants)
  const variantIds = createdVariants.map(v => v._id)

  /**********************Main Part*******************/

  const newProduct = await Product.create({
    name: cleanName,
    description: cleanDescription,
    price: Number(regularPrice),
    gender: cleanCategory,
    category: existingSubCategory._id,
    status: status || "Active",
    brand: existingBrand._id,
    countryOfOrgin: cleanCountryOfOrgin,
    vartiant: variantIds,
    isListed: true,
    offer: offer ? Number(offer) : 0,
    offerExpiry: offerExpiry && offerExpiry !== "null" ? offerExpiry : undefined,
  })

  return {
    success: true,
    message: "Product uploaded successfully",
    data: newProduct,
  }
}





/*--------------------------------GET PRODUCT---------------------------------*/

const getProductService = async (queryParams) => {
  try {
    const { role = 'user', gender, category, brand, price, color, size, search, sort, page = 1, limit = 8 } = queryParams

    console.log("PAGEEE",page)

    let filter = {}
    filter.isListed = { $ne: false }

    if (role === 'user') {
      filter.status = "Active"
    }

    if (gender) filter.gender = gender

    /**********************Parallel Setup Tasks*******************/
    const setupTasks = []

    if (category) {
      const categoryNames = category.split(',').map(cat => cat.trim()).filter(Boolean)
      setupTasks.push(
        SubCategory.find({ name: { $in: categoryNames }, isListed: { $ne: false } }).select('_id').lean()
          .then(matchedCategories => {
            filter.category = { $in: matchedCategories.map(cat => cat._id) }
          })
      )
    } else if (role === 'user') {
      setupTasks.push(
        SubCategory.find({ isListed: { $ne: false } }).select('_id').lean()
          .then(activeCategories => {
            filter.category = { $in: activeCategories.map(c => c._id) }
          })
      )
    }

    if (brand) {
      const brandNames = brand.split(',').map(b => b.trim()).filter(Boolean)
      setupTasks.push(
        Brand.find({ name: { $in: brandNames }, isListed: { $ne: false } }).select('_id').lean()
          .then(matchedBrands => {
            filter.brand = { $in: matchedBrands.map(b => b._id) }
          })
      )
    } else if (role === 'user') {
      setupTasks.push(
        Brand.find({ isListed: { $ne: false } }).select('_id').lean()
          .then(activeBrands => {
            filter.brand = { $in: activeBrands.map(b => b._id) }
          })
      )
    }

    if (search) {
      const trimmedSearch = search.trim()
      const escapedSearch = trimmedSearch.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')
      const regexSearch = new RegExp(escapedSearch, 'i')
      setupTasks.push(
        Brand.find({ name: regexSearch }).select('_id').lean()
          .then(matchingBrands => {
            const brandIds = matchingBrands.map(b => b._id)
            filter.$or = [
              { name: { $regex: regexSearch } },
              { brand: { $in: brandIds } }
            ]
          })
      )
    }

    let variantFilter = {}
    if (color) {
      const colorList = color.split(',').map(c => new RegExp(`^${c.trim()}$`, 'i'))
      variantFilter.colour = { $in: colorList }
    }

    if (size) {
      const sizeList = size.split(',').map(Number).filter(n => !isNaN(n))
      variantFilter['inventory.size'] = { $in: sizeList }
    }

    if (role === 'user') {
      variantFilter['inventory.quantity'] = { $gt: 0 }
    }

    if (Object.keys(variantFilter).length > 0) {
      setupTasks.push(
        Variant.find(variantFilter).select('_id').lean()
          .then(matchingVariants => {
            filter.vartiant = { $in: matchingVariants.map(v => v._id) }
          })
      )
    }

    if (setupTasks.length > 0) {
      await Promise.all(setupTasks)
    }

    /****************Price Filter*****************/
    if (price) {
      const priceParts = price.split('-');
      if (priceParts.length === 2) {
        filter.price = { $gte: Number(priceParts[0]), $lte: Number(priceParts[1]) };
      } else if (!isNaN(Number(price))) {
        filter.price = { $lte: Number(price) };
      }
    }

    /******************Queries & Sorting*******************/
    let sortQuery = {}
    if (sort === 'price-asc') sortQuery.price = 1
    else if (sort === 'price-desc') sortQuery.price = -1
    else if (sort === 'name-asc') sortQuery.name = 1
    else if (sort === 'name-desc') sortQuery.name = -1
    else sortQuery.createdAt = -1 

    /****************Auto-Repair String References****************/
    try {
      const stringBrandProducts = await Product.find({ brand: { $type: "string" } }).select('_id brand').lean()
      if (stringBrandProducts && stringBrandProducts.length > 0) {
        for (const p of stringBrandProducts) {
          if (!p.brand) continue
          let matchedBrand = null
          if (mongoose.Types.ObjectId.isValid(p.brand)) {
            matchedBrand = await Brand.findById(p.brand).select('_id').lean()
          }
          if (!matchedBrand) {
            matchedBrand = await Brand.findOne({ name: { $regex: new RegExp(`^${p.brand.trim()}$`, 'i') } }).select('_id').lean()
          }
          if (matchedBrand) {
            await Product.updateOne({ _id: p._id }, { $set: { brand: matchedBrand._id } })
          } else {
            const anyBrand = await Brand.findOne({ isDeleted: { $ne: true } }).select('_id').lean()
            if (anyBrand) {
              await Product.updateOne({ _id: p._id }, { $set: { brand: anyBrand._id } })
            }
          }
        }
      }

      const stringCategoryProducts = await Product.find({ category: { $type: "string" } }).select('_id category').lean()
      if (stringCategoryProducts && stringCategoryProducts.length > 0) {
        for (const p of stringCategoryProducts) {
          if (!p.category) continue
          let matchedCat = null
          if (mongoose.Types.ObjectId.isValid(p.category)) {
            matchedCat = await SubCategory.findById(p.category).select('_id').lean()
          }
          if (!matchedCat) {
            matchedCat = await SubCategory.findOne({ name: { $regex: new RegExp(`^${p.category.trim()}$`, 'i') } }).select('_id').lean()
          }
          if (matchedCat) {
            await Product.updateOne({ _id: p._id }, { $set: { category: matchedCat._id } })
          }
        }
      }
    } catch (sanitizeErr) {
      console.warn("Auto-repair brand/category error:", sanitizeErr.message)
    }

    /******************Pagination & Parallel Execution*******************/
    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.max(1, parseInt(limit, 10) || 8)
    const startIndex = (pageNum - 1) * limitNum

    let totalProducts = 0
    let paginatedProducts = []

    try {
      const [total, prods] = await Promise.all([
        Product.countDocuments(filter),
        Product.find(filter)
          .select('name price offer offerExpiry gender isListed status vartiant brand category description countryOfOrgin averageRating reviews')
          .populate({ path: 'brand', select: 'name isListed' })
          .populate({ path: 'category', select: 'name isListed' })
          .populate({ path: 'vartiant', select: 'colour colourHex inventory images' })
          .sort(sortQuery)
          .skip(startIndex)
          .limit(limitNum)
          .lean()
      ])
      totalProducts = total
      paginatedProducts = prods
    } catch (popErr) {
      const [total, rawProds] = await Promise.all([
        Product.countDocuments(filter),
        Product.find(filter)
          .select('name price offer offerExpiry gender isListed status vartiant brand category description countryOfOrgin averageRating reviews')
          .sort(sortQuery)
          .skip(startIndex)
          .limit(limitNum)
          .lean()
      ])
      totalProducts = total

      const brandIds = []
      const catIds = []
      const variantIds = []

      for (const p of rawProds) {
        if (p.brand && mongoose.Types.ObjectId.isValid(p.brand)) brandIds.push(p.brand)
        if (p.category && mongoose.Types.ObjectId.isValid(p.category)) catIds.push(p.category)
        if (Array.isArray(p.vartiant)) {
          p.vartiant.forEach(v => {
            if (v && mongoose.Types.ObjectId.isValid(v)) variantIds.push(v)
          })
        }
      }

      const [brands, categories, variants] = await Promise.all([
        Brand.find({ _id: { $in: brandIds } }).select('name isListed').lean(),
        SubCategory.find({ _id: { $in: catIds } }).select('name isListed').lean(),
        Variant.find({ _id: { $in: variantIds } }).select('colour colourHex inventory images').lean()
      ])

      const brandMap = new Map(brands.map(b => [b._id.toString(), b]))
      const catMap = new Map(categories.map(c => [c._id.toString(), c]))
      const variantMap = new Map(variants.map(v => [v._id.toString(), v]))

      paginatedProducts = rawProds.map(p => {
        let brandObj = null
        if (p.brand) {
          if (mongoose.Types.ObjectId.isValid(p.brand)) {
            brandObj = brandMap.get(p.brand.toString()) || null
          } else if (typeof p.brand === 'string') {
            brandObj = { name: p.brand, isListed: true }
          }
        }

        let catObj = null
        if (p.category) {
          if (mongoose.Types.ObjectId.isValid(p.category)) {
            catObj = catMap.get(p.category.toString()) || null
          } else if (typeof p.category === 'string') {
            catObj = { name: p.category, isListed: true }
          }
        }

        let populatedVariants = []
        if (Array.isArray(p.vartiant)) {
          populatedVariants = p.vartiant.map(v => {
            if (mongoose.Types.ObjectId.isValid(v)) {
              return variantMap.get(v.toString()) || v
            }
            return v
          }).filter(Boolean)
        }

        return {
          ...p,
          brand: brandObj,
          category: catObj,
          vartiant: populatedVariants
        }
      })
    }

    const totalPages = Math.ceil(totalProducts / limitNum) || 1

    return { 
      success: true,
      data: paginatedProducts,
      totalPages,
      currentPage: pageNum,
      totalProducts
    }
  } catch (error) {
    throw new Error(error.message)
  }
}




/*-----------------------------GET SINGLE PRODUCT-------------------------------*/

const getSingleProductService = async (productId, role = 'user') => {
  let product = null
  try {
    product = await Product.findById(productId)
      .populate('category', 'name isListed')
      .populate('vartiant')
      .populate('brand', 'name isListed')
      .lean()
  } catch (err) {
    product = await Product.findById(productId).lean()
    if (product) {
      if (product.brand && mongoose.Types.ObjectId.isValid(product.brand)) {
        product.brand = await Brand.findById(product.brand).select('name isListed').lean()
      } else if (typeof product.brand === 'string') {
        const b = await Brand.findOne({ name: { $regex: new RegExp(`^${product.brand.trim()}$`, 'i') } }).select('name isListed').lean()
        product.brand = b || { name: product.brand, isListed: true }
      }
      if (product.category && mongoose.Types.ObjectId.isValid(product.category)) {
        product.category = await SubCategory.findById(product.category).select('name isListed').lean()
      } else if (typeof product.category === 'string') {
        const c = await SubCategory.findOne({ name: { $regex: new RegExp(`^${product.category.trim()}$`, 'i') } }).select('name isListed').lean()
        product.category = c || { name: product.category, isListed: true }
      }
      if (Array.isArray(product.vartiant)) {
        product.vartiant = await Variant.find({ _id: { $in: product.vartiant } }).lean()
      }
    }
  }

  if (!product) {
    throw new Error("Product not found")
  }

  if(role=="user"){
    if(product.status=="InActive" || product.isListed==false){
      throw new Error("Product not found")
    }
  }

  if (role !== 'admin') {
    if (product.isListed === false || product.status !== "Active") {
      throw new Error("Product is currently unavailable")
    }
    if (product.brand?.isListed === false || product.category?.isListed === false) {
      throw new Error("Inactive brand or category")
    }
  }

  return {
    success: true,
    message: "Product fetched successfully",
    data: product,
  };
};



/*----------------------------EDIT PRODUCT-----------------------------*/

const editProductService = async (productId, productData, files) => {
  const { name, description, regularPrice, status, category, subCategory, countryOfOrgin, brand, offer, offerExpiry } = productData

  const variants = typeof productData.variants === 'string' 
    ? JSON.parse(productData.variants) 
    : productData.variants

  /****************Validation****************/

  const cleanName = name?.trim()
  const cleanDescription = description?.trim()
  const cleanCategory = category?.trim()
  const cleanSubCategory = subCategory?.trim()
  const cleanCountryOfOrgin = countryOfOrgin?.trim()
  const cleanBrand = brand?.trim()

  if (!cleanName) throw new Error("Name is required")
  if ((cleanName.match(/[a-zA-Z]/g) || []).length < 4) throw new Error("Name must contain at least 4 letters")
  if (!/^[a-zA-Z0-9 ]+$/.test(cleanName)) throw new Error("Name must contain only letters and numbers")

  if (!cleanDescription || cleanDescription.replace(/\s/g, '').length < 25) {
    throw new Error("Description must contain at least 25 characters")
  }

  const priceNum = Number(regularPrice)
  if (!regularPrice || isNaN(priceNum) || priceNum < 1 || priceNum > 10000000) {
    throw new Error("Price must be between 1 and 10,000,000")
  }

  if (!cleanCategory || !['Men', 'Women'].includes(cleanCategory)) throw new Error("Valid category is required")
  if (!cleanSubCategory) throw new Error("SubCategory Not Available")
  if (!cleanBrand) throw new Error("Brand Not Available")

  if (!cleanCountryOfOrgin || cleanCountryOfOrgin.length < 3 || !/^[A-Za-z ]+$/.test(cleanCountryOfOrgin)) {
    throw new Error("Origin must contain at least 3 letters and only alphabets")
  }

const existingProduct = await Product.findOne({
  _id: { $ne: productId },
  name: { $regex: `^${cleanName}$`, $options: "i" }
})
if (existingProduct) throw new Error("Product already exists with this name")

if (offer !== undefined && offer !== null && Number(offer) !== 0 && String(offer).trim() !== '') {
  const offerNum = Number(offer)
  if (isNaN(offerNum) || offerNum < 10 || offerNum > 90) {
    throw new Error("Offer percentage must be between 10 and 90")
  }
  if (!offerExpiry || offerExpiry === "null") {
    throw new Error("Add Offer Expiry")
  }
  const expiryDate = new Date(offerExpiry) 
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (expiryDate < today) {
    throw new Error("Expiry date cannot be in the past")
  }
}

  if (files && files.length > 0) {
    const invalidFile = files.find(file => !file.mimetype.startsWith('image/'))
    if (invalidFile) {
      throw new Error("Only image files are allowed.")
    }
  }

  if (!variants || !Array.isArray(variants) || variants.length === 0) {
    throw new Error("At least one variant is required")
  }

  const colorSet = new Set()
  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i];
    const trimmedColor = variant.colour?.trim();

  const colorRegex = /^[A-Za-z]+( [A-Za-z]+)*$/
if (!trimmedColor || !colorRegex.test(trimmedColor) || trimmedColor.length < 3) {
throw new Error(`Variant ${i + 1}: Colour name must contain only letters, allow spaces between words, and be at least 3 characters.`)
}

    const lowerColor = trimmedColor.toLowerCase();
    if (colorSet.has(lowerColor)) {
      throw new Error(`Duplicate color "${trimmedColor}" found.`);
    }
    colorSet.add(lowerColor);

    const existingImagesCount = variant.images ? variant.images.length : 0;
    const variantFiles = files ? files.filter(
      file => file.fieldname === `variants[${i}][images]` || file.fieldname === 'images'
    ) : [];

    const totalVariantImages = existingImagesCount + variantFiles.length;
    if (totalVariantImages !== 4) {
      throw new Error(`Variant "${trimmedColor}": Exactly 4 photos are required.`);
    }
  }

  const existingBrand = await Brand.findOne({ name: cleanBrand });
  if (!existingBrand) throw new Error("Brand Not Available");

  const existingSubCategory = await SubCategory.findOne({ name: cleanSubCategory })
  if (!existingSubCategory) throw new Error("SubCategory Not Available")

  const productToUpdate = await Product.findById(productId)
  if (!productToUpdate) throw new Error("Product not found")

  /***************Variant Creation & Upload***************/

  const processedVariants = []
  for (let i = 0; i < variants.length; i++) {
    const variant = variants[i]
    let imageUrls = variant.images || []

    if (files && files.length > 0) {
      const variantFiles = files.filter(
        file => file.fieldname === `variants[${i}][images]` || file.fieldname === 'images'
      );

      for (const file of variantFiles) {
        const uploadedUrl = await uploadPhotoService(file.buffer)
        imageUrls.push(uploadedUrl)
      }
    }

    processedVariants.push({
      colour: variant.colour.trim(),
      colourHex: variant.colourHex || "#000000",
      inventory: variant.inventory,
      images: imageUrls,
    });
  }

  await Variant.deleteMany({ _id: { $in: productToUpdate.vartiant } })
  const createdVariants = await Variant.insertMany(processedVariants)
  const variantIds = createdVariants.map(v => v._id)


  /***************Main Part***************/

  const updatedProduct = await Product.findByIdAndUpdate(
    productId,
    {
      name: cleanName,
      description: cleanDescription,
      price: Number(regularPrice),
      gender: cleanCategory,
      category: existingSubCategory._id,
      status: status || "Active",
      brand: existingBrand._id,
      countryOfOrgin: cleanCountryOfOrgin,
      vartiant: variantIds,
      offer: offer ? Number(offer) : 0,
      offerExpiry: offerExpiry && offerExpiry !== "null" ? offerExpiry : undefined,
    },
    { new: true }
  )

  return {
    success: true,
    message: "Product updated successfully",
    data: updatedProduct,
  }
}




/*----------------------------DELETE PRODUCT-----------------------------*/

const deleteProductService = async (productId) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new Error("Product not found")
  }

    /***************Main Part***************/

  product.isListed = false
  product.status = "InActive"
  await product.save()

  return {
    success: true,
    message: "Product deleted successfully",
  }
}

/*----------------------------DELETE PRODUCT-----------------------------*/

const toggleStatusService = async (productId) => {
  const product = await Product.findById(productId).populate([{path:"category",select:"status"},{path:"brand",select:"status"}])
  console.log("PROO",product)
  if (!product) {
    throw new Error("Product not found")
  }
  if(product.category.status=="InActive"){
    throw new Error("Cannot be unblock because category is InActive")
  }
  if(product.brand.status=="InActive"){
    throw new Error("Cannot be unblock because brand is InActive")
  }

   /***************Main Part***************/

  product.status = product.status === "Active" ? "InActive" : "Active"
  await product.save()

  return {
    success: true,
    message: `Product status changed to ${product.status}`,
    data: product,
  }
}






const getTrendingProductService = async () => {
const SOLD_ITEM_STATUSES = [
  "DELIVERED",
  "RETURN_REQUESTED",
  "RETURN_REJECTED",
  "RETURN_APPROVED",
]

const topSold = await Order.aggregate([
    { $unwind: "$items" },
    {
      $match: {
        "items.status": { $in: SOLD_ITEM_STATUSES },
      },
    },
    {
      $group: {
        _id: "$items.product",
        totalSold: { $sum: "$items.quantity" },
      },
    },
    { $sort: { totalSold: -1 } },
    { $limit: 4 },
  ]);

  if (!topSold.length) {
    return [];
  }

  const productIds = topSold.map((entry) => entry._id);
  const soldMap = new Map(
    topSold.map((entry) => [String(entry._id), entry.totalSold])
  );

  // 2. Fetch active & listed product details with populated references
  const products = await Product.find({
    _id: { $in: productIds },
    status: "Active",
    isListed: true,
  })
    .populate("brand", "name")
    .populate("category", "name")
    .populate("vartiant")
    .lean();

  const now = new Date();

  const orderedTrendingProducts = productIds
    .map((id) => {
      const product = products.find((p) => String(p._id) === String(id));
      if (!product) return null;

      const isOfferExpired =
        product.offerExpiry && new Date(product.offerExpiry) <= now;

      return {
        ...product,
        offer: isOfferExpired ? 0 : product.offer,
        offerExpiry: isOfferExpired ? null : product.offerExpiry,
        totalSold: soldMap.get(String(id)) || 0,
      };
    })
    .filter(Boolean);

  return orderedTrendingProducts;
}


module.exports = {
  uploadPhotoService,
  addProductService,
  getProductService,
  getSingleProductService,
  editProductService,
  toggleStatusService,
  deleteProductService,
  getTrendingProductService
} 