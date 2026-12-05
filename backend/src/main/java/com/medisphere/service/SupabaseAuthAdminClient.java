package com.medisphere.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.entity.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Server-side client for Supabase Auth Admin API operations required during staff provisioning.
 */
@Component
public class SupabaseAuthAdminClient {

    private static final Logger log = LoggerFactory.getLogger(SupabaseAuthAdminClient.class);

    public record SupabaseInviteResult(UUID userId, String actionLink) {
    }

    private final ObjectMapper objectMapper;
    private volatile HttpClient httpClient;

    @Value("${supabase.project.url:https://yvdibdxbkjzydzdcbddh.supabase.co}")
    private String supabaseProjectUrl;

    @Value("${supabase.service.role.key:${SUPABASE_SERVICE_ROLE_KEY:}}")
    private String supabaseServiceRoleKey;

    @Value("${medisphere.app.url:http://localhost:5173}")
    private String appUrl;

    @org.springframework.beans.factory.annotation.Autowired
    public SupabaseAuthAdminClient(ObjectMapper objectMapper) {
        this(
                objectMapper,
                null,
                null,
                null,
                null
        );
    }

    public SupabaseAuthAdminClient(
            ObjectMapper objectMapper,
            HttpClient httpClient,
            String supabaseProjectUrl,
            String supabaseServiceRoleKey,
            String appUrl) {
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        if (supabaseProjectUrl != null) {
            this.supabaseProjectUrl = supabaseProjectUrl;
        }
        if (supabaseServiceRoleKey != null) {
            this.supabaseServiceRoleKey = supabaseServiceRoleKey;
        }
        if (appUrl != null) {
            this.appUrl = appUrl;
        }
    }

    private HttpClient getHttpClient() {
        HttpClient client = this.httpClient;
        if (client == null) {
            synchronized (this) {
                client = this.httpClient;
                if (client == null) {
                    client = HttpClient.newBuilder()
                            .connectTimeout(Duration.ofSeconds(10))
                            .build();
                    this.httpClient = client;
                }
            }
        }
        return client;
    }

    public boolean isConfigured() {
        return supabaseProjectUrl != null
                && !supabaseProjectUrl.isBlank()
                && !supabaseProjectUrl.contains("placeholder.supabase.co")
                && !supabaseProjectUrl.contains("placeholder-project.supabase.co")
                && supabaseServiceRoleKey != null
                && !supabaseServiceRoleKey.isBlank()
                && !supabaseServiceRoleKey.startsWith("your-");
    }

