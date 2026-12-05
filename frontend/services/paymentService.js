import api from "./api";

/**
 * Creates a Razorpay order on the backend.
 * The backend computes the amount and currency (USD) from database prices.
 * @param {Object} params
 * @param {Array<{productId: string, quantity: number}>} params.items - Items being checked out
 * @returns {Promise} API response with { order_id, amount, currency }
 */
export const createRazorpayOrder = async ({ items }) => {
    return api.post("/api/create-order", { items });
};

/**
 * Verifies Razorpay payment signature on the backend
 * @param {Object} payload
 * @param {string} payload.razorpay_order_id - Order ID from Razorpay
 * @param {string} payload.razorpay_payment_id - Payment ID from Razorpay
 * @param {string} payload.razorpay_signature - Signature from Razorpay
 * @returns {Promise} API response
 */
export const verifyRazorpayPayment = async ({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
}) => {
    return api.post("/api/verify-payment", {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
    });
};
