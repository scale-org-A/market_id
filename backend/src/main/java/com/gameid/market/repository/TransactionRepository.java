package com.gameid.market.repository;

import com.gameid.market.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Optional<Transaction> findBySectionId(String sectionId);

    List<Transaction> findByBuyerId(Long buyerId);

    List<Transaction> findBySellerId(Long sellerId);

    List<Transaction> findByDeleteAtBefore(LocalDateTime now);

    @Query("SELECT t FROM Transaction t WHERE t.buyer.id = :userId OR t.seller.id = :userId ORDER BY t.createdAt DESC")
    List<Transaction> findAllByUserId(Long userId);

    List<Transaction> findByStatusOrderByCreatedAtDesc(Transaction.TransactionStatus status);
}