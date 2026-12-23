package com.example.demo.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.example.demo.dto.EstimateRequest;
import com.example.demo.dto.EstimateResponse;

@Service
public class FareCalculationService {

    @Value("${fare.currency:USD}")
    private String currency;

    @Value("${fare.rates.go.base:3.50}")
    private BigDecimal goBase;
    @Value("${fare.rates.go.per-km:1.25}")
    private BigDecimal goPerKm;
    @Value("${fare.rates.go.min-fare:8.00}")
    private BigDecimal goMinFare;

    @Value("${fare.rates.comfort.base:5.00}")
    private BigDecimal comfortBase;
    @Value("${fare.rates.comfort.per-km:1.85}")
    private BigDecimal comfortPerKm;
    @Value("${fare.rates.comfort.min-fare:12.00}")
    private BigDecimal comfortMinFare;

    @Value("${fare.rates.black.base:9.00}")
    private BigDecimal blackBase;
    @Value("${fare.rates.black.per-km:2.75}")
    private BigDecimal blackPerKm;
    @Value("${fare.rates.black.min-fare:20.00}")
    private BigDecimal blackMinFare;

    public String normalizeRideType(String rideType) {
        if (rideType == null) return "go";
        String normalized = rideType.trim().toLowerCase();
        if ("eco".equals(normalized)) return "go";
        if ("xl".equals(normalized)) return "black";
        return normalized;
    }

    public double calculateDistanceKm(String pickup, String dropoff) {
        int hash = Math.abs((pickup.trim().toLowerCase() + "->" + dropoff.trim().toLowerCase()).hashCode());
        double km = 3.0 + (hash % 170) / 10.0;
        return BigDecimal.valueOf(km).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    public int calculateEtaMinutes(double distanceKm) {
        return Math.max(3, (int) Math.round(distanceKm * 1.5 + 2));
    }

    public BigDecimal calculateFare(String rideType, double distanceKm) {
        String type = normalizeRideType(rideType);
        BigDecimal base;
        BigDecimal perKm;
        BigDecimal minFare;

        switch (type) {
            case "comfort":
                base = comfortBase;
                perKm = comfortPerKm;
                minFare = comfortMinFare;
                break;
            case "black":
                base = blackBase;
                perKm = blackPerKm;
                minFare = blackMinFare;
                break;
            case "go":
            default:
                base = goBase;
                perKm = goPerKm;
                minFare = goMinFare;
                break;
        }

        BigDecimal dist = BigDecimal.valueOf(distanceKm);
        BigDecimal calculated = base.add(perKm.multiply(dist));
        if (calculated.compareTo(minFare) < 0) {
            calculated = minFare;
        }
        return calculated.setScale(2, RoundingMode.HALF_UP);
    }

    public EstimateResponse createEstimate(EstimateRequest req) {
        double distanceKm = calculateDistanceKm(req.getPickup(), req.getDropoff());
        int eta = calculateEtaMinutes(distanceKm);
        BigDecimal fare = calculateFare(req.getRideType(), distanceKm);
        String estimateId = UUID.randomUUID().toString();
        return new EstimateResponse(estimateId, fare, currency, eta, distanceKm);
    }
}
