
document.addEventListener("DOMContentLoaded", function() {

    const productForm = document.getElementById("productForm");
    const productList = document.getElementById("managementProductList");
    const searchInput = document.getElementById("managementSearch");

    const API_URL = "https://backend-production-93fe6b1a.up.railway.app/api/products";

    let products = [];

    // ==========================================
    // LOAD PRODUCTS FROM MYSQL
    // ==========================================

    async function loadProducts() {

        productList.innerHTML = "<p>Loading products...</p>";

        try {

            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Unable to fetch products");
            }

            const data = await response.json();

            products = data.map(function(product) {
                return {
                    id: product.productName,
                    name: product.productName,
                    price: Number(product.price),
                    quantity: Number(product.quantity),
                    category: product.category || "Others",
                    imageUrl: product.imageUrl || ""
                };
            });

            displayProducts(searchInput.value);

            console.log("Management products loaded:", products.length);

        } catch (error) {

            console.error("Error loading products:", error);

            productList.innerHTML =
                "<p>Unable to load products. Please check whether the Java server is running.</p>";
        }
    }


    // ==========================================
    // DISPLAY PRODUCTS
    // ==========================================

    function displayProducts(searchText = "") {

        productList.innerHTML = "";

        const filteredProducts = products.filter(function(product) {
            return product.name.toLowerCase().includes(
                searchText.toLowerCase().trim()
            );
        });

        if (filteredProducts.length === 0) {
            productList.innerHTML = "<p>No products found.</p>";
            return;
        }

        filteredProducts.forEach(function(product) {

            const card = document.createElement("div");
            card.className = "cart-item";

            // Product image
            if (product.imageUrl) {
                const image = document.createElement("img");
                image.src = product.imageUrl;
                image.alt = product.name;
                image.style.width = "100px";
                image.style.height = "100px";
                image.style.objectFit = "cover";

                image.onerror = function() {
                    image.onerror = null;
                    image.src =
                        "https://placehold.co/100x100?text=No+Image";
                };

                card.appendChild(image);
            }

            // Product name
            const name = document.createElement("h3");
            name.textContent = product.name;

            // Product price
            const price = document.createElement("p");
            price.textContent =
                "Price: ₹" + product.price.toFixed(2);

            // Product quantity
            const quantity = document.createElement("p");
            quantity.textContent =
                "Quantity: " + product.quantity;

            // Product category
            const category = document.createElement("p");
            category.textContent =
                "Category: " + product.category;

            // Update button
            const updateButton = document.createElement("button");
            updateButton.textContent = "Update";
            updateButton.type = "button";

            updateButton.addEventListener("click", function() {
                updateProduct(product);
            });

            // Delete button
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";
            deleteButton.type = "button";

            deleteButton.addEventListener("click", function() {
                deleteProduct(product);
            });

            card.append(
                name,
                price,
                quantity,
                category,
                updateButton,
                deleteButton
            );

            productList.appendChild(card);

        });
    }


    // ==========================================
    // ADD PRODUCT TO MYSQL
    // ==========================================

    productForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("productName").value.trim();

        const price = Number(
            document.getElementById("productPrice").value
        );

        const quantity = Number(
            document.getElementById("productQuantity").value
        );

        const category = document.getElementById("productCategory").value;

        if (
            name === "" ||
            !Number.isFinite(price) ||
            price <= 0 ||
            !Number.isInteger(quantity) ||
            quantity <= 0 ||
            category === ""
        ) {
            alert("Please enter valid product details.");
            return;
        }

        const duplicate = products.some(function(product) {
            return product.name.toLowerCase() === name.toLowerCase();
        });

        if (duplicate) {
            alert("This product already exists!");
            return;
        }

        try {

            const response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name: name,
                    price: price,
                    quantity: quantity,
                    category: category,
                    imageUrl: ""
                })

            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to add product"
                );
            }

            alert("Product added successfully!");

            productForm.reset();

            await loadProducts();

        } catch (error) {

            console.error("Error adding product:", error);

            alert(error.message || "Unable to add product.");

        }

    });


    // ==========================================
    // UPDATE PRODUCT IN MYSQL
    // ==========================================

    async function updateProduct(product) {

        const newPrice = prompt(
            "Enter new price:",
            product.price
        );

        if (newPrice === null) return;

        const newQuantity = prompt(
            "Enter new quantity:",
            product.quantity
        );

        if (newQuantity === null) return;

        const newCategory = prompt(
            "Enter category:",
            product.category
        );

        if (newCategory === null) return;

        const price = Number(newPrice);
        const quantity = Number(newQuantity);
        const category = newCategory.trim();

        if (
            !Number.isFinite(price) ||
            price <= 0 ||
            !Number.isInteger(quantity) ||
            quantity < 0 ||
            category === ""
        ) {
            alert("Enter a valid price, category and whole-number quantity.");
            return;
        }

        try {

            const response = await fetch(API_URL, {

                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name: product.name,
                    price: price,
                    quantity: quantity,
                    category: category,
                    imageUrl: product.imageUrl
                })

            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to update product"
                );
            }

            alert("Product updated successfully!");

            await loadProducts();

        } catch (error) {

            console.error("Error updating product:", error);

            alert(error.message || "Unable to update product.");

        }
    }


    // ==========================================
    // DELETE PRODUCT FROM MYSQL
    // ==========================================

    async function deleteProduct(product) {

        const confirmDelete = confirm(
            "Are you sure you want to delete " +
            product.name + "?"
        );

        if (!confirmDelete) return;

        try {

            const response = await fetch(API_URL, {

                method: "DELETE",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    name: product.name
                })

            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Unable to delete product"
                );
            }

            alert("Product deleted successfully!");

            await loadProducts();

        } catch (error) {

            console.error("Error deleting product:", error);

            alert(error.message || "Unable to delete product.");

        }
    }


    // ==========================================
    // SEARCH PRODUCTS
    // ==========================================

    searchInput.addEventListener("input", function() {
        displayProducts(searchInput.value);
    });


    // ==========================================
    // INITIALIZE MANAGEMENT PAGE
    // ==========================================

    loadProducts();

});
