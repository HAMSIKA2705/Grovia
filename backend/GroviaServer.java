
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;

import java.io.IOException;
import java.io.OutputStream;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.ArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class GroviaServer {

    public static void main(String[] args) throws IOException {

        
int port = Integer.parseInt(
    System.getenv().getOrDefault("PORT", "8080")
);

HttpServer server = HttpServer.create(
    new InetSocketAddress("0.0.0.0", port), 0
);


        // ==========================================
        // PRODUCTS API
        // ==========================================

        server.createContext("/api/products", exchange -> {

            setCorsHeaders(exchange);

            String method = exchange.getRequestMethod();

            if (method.equals("OPTIONS")) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            // GET PRODUCTS
            if (method.equals("GET")) {

                try {
                    List<Product> products =
                        ProductDAO.getAllProducts();

                    StringBuilder json = new StringBuilder("[");

                    for (int i = 0; i < products.size(); i++) {

                        Product p = products.get(i);

                        json.append("{")
                            .append("\"productName\":\"")
                            .append(escapeJson(p.getProductName()))
                            .append("\",")
                            .append("\"price\":")
                            .append(p.getPrice())
                            .append(",")
                            .append("\"quantity\":")
                            .append(p.getQuantity())
                            .append(",")
                            .append("\"category\":\"")
                            .append(escapeJson(p.getCategory()))
                            .append("\",")
                            .append("\"imageUrl\":\"")
                            .append(escapeJson(p.getImageUrl()))
                            .append("\"}");

                        if (i < products.size() - 1) {
                            json.append(",");
                        }
                    }

                    json.append("]");

                    sendResponse(exchange, 200, json.toString());

                } catch (Exception e) {
                    e.printStackTrace();

                    sendResponse(exchange, 500,
                        "{\"error\":\"Unable to fetch products\"}");
                }

                return;
            }

            // POST PRODUCT
            if (method.equals("POST")) {

                try {
                    String body = readRequestBody(exchange);

                    String name = extractString(body, "name");
                    double price = extractNumber(body, "price");
                    double quantityValue =
                        extractNumber(body, "quantity");

                    String category =
                        extractString(body, "category");

                    String imageUrl =
                        extractString(body, "imageUrl");

                    if (category == null || category.trim().isEmpty()) {
                        category = "Others";
                    }

                    if (imageUrl == null) {
                        imageUrl = "";
                    }

                    if (name == null || name.trim().isEmpty()
                            || !Double.isFinite(price) || price <= 0
                            || !Double.isFinite(quantityValue)
                            || quantityValue <= 0
                            || quantityValue != Math.floor(quantityValue)
                            || quantityValue > Integer.MAX_VALUE) {

                        sendResponse(exchange, 400,
                            "{\"error\":\"Invalid product details\"}");
                        return;
                    }

                    boolean added = ProductDAO.addProduct(
                        name.trim(),
                        price,
                        (int) quantityValue,
                        category.trim(),
                        imageUrl.trim()
                    );

                    if (added) {
                        sendResponse(exchange, 201,
                            "{\"message\":\"Product added successfully\"}");
                    } else {
                        sendResponse(exchange, 500,
                            "{\"error\":\"Unable to add product\"}");
                    }

                } catch (Exception e) {
                    e.printStackTrace();

                    sendResponse(exchange, 400,
                        "{\"error\":\"Invalid request data\"}");
                }

                return;
            }

            // PUT PRODUCT
            if (method.equals("PUT")) {

                try {
                    String body = readRequestBody(exchange);

                    String name = extractString(body, "name");
                    double price = extractNumber(body, "price");
                    double quantityValue =
                        extractNumber(body, "quantity");

                    String category =
                        extractString(body, "category");

                    String imageUrl =
                        extractString(body, "imageUrl");

                    if (name == null || name.trim().isEmpty()
                            || !Double.isFinite(price) || price <= 0
                            || !Double.isFinite(quantityValue)
                            || quantityValue <= 0
                            || quantityValue != Math.floor(quantityValue)
                            || quantityValue > Integer.MAX_VALUE) {

                        sendResponse(exchange, 400,
                            "{\"error\":\"Invalid product details\"}");
                        return;
                    }

                    boolean updated;

                    if (category == null && imageUrl == null) {

                        updated = ProductDAO.updateProduct(
                            name.trim(),
                            price,
                            (int) quantityValue
                        );

                    } else {

                        Product existing =
                            ProductDAO.searchProduct(name.trim());

                        if (existing == null) {
                            sendResponse(exchange, 404,
                                "{\"error\":\"Product not found\"}");
                            return;
                        }

                        if (category == null) {
                            category = existing.getCategory();
                        }

                        if (imageUrl == null) {
                            imageUrl = existing.getImageUrl();
                        }

                        updated = ProductDAO.updateProduct(
                            name.trim(),
                            price,
                            (int) quantityValue,
                            category,
                            imageUrl
                        );
                    }

                    if (updated) {
                        sendResponse(exchange, 200,
                            "{\"message\":\"Product updated successfully\"}");
                    } else {
                        sendResponse(exchange, 404,
                            "{\"error\":\"Product not found or not updated\"}");
                    }

                } catch (Exception e) {
                    e.printStackTrace();

                    sendResponse(exchange, 400,
                        "{\"error\":\"Invalid request data\"}");
                }

                return;
            }

            // DELETE PRODUCT
            if (method.equals("DELETE")) {

                try {
                    String body = readRequestBody(exchange);
                    String name = extractString(body, "name");

                    if (name == null || name.trim().isEmpty()) {
                        sendResponse(exchange, 400,
                            "{\"error\":\"Product name is required\"}");
                        return;
                    }

                    boolean deleted =
                        ProductDAO.deleteProduct(name.trim());

                    if (deleted) {
                        sendResponse(exchange, 200,
                            "{\"message\":\"Product deleted successfully\"}");
                    } else {
                        sendResponse(exchange, 404,
                            "{\"error\":\"Product not found\"}");
                    }

                } catch (Exception e) {
                    e.printStackTrace();

                    sendResponse(exchange, 500,
                        "{\"error\":\"Unable to delete product\"}");
                }

                return;
            }

            sendResponse(exchange, 405,
                "{\"error\":\"Method not allowed\"}");
        });

        // ==========================================
        // CUSTOMER ORDERS API
        // ==========================================

        server.createContext("/api/orders", exchange -> {

            setCorsHeaders(exchange);

            String method = exchange.getRequestMethod();

            if (method.equals("OPTIONS")) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            if (!method.equals("POST")) {
                sendResponse(exchange, 405,
                    "{\"error\":\"Method not allowed\"}");
                return;
            }

            try {

                String body = readRequestBody(exchange);

                String billNumber =
                    extractString(body, "billNumber");

                String date =
                    extractString(body, "date");

                double subtotal =
                    extractNumber(body, "subtotal");

                double gst =
                    extractNumber(body, "gst");

                double grandTotal =
                    extractNumber(body, "grandTotal");

                List<ProductDAO.OrderItem> items =
                    extractOrderItems(body);

                if (billNumber == null || date == null
                        || items == null || items.isEmpty()
                        || !Double.isFinite(subtotal) || subtotal < 0
                        || !Double.isFinite(gst) || gst < 0
                        || !Double.isFinite(grandTotal)
                        || grandTotal < 0) {

                    sendResponse(exchange, 400,
                        "{\"error\":\"Invalid order details\"}");
                    return;
                }

                // Verify totals using server-side product prices
                double calculatedSubtotal = 0;

                for (ProductDAO.OrderItem item : items) {

                    Product product =
                        ProductDAO.searchProduct(item.name);

                    if (product == null) {
                        sendResponse(exchange, 404,
                            "{\"error\":\"Product not found: "
                            + escapeJson(item.name) + "\"}");
                        return;
                    }

                    if (Math.abs(product.getPrice() - item.price) > 0.001) {
                        sendResponse(exchange, 400,
                            "{\"error\":\"Product price changed: "
                            + escapeJson(item.name) + "\"}");
                        return;
                    }

                    calculatedSubtotal +=
                        product.getPrice() * item.quantity;
                }

                double calculatedGst =
                    Math.round(calculatedSubtotal * 0.05 * 100.0) / 100.0;

                double calculatedGrandTotal =
                    Math.round((calculatedSubtotal + calculatedGst) * 100.0)
                    / 100.0;

                if (Math.abs(calculatedSubtotal - subtotal) > 0.01
                        || Math.abs(calculatedGst - gst) > 0.01
                        || Math.abs(calculatedGrandTotal - grandTotal) > 0.01) {

                    sendResponse(exchange, 400,
                        "{\"error\":\"Order total verification failed\"}");
                    return;
                }

                String result = ProductDAO.processOrder(
                    billNumber,
                    date,
                    items,
                    calculatedSubtotal,
                    calculatedGst,
                    calculatedGrandTotal
                );

                if (result.equals("SUCCESS")) {

                    sendResponse(exchange, 201,
                        "{\"message\":\"Order saved and stock updated successfully\","
                        + "\"billNumber\":\""
                        + escapeJson(billNumber) + "\"}");

                } else if (result.startsWith("INSUFFICIENT_STOCK:")) {

                    String name =
                        result.substring("INSUFFICIENT_STOCK:".length());

                    sendResponse(exchange, 409,
                        "{\"error\":\"Insufficient stock for "
                        + escapeJson(name) + "\"}");

                } else if (result.startsWith("PRODUCT_NOT_FOUND:")) {

                    String name =
                        result.substring("PRODUCT_NOT_FOUND:".length());

                    sendResponse(exchange, 404,
                        "{\"error\":\"Product not found: "
                        + escapeJson(name) + "\"}");

                } else if (result.equals("INVALID_ORDER")) {

                    sendResponse(exchange, 400,
                        "{\"error\":\"Invalid order data\"}");

                } else {

                    sendResponse(exchange, 500,
                        "{\"error\":\"Unable to process order\"}");
                }

            } catch (Exception e) {

                e.printStackTrace();

                sendResponse(exchange, 500,
                    "{\"error\":\"Order processing failed\"}");
            }
        });

        server.start();

        
System.out.println("Grovia Server Started!");
System.out.println("Server Port: " + port);
System.out.println("Products API: /api/products");
System.out.println("Orders API: /api/orders");

    }

    // ==========================================
    // CORS HEADERS
    // ==========================================

    private static void setCorsHeaders(HttpExchange exchange) {

        exchange.getResponseHeaders().set(
            "Access-Control-Allow-Origin", "*"
        );

        exchange.getResponseHeaders().set(
            "Access-Control-Allow-Methods",
            "GET, POST, PUT, DELETE, OPTIONS"
        );

        exchange.getResponseHeaders().set(
            "Access-Control-Allow-Headers", "Content-Type"
        );

        exchange.getResponseHeaders().set(
            "Content-Type", "application/json; charset=UTF-8"
        );
    }

    // ==========================================
    // READ REQUEST BODY
    // ==========================================

    private static String readRequestBody(
        HttpExchange exchange
    ) throws IOException {

        try (InputStream input = exchange.getRequestBody()) {
            return new String(
                input.readAllBytes(),
                StandardCharsets.UTF_8
            );
        }
    }

    // ==========================================
    // EXTRACT JSON STRING
    // ==========================================

    private static String extractString(String json, String key) {

        Pattern pattern = Pattern.compile(
            "\"" + Pattern.quote(key) +
            "\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\""
        );

        Matcher matcher = pattern.matcher(json);

        if (matcher.find()) {
            return matcher.group(1)
                .replace("\\\"", "\"")
                .replace("\\\\", "\\")
                .replace("\\n", "\n")
                .replace("\\r", "\r");
        }

        return null;
    }

    // ==========================================
    // EXTRACT JSON NUMBER
    // ==========================================

    private static double extractNumber(String json, String key) {

        Pattern pattern = Pattern.compile(
            "\"" + Pattern.quote(key) +
            "\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)"
        );

        Matcher matcher = pattern.matcher(json);

        if (matcher.find()) {
            return Double.parseDouble(matcher.group(1));
        }

        return -1;
    }

    // ==========================================
    // EXTRACT ORDER ITEMS
    // ==========================================

    private static List<ProductDAO.OrderItem> extractOrderItems(
        String json
    ) {

        List<ProductDAO.OrderItem> items = new ArrayList<>();

        Pattern arrayPattern = Pattern.compile(
            "\"products\"\\s*:\\s*\\[(.*?)]",
            Pattern.DOTALL
        );

        Matcher arrayMatcher = arrayPattern.matcher(json);

        if (!arrayMatcher.find()) {
            return null;
        }

        String arrayContent = arrayMatcher.group(1);

        Pattern objectPattern = Pattern.compile(
            "\\{([^{}]*)\\}"
        );

        Matcher objectMatcher =
            objectPattern.matcher(arrayContent);

        while (objectMatcher.find()) {

            String object = objectMatcher.group(1);

            String name = extractString(object, "name");
            double price = extractNumber(object, "price");
            double quantityValue =
                extractNumber(object, "quantity");

            if (name == null || name.trim().isEmpty()
                    || !Double.isFinite(price) || price <= 0
                    || !Double.isFinite(quantityValue)
                    || quantityValue <= 0
                    || quantityValue != Math.floor(quantityValue)
                    || quantityValue > Integer.MAX_VALUE) {

                return null;
            }

            items.add(new ProductDAO.OrderItem(
                name.trim(),
                price,
                (int) quantityValue
            ));
        }

        return items;
    }

    // ==========================================
    // ESCAPE JSON
    // ==========================================

    private static String escapeJson(String value) {

        if (value == null) {
            return "";
        }

        return value.replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\n", "\\n")
                    .replace("\r", "\\r");
    }

    // ==========================================
    // SEND RESPONSE
    // ==========================================

    private static void sendResponse(
        HttpExchange exchange,
        int status,
        String response
    ) throws IOException {

        byte[] data = response.getBytes(StandardCharsets.UTF_8);

        exchange.sendResponseHeaders(status, data.length);

        try (OutputStream os = exchange.getResponseBody()) {
            os.write(data);
        }

        exchange.close();
    }
}
