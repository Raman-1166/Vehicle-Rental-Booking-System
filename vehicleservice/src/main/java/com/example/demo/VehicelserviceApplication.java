package com.example.demo;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.context.annotation.Bean;

import com.example.demo.dao.VehicleRepository;
import com.example.demo.model.Vehicle;

@SpringBootApplication
@EnableDiscoveryClient
public class VehicelserviceApplication {

	public static void main(String[] args) {
		SpringApplication.run(VehicelserviceApplication.class, args);
	}

	@Bean
	CommandLineRunner seedVehicles(VehicleRepository repository) {
		return args -> {
			if (repository.count() == 0) {
				Vehicle go = new Vehicle();
				go.setVehicleName("Neo Go");
				go.setModel("Model G");
				go.setType("go");
				go.setDailyFee(50);
				repository.save(go);

				Vehicle comfort = new Vehicle();
				comfort.setVehicleName("Neo Comfort");
				comfort.setModel("Model C");
				comfort.setType("comfort");
				comfort.setDailyFee(80);
				repository.save(comfort);

				Vehicle black = new Vehicle();
				black.setVehicleName("Neo Black");
				black.setModel("Model B");
				black.setType("black");
				black.setDailyFee(150);
				repository.save(black);

				System.out.println("Seeded 3 initial vehicles: go, comfort, black");
			}
		};
	}
}
