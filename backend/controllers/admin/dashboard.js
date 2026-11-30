const User=require("../../models/user")
const Order=require("../../models/order")
const Product=require("../../models/product")
const Brand=require("../../models/brand")
const Category=require("../../models/category")
const { STATUS_CODES } = require("../../constants/statusCodes")


const getDashboard=async(req,res)=>{
    try{
 const { type } = req.params;

        const now = new Date();

        let startDate;
        let endDate = new Date(now);

        if (type === "weekly") {
            startDate = new Date(now);

            const day = startDate.getDay();
            const diff = day === 0 ? 6 : day - 1;

            startDate.setDate(startDate.getDate() - diff);
            startDate.setHours(0, 0, 0, 0);

        } else if (type === "monthly") {
            startDate = new Date(
                now.getFullYear(),
                now.getMonth(),
                1
            );

            startDate.setHours(0, 0, 0, 0);

        } else if (type === "yearly") {
            startDate = new Date(
                now.getFullYear(),
                0,
                1
            );

            startDate.setHours(0, 0, 0, 0);

        } else {
            return res.status(400).json({
                success: false,
                message: "Invalid type. Use weekly, monthly or yearly"
            });
        }

        const users=await User.find()
        const activeUsers=users.reduce((acc,user)=>{
            if(user.isBlocked==false){
                acc+=1
            }
            return acc
        },0)

        const blockedUsers=users.reduce((acc,user)=>{
            if(user.isBlocked==true){
                acc+=1
            }
            return acc
        },0)


const orders = await Order.find({
    createdAt: {
        $gte: startDate,
        $lte: endDate
    }
}).populate({
    path: "items.product",
    select: "name price images category brand"
});

const Ids = {
    products: [],
    categories: [],
    brands: []
};

 orders.forEach((order) => {
            order.items.forEach((item) => {

                if (
                    ["DELIVERED", "RETURN_REQUESTED", "RETURN_REJECTED"]
                    .includes(item.status)
                ) {
                    if (!item.product) return;

                    Ids.products.push(item.product._id);
                    Ids.categories.push(item.product.category);
                    Ids.brands.push(item.product.brand);
                }
            });
        })

 const getTop5 = (ids) => {
            const frequency = new Map();

            ids.forEach((id) => {
                if (!id) return;

                const key = id.toString();

                frequency.set(key, (frequency.get(key) || 0) + 1);
            });

            return [...frequency.entries()]
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([id, orders]) => ({
                    id,
                    orders
                }));
        };

         const result = {
            productIds: getTop5(Ids.products),
            categoryIds: getTop5(Ids.categories),
            brandIds: getTop5(Ids.brands)
        };
    


const top5ProductsData = await Product.find({
    _id: { $in: result.productIds.map(item => item.id) }
});

const top5Products = result.productIds.map(item => ({
    product: top5ProductsData.find(
        product => product._id.toString() === item.id
    ),
    orders: item.orders
}));


const top5CategoriesData = await Category.find({
    _id: { $in: result.categoryIds.map(item => item.id) }
});

const top5Categories = result.categoryIds.map(item => ({
    category: top5CategoriesData.find(
        category => category._id.toString() === item.id
    )?.name,
    orders: item.orders
}));

const top5BrandsData = await Brand.find({
    _id: { $in: result.brandIds.map(item => item.id) }
});

const top5Brands = result.brandIds.map(item => ({
    brand: top5BrandsData.find(
        brand => brand._id.toString() === item.id
    )?.name,
    orders: item.orders
}));


        let salesOverview = [];

        if (type === "weekly") {

            salesOverview = await Order.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: startDate,
                            $lte: endDate
                        }
                    }
                },
                {
                    $unwind: "$items"
                },
                {
                    $match: {
                        "items.status": "DELIVERED"
                    }
                },
                {
                    $group: {
                        _id: {
                            $dayOfWeek: "$createdAt"
                        },
                        revenue: {
                            $sum: "$items.itemTotal"
                        }
                    }
                },
                {
                    $sort: {
                        _id: 1
                    }
                }
            ]);

        } else if (type === "monthly") {

            salesOverview = await Order.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: startDate,
                            $lte: endDate
                        }
                    }
                },
                {
                    $unwind: "$items"
                },
                {
                    $match: {
                        "items.status": "DELIVERED"
                    }
                },
                {
                    $group: {
                        _id: {
                            $dayOfMonth: "$createdAt"
                        },
                        revenue: {
                            $sum: "$items.itemTotal"
                        }
                    }
                },
                {
                    $sort: {
                        _id: 1
                    }
                }
            ]);

        } else if (type === "yearly") {

            salesOverview = await Order.aggregate([
                {
                    $match: {
                        createdAt: {
                            $gte: startDate,
                            $lte: endDate
                        }
                    }
                },
                {
                    $unwind: "$items"
                },
                {
                    $match: {
                        "items.status": "DELIVERED"
                    }
                },
                {
                    $group: {
                        _id: {
                            $month: "$createdAt"
                        },
                        revenue: {
                            $sum: "$items.itemTotal"
                        }
                    }
                },
                {
                    $sort: {
                        _id: 1
                    }
                }
            ]);
        }


        const totalSales = salesOverview.reduce(
            (acc, item) => acc + item.revenue,
            0
        );

        const maxRevenue = Math.max(
  ...salesOverview.map(item => item.revenue),
  1
);


const data={
    totalUsers:users.length,
    activeUsers:activeUsers,
    blockedUsers:blockedUsers,
    top5Products:top5Products,
    top5Categories:top5Categories,
    top5Brands:top5Brands,
    salesOverview:salesOverview,
    totalSales:totalSales,
    maxRevenue,maxRevenue
}

return res.status(STATUS_CODES.OK).json({
    success:true,
    message:"Dahboard getted successfully",
    data:data
})


    }catch(error){
        console.log(error)
        return res.status(400).json({
            success:false,
            message:error?.response||"Something went wrong"
        })
    }
}

module.exports={getDashboard}