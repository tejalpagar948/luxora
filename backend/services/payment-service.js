const Razorpay = require("razorpay");
const crypto = require("crypto");
const { PAYMENT_CURRENCY } = require("../utils/orderPricing");

const getRazorpayInstance = () => {
    const key_id = process.env.RAZORPAY_KEY_ID;
    const key_secret = process.env.RAZORPAY_KEY_SECRET;

    if (!key_id || !key_secret) {
        throw new Error("Razorpay credentials are not configured in environment variables.");
    }

    return new Razorpay({
        key_id,
        key_secret,
    });
};

/**
 * HMAC-SHA256(order_id + "|" + payment_id, KEY_SECRET), compared in constant time.
 */
const isValidSignature = (orderId, paymentId, signature) => {
    const key_secret = process.env.RAZORPAY_KEY_SECRET;
    if (!key_secret) {
        throw { status: 500, message: "Razorpay key secret is not configured on the server." };
    }

    const expectedBuffer = Buffer.from(
        crypto.createHmac("sha256", key_secret).update(`${orderId}|${paymentId}`).digest("hex"),
        "utf8"
    );
    const receivedBuffer = Buffer.from(String(signature), "utf8");

    return (
        expectedBuffer.length === receivedBuffer.length &&
        crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    );
};

/**
 * Verifies a Razorpay payment end to end:
 *  1. signature is valid
 *  2. the payment belongs to the order and was created for the given user
 *  3. the payment's amount and currency equal the order's, and the order is in PAYMENT_CURRENCY
 *  4. the payment is captured (an authorized payment is captured for exactly the order amount)
 *
 * Throws { status, message } on any failure. Returns { order, payment } from Razorpay.
 */
const verifyRazorpayPayment = async ({ orderId, paymentId, signature, userId }) => {
    if (!orderId || !paymentId || !signature) {
        throw { status: 400, message: "Missing Razorpay payment details." };
    }

    if (!isValidSignature(orderId, paymentId, signature)) {
        throw { status: 400, message: "Payment verification failed: Signature mismatch." };
    }

    const razorpay = getRazorpayInstance();

    let order;
    let payment;
    try {
        [order, payment] = await Promise.all([
            razorpay.orders.fetch(orderId),
            razorpay.payments.fetch(paymentId),
        ]);
    } catch (error) {
        console.error("Razorpay fetch error:", error);
        throw { status: 400, message: "Payment verification failed: payment could not be found." };
    }

    if (payment.order_id !== order.id) {
        throw { status: 400, message: "Payment verification failed: payment does not belong to this order." };
    }

    if (String(order.notes?.userId || "") !== String(userId)) {
        throw { status: 403, message: "Payment verification failed: order belongs to another user." };
    }

    if (order.currency !== PAYMENT_CURRENCY || payment.currency !== order.currency) {
        throw { status: 400, message: "Payment verification failed: currency mismatch." };
    }

    if (payment.amount !== order.amount) {
        throw { status: 400, message: "Payment verification failed: amount mismatch." };
    }

    if (payment.status === "authorized") {
        try {
            payment = await razorpay.payments.capture(paymentId, order.amount, order.currency);
        } catch (error) {
            console.error("Razorpay capture error:", error);
            throw { status: 502, message: "Payment could not be captured. Please contact support." };
        }
    }

    if (payment.status !== "captured") {
        throw { status: 402, message: `Payment not completed (status: ${payment.status}).` };
    }

    return { order, payment };
};

module.exports = { getRazorpayInstance, verifyRazorpayPayment };
