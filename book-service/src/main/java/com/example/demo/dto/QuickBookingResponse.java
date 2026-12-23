package com.example.demo.dto;

import java.math.BigDecimal;

public class QuickBookingResponse {
    private int bookingId;
    private String status;
    private BigDecimal totalAmount;
    private int etaMinutes;
    private String message;

    public QuickBookingResponse() {}

    public QuickBookingResponse(int bookingId, String status, BigDecimal totalAmount, int etaMinutes, String message) {
        this.bookingId = bookingId;
        this.status = status;
        this.totalAmount = totalAmount;
        this.etaMinutes = etaMinutes;
        this.message = message;
    }

    public int getBookingId() {
        return bookingId;
    }
    public void setBookingId(int bookingId) {
        this.bookingId = bookingId;
    }
    public String getStatus() {
        return status;
    }
    public void setStatus(String status) {
        this.status = status;
    }
    public BigDecimal getTotalAmount() {
        return totalAmount;
    }
    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }
    public int getEtaMinutes() {
        return etaMinutes;
    }
    public void setEtaMinutes(int etaMinutes) {
        this.etaMinutes = etaMinutes;
    }
    public String getMessage() {
        return message;
    }
    public void setMessage(String message) {
        this.message = message;
    }
}
