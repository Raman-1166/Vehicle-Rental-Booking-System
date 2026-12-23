package com.example.demo.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.example.demo.dao.PaymentRepository;
import com.example.demo.event.BookingEvent;
import com.example.demo.model.Payment;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class BookingEventConsumerTest {

	private List<Payment> store;
	private AtomicInteger seq;
	private ObjectMapper objectMapper;
	private BookingEventConsumer consumer;

	@BeforeEach
	void setUp() {
		store = new ArrayList<>();
		seq = new AtomicInteger(1);
		PaymentRepository inMemoryRepo = (PaymentRepository) Proxy.newProxyInstance(
				PaymentRepository.class.getClassLoader(),
				new Class<?>[] { PaymentRepository.class },
				(proxy, method, args) -> {
					if ("findByBookingid".equals(method.getName())) {
						int bookingId = (int) args[0];
						return store.stream().filter(p -> p.getBookingid() == bookingId).toList();
					}
					if ("save".equals(method.getName())) {
						Payment payment = (Payment) args[0];
						if (payment.getId() == 0) {
							payment.setId(seq.getAndIncrement());
							store.add(payment);
						} else {
							store.removeIf(p -> p.getId() == payment.getId());
							store.add(payment);
						}
						return payment;
					}
					throw new UnsupportedOperationException("Unexpected call: " + method.getName());
				});
		objectMapper = JsonMapper.builder().build();
		consumer = new BookingEventConsumer(inMemoryRepo, objectMapper);
	}

	@Test
	void createsPendingPaymentOnBookingCreated() {
		BookingEvent event = new BookingEvent();
		event.setEventType(BookingEvent.TYPE_CREATED);
		event.setBookingId(12);
		event.setCustomerId(4);
		event.setTotalAmount(BigDecimal.valueOf(240));
		event.setBookingStatus("BOOKED");
		event.setBookingDate(LocalDate.of(2026, 12, 18));

		consumer.handleBookingEvent(objectMapper.writeValueAsString(event));

		assertThat(store).hasSize(1);
		Payment saved = store.get(0);
		assertThat(saved.getBookingid()).isEqualTo(12);
		assertThat(saved.getCustomerid()).isEqualTo(4);
		assertThat(saved.getAmount()).isEqualTo(240);
		assertThat(saved.getStatus()).isEqualTo("PENDING");
	}

	@Test
	void skipsDuplicateCreationWhenPaymentAlreadyExists() {
		Payment existing = new Payment();
		existing.setId(5);
		existing.setBookingid(12);
		existing.setAmount(240);
		existing.setStatus("PENDING");
		store.add(existing);

		BookingEvent event = new BookingEvent();
		event.setEventType(BookingEvent.TYPE_CREATED);
		event.setBookingId(12);
		event.setCustomerId(4);
		event.setTotalAmount(BigDecimal.valueOf(240));
		event.setBookingStatus("BOOKED");

		consumer.handleBookingEvent(objectMapper.writeValueAsString(event));

		assertThat(store).hasSize(1);
	}

	@Test
	void updatesPendingPaymentAmountOnBookingUpdated() {
		Payment existing = new Payment();
		existing.setId(5);
		existing.setBookingid(12);
		existing.setAmount(160);
		existing.setStatus("PENDING");
		store.add(existing);

		BookingEvent event = new BookingEvent();
		event.setEventType(BookingEvent.TYPE_UPDATED);
		event.setBookingId(12);
		event.setCustomerId(4);
		event.setTotalAmount(BigDecimal.valueOf(320));
		event.setBookingStatus("CONFIRMED");

		consumer.handleBookingEvent(objectMapper.writeValueAsString(event));

		assertThat(store).hasSize(1);
		assertThat(store.get(0).getAmount()).isEqualTo(320);
	}

	@Test
	void marksPaidPaymentRefundedAndPendingCancelledOnBookingCancelled() {
		Payment paid = new Payment();
		paid.setId(1);
		paid.setBookingid(15);
		paid.setStatus("PAID");
		store.add(paid);

		Payment pending = new Payment();
		pending.setId(2);
		pending.setBookingid(15);
		pending.setStatus("PENDING");
		store.add(pending);

		BookingEvent event = new BookingEvent();
		event.setEventType(BookingEvent.TYPE_CANCELLED);
		event.setBookingId(15);
		event.setBookingStatus("CANCELLED");

		consumer.handleBookingEvent(objectMapper.writeValueAsString(event));

		assertThat(paid.getStatus()).isEqualTo("REFUNDED");
		assertThat(pending.getStatus()).isEqualTo("CANCELLED");
	}
}
