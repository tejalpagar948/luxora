const { getRazorpayInstance, verifyRazorpayPayment } = require("../services/payment-service");
const { priceCheckoutItems } = require("../utils/orderPricing");

/**
 * STEP 1: BACKEND - Create Order
 * POST /api/create-order
 * Request: { items: [{ productId, quantity }] }
 * Return: { success: true, order_id, amount, currency }
 *
 * The amount and currency are computed on the server from MongoDB product prices.
 * Any amount/currency sent by the client is ignored.
 */
module.exports.createOrder = async (req, res) => {
    try {
        const pricing = await priceCheckoutItems(req.body.items);

        const outOfStock = pricing.lines.find((line) => line.quantity > line.product.stock);
        if (outOfStock) {
            return res.status(409).json({
                success: false,
                message: `Item '${outOfStock.product.title}' is no longer available in the requested quantity. (Only ${outOfStock.product.stock} left in stock)`,
            });
        }

        const razorpay = getRazorpayInstance();

        const order = await razorpay.orders.create({
            amount: pricing.payableAmount,
            currency: pricing.currency,
            receipt: `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            notes: { userId: String(req.user._id) },
        });

        return res.status(200).json({
            success: true,
            order_id: order.id,
            amount: order.amount,
            currency: order.currency,
        });
    } catch (error) {
        if (error.status && error.message) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        console.error("Razorpay order creation error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to create Razorpay order",
            error: error.error || error,
        });
    }
};

/**
 * STEP 3: BACKEND - Verify Payment
 * POST /api/verify-payment
 * Checks the signature, then confirms with Razorpay that the payment belongs to this
 * user's order, matches its amount and currency, and is captured.
 */
module.exports.verifyPayment = async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({
            success: false,
            message: "Missing required payment verification fields: razorpay_order_id, razorpay_payment_id, and razorpay_signature are all required.",
        });
    }

    try {
        await verifyRazorpayPayment({
            orderId: razorpay_order_id,
            paymentId: razorpay_payment_id,
            signature: razorpay_signature,
            userId: req.user._id,
        });

        return res.status(200).json({
            success: true,
            message: "Payment verified successfully",
            payment_id: razorpay_payment_id,
            order_id: razorpay_order_id,
        });
    } catch (error) {
        console.error("Razorpay verification error:", error);
        return res.status(error.status || 400).json({
            success: false,
            message: error.status ? error.message : "Payment verification failed due to an error.",
        });
    }
};
