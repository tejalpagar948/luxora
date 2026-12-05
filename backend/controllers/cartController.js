const mongoose = require("mongoose");
const userModel = require("../models/user-model");
const productModel = require("../models/product-model");
const orderModel = require("../models/order-model");
const { sendOrderConfirmationEmail } = require("../services/email-service");
const { executeTransaction } = require("../utils/transaction");
const { priceCheckoutItems } = require("../utils/orderPricing");
const { verifyRazorpayPayment } = require("../services/payment-service");


module.exports.getCart = async (req, res) => {
    try {
        const user = await userModel.findOne({ email: req.user.email }).populate("cart.product");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        // Filter out any cart items where the product doesn't exist anymore
        const activeCart = user.cart.filter(item => item.product);
        return res.status(200).json({ success: true, data: activeCart });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.addToCart = async (req, res) => {
    const { id } = req.params; // Product ID
    const quantity = Number(req.body.quantity) || 1;
    console.log("add to cart quantity:", quantity, "product_id:", id);
    try {
        const user = await userModel.findOne({ email: req.user.email });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        let hasLegacy = false;
        const migratedCart = [];
        if (Array.isArray(user.cart)) {
            user.cart.forEach(item => {
                if (typeof item === "string" || item instanceof mongoose.Types.ObjectId) {
                    hasLegacy = true;
                    migratedCart.push({ product: item, quantity: 1 });
                } else if (item && item.product) {
                    migratedCart.push(item);
                }
            });
        }
        if (hasLegacy) {
            user.cart = migratedCart;
        }

        const existingItem = user.cart.find(item => item.product && item.product.toString() === id);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            user.cart.push({ product: id, quantity });
        }

        await user.save();
        return res.status(200).json({ success: true, message: "Product added to cart" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.updateCart = async (req, res) => {
    const { id } = req.params; // Cart item _id or Product ID
    const quantity = Number(req.body.quantity);
    if (quantity === undefined || isNaN(quantity)) {
        return res.status(400).json({ success: false, message: "Quantity is required" });
    }
    try {
        const user = await userModel.findOne({ email: req.user.email });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Try to find the item in user.cart by subdocument _id or product _id
        const item = user.cart.id(id) || user.cart.find(item => item.product && item.product.toString() === id);
        if (!item) {
            return res.status(404).json({ success: false, message: "Cart item not found" });
        }

        item.quantity = quantity;
        await user.save();
        return res.status(200).json({ success: true, message: "Cart updated successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.deleteFromCart = async (req, res) => {
    const { id } = req.params; // Cart item _id or Product ID
    try {
        const user = await userModel.findOne({ email: req.user.email });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Remove using mongoose subdocument pull if id matches _id
        user.cart.pull(id);

        // Also remove if id matches product id to be safe
        user.cart = user.cart.filter(item => item.product && item.product.toString() !== id);

        await user.save();
        return res.status(200).json({ success: true, message: "Item removed from cart" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.deleteManyFromCart = async (req, res) => {
    const { ids } = req.body;
    if (!ids) {
        return res.status(400).json({ success: false, message: "IDs are required" });
    }
    const idArray = Array.isArray(ids) ? ids : [ids];
    try {
        const user = await userModel.findOne({ email: req.user.email });
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Bulk-delete from user's cart array using updateMany with $pull and $in
        await userModel.updateMany(
            { email: req.user.email },
            { $pull: { cart: { _id: { $in: idArray } } } }
        );
        await userModel.updateMany(
            { email: req.user.email },
            { $pull: { cart: { product: { $in: idArray } } } }
        );

        // Fetch and return the updated, populated cart
        const updatedUser = await userModel.findOne({ email: req.user.email }).populate("cart.product");
        const activeCart = updatedUser ? updatedUser.cart.filter(item => item.product) : [];

        return res.status(200).json({ success: true, data: activeCart, message: "Items removed successfully" });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

module.exports.checkoutCart = async (req, res) => {
    // Client-sent totals and prices are ignored; everything is priced from the database.
    const { items, paymentMethod, shippingAddress, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            success: false,
            message: "No items selected for checkout"
        });
    }

    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.street || !shippingAddress.city || !shippingAddress.state || !shippingAddress.zipCode) {
        return res.status(400).json({
            success: false,
            message: "A complete shipping address is required"
        });
    }

    const method = paymentMethod || "card";
    const isCod = method === "cod";

    if (!["card", "upi", "netbanking", "cod"].includes(method)) {
        return res.status(400).json({
            success: false,
            message: "Invalid payment method"
        });
    }

    try {
        const pricing = await priceCheckoutItems(items);

        // Online payments: the order is marked Paid only after Razorpay confirms a captured
        // payment for exactly the amount and currency computed from the database.
        let verifiedPayment = null;
        if (!isCod) {
            if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
                throw { status: 400, message: "Payment details are required for online payments" };
            }

            const { order: razorpayOrder, payment } = await verifyRazorpayPayment({
                orderId: razorpayOrderId,
                paymentId: razorpayPaymentId,
                signature: razorpaySignature,
                userId: req.user._id,
            });

            if (razorpayOrder.currency !== pricing.currency || razorpayOrder.amount !== pricing.payableAmount) {
                throw { status: 400, message: "Paid amount does not match the order total." };
            }
            verifiedPayment = payment;
        }

        const result = await executeTransaction(async (session) => {
            const user = await userModel.findOne({ email: req.user.email }).session(session);

            if (!user) {
                throw { status: 404, message: "User not found" };
            }

            if (user.isAdmin) {
                throw { status: 403, message: "Administrators are not allowed to place orders." };
            }

            if (verifiedPayment) {
                const alreadyUsed = await orderModel
                    .findOne({ $or: [{ razorpayOrderId }, { razorpayPaymentId }] })
                    .session(session);
                if (alreadyUsed) {
                    throw { status: 409, message: "This payment has already been used for an order." };
                }
            }

            const status = isCod ? "Pending" : "Paid & Processing";
            const paymentStatus = isCod ? "Pending" : "Paid";

            // Check latest stock in DB for all items first
            for (const { product, quantity } of pricing.lines) {
                const dbProduct = await productModel.findById(product._id).session(session);
                if (!dbProduct) {
                    throw { status: 404, message: `Product '${product.title}' not found` };
                }
                if (quantity > dbProduct.stock) {
                    throw {
                        status: 409,
                        message: `Item '${dbProduct.title}' is no longer available in the requested quantity. (Only ${dbProduct.stock} left in stock)`
                    };
                }
            }

            // Decrement stock for all items
            for (const { product, quantity } of pricing.lines) {
                await productModel.findByIdAndUpdate(
                    product._id,
                    { $inc: { stock: -quantity } },
                    { session }
                );
            }

            // Create order
            const newOrders = await orderModel.create(
                [
                    {
                        user: user._id,
                        items: pricing.lines.map(({ product, quantity }) => ({
                            product: product._id,
                            title: product.title,
                            price: product.price,
                            quantity
                        })),
                        totalAmount: pricing.totalAmount,
                        paymentMethod: method,
                        shippingAddress,
                        status,
                        paymentStatus,
                        razorpayOrderId: verifiedPayment ? razorpayOrderId : null,
                        razorpayPaymentId: verifiedPayment ? razorpayPaymentId : null,
                        razorpaySignature: verifiedPayment ? razorpaySignature : null,
                        paymentAmount: verifiedPayment ? verifiedPayment.amount : null,
                        paymentCurrency: verifiedPayment ? verifiedPayment.currency : null,
                        createdAt: new Date()
                    }
                ],
                { session }
            );
            const newOrder = newOrders[0];

            // Remove the checked out items from the cart
            const checkedOutProductIds = pricing.lines.map(
                ({ product }) => product._id.toString()
            );

            user.cart = user.cart.filter(
                item =>
                    item.product &&
                    !checkedOutProductIds.includes(
                        item.product.toString()
                    )
            );

            await user.save({ session });
            return newOrder;
        });

        // Send order confirmation email
        try {
            await sendOrderConfirmationEmail(result, req.user.email);
        } catch (emailError) {
            console.error("Order confirmation email failed:", emailError);
        }

        return res.status(200).json({
            success: true,
            message: "Order placed successfully",
            order: result
        });

    } catch (error) {
        if (error.status && error.message) {
            return res.status(error.status).json({
                success: false,
                message: error.message
            });
        }
        console.error("Error checking out:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};