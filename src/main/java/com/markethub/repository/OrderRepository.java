package com.markethub.repository;

import com.markethub.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Order> findByVendorIdOrderByCreatedAtDesc(Long vendorId);
}