    /**
     * Provisions a real Supabase Auth user account, assigns server-side app_metadata role claims,
     * and generates an invite action link for a staff member.
     * Fails closed with IllegalStateException if Supabase Auth Admin is unconfigured or errors.
     */
    public SupabaseInviteResult createAndInviteStaffAccount(
            String officialLoginId,
            String firstName,
            String lastName,
            UserRole role,
            String staffId,
            String department) {

        ensureConfigured();

        try {
            SupabaseInviteResult linkResult = callGenerateLink(
                    "invite", officialLoginId, firstName, lastName, role, staffId, department, true
            );
            try {
                updateUserAppMetadata(linkResult.userId(), role, staffId, officialLoginId, department);
            } catch (RuntimeException ex) {
                boolean cleaned = deleteAuthUser(linkResult.userId());
                if (!cleaned) {
                    throw new IllegalStateException(
                            "Failed to assign server-side Supabase app_metadata for '" + officialLoginId
                                    + "' and compensating cleanup of auth user " + linkResult.userId()
                                    + " also failed: " + ex.getMessage(),
                            ex
                    );
                }
                throw ex;
            }
            return linkResult;
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed to provision Supabase Auth account for staff login '" + officialLoginId + "': " + ex.getMessage(),
                    ex
            );
        }
    }

    /**
     * Generates a fresh Supabase Auth action link for an existing staff account when resending an invitation.
     * Fails explicitly if no real tokenized action_link is returned.
     */
    public String generateResendActionLink(
            String officialLoginId,
            String firstName,
            String lastName,
            UserRole role,
            String staffId,
            String department) {

        ensureConfigured();

        IllegalStateException inviteFailure = null;
        try {
            SupabaseInviteResult inviteResult = callGenerateLink(
                    "invite", officialLoginId, firstName, lastName, role, staffId, department, false
            );
            updateUserAppMetadata(inviteResult.userId(), role, staffId, officialLoginId, department);
            return inviteResult.actionLink();
        } catch (IllegalStateException ex) {
            inviteFailure = ex;
            log.warn("Supabase generate_link (invite) failed on resend for {}; trying recovery: {}",
                    officialLoginId, ex.getMessage());
        } catch (Exception ex) {
            inviteFailure = new IllegalStateException(ex.getMessage(), ex);
            log.warn("Supabase generate_link (invite) errored on resend for {}; trying recovery: {}",
                    officialLoginId, ex.getMessage());
        }

        try {
            SupabaseInviteResult recoveryResult = callGenerateLink(
                    "recovery", officialLoginId, firstName, lastName, role, staffId, department, false
            );
            updateUserAppMetadata(recoveryResult.userId(), role, staffId, officialLoginId, department);
            return recoveryResult.actionLink();
        } catch (IllegalStateException ex) {
            throw new IllegalStateException(
                    "Failed to generate Supabase invitation/recovery link for '" + officialLoginId + "': " + ex.getMessage(),
                    ex
            );
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed to generate Supabase invitation link for '" + officialLoginId + "': " + inviteFailure.getMessage(),
                    ex
            );
        }
    }

    /**
     * Compensating cleanup: removes a newly created Supabase Auth user if local DB persistence fails.
     *
     * @return true when deleted or already absent; false if cleanup failed and manual cleanup is required.
     */
    public boolean deleteAuthUser(UUID userId) {
        if (userId == null) {
            return true;
        }
        if (!isConfigured()) {
            log.error("CRITICAL: Cannot rollback Supabase Auth user {} because Supabase Admin API is not configured.", userId);
            return false;
        }
        try {
            String cleanUrl = normalizeProjectUrl();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(cleanUrl + "/auth/v1/admin/users/" + userId))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .DELETE()
                    .timeout(Duration.ofSeconds(10))
                    .build();
            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 404) {
                log.info("Supabase Auth user {} was already absent during rollback.", userId);
                return true;
            }
            if (response.statusCode() >= 400) {
                log.error("CRITICAL: Failed to rollback Supabase Auth user {}: status {} body {}",
                        userId, response.statusCode(), response.body());
                return false;
            }
            log.info("Rolled back orphaned Supabase Auth user {}", userId);
            return true;
        } catch (Exception ex) {
            log.error("CRITICAL: Error during compensating deletion of Supabase Auth user {}: {}",
                    userId, ex.getMessage(), ex);
            return false;
        }
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new IllegalStateException(
                    "Supabase Auth Admin API is not configured. Configure supabase.project.url and supabase.service.role.key before provisioning staff."
            );
        }
    }

    private SupabaseInviteResult callGenerateLink(
            String type,
            String officialLoginId,
            String firstName,
            String lastName,
            UserRole role,
            String staffId,
            String department,
            boolean deleteUserIfActionLinkMissing) throws Exception {

        String cleanUrl = normalizeProjectUrl();
        String endpoint = cleanUrl + "/auth/v1/admin/generate_link";

        Map<String, Object> payload = new HashMap<>();
        payload.put("type", type);
        payload.put("email", officialLoginId);
        payload.put("data", buildUserMetadata(firstName, lastName, role, staffId, officialLoginId, department));

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .header("Content-Type", "application/json")
                .header("apikey", supabaseServiceRoleKey)
                .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .timeout(Duration.ofSeconds(15))
                .build();

        HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException(
                    "Supabase generate_link (" + type + ") failed for '" + officialLoginId
                            + "' with status " + response.statusCode() + ": " + response.body()
            );
        }

        JsonNode root = objectMapper.readTree(response.body());
        UUID userId = extractUserId(root);
        if (userId == null) {
            throw new IllegalStateException("Supabase generate_link response did not include a valid user UUID.");
        }
        String actionLink = extractActionLink(root);
        if (!isValidActionLink(actionLink)) {
            String cleanupNotice = "";
            if (deleteUserIfActionLinkMissing && !deleteAuthUser(userId)) {
                cleanupNotice = " (Warning: compensating deletion of auth user " + userId + " also failed.)";
            }
            throw new IllegalStateException(
                    "Supabase generate_link (" + type + ") did not return a valid tokenized action_link for '"
                            + officialLoginId + "'." + cleanupNotice
            );
        }
        return new SupabaseInviteResult(userId, actionLink.trim());
    }

    /**
     * Synchronizes updated server-managed app_metadata (role, department, staff identifiers)
     * to Supabase Auth when the Admin API is configured.
     *
     * @return true if synchronized with Supabase Auth; false if Auth Admin API is unconfigured.
     */
    public boolean syncStaffAppMetadata(
            UUID userId,
            UserRole role,
            String staffId,
            String officialLoginId,
            String department) {
        if (userId == null || !isConfigured()) {
            return false;
        }
        updateUserAppMetadata(userId, role, staffId, officialLoginId, department);
        return true;
    }

    private void updateUserAppMetadata(
            UUID userId,
            UserRole role,
            String staffId,
            String officialLoginId,
            String department) {
        try {
            String cleanUrl = normalizeProjectUrl();
            String endpoint = cleanUrl + "/auth/v1/admin/users/" + userId;

            Map<String, Object> appMetadata = new HashMap<>();
            appMetadata.put("role", role.name());
            appMetadata.put("staff_id", staffId);
            appMetadata.put("staff_login_id", officialLoginId);
            appMetadata.put("department", department);

            Map<String, Object> payload = Map.of("app_metadata", appMetadata);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .header("Content-Type", "application/json")
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .PUT(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .timeout(Duration.ofSeconds(15))
                    .build();

            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException(
                        "Supabase Admin update app_metadata failed for user " + userId
                                + " with status " + response.statusCode() + ": " + response.body()
                );
            }
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Failed to update server-side Supabase app_metadata for user " + userId + ": " + ex.getMessage(),
                    ex
            );
        }
    }

    private boolean isValidActionLink(String actionLink) {
        if (actionLink == null || actionLink.isBlank()) {
            return false;
        }
        String lower = actionLink.trim().toLowerCase();
        return (lower.startsWith("http://") || lower.startsWith("https://"))
                && !lower.contains("/auth/reset-password?email=");
    }

    private Map<String, Object> buildUserMetadata(
            String firstName,
            String lastName,
            UserRole role,
            String staffId,
            String officialLoginId,
            String department) {
        Map<String, Object> userData = new HashMap<>();
        userData.put("first_name", firstName);
        userData.put("last_name", lastName);
        userData.put("role", role.name());
        userData.put("staff_id", staffId);
        userData.put("staff_login_id", officialLoginId);
        userData.put("department", department);
        return userData;
    }

    private UUID extractUserId(JsonNode root) {
        String idText = null;
        if (root.hasNonNull("id")) {
            idText = root.get("id").asText();
        } else if (root.has("user") && root.get("user").hasNonNull("id")) {
            idText = root.get("user").get("id").asText();
        }
        if (idText == null || idText.isBlank()) {
            return null;
        }
        try {
            return UUID.fromString(idText.trim());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private String extractActionLink(JsonNode root) {
        if (root.hasNonNull("action_link")) {
            return root.get("action_link").asText();
        }
        if (root.has("properties") && root.get("properties").hasNonNull("action_link")) {
            return root.get("properties").get("action_link").asText();
        }
        return null;
    }

    private String normalizeProjectUrl() {
        return supabaseProjectUrl.endsWith("/")
                ? supabaseProjectUrl.substring(0, supabaseProjectUrl.length() - 1)
                : supabaseProjectUrl;
    }
}

