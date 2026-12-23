package com.example.demo.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class QuickBookingRequest {

    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = "^\\+?[0-9]{7,15}$", message = "Phone must be between 7 and 15 digits")
    private String phone;

    @NotBlank(message = "Email is required")
    @Email(message = "Valid email is required")
    private String email;

    @NotBlank(message = "Pickup location is required")
    private String pickup;

    @NotBlank(message = "Dropoff location is required")
    private String dropoff;

    @NotBlank(message = "Ride type is required")
    @Pattern(regexp = "^(?i)(go|comfort|black|eco|xl)$", message = "rideType must be one of go/comfort/black")
    private String rideType;

    public String getName() {
        return name;
    }
    public void setName(String name) {
        this.name = name;
    }
    public String getPhone() {
        return phone;
    }
    public void setPhone(String phone) {
        this.phone = phone;
    }
    public String getEmail() {
        return email;
    }
    public void setEmail(String email) {
        this.email = email;
    }
    public String getPickup() {
        return pickup;
    }
    public void setPickup(String pickup) {
        this.pickup = pickup;
    }
    public String getDropoff() {
        return dropoff;
    }
    public void setDropoff(String dropoff) {
        this.dropoff = dropoff;
    }
    public String getRideType() {
        return rideType;
    }
    public void setRideType(String rideType) {
        this.rideType = rideType;
    }
}
