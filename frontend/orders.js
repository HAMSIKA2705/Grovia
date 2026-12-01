
document.addEventListener("DOMContentLoaded", function() {

    const ordersContainer = document.getElementById("ordersContainer");
    const clearOrdersBtn = document.getElementById("clearOrdersBtn");

    const ORDERS_KEY = "freshmartOrders";

    let orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];

    // ==========================================
    // DISPLAY ORDER HISTORY
    // ==========================================

    function displayOrders() {

        orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];

        ordersContainer.innerHTML = "";

        if (orders.length === 0) {

            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>No Orders Yet!</h3>
                    <p>Your completed purchases will appear here.</p>
                    <a href="products.html" class="btn">Start Shopping</a>
                </div>
            `;

            return;
        }

        orders.slice().reverse().forEach(function(order) {

            const orderCard = document.createElement("div");
            orderCard.className = "order-card";

            let productsHTML = "";

            order.products.forEach(function(product) {

                const amount =
                    Number(product.price) * Number(product.quantity);

                productsHTML += `
                    <tr>
                        <td>${product.name}</td>
                        <td>${product.quantity}</td>
                        <td>₹${Number(product.price).toFixed(2)}</td>
                        <td>₹${amount.toFixed(2)}</td>
                    </tr>
                `;
            });

            orderCard.innerHTML = `
                <h3>Order: ${order.billNumber}</h3>

                <p><strong>Date:</strong> ${order.date}</p>

                <h4>Products</h4>

                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Amount</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${productsHTML}
                    </tbody>
                </table>

                <hr>

                <p>Subtotal: ₹${Number(order.subtotal).toFixed(2)}</p>
                <p>GST (5%): ₹${Number(order.gst).toFixed(2)}</p>

                <h3>Grand Total: ₹${Number(order.grandTotal).toFixed(2)}</h3>

                <button class="print-order-btn" type="button">
                    Print Bill
                </button>
            `;

            const printButton =
                orderCard.querySelector(".print-order-btn");

            printButton.addEventListener("click", function() {
                printPreviousBill(order);
            });

            ordersContainer.appendChild(orderCard);

        });

    }


    // ==========================================
    // CLEAR ORDER HISTORY
    // ==========================================

    clearOrdersBtn.addEventListener("click", function() {

        orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];

        if (orders.length === 0) {
            alert("There are no orders to clear!");
            return;
        }

        const confirmClear = confirm(
            "Are you sure you want to delete all order history?"
        );

        if (confirmClear) {

            localStorage.removeItem(ORDERS_KEY);

            alert("Order history cleared successfully!");

            displayOrders();
        }

    });


    // ==========================================
    // PRINT PREVIOUS BILL
    // ==========================================

    function printPreviousBill(order) {

        let productsHTML = "";

        order.products.forEach(function(product) {

            const amount =
                Number(product.price) * Number(product.quantity);

            productsHTML += `
                <tr>
                    <td>${product.name}</td>
                    <td>${product.quantity}</td>
                    <td>₹${Number(product.price).toFixed(2)}</td>
                    <td>₹${amount.toFixed(2)}</td>
                </tr>
            `;
        });

        const printWindow = window.open("", "_blank");

        if (!printWindow) {
            alert("Please allow pop-ups to print your bill.");
            return;
        }

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Grovia Receipt</title>

                <style>
                    body {
                        font-family: Arial, sans-serif;
                        padding: 30px;
                        color: #333;
                    }

                    h1, h2, p {
                        text-align: center;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-top: 20px;
                    }

                    th, td {
                        border: 1px solid #999;
                        padding: 10px;
                        text-align: center;
                    }

                    .total {
                        text-align: right;
                        margin-top: 20px;
                    }
                </style>
            </head>

            <body>

                <h1>Grovia 🌿</h1>
                <h2>Customer Bill</h2>

                <p><strong>Bill Number:</strong> ${order.billNumber}</p>
                <p><strong>Date:</strong> ${order.date}</p>

                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Amount</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${productsHTML}
                    </tbody>
                </table>

                <div class="total">
                    <p>Subtotal: ₹${Number(order.subtotal).toFixed(2)}</p>
                    <p>GST (5%): ₹${Number(order.gst).toFixed(2)}</p>

                    <h3>
                        Grand Total: ₹${Number(order.grandTotal).toFixed(2)}
                    </h3>
                </div>

                <h3>Thank you for shopping with Grovia!</h3>

                <script>
                    window.onload = function() {
                        window.print();
                    };
                <\/script>

            </body>
            </html>
        `);

        printWindow.document.close();
    }


    // ==========================================
    // LOAD ORDERS WHEN PAGE OPENS
    // ==========================================

    displayOrders();

});
