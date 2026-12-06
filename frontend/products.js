
// ==========================================
// GROVIA PRODUCT CATALOGUE
// Products are loaded directly from MySQL
// ==========================================

let products = [];
let selectedCategory = "All";

// ==========================================
// PAGE ELEMENTS
// ==========================================

const catalogueGrid = document.getElementById("catalogueGrid");
const catalogueSearch = document.getElementById("catalogueSearch");
const emptyMessage = document.getElementById("emptyMessage");
const resultCount = document.getElementById("resultCount");
const categoryButtons = document.querySelectorAll(".category-btn");

// ==========================================
// LOAD PRODUCTS FROM JAVA BACKEND
// ==========================================

async function loadProducts() {
    try {
        const response = await fetch("https://backend-production-93fe6b1a.up.railway.app/api/products");

        if (!response.ok) {
            throw new Error("Unable to fetch products from database");
        }

        const databaseProducts = await response.json();

        if (!Array.isArray(databaseProducts)) {
            throw new Error("Invalid product data received");
        }

        products = databaseProducts.map(function(dbProduct) {
            return {
                id: dbProduct.productName,
                name: dbProduct.productName,
                price: Number(dbProduct.price),
                quantity: Number(dbProduct.quantity),
                category: dbProduct.category || "Others",
                image: dbProduct.imageUrl ||
                    "https://placehold.co/400x300?text=" +
                    encodeURIComponent(dbProduct.productName)
            };
        });

        filterProducts();

        console.log("Successfully loaded", products.length, "products from MySQL!");

    } catch (error) {
        console.error("Error loading products:", error);

        catalogueGrid.innerHTML = "";
        resultCount.textContent = "Unable to load products";
        emptyMessage.style.display = "block";
        emptyMessage.textContent =
            "Could not connect to Grovia server. Please try again.";
    }
}

// ==========================================
// DISPLAY PRODUCTS
// ==========================================


function displayProducts(list) {
    catalogueGrid.innerHTML = "";

    resultCount.textContent = list.length + " products found";

    emptyMessage.style.display = list.length === 0 ? "block" : "none";

    list.forEach(function(product) {
        const card = document.createElement("div");
        card.className = "product-card";

        // Product image
        const image = document.createElement("img");
        image.src = product.image;
        image.alt = product.name;

        image.onerror = function() {
            image.onerror = null;
            image.src =
                "https://placehold.co/400x300?text=Image+Unavailable";
        };

        // Product name
        const name = document.createElement("h3");
        name.textContent = product.name;

        // Product price
        const price = document.createElement("p");
        price.textContent = "₹" + product.price.toFixed(2);

        // Product category
        const category = document.createElement("p");
        category.className = "product-category";
        category.textContent = product.category;

        // Product stock quantity
        const stock = document.createElement("p");
        stock.className = "product-stock";

        if (product.quantity > 0) {
            stock.textContent = "Available Stock: " + product.quantity;
            stock.style.color = "green";
        } else {
            stock.textContent = "Out of Stock";
            stock.style.color = "red";
        }

        // Add to cart button
        const button = document.createElement("button");
        button.type = "button";
        button.className = "add-cart-btn";

        if (product.quantity <= 0) {
            button.textContent = "Out of Stock";
            button.disabled = true;
        } else {
            button.textContent = "Add to Cart";

            button.addEventListener("click", function() {
                addToCart(product);
            });
        }

        // Add all elements to product card
        card.append(image, name, price, category, stock, button);

        catalogueGrid.appendChild(card);
    });
}


// ==========================================
// ADD PRODUCT TO CART
// ==========================================

function addToCart(product) {
    let cart = JSON.parse(localStorage.getItem("freshmartCart")) || [];

    const existingProduct = cart.find(function(item) {
        return item.id === product.id;
    });

    const currentCartQuantity = existingProduct
        ? Number(existingProduct.quantity)
        : 0;

    if (currentCartQuantity >= product.quantity) {
        alert("Sorry! Not enough stock available for " + product.name);
        return;
    }

    if (existingProduct) {
        existingProduct.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    localStorage.setItem("freshmartCart", JSON.stringify(cart));

    alert(product.name + " added to cart!");
}

// ==========================================
// FILTER AND SEARCH PRODUCTS
// ==========================================

function filterProducts() {
    const searchText = catalogueSearch.value.toLowerCase().trim();

    const filteredProducts = products.filter(function(product) {
        const matchesName =
            product.name.toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        return matchesName && matchesCategory;
    });

    if (filteredProducts.length > 0) {
        displayProducts(filteredProducts);
    } else {
        catalogueGrid.innerHTML = "";
        resultCount.textContent = "0 products found";

        emptyMessage.style.display = "block";
        emptyMessage.textContent =
            "No products found. Ask the manager to add this product.";
    }
}

// ==========================================
// SEARCH EVENT
// ==========================================

catalogueSearch.addEventListener("input", filterProducts);

// ==========================================
// CATEGORY BUTTON EVENTS
// ==========================================

categoryButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        categoryButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        selectedCategory = button.dataset.category;

        filterProducts();
    });
});

// ==========================================
// LOAD PRODUCTS WHEN PAGE OPENS
// ==========================================

loadProducts();
