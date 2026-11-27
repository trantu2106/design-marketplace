package com.designmarketplace;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class DesignMarketplaceApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	private final ObjectMapper objectMapper = new ObjectMapper();

	@Test
	void contextLoads() {
	}

	@Test
	void registeredAccountCanAuthenticateAndAccessCurrentAccount() throws Exception {
		String registerBody = """
				{
					"username": "auth-flow-test",
					"password": "test-password-123",
					"email": "auth-flow-test@example.com"
				}
				""";

		String responseBody = mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content(registerBody))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();

		JsonNode response = objectMapper.readTree(responseBody);
		String accessToken = response.path("accessToken").asText();

		mockMvc.perform(get("/api/auth/me")
						.header("Authorization", "Bearer " + accessToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.username").value("auth-flow-test"));

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"username": "auth-flow-test",
									"password": "test-password-123"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.account.username").value("auth-flow-test"));
	}

	@Test
	void accountProfileCanBeUpdatedAndUsernameCanOnlyChangeOnce() throws Exception {
		String registerResponse = mockMvc.perform(post("/api/auth/register")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"username": "profile-update-test",
									"password": "test-password-123"
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		String accessToken = objectMapper.readTree(registerResponse).path("accessToken").asText();

		String updateResponse = mockMvc.perform(put("/api/auth/me")
						.header("Authorization", "Bearer " + accessToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"username": "profile-updated-test",
									"fullName": "Test Customer",
									"email": "profile-update@example.com",
									"phone": "0912345678",
									"gender": "OTHER",
									"dateOfBirth": "1998-06-15"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.account.username").value("profile-updated-test"))
				.andExpect(jsonPath("$.account.usernameChangeAvailable").value(false))
				.andExpect(jsonPath("$.account.gender").value("OTHER"))
				.andExpect(jsonPath("$.account.dateOfBirth").value("1998-06-15"))
				.andReturn()
				.getResponse()
				.getContentAsString();
		String updatedToken = objectMapper.readTree(updateResponse).path("accessToken").asText();

		mockMvc.perform(get("/api/auth/me")
						.header("Authorization", "Bearer " + updatedToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.fullName").value("Test Customer"));

		mockMvc.perform(put("/api/auth/me")
						.header("Authorization", "Bearer " + updatedToken)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"username": "second-username-change"
								}
								"""))
				.andExpect(status().isConflict());
	}
}
