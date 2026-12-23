package com.example.demo.clients;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.example.demo.dto.VehicleDto;

@FeignClient("vehicleservice")
public interface VehicleClient {
	@GetMapping("/vehicles/{id}")
	public VehicleDto findById(@PathVariable("id") int id);

	@GetMapping("/vehicles")
	public List<VehicleDto> findAll();
}
