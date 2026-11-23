CREATE TABLE IF NOT EXISTS sales_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    week_minus_2 INT NOT NULL DEFAULT 0 COMMENT 'Penjualan 2 minggu lalu (Dt-2)',
    week_minus_1 INT NOT NULL DEFAULT 0 COMMENT 'Penjualan 1 minggu lalu (Dt-1)',
    week_current INT NOT NULL DEFAULT 0 COMMENT 'Penjualan minggu berjalan (Dt)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sales_history_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

