package com.example.demo.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.demo.dao.PaymentRepository;
import com.example.demo.event.BookingEvent;
import com.example.demo.model.Payment;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Service
public class BookingEventConsumer {

	private static final Logger log = LoggerFactory.getLogger(BookingEventConsumer.class);

	private final PaymentRepository paymentRepository;
	private final ObjectMapper objectMapper;

	public BookingEventConsumer(PaymentRepository paymentRepository, ObjectMapper objectMapper) {
		this.paymentRepository = paymentRepository;
		this.objectMapper = objectMapper;
	}

	@KafkaListener(
			topics = "${app.kafka.topics.booking-events:booking-events}",
			groupId = "${spring.kafka.consumer.group-id:payment-service-group}")
	@Transactional
	public void handleBookingEvent(String payload) {
		BookingEvent event;
		try {
			event = objectMapper.readValue(payload, BookingEvent.class);
		} catch (JacksonException ex) {
			log.error("Failed to deserialize booking event payload={}: {}", payload, ex.getMessage());
			return;
		}

		if (event == null || event.getBookingId() <= 0 || event.getEventType() == null) {
			log.warn("Ignoring invalid booking event payload={}", payload);
			return;
		}

		log.info("Consumed Kafka event {} for bookingId={} customerId={} amount={}",
				event.getEventType(), event.getBookingId(), event.getCustomerId(), event.getTotalAmount());

		switch (event.getEventType()) {
			case BookingEvent.TYPE_CREATED -> handleBookingCreated(event);
			case BookingEvent.TYPE_UPDATED -> handleBookingUpdated(event);
			case BookingEvent.TYPE_CANCELLED -> handleBookingCancelled(event);
			default -> log.warn("Unknown booking eventType={} for bookingId={}",
					event.getEventType(), event.getBookingId());
		}
	}

	private void handleBookingCreated(BookingEvent event) {
		if ("CANCELLED".equalsIgnoreCase(event.getBookingStatus())) {
			return;
		}
		List<Payment> existing = paymentRepository.findByBookingid(event.getBookingId());
		if (!existing.isEmpty()) {
			log.info("Payment already exists for bookingId={}, skipping duplicate creation", event.getBookingId());
			return;
		}
		Payment payment = new Payment();
		payment.setBookingid(event.getBookingId());
		payment.setCustomerid(event.getCustomerId());
		payment.setAmount(resolveAmount(event.getTotalAmount()));
		payment.setPaymentDate(LocalDate.now());
		payment.setStatus("PENDING");
		Payment saved = paymentRepository.save(payment);
		log.info("Auto-created PENDING paymentId={} for bookingId={} amount={}",
				saved.getId(), saved.getBookingid(), saved.getAmount());
	}

	private void handleBookingUpdated(BookingEvent event) {
		if ("CANCELLED".equalsIgnoreCase(event.getBookingStatus())) {
			handleBookingCancelled(event);
			return;
		}
		List<Payment> existing = paymentRepository.findByBookingid(event.getBookingId());
		if (existing.isEmpty()) {
			handleBookingCreated(event);
			return;
		}
		if (event.getTotalAmount() == null) {
			return;
		}
		int updatedAmount = resolveAmount(event.getTotalAmount());
		for (Payment payment : existing) {
			if ("PENDING".equalsIgnoreCase(payment.getStatus())) {
				payment.setAmount(updatedAmount);
				paymentRepository.save(payment);
				log.info("Updated PENDING paymentId={} amount={} for bookingId={}",
						payment.getId(), updatedAmount, event.getBookingId());
			}
		}
	}

	private void handleBookingCancelled(BookingEvent event) {
		List<Payment> existing = paymentRepository.findByBookingid(event.getBookingId());
		for (Payment payment : existing) {
			String currentStatus = payment.getStatus();
			if ("PAID".equalsIgnoreCase(currentStatus)) {
				payment.setStatus("REFUNDED");
				payment.setPaymentDate(LocalDate.now());
				paymentRepository.save(payment);
				log.info("Marked paymentId={} REFUNDED after bookingId={} cancellation",
						payment.getId(), event.getBookingId());
			} else if ("PENDING".equalsIgnoreCase(currentStatus)) {
				payment.setStatus("CANCELLED");
				payment.setPaymentDate(LocalDate.now());
				paymentRepository.save(payment);
				log.info("Marked paymentId={} CANCELLED after bookingId={} cancellation",
						payment.getId(), event.getBookingId());
			}
		}
	}

	private int resolveAmount(BigDecimal totalAmount) {
		if (totalAmount == null) {
			return 0;
		}
		return Math.max(0, totalAmount.setScale(0, RoundingMode.HALF_UP).intValue());
	}
}
