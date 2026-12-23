package com.example.demo.clients;

import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.example.demo.dto.CustomerDto;

@FeignClient("customerservice")
public interface CustomerClients {
	@GetMapping("/customers/{id}")
	public CustomerDto findById(@PathVariable("id") int id);

	@GetMapping("/customers")
	public List<CustomerDto> findAll();

	@PostMapping("/customers")
	public CustomerDto save(@RequestBody CustomerDto customer);
}
