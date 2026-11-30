
const mongoose = require("mongoose");

const categoryScheama = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        unique: true
    },
    description: {
        type: String,
        trim: true,
        default: ""
    },
    offer: {
        type: Number,
        default: 0
    },
    offerExpiry: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ['Active', 'InActive'],
        default: "Active"
    },
    isDeleted: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

categoryScheama.pre("save", function () {
    if (this.offerExpiry && this.offerExpiry <= new Date()) {
        this.offer = 0;
        this.offerExpiry = null;
    }
});

module.exports = mongoose.model("Category", categoryScheama, "category");
