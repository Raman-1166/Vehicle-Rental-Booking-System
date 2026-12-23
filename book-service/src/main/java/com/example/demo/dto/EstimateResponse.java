package com.example.demo.dto;

import java.math.BigDecimal;

public class EstimateResponse {
    private String estimateId;
    private BigDecimal fare;
    private String currency;
    private int etaMinutes;
    private double distanceKm;

    public EstimateResponse() {}

    public EstimateResponse(String estimateId, BigDecimal fare, String currency, int etaMinutes, double distanceKm) {
        this.estimateId = estimateId;
        this.fare = fare;
        this.currency = currency;
        this.etaMinutes = etaMinutes;
        this.distanceKm = distanceKm;
    }

    public String getEstimateId() {
        return estimateId;
    }
    public void setEstimateId(String estimateId) {
        this.estimateId = estimateId;
    }
    public BigDecimal getFare() {
        return fare;
    }
    public void setFare(BigDecimal fare) {
        this.fare = fare;
    }
    public String getCurrency() {
        return currency;
    }
    public void setCurrency(String currency) {
        this.currency = currency;
    }
    public int getEtaMinutes() {
        return etaMinutes;
    }
    public void setEtaMinutes(int etaMinutes) {
        this.etaMinutes = etaMinutes;
    }
    public double getDistanceKm() {
        return distanceKm;
    }
    public void setDistanceKm(double distanceKm) {
        this.distanceKm = distanceKm;
    }
}
