
public class Product {

    private String productName;
    private double price;
    private int quantity;
    private String category;
    private String imageUrl;

    // Original constructor (kept for compatibility)
    public Product(String name, double price, int quantity) {
        this(name, price, quantity, "Others", "");
    }

    // New constructor with category and image
    public Product(String name, double price, int quantity,
                   String category, String imageUrl) {
        this.productName = name;
        this.price = price;
        this.quantity = quantity;
        this.category = category;
        this.imageUrl = imageUrl;
    }

    // Getters
    public String getProductName() {
        return productName;
    }

    public double getPrice() {
        return price;
    }

    public int getQuantity() {
        return quantity;
    }

    public String getCategory() {
        return category;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    // Setters
    public void setProductName(String productName) {
        this.productName = productName;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    // Calculate total inventory value
    public double getTotalValue() {
        return price * quantity;
    }

    // Display product details
    public void displayProduct() {
        System.out.println("Product Name: " + productName);
        System.out.println("Price: " + price);
        System.out.println("Quantity: " + quantity);
        System.out.println("Category: " + category);
        System.out.println("Image URL: " + imageUrl);
        System.out.println("Total Value: " + getTotalValue());
    }
}
