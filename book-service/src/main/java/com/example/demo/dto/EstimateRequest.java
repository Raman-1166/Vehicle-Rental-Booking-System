package com.example.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class EstimateRequest {

    @NotBlank(message = "Pickup location is required")
    private String pickup;

    @NotBlank(message = "Dropoff location is required")
    private String dropoff;

    @NotBlank(message = "Ride type is required")
    @Pattern(regexp = "^(?i)(go|comfort|black|eco|xl)$", message = "rideType must be one of go/comfort/black")
    private String rideType;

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
