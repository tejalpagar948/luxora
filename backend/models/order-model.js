const mongoose = require("mongoose");

const orderSchema = mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },
    items: [
        {
            product: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                required: true
            },
            title: {
                type: String,
                required: true
            },
            price: {
                type: Number,
                required: true
            },
            quantity: {
                type: Number,
                required: true,
                default: 1
            }
        }
    ],
    totalAmount: {
        type: Number,
        required: true
    },
    paymentMethod: {
        type: String,
        enum: ['card', 'upi', 'netbanking', 'cod'],
        default: 'cod',
        required: true
    },
    status: {
        type: String,
        enum: ['Pending', 'Paid & Processing', 'Shipped', 'Delivered', 'Cancelled'],
        default: 'Pending',
        required: true
    },
    cancellation: {
        reason: {
            type: String,
            default: null
        },
        cancelledAt: {
            type: Date,
            default: null
        }
    },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
        default: 'Pending',
        required: true
    },
    razorpayOrderId: {
        type: String,
        default: null
    },
    razorpayPaymentId: {
        type: String,
        default: null
    },
    razorpaySignature: {
        type: String,
        default: null
    },
    // What Razorpay actually captured, in the currency's smallest unit (e.g. cents for USD).
    // totalAmount stays the USD subtotal + shipping; this includes tax.
    paymentAmount: {
        type: Number,
        default: null
    },
    paymentCurrency: {
        type: String,
        default: null
    },
    shippingAddress: {
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        zipCode: { type: String, required: true },
        country: { type: String, default: "USA" }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const orderModel = mongoose.model("order", orderSchema);
module.exports = orderModel;
