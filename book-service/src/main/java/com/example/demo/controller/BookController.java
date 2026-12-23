package com.example.demo.controller;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.clients.CustomerClients;
import com.example.demo.clients.VehicleClient;
import com.example.demo.dao.BookRepository;
import com.example.demo.dto.CustomerDto;
import com.example.demo.dto.EstimateRequest;
import com.example.demo.dto.EstimateResponse;
import com.example.demo.dto.QuickBookingRequest;
import com.example.demo.dto.QuickBookingResponse;
import com.example.demo.dto.VehicleDto;
import com.example.demo.model.Booking;
import com.example.demo.service.BookingEventProducer;
import com.example.demo.service.FareCalculationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/books")
public class BookController {

	private final BookRepository bookRepository;
	private final CustomerClients customerClients;
	private final VehicleClient vehicleClients;
	private final FareCalculationService fareCalculationService;
	private final BookingEventProducer bookingEventProducer;

	public BookController(BookRepository bookRepository, CustomerClients customerClients,
			VehicleClient vehicleClients, FareCalculationService fareCalculationService,
			BookingEventProducer bookingEventProducer) {
		this.bookRepository = bookRepository;
		this.customerClients = customerClients;
		this.vehicleClients = vehicleClients;
		this.fareCalculationService = fareCalculationService;
		this.bookingEventProducer = bookingEventProducer;
	}

	@PostMapping("/estimate")
	public ResponseEntity<EstimateResponse> estimate(@Valid @RequestBody EstimateRequest request) {
		EstimateResponse response = fareCalculationService.createEstimate(request);
		return ResponseEntity.ok(response);
	}

	@PostMapping("/quick")
	public ResponseEntity<QuickBookingResponse> quickBooking(@Valid @RequestBody QuickBookingRequest request) {
		// 1. Calculate fare and ETA server-side (rates from properties)
		double distanceKm = fareCalculationService.calculateDistanceKm(request.getPickup(), request.getDropoff());
		int etaMinutes = fareCalculationService.calculateEtaMinutes(distanceKm);
		BigDecimal totalAmount = fareCalculationService.calculateFare(request.getRideType(), distanceKm);

		// 2. Find customer by email or phone, or create a new one
		CustomerDto customer = findOrCreateCustomer(request.getName(), request.getEmail(), request.getPhone());

		// 3. Map rideType to vehicleId
		int vehicleId = resolveVehicleId(request.getRideType());

		// 4. Create booking
		Booking booking = new Booking();
		booking.setCustomerid(customer.getId());
		booking.setVehicleid(vehicleId);
		booking.setBookingDate(LocalDate.now());
		booking.setDurationDays(1);
		booking.setStatus("CONFIRMED");
		booking.setTotalAmount(totalAmount);

		Booking saved = bookRepository.save(booking);
		bookingEventProducer.publishBookingCreated(saved);

		QuickBookingResponse resp = new QuickBookingResponse(
			saved.getId(),
			saved.getStatus(),
			saved.getTotalAmount(),
			etaMinutes,
			"Booking confirmed successfully! Autonomous vehicle is on the way."
		);

		return ResponseEntity.status(HttpStatus.CREATED).body(resp);
	}

	private CustomerDto findOrCreateCustomer(String name, String email, String phone) {
		try {
			List<CustomerDto> customers = customerClients.findAll();
			if (customers != null) {
				for (CustomerDto c : customers) {
					boolean matchEmail = c.getEmail() != null && c.getEmail().trim().equalsIgnoreCase(email.trim());
					boolean matchPhone = c.getMobile() != null && c.getMobile().trim().equals(phone.trim());
					if (matchEmail || matchPhone) {
						return c;
					}
				}
			}
		} catch (Exception e) {
			// Fallback if feign client issue
		}

		CustomerDto newCust = new CustomerDto();
		newCust.setName(name);
		newCust.setEmail(email);
		newCust.setMobile(phone);
		try {
			return customerClients.save(newCust);
		} catch (Exception e) {
			// In case customer service auto-generated ID is handled
			newCust.setId(1);
			return newCust;
		}
	}

