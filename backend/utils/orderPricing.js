const mongoose = require("mongoose");
const productModel = require("../models/product-model");

// Product prices are stored in USD and customers are charged in USD.
// These rules must stay in sync with the storefront (Cart.tsx and PaymentModal.tsx),
// which only displays them; the backend values below are what is actually charged.
const PAYMENT_CURRENCY = "USD";
const FREE_SHIPPING_THRESHOLD = 1000;
const SHIPPING_FLAT = 50;
const TAX_RATE = 0.05;

const toCents = (amount) => Math.round(amount * 100);

/**
 * Prices checkout items from the database. Client-sent prices and totals are ignored.
 *
 * @param {Array} items - [{ productId, quantity }] or cart lines ({ product: { _id } | id, quantity })
 * @param {ClientSession|null} session
 * @returns {{ lines, currency, totalAmount, payableAmount }}
 *   totalAmount   - subtotal + shipping in USD (what Order.totalAmount has always stored)
 *   payableAmount - subtotal + shipping + tax, in cents (what Razorpay charges)
 */
async function priceCheckoutItems(items, session = null) {
    if (!Array.isArray(items) || items.length === 0) {
        throw { status: 400, message: "No items selected for checkout" };
    }

    // Merge duplicate lines for the same product
    const quantities = new Map();
    for (const item of items) {
        const productId = String(item?.productId ?? item?.product?._id ?? item?.product ?? "");
        const quantity = Number(item?.quantity);

        if (!mongoose.isValidObjectId(productId)) {
            throw { status: 400, message: "Invalid product in checkout" };
        }
        if (!Number.isInteger(quantity) || quantity < 1) {
            throw { status: 400, message: "Invalid quantity in checkout" };
        }
        quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    }

    const lines = [];
    for (const [productId, quantity] of quantities) {
        const product = await productModel
            .findById(productId)
            .select("title price stock")
            .session(session);

        if (!product) {
            throw { status: 404, message: "A product in your checkout no longer exists" };
        }
        lines.push({ product, quantity });
    }

    const subtotalCents = lines.reduce(
        (sum, line) => sum + toCents(line.product.price) * line.quantity,
        0
    );
    const shippingCents =
        subtotalCents > toCents(FREE_SHIPPING_THRESHOLD) ? 0 : toCents(SHIPPING_FLAT);
    const taxCents = Math.round(subtotalCents * TAX_RATE);

    return {
        lines,
        currency: PAYMENT_CURRENCY,
        totalAmount: (subtotalCents + shippingCents) / 100,
        payableAmount: subtotalCents + shippingCents + taxCents,
    };
}

module.exports = { priceCheckoutItems, PAYMENT_CURRENCY };
