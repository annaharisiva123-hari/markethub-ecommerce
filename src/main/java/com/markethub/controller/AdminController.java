package com.markethub.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.markethub.entity.Order;
import com.markethub.entity.User;
import com.markethub.repository.OrderRepository;
import com.markethub.repository.ProductRepository;
import com.markethub.repository.UserRepository;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class AdminController {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;

    public AdminController(UserRepository userRepository, ProductRepository productRepository, OrderRepository orderRepository) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    @GetMapping("/stats")
    public Map<String, Object> getPlatformStats() {
        List<Order> allOrders = orderRepository.findAll();
        double totalRevenue = allOrders.stream().mapToDouble(Order::getTotalPrice).sum();

        return Map.of(
            "totalUsers", userRepository.findByRole("USER").size(),
            "totalVendors", userRepository.findByRole("VENDOR").size(),
            "totalProducts", productRepository.count(),
            "totalOrders", allOrders.size(),
            "totalRevenue", totalRevenue
        );
    }

    @GetMapping("/users")
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @PutMapping("/vendors/{id}/approve")
    public ResponseEntity<?> approveVendor(@PathVariable Long id, @RequestParam boolean approved) {
        return userRepository.findById(id).map(user -> {
            user.setApproved(approved);
            return ResponseEntity.ok(userRepository.save(user));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        userRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "User removed"));
    }
}
