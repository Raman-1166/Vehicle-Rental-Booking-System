package com.example.demo.service;

import java.time.Instant;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import com.example.demo.event.BookingEvent;
import com.example.demo.model.Booking;

import tools.jackson.databind.ObjectMapper;

@Service
public class BookingEventProducer {

	private static final Logger log = LoggerFactory.getLogger(BookingEventProducer.class);

	private final KafkaTemplate<String, String> kafkaTemplate;
	private final ObjectMapper objectMapper;
	private final String topicName;

	public BookingEventProducer(
			KafkaTemplate<String, String> kafkaTemplate,
			ObjectMapper objectMapper,
			@Value("${app.kafka.topics.booking-events:booking-events}") String topicName) {
		this.kafkaTemplate = kafkaTemplate;
		this.objectMapper = objectMapper;
		this.topicName = topicName;
	}

	public void publishBookingCreated(Booking booking) {
		publish(BookingEvent.TYPE_CREATED, booking);
	}

	public void publishBookingUpdated(Booking booking) {
		publish(BookingEvent.TYPE_UPDATED, booking);
	}

	public void publishBookingCancelled(Booking booking) {
		publish(BookingEvent.TYPE_CANCELLED, booking);
	}

	private void publish(String eventType, Booking booking) {
		if (booking == null) {
			return;
		}
		BookingEvent event = new BookingEvent();
		event.setEventId(UUID.randomUUID().toString());
		event.setEventType(eventType);
		event.setBookingId(booking.getId());
		event.setCustomerId(booking.getCustomerid());
		event.setVehicleId(booking.getVehicleid());
		event.setDurationDays(booking.getDurationDays());
		event.setTotalAmount(booking.getTotalAmount());
		event.setBookingStatus(booking.getStatus());
		event.setBookingDate(booking.getBookingDate());
		event.setOccurredAt(Instant.now());

		try {
			String key = String.valueOf(booking.getId());
			String payload = objectMapper.writeValueAsString(event);
			kafkaTemplate.send(topicName, key, payload).whenComplete((result, ex) -> {
				if (ex != null) {
					log.warn("Failed to publish {} for bookingId={} to topic={}: {}",
							eventType, booking.getId(), topicName, ex.getMessage());
				} else if (result != null && result.getRecordMetadata() != null) {
					log.info("Published {} for bookingId={} to topic={} partition={} offset={}",
							eventType, booking.getId(), topicName,
							result.getRecordMetadata().partition(),
							result.getRecordMetadata().offset());
				}
			});
		} catch (Exception ex) {
			log.warn("Could not dispatch {} for bookingId={}: {}", eventType, booking.getId(), ex.getMessage());
		}
	}
}
