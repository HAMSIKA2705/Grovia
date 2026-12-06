
 // ==========================================
 // GROVIA BILLING SYSTEM
 // ==========================================

let cart = [];

const CART_KEY = "freshmartCart";
const ORDERS_KEY = "freshmartOrders";

const API_URL = "https://backend-production-93fe6b1a.up.railway.app/api/orders";

const cartItems = document.getElementById("cartItems");
const subtotalElement = document.getElementById("subtotal");
const gstElement = document.getElementById("gst");
const grandTotalElement = document.getElementById("grandTotal");

const generateBillBtn = document.getElementById("generateBillBtn");
const receiptSection = document.getElementById("receiptSection");
const receiptContent = document.getElementById("receiptContent");
const printBillBtn = document.getElementById("printBillBtn");

let isProcessing = false;

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function money(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}

// ==========================================
// DISPLAY CART
// ==========================================

function displayCart() {

    cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];

    cartItems.innerHTML = "";

    let subtotal = 0;

    if (cart.length === 0) {
        cartItems.innerHTML = "<p>Your cart is empty.</p>";
    }

    cart.forEach(function(product) {

        const itemTotal =
            Number(product.price) * Number(product.quantity);

        subtotal += itemTotal;

        const item = document.createElement("div");
        item.className = "cart-item";

        const name = document.createElement("h3");
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent =
            "Price: ₹" + Number(product.price).toFixed(2);

        const quantity = document.createElement("p");
        quantity.textContent = "Quantity: " + product.quantity;

        const amount = document.createElement("p");
        amount.textContent = "Amount: ₹" + itemTotal.toFixed(2);

        // Increase quantity
        const increaseBtn = document.createElement("button");
        increaseBtn.textContent = "+";
        increaseBtn.type = "button";
        increaseBtn.disabled = isProcessing;

        increaseBtn.addEventListener("click", function() {

            product.quantity++;
            saveCart();

        });

        // Decrease quantity
        const decreaseBtn = document.createElement("button");
        decreaseBtn.textContent = "-";
        decreaseBtn.type = "button";
        decreaseBtn.disabled = isProcessing;

        decreaseBtn.addEventListener("click", function() {

            if (product.quantity > 1) {
                product.quantity--;
                saveCart();
            } else {
                alert(
                    "Minimum quantity is 1. Use Remove to delete the product."
                );
            }

        });

        // Remove product
        const removeBtn = document.createElement("button");
        removeBtn.textContent = "Remove";
        removeBtn.type = "button";
        removeBtn.disabled = isProcessing;

        removeBtn.addEventListener("click", function() {

            cart = cart.filter(function(item) {
                return item.id !== product.id;
            });

            saveCart();

        });

        item.append(
            name,
            price,
            quantity,
            amount,
            decreaseBtn,
            increaseBtn,
            removeBtn
        );

        item.appendChild(document.createElement("hr"));
        cartItems.appendChild(item);

    });

    subtotal = money(subtotal);

    const gst = money(subtotal * 0.05);
    const grandTotal = money(subtotal + gst);

    subtotalElement.textContent = "₹" + subtotal.toFixed(2);
    gstElement.textContent = "₹" + gst.toFixed(2);
    grandTotalElement.textContent = "₹" + grandTotal.toFixed(2);

    generateBillBtn.disabled =
        isProcessing || cart.length === 0;

}

// ==========================================
// SAVE CART
// ==========================================

function saveCart() {

    localStorage.setItem(CART_KEY, JSON.stringify(cart));

    displayCart();

}

// ==========================================
// GENERATE CUSTOMER BILL
// ==========================================