	private int resolveVehicleId(String rideType) {
		String type = fareCalculationService.normalizeRideType(rideType);
		try {
			List<VehicleDto> vehicles = vehicleClients.findAll();
			if (vehicles != null) {
				for (VehicleDto v : vehicles) {
					if (v.getType() != null && v.getType().equalsIgnoreCase(type)) {
						return v.getId();
					}
				}
			}
		} catch (Exception e) {
			// Fallback
		}

		switch (type) {
			case "comfort": return 2;
			case "black": return 3;
			case "go":
			default: return 1;
		}
	}

	@PostMapping
	public ResponseEntity<Booking> save(@RequestParam("customerid") int customerid, @RequestParam("vehicleid") int vehicleid, @Valid @RequestBody Booking booking) {
		if (customerClients.findById(customerid) == null) {
			return ResponseEntity.notFound().build();
		}
		VehicleDto vehicle = vehicleClients.findById(vehicleid);
		if (vehicle == null) {
			return ResponseEntity.notFound().build();
		}
		booking.setBookingDate(LocalDate.now());
		booking.setCustomerid(customerid);
		booking.setVehicleid(vehicleid);
		if (booking.getTotalAmount() == null) {
			booking.setTotalAmount(calculateDurationAmount(vehicle, booking.getDurationDays()));
		}
		Booking book = bookRepository.save(booking);
		bookingEventProducer.publishBookingCreated(book);
		return ResponseEntity.status(HttpStatus.CREATED).body(book);
	}

	private BigDecimal calculateDurationAmount(VehicleDto vehicle, int durationDays) {
		if (vehicle != null && vehicle.getDailyFee() > 0) {
			int days = Math.max(1, durationDays);
			return BigDecimal.valueOf(vehicle.getDailyFee()).multiply(BigDecimal.valueOf(days));
		}
		return BigDecimal.valueOf(25.00);
	}

	@GetMapping
	public List<Booking> findAll() {
		return bookRepository.findAll();
	}

	@GetMapping("/{id}")
	public Booking findById(@PathVariable("id") int id) {
		return bookRepository.findById(id).orElse(null);
	}

	@PutMapping("/{id}")
	public ResponseEntity<Booking> save(@PathVariable("id") int id, @RequestBody Booking book) {
		Booking book1 = bookRepository.findById(id).orElse(null);
		if (book1 != null) {
			book1.setDurationDays(book.getDurationDays());
			book1.setStatus(book.getStatus());
			if (book.getBookingDate() != null) {
				book1.setBookingDate(book.getBookingDate());
			}
			if (book.getTotalAmount() != null) {
				book1.setTotalAmount(book.getTotalAmount());
			} else if (book.getDurationDays() > 0) {
				try {
					VehicleDto vehicle = vehicleClients.findById(book1.getVehicleid());
					if (vehicle != null && vehicle.getDailyFee() > 0) {
						book1.setTotalAmount(calculateDurationAmount(vehicle, book.getDurationDays()));
					}
				} catch (Exception ignored) {
				}
			}
			Booking upbook = bookRepository.save(book1);
			if ("CANCELLED".equalsIgnoreCase(upbook.getStatus())) {
				bookingEventProducer.publishBookingCancelled(upbook);
			} else {
				bookingEventProducer.publishBookingUpdated(upbook);
			}
			return ResponseEntity.ok().body(upbook);
		} else {
			return ResponseEntity.notFound().build();
		}
	}

	@DeleteMapping("/{id}")
	public int delete(@PathVariable("id") int id) {
		Booking existing = findById(id);
		if (existing == null) {
			return 0;
		} else {
			bookRepository.deleteById(id);
			bookingEventProducer.publishBookingCancelled(existing);
			return 1;
		}
	}
}
