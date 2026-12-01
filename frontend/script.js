
let productId = 4;

const addButton = document.getElementById("addProductBtn");
const productForm = document.getElementById("productForm");
const saveButton = document.getElementById("saveProductBtn");
const cancelButton = document.getElementById("cancelBtn");
const productTable = document.getElementById("productTable");

addButton.addEventListener("click", function () {
    productForm.style.display = "block";
});

cancelButton.addEventListener("click", function () {
    productForm.style.display = "none";
});

saveButton.addEventListener("click", function () {
    const name = document.getElementById("productName").value.trim();
    const price = Number(document.getElementById("productPrice").value);
    const quantity = Number(document.getElementById("productQuantity").value);

    if (name === "" || price <= 0 || quantity <= 0 ||
        document.getElementById("productPrice").value === "" ||
        document.getElementById("productQuantity").value === "") {
        alert("Please enter valid product details!");
        return;
    }

    const newRow = productTable.insertRow();

   newRow.innerHTML = `
    <td>${productId}</td>
    <td>${name}</td>
    <td>₹${price.toFixed(2)}</td>
    <td>${quantity}</td>
    <td>
        <button class="editBtn">Edit</button>
        <button class="deleteBtn">Delete</button>
    </td>
`;

    productId++;

    const deleteButtons = document.querySelectorAll(".deleteBtn");

deleteButtons.forEach(function(button) {
    button.onclick = function() {
        if (confirm("Are you sure you want to delete this product?")) {
            button.closest("tr").remove();
        }
    };
});

    document.getElementById("productName").value = "";
    document.getElementById("productPrice").value = "";
    document.getElementById("productQuantity").value = "";

    productForm.style.display = "none";

    alert("Product added successfully!");
});

const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", function () {
    const searchValue = searchInput.value.toLowerCase();

    const rows = productTable.querySelectorAll("tr");

    rows.forEach(function (row) {
        const productName = row.cells[1].textContent.toLowerCase();

        if (productName.includes(searchValue)) {
            row.style.display = "";
        } else {
            row.style.display = "none";
        }
    });
});

document.addEventListener("click", function(event) {

    const editButton = event.target.closest(".editBtn");

    if (!editButton) {
        return;
    }

    const row = editButton.closest("tr");

    const currentPrice = row.cells[2].textContent
        .replace(/[^\d.]/g, "");

    const currentQuantity = row.cells[3].textContent;

    const newPrice = prompt("Enter new price:", currentPrice);

    if (newPrice === null) return;

    const newQuantity = prompt(
        "Enter new quantity:", currentQuantity
    );

    if (newQuantity === null) return;

    if (
        newPrice.trim() === "" ||
        newQuantity.trim() === "" ||
        !Number.isFinite(Number(newPrice)) ||
        !Number.isInteger(Number(newQuantity)) ||
        Number(newPrice) <= 0 ||
        Number(newQuantity) <= 0
    ) {
        alert("Please enter valid product details!");
        return;
    }

    row.cells[2].textContent =
        "₹" + Number(newPrice).toFixed(2);

    row.cells[3].textContent = newQuantity;

    alert("Product updated successfully!");
});

// FEATURED PRODUCT SEARCH

const featuredSearch = document.getElementById("featuredSearch");

const featuredCards = document.querySelectorAll(".product-card");

const noProducts = document.getElementById("noProducts");

featuredSearch.addEventListener("input", function () {

    const searchText = featuredSearch.value.toLowerCase().trim();

    let foundProducts = 0;

    featuredCards.forEach(function (card) {

        const productName = card.querySelector("h3")
            .textContent.toLowerCase();

        if (productName.includes(searchText)) {

            card.style.display = "";

            foundProducts++;

        } else {

            card.style.display = "none";

        }

    });

    if (foundProducts === 0) {

        noProducts.style.display = "block";

    } else {

        noProducts.style.display = "none";

    }

});