async function generateBill() {

    if (isProcessing) {
        return;
    }

    cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];

    if (cart.length === 0) {
        alert("Your cart is empty! Please add products first.");
        return;
    }

    // Validate cart before sending it to Java.
    for (const product of cart) {

        if (!product.name ||
            !Number.isFinite(Number(product.price)) ||
            Number(product.price) <= 0 ||
            !Number.isInteger(Number(product.quantity)) ||
            Number(product.quantity) <= 0) {

            alert("Invalid product details in your cart.");
            return;
        }
    }

    isProcessing = true;
    generateBillBtn.disabled = true;
    generateBillBtn.textContent = "Processing Order...";

    displayCart();

    try {

        let subtotal = 0;

        cart.forEach(function(product) {
            subtotal +=
                Number(product.price) * Number(product.quantity);
        });

        subtotal = money(subtotal);

        const gst = money(subtotal * 0.05);
        const grandTotal = money(subtotal + gst);

        const billNumber = "GV" + Date.now();
        const billDate = new Date().toLocaleString("en-IN");

        const newOrder = {
            billNumber: billNumber,
            date: billDate,

            products: cart.map(function(product) {
                return {
                    id: product.id,
                    name: product.name,
                    price: Number(product.price),
                    quantity: Number(product.quantity)
                };
            }),

            subtotal: subtotal,
            gst: gst,
            grandTotal: grandTotal
        };

        // ==========================================
        // SEND ORDER TO JAVA BACKEND
        // ==========================================

        const response = await fetch(API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(newOrder)

        });

        const result = await response.json();

        // Stop if Java/MySQL rejects the order.
        if (!response.ok) {

            throw new Error(
                result.error || "Unable to process your order."
            );
        }

        // ==========================================
        // SAVE ORDER LOCALLY AFTER DATABASE SUCCESS
        // ==========================================

        let orders =
            JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];

        orders.push(newOrder);

        localStorage.setItem(
            ORDERS_KEY,
            JSON.stringify(orders)
        );

        // ==========================================
        // GENERATE RECEIPT
        // ==========================================

        let receiptHTML = `
            <h2>🌿 Grovia</h2>
            <h3>Customer Bill</h3>

            <p><strong>Bill Number:</strong> ${escapeHTML(billNumber)}</p>
            <p><strong>Date:</strong> ${escapeHTML(billDate)}</p>

            <p><strong>Payment Status:</strong> Order Confirmed</p>

            <hr>

            <table border="1" cellpadding="10"
                   cellspacing="0" width="100%">

                <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Quantity</th>
                    <th>Amount</th>
                </tr>
        `;

        cart.forEach(function(product) {

            const amount =
                Number(product.price) * Number(product.quantity);

            receiptHTML += `
                <tr>
                    <td>${escapeHTML(product.name)}</td>
                    <td>₹${Number(product.price).toFixed(2)}</td>
                    <td>${product.quantity}</td>
                    <td>₹${amount.toFixed(2)}</td>
                </tr>
            `;

        });

        receiptHTML += `
            </table>

            <hr>

            <h3>Subtotal: ₹${subtotal.toFixed(2)}</h3>
            <h3>GST (5%): ₹${gst.toFixed(2)}</h3>

            <h2>Grand Total: ₹${grandTotal.toFixed(2)}</h2>

            <p>Thank you for shopping with Grovia!</p>
            <p>Freshness Delivered 🌿</p>
        `;

        receiptContent.innerHTML = receiptHTML;

        receiptSection.style.display = "block";

        // Clear cart ONLY after successful database transaction.
        localStorage.removeItem(CART_KEY);

        cart = [];

        displayCart();

        alert(
            "Bill generated successfully!\n" +
            "Order saved in MySQL and stock updated."
        );

    } catch (error) {

        console.error("Billing Error:", error);

        alert(
            "Order could not be completed.\n\n" +
            error.message +
            "\n\nYour cart has been preserved. Please try again."
        );

    } finally {

        isProcessing = false;

        generateBillBtn.textContent = "Generate Bill";

        displayCart();

    }

}

// ==========================================
// BUTTON EVENTS
// ==========================================

generateBillBtn.addEventListener("click", generateBill);

printBillBtn.addEventListener("click", function() {
    window.print();
});

// ==========================================
// LOAD CART WHEN PAGE OPENS
// ==========================================

displayCart();
