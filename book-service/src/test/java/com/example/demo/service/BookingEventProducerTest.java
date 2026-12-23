package com.example.demo.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.DefaultKafkaProducerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;

import com.example.demo.event.BookingEvent;
import com.example.demo.model.Booking;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class BookingEventProducerTest {

	private record SentRecord(String topic, String key, String payload) {}

	private List<SentRecord> sentRecords;
	private ObjectMapper objectMapper;
	private BookingEventProducer producer;

	@BeforeEach
	void setUp() {
		sentRecords = new ArrayList<>();
		KafkaTemplate<String, String> stubTemplate = new KafkaTemplate<>(
				new DefaultKafkaProducerFactory<>(Map.of())) {
			@Override
			public CompletableFuture<SendResult<String, String>> send(String topic, String key, String data) {
				sentRecords.add(new SentRecord(topic, key, data));
				return CompletableFuture.completedFuture(null);
			}
		};
		objectMapper = JsonMapper.builder().build();
		producer = new BookingEventProducer(stubTemplate, objectMapper, "booking-events");
	}

	@Test
	void publishesBookingCreatedEventWithBookingKey() {
		Booking booking = new Booking();
		booking.setId(42);
		booking.setCustomerid(7);
		booking.setVehicleid(3);
		booking.setDurationDays(2);
		booking.setTotalAmount(BigDecimal.valueOf(160));
		booking.setStatus("BOOKED");
		booking.setBookingDate(LocalDate.of(2026, 12, 18));

		producer.publishBookingCreated(booking);

		assertThat(sentRecords).hasSize(1);
		SentRecord record = sentRecords.get(0);
		assertThat(record.topic()).isEqualTo("booking-events");
		assertThat(record.key()).isEqualTo("42");

		BookingEvent event = objectMapper.readValue(record.payload(), BookingEvent.class);
		assertThat(event.getEventType()).isEqualTo(BookingEvent.TYPE_CREATED);
		assertThat(event.getBookingId()).isEqualTo(42);
		assertThat(event.getCustomerId()).isEqualTo(7);
		assertThat(event.getVehicleId()).isEqualTo(3);
		assertThat(event.getTotalAmount()).isEqualByComparingTo("160");
		assertThat(event.getBookingStatus()).isEqualTo("BOOKED");
	}

	@Test
	void publishesBookingCancelledEvent() {
		Booking booking = new Booking();
		booking.setId(99);
		booking.setCustomerid(5);
		booking.setVehicleid(2);
		booking.setDurationDays(1);
		booking.setTotalAmount(BigDecimal.valueOf(80));
		booking.setStatus("CANCELLED");

		producer.publishBookingCancelled(booking);

		assertThat(sentRecords).hasSize(1);
		SentRecord record = sentRecords.get(0);
		assertThat(record.topic()).isEqualTo("booking-events");
		assertThat(record.key()).isEqualTo("99");

		BookingEvent event = objectMapper.readValue(record.payload(), BookingEvent.class);
		assertThat(event.getEventType()).isEqualTo(BookingEvent.TYPE_CANCELLED);
		assertThat(event.getBookingId()).isEqualTo(99);
		assertThat(event.getBookingStatus()).isEqualTo("CANCELLED");
	}
}
