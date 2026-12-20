package com.markethub;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.markethub.entity.Product;
import com.markethub.entity.User;
import com.markethub.repository.ProductRepository;
import com.markethub.repository.UserRepository;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner initDatabase(UserRepository userRepo, ProductRepository productRepo) {
        return args -> {
            if (userRepo.count() == 0) {
                userRepo.save(new User("Admin User", "admin@markethub.com", "admin123", "ADMIN", true));
                User vendor = userRepo.save(new User("TechGear Store", "vendor@markethub.com", "vendor123", "VENDOR", true));
                userRepo.save(new User("Urban Crafts", "pending@markethub.com", "vendor123", "VENDOR", false));
                userRepo.save(new User("Alex Buyer", "buyer@markethub.com", "buyer123", "USER", true));

                productRepo.save(new Product("Mechanical Gaming Keyboard", "RGB backlit keyboard with tactile switches.", 79.99, 25, "Electronics", "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?w=500", vendor.getId(), vendor.getName()));
                productRepo.save(new Product("Wireless Headphones", "40-hour battery life with active noise cancellation.", 149.50, 15, "Electronics", "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500", vendor.getId(), vendor.getName()));
                productRepo.save(new Product("Leather Laptop Backpack", "Water-resistant 15-inch commuter backpack.", 64.00, 30, "Fashion", "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500", vendor.getId(), vendor.getName()));
                productRepo.save(new Product("Smart Fitness Watch", "Heart-rate monitor, GPS tracking, and sleep analytics.", 119.00, 20, "Electronics", "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500", vendor.getId(), vendor.getName()));
                productRepo.save(new Product("Ceramic Coffee Set", "Handcrafted matte black pour-over coffee carafe.", 38.50, 40, "Home", "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500", vendor.getId(), vendor.getName()));
            }
        };
    }
}
