
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class ProductDAO {

    // ==========================================
    // ORDER ITEM CLASS
    // ==========================================

    public static class OrderItem {

        public String name;
        public double price;
        public int quantity;

        public OrderItem(String name, double price, int quantity) {
            this.name = name;
            this.price = price;
            this.quantity = quantity;
        }
    }

    // ==========================================
    // 1. ADD PRODUCT
    // ==========================================

    public static boolean addProduct(
        String name, double price, int quantity
    ) {
        return addProduct(name, price, quantity, "Others", "");
    }

    public static boolean addProduct(
        String name, double price, int quantity,
        String category, String imageUrl
    ) {
        String sql = "INSERT INTO products " +
            "(product_name, price, quantity, category, image_url) " +
            "VALUES (?, ?, ?, ?, ?)";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, name);
            ps.setDouble(2, price);
            ps.setInt(3, quantity);
            ps.setString(4, category);
            ps.setString(5, imageUrl);

            return ps.executeUpdate() > 0;

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    // ==========================================
    // HELPER: MAP DATABASE PRODUCT
    // ==========================================

    private static Product mapProduct(ResultSet rs)
        throws SQLException {

        return new Product(
            rs.getString("product_name"),
            rs.getDouble("price"),
            rs.getInt("quantity"),
            rs.getString("category"),
            rs.getString("image_url")
        );
    }

    // ==========================================
    // 2. DISPLAY ALL PRODUCTS
    // ==========================================

    public static List<Product> getAllProducts() {

        List<Product> products = new ArrayList<>();

        String sql = "SELECT * FROM products ORDER BY product_id";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                products.add(mapProduct(rs));
            }

        } catch (Exception e) {
            e.printStackTrace();
        }

        return products;
    }

    // ==========================================
    // 3. SEARCH PRODUCT
    // ==========================================

    public static Product searchProduct(String name) {

        String sql =
            "SELECT * FROM products WHERE product_name = ?";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, name);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapProduct(rs);
                }
            }

        } catch (Exception e) {
            e.printStackTrace();
        }

        return null;
    }

    // ==========================================
    // 4. UPDATE PRODUCT
    // ==========================================

    public static boolean updateProduct(
        String name, double newPrice, int newQuantity
    ) {
        String sql =
            "UPDATE products SET price = ?, quantity = ? " +
            "WHERE product_name = ?";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setDouble(1, newPrice);
            ps.setInt(2, newQuantity);
            ps.setString(3, name);

            return ps.executeUpdate() > 0;

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    public static boolean updateProduct(
        String name, double newPrice, int newQuantity,
        String category, String imageUrl
    ) {
        String sql =
            "UPDATE products SET price = ?, quantity = ?, " +
            "category = ?, image_url = ? WHERE product_name = ?";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setDouble(1, newPrice);
            ps.setInt(2, newQuantity);
            ps.setString(3, category);
            ps.setString(4, imageUrl);
            ps.setString(5, name);

            return ps.executeUpdate() > 0;

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    // ==========================================
    // 5. DELETE PRODUCT
    // ==========================================

    public static boolean deleteProduct(String name) {

        String sql =
            "DELETE FROM products WHERE product_name = ?";

        try (Connection con = DBConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, name);

            return ps.executeUpdate() > 0;

        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }

    // ==========================================
    // 6. CREATE ORDER TABLES
    // ==========================================

    private static void createOrderTables(Connection con)
        throws SQLException {

        String ordersTable =
            "CREATE TABLE IF NOT EXISTS grovia_customer_orders (" +
            "order_id INT AUTO_INCREMENT PRIMARY KEY, " +
            "bill_number VARCHAR(100) NOT NULL UNIQUE, " +
            "order_date VARCHAR(100) NOT NULL, " +
            "subtotal DECIMAL(10,2) NOT NULL, " +
            "gst DECIMAL(10,2) NOT NULL, " +
            "grand_total DECIMAL(10,2) NOT NULL" +
            ")";

        String itemsTable =
            "CREATE TABLE IF NOT EXISTS grovia_order_items (" +
            "item_id INT AUTO_INCREMENT PRIMARY KEY, " +
            "order_id INT NOT NULL, " +
            "product_name VARCHAR(100) NOT NULL, " +
            "price DECIMAL(10,2) NOT NULL, " +
            "quantity INT NOT NULL, " +
            "amount DECIMAL(10,2) NOT NULL, " +
            "FOREIGN KEY (order_id) REFERENCES " +
            "grovia_customer_orders(order_id)" +
            ")";

        try (Statement st = con.createStatement()) {
            st.executeUpdate(ordersTable);
            st.executeUpdate(itemsTable);
        }
    }

    // ==========================================
    // 7. PROCESS CUSTOMER ORDER
    // ==========================================

    public static String processOrder(
        String billNumber,
        String orderDate,
        List<OrderItem> items,
        double subtotal,
        double gst,
        double grandTotal
    ) {

        if (billNumber == null || billNumber.trim().isEmpty()
                || orderDate == null
                || items == null || items.isEmpty()
                || !Double.isFinite(subtotal) || subtotal < 0
                || !Double.isFinite(gst) || gst < 0
                || !Double.isFinite(grandTotal) || grandTotal < 0) {

            return "INVALID_ORDER";
        }

        for (OrderItem item : items) {
            if (item == null || item.name == null
                    || item.name.trim().isEmpty()
                    || !Double.isFinite(item.price)
                    || item.price <= 0
                    || item.quantity <= 0) {

                return "INVALID_ORDER";
            }
        }

        try (Connection con = DBConnection.getConnection()) {

            // Create the order tables if they do not exist.
            createOrderTables(con);

            // Start transaction.
            con.setAutoCommit(false);

            try {

                // STEP 1: Check stock and reduce quantity.

                String stockSQL =
                    "SELECT product_id, quantity FROM products " +
                    "WHERE product_name = ? FOR UPDATE";

                String updateStockSQL =
                    "UPDATE products SET quantity = quantity - ? " +
                    "WHERE product_id = ? AND quantity >= ?";

                for (OrderItem item : items) {

                    int productId;
                    int availableStock;

                    try (PreparedStatement ps =
                            con.prepareStatement(stockSQL)) {

                        ps.setString(1, item.name);

                        try (ResultSet rs = ps.executeQuery()) {

                            if (!rs.next()) {
                                con.rollback();
                                return "PRODUCT_NOT_FOUND:" + item.name;
                            }

                            productId = rs.getInt("product_id");
                            availableStock = rs.getInt("quantity");
                        }
                    }

                    if (availableStock < item.quantity) {
                        con.rollback();
                        return "INSUFFICIENT_STOCK:" + item.name;
                    }

                    try (PreparedStatement ps =
                            con.prepareStatement(updateStockSQL)) {

                        ps.setInt(1, item.quantity);
                        ps.setInt(2, productId);
                        ps.setInt(3, item.quantity);

                        if (ps.executeUpdate() != 1) {
                            con.rollback();
                            return "INSUFFICIENT_STOCK:" + item.name;
                        }
                    }
                }

                // STEP 2: Save the main order.

                String insertOrderSQL =
                    "INSERT INTO grovia_customer_orders " +
                    "(bill_number, order_date, subtotal, gst, grand_total) " +
                    "VALUES (?, ?, ?, ?, ?)";

                int orderId;

                try (PreparedStatement ps = con.prepareStatement(
                        insertOrderSQL,
                        Statement.RETURN_GENERATED_KEYS)) {

                    ps.setString(1, billNumber);
                    ps.setString(2, orderDate);
                    ps.setDouble(3, subtotal);
                    ps.setDouble(4, gst);
                    ps.setDouble(5, grandTotal);

                    ps.executeUpdate();

                    try (ResultSet rs = ps.getGeneratedKeys()) {

                        if (!rs.next()) {
                            throw new SQLException(
                                "Unable to generate order ID"
                            );
                        }

                        orderId = rs.getInt(1);
                    }
                }

                // STEP 3: Save individual order items.

                String insertItemSQL =
                    "INSERT INTO grovia_order_items " +
                    "(order_id, product_name, price, quantity, amount) " +
                    "VALUES (?, ?, ?, ?, ?)";

                try (PreparedStatement ps =
                        con.prepareStatement(insertItemSQL)) {

                    for (OrderItem item : items) {

                        ps.setInt(1, orderId);
                        ps.setString(2, item.name);
                        ps.setDouble(3, item.price);
                        ps.setInt(4, item.quantity);
                        ps.setDouble(
                            5, item.price * item.quantity
                        );

                        ps.addBatch();
                    }

                    ps.executeBatch();
                }

                // STEP 4: Commit everything together.

                con.commit();

                return "SUCCESS";

            } catch (Exception e) {

                con.rollback();
                e.printStackTrace();

                return "ERROR";
            }

        } catch (Exception e) {

            e.printStackTrace();

            return "ERROR";
        }
    }
}
