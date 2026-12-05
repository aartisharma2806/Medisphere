package com.medisphere.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Service integrating Resend transactional email API for automated staff invitations
 * and password setup dispatch. Supports dev fallback when API key or domain is unverified.
 */
@Service
public class ResendEmailService {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailService.class);
    private static final String RESEND_API_URL = "https://api.resend.com/emails";

    @Value("${resend.api.key:}")
    private String resendApiKey;

    @Value("${resend.from.email:onboarding@resend.dev}")
    private String resendFromEmail;

    @Value("${resend.from.name:MediSphere Hospital Administration}")
    private String resendFromName;

    @Value("${medisphere.app.url:http://localhost:5173}")
    private String appUrl;

    private final ObjectMapper objectMapper;
    private volatile HttpClient httpClient;

    public ResendEmailService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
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

    /**
     * Represents the outcome of an invitation email dispatch attempt.
     */
    public record EmailDispatchResult(
            boolean success,
            String messageId,
            boolean isDevMode,
            String deliveryNote
    ) {}

    /**
     * Sends a personalized, branded staff invitation email via Resend.
     */
    public EmailDispatchResult sendStaffInvitation(
            String toPersonalEmail,
            String fullName,
            String role,
            String department,
            String officialLoginId,
            String invitationLink) {

        String subject = "Welcome to MediSphere — Your Staff Account Is Ready";
        String htmlContent = buildPersonalizedHtmlTemplate(fullName, role, department, officialLoginId, invitationLink);

        // Check if production Resend API is configured
        if (!isResendConfigured()) {
            log.info("""
                ================================================================================
                [DEV MODE EMAIL DISPATCH — RESEND_API_KEY NOT CONFIGURED]
                To: {} ({})
                Subject: {}
                Official Login ID: {}
                Role / Dept: {} / {}
                Password Setup Link: {}
                ================================================================================
                """, toPersonalEmail, fullName, subject, officialLoginId, role, department, invitationLink);

            return new EmailDispatchResult(
                    true,
                    "dev-simulated-" + System.currentTimeMillis(),
                    true,
                    "Development Mode: RESEND_API_KEY is not configured. Invitation details logged to server console."
            );
        }

        try {
            String senderAddress = String.format("%s <%s>", resendFromName, resendFromEmail);

            Map<String, Object> payload = new HashMap<>();
            payload.put("from", senderAddress);
            payload.put("to", List.of(toPersonalEmail));
            payload.put("subject", subject);
            payload.put("html", htmlContent);

            String requestBody = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(RESEND_API_URL))
                    .header("Authorization", "Bearer " + resendApiKey.trim())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .timeout(Duration.ofSeconds(15))
                    .build();

            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                String messageId = root.has("id") ? root.get("id").asText() : "resend-ok";
                log.info("Successfully dispatched Resend invitation to {} (messageId: {})", toPersonalEmail, messageId);
                return new EmailDispatchResult(true, messageId, false, "Invitation sent successfully via Resend.");
            } else {
                log.warn("Resend API rejected email dispatch to {} with status {}: {}", toPersonalEmail, response.statusCode(), response.body());
                return new EmailDispatchResult(
                        false,
                        null,
                        false,
                        "Resend error (" + response.statusCode() + "): Verify RESEND_FROM_EMAIL domain verification in Resend dashboard."
                );
            }
        } catch (Exception ex) {
            log.error("Failed to send invitation email to {}: {}", toPersonalEmail, ex.getMessage(), ex);
            return new EmailDispatchResult(false, null, false, "Email dispatch failed: " + ex.getMessage());
        }
    }

    public boolean isResendConfigured() {
        return resendApiKey != null &&
               !resendApiKey.isBlank() &&
               !resendApiKey.startsWith("your-") &&
               !resendApiKey.equalsIgnoreCase("placeholder");
    }

    /**
     * Generates a role-personalized responsive HTML email template for MediSphere staff.
     */
    private String buildPersonalizedHtmlTemplate(
            String fullName,
            String role,
            String department,
            String officialLoginId,
            String invitationLink) {

        String rolePrefix = "DOCTOR".equalsIgnoreCase(role) ? "Dr. " : "";
        String roleTitle = switch (role.toUpperCase()) {
            case "DOCTOR" -> "Doctor & Medical Specialist";
            case "LABORATORY_STAFF", "LAB_STAFF" -> "Laboratory Diagnostic Specialist";
            case "RECEPTIONIST" -> "Front Desk & Operations Administrator";
            default -> "Hospital Staff Member";
        };

        String workspaceHint = switch (role.toUpperCase()) {
            case "DOCTOR" -> "Access clinical consultation queues, patient EHR records, and digital prescriptions.";
            case "LABORATORY_STAFF", "LAB_STAFF" -> "Access laboratory specimen queues, test catalogs, and diagnostic investigations.";
            case "RECEPTIONIST" -> "Access patient intake, OPD queues, staff administration, and appointment dispatch.";
            default -> "Access your designated MediSphere workspace.";
        };

        String linkUrl = (invitationLink != null && !invitationLink.isBlank())
                ? invitationLink
                : (appUrl + "/auth/reset-password");

        return """
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to MediSphere</title>
          <style>
            body { margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; }
            .container { max-width: 580px; margin: 30px auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
            .header { background: #0f172a; padding: 28px; text-align: center; }
            .logo { font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; }
            .logo-cross { color: #38bdf8; margin-right: 6px; }
            .content { padding: 32px 28px; }
            .greeting { font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 12px 0; }
            .lead { font-size: 15px; line-height: 1.6; color: #475569; margin: 0 0 20px 0; }
            .credential-card { background: #f1f5f9; border-radius: 8px; padding: 18px; margin: 20px 0; border-left: 4px solid #0284c7; }
            .cred-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
            .cred-label { font-weight: 600; color: #64748b; }
            .cred-value { font-weight: 700; color: #0f172a; font-family: monospace; }
            .btn-container { text-align: center; margin: 30px 0; }
            .btn { display: inline-block; background: #0284c7; color: #ffffff !important; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 2px 4px rgba(2, 132, 199, 0.2); }
            .notice { font-size: 12px; color: #94a3b8; line-height: 1.5; margin-top: 24px; padding-top: 16px; border-top: 1px dashed #e2e8f0; }
            .footer { background: #f8fafc; padding: 18px 28px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo"><span class="logo-cross">+</span> MediSphere Healthcare</div>
            </div>
            <div class="content">
              <h1 class="greeting">Hello %s%s,</h1>
              <p class="lead">Welcome to the <strong>MediSphere Hospital Network</strong>. Your official staff profile has been provisioned by the Hospital Administration.</p>
              
              <div class="credential-card">
                <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; color: #0284c7; margin-bottom: 10px;">Official Credentials</div>
                <div style="margin-bottom: 8px; font-size: 13px;">
                  <span class="cred-label">Official MediSphere Login ID:</span><br/>
                  <span class="cred-value" style="font-size: 15px; color: #0284c7;">%s</span>
                </div>
                <div style="margin-bottom: 8px; font-size: 13px;">
                  <span class="cred-label">Assigned Role:</span> <strong>%s</strong>
                </div>
                <div style="font-size: 13px;">
                  <span class="cred-label">Department:</span> <strong>%s</strong>
                </div>
              </div>

              <p class="lead" style="font-size: 14px;">%s</p>

              <div class="btn-container">
                <a href="%s" class="btn" target="_blank">Set Your Password & Activate Account</a>
              </div>

              <div class="notice">
                <strong>Important Security Notice:</strong><br/>
                • This secure invitation link is time-sensitive and unique to your account.<br/>
                • MediSphere will never ask for your password via email or phone.<br/>
                • After activating your password, sign in at the official portal using your <strong>Official MediSphere Login ID</strong>.<br/>
                • If you did not expect this invitation, please contact hospital operations immediately.
              </div>
            </div>
            <div class="footer">
              MediSphere Hospital Administration • 100 Metro Health Parkway<br/>
              Support: operations@medisphere.health • Automated System Notification
            </div>
          </div>
        </body>
        </html>
        """.formatted(rolePrefix, fullName, officialLoginId, roleTitle, department, workspaceHint, linkUrl);
    }
}
