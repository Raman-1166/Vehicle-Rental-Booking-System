package com.example.demo;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
	"eureka.client.enabled=false",
	"spring.kafka.admin.auto-create=false",
	"spring.kafka.listener.auto-startup=false"
})
class PaymentserviceApplicationTests {

	@Test
	void contextLoads() {
	}

}
