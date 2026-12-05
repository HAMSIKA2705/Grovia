
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DBConnection {

    private static String getEnv(String name, String fallback) {
        String value = System.getenv(name);
        return (value == null || value.isBlank()) ? fallback : value;
    }

    public static Connection getConnection() {

        String host = System.getenv("MYSQLHOST");
        String port = System.getenv("MYSQLPORT");
        String database = System.getenv("MYSQLDATABASE");

        String url = System.getenv("DB_URL");

        if (url == null || url.isBlank()) {
            if (host != null && !host.isBlank()) {
                url = "jdbc:mysql://" + host + ":" + port + "/" +
                      database + "?serverTimezone=UTC";
            } else {
                url = "jdbc:mysql://localhost:3306/grocery_store";
            }
        }

        String user = getEnv(
            "DB_USER",
            getEnv("MYSQLUSER", "grocery_app")
        );

        String password = getEnv(
            "DB_PASSWORD",
            getEnv("MYSQLPASSWORD", "")
        );

        if (password.isBlank()) {
            System.out.println("Database password is missing!");
            return null;
        }

        try {
            Connection con = DriverManager.getConnection(
                url, user, password
            );

            System.out.println("Database Connected Successfully!");
            return con;

        } catch (SQLException e) {
            System.out.println("Database Connection Failed!");
            e.printStackTrace();
            return null;
        }
    }
}
