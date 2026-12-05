package com.medisphere;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medisphere.entity.UserRole;
import com.medisphere.service.SupabaseAuthAdminClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Flow;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for SupabaseAuthAdminClient verifying strict action_link enforcement,
 * server-side app_metadata assignment, no fake URL fallback, and compensating cleanup behavior.
 */
class SupabaseAuthAdminClientTest {

    private ObjectMapper objectMapper;
    private HttpClient mockHttpClient;
    private SupabaseAuthAdminClient client;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        mockHttpClient = mock(HttpClient.class);
        client = new SupabaseAuthAdminClient(
                objectMapper,
                mockHttpClient,
                "https://medisphere-test.supabase.co",
                "service-role-test-key",
                "http://localhost:5173"
        );
    }

    @SuppressWarnings("unchecked")
    private HttpResponse<String> buildMockResponse(int statusCode, String body) {
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(statusCode);
        when(response.body()).thenReturn(body);
        return response;
    }

    private String readBody(HttpRequest request) {
        if (request.bodyPublisher().isEmpty()) {
            return "";
        }
        List<ByteBuffer> chunks = new ArrayList<>();
        request.bodyPublisher().get().subscribe(new Flow.Subscriber<>() {
            @Override
            public void onSubscribe(Flow.Subscription subscription) {
                subscription.request(Long.MAX_VALUE);
            }

            @Override
            public void onNext(ByteBuffer item) {
                chunks.add(item);
            }

            @Override
            public void onError(Throwable throwable) {
            }

            @Override
            public void onComplete() {
            }
        });
        int total = chunks.stream().mapToInt(ByteBuffer::remaining).sum();
        byte[] bytes = new byte[total];
        int offset = 0;
        for (ByteBuffer buf : chunks) {
            int rem = buf.remaining();
            buf.get(bytes, offset, rem);
            offset += rem;
        }
        return new String(bytes);
    }

    @Test
    @DisplayName("createAndInviteStaffAccount returns real action_link and assigns server-side app_metadata role")
    @SuppressWarnings("unchecked")
    void createStaffAssignsServerSideAppMetadataAndReturnsRealLink() throws Exception {
        UUID createdId = UUID.randomUUID();
        String realLink = "https://medisphere-test.supabase.co/auth/v1/verify?token=tok123&type=invite";
        HttpResponse<String> genRes = buildMockResponse(200, "{\"id\":\"" + createdId + "\",\"action_link\":\"" + realLink + "\"}");
        HttpResponse<String> putRes = buildMockResponse(200, "{\"id\":\"" + createdId + "\",\"app_metadata\":{\"role\":\"DOCTOR\"}}");

        when(mockHttpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(genRes, putRes);

        SupabaseAuthAdminClient.SupabaseInviteResult result = client.createAndInviteStaffAccount(
                "elena.doctor@medisphere.com", "Elena", "Rostova", UserRole.DOCTOR, "DOC-101", "Cardiology");

        assertEquals(createdId, result.userId());
        assertEquals(realLink, result.actionLink());

        ArgumentCaptor<HttpRequest> reqCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockHttpClient, times(2)).send(reqCaptor.capture(), any());

        HttpRequest generateReq = reqCaptor.getAllValues().get(0);
        assertEquals("POST", generateReq.method());
        assertTrue(generateReq.uri().toString().endsWith("/auth/v1/admin/generate_link"));

        HttpRequest updateReq = reqCaptor.getAllValues().get(1);
        assertEquals("PUT", updateReq.method());
        assertTrue(updateReq.uri().toString().endsWith("/auth/v1/admin/users/" + createdId));
        JsonNode updateJson = objectMapper.readTree(readBody(updateReq));
        assertEquals("DOCTOR", updateJson.path("app_metadata").path("role").asText());
        assertEquals("DOC-101", updateJson.path("app_metadata").path("staff_id").asText());
        assertEquals("elena.doctor@medisphere.com", updateJson.path("app_metadata").path("staff_login_id").asText());
    }

    @Test
    @DisplayName("createAndInviteStaffAccount never returns localhost fallback when action_link is absent and rolls back user")
    @SuppressWarnings("unchecked")
    void missingActionLinkThrowsAndCleansUpCreatedUser() throws Exception {
        UUID createdId = UUID.randomUUID();
        HttpResponse<String> genRes = buildMockResponse(200, "{\"id\":\"" + createdId + "\"}");
        HttpResponse<String> delRes = buildMockResponse(200, "{}");

        when(mockHttpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(genRes, delRes);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                client.createAndInviteStaffAccount(
                        "no.link@medisphere.com", "No", "Link", UserRole.RECEPTIONIST, "REC-202", "Front Desk"));

        assertTrue(ex.getMessage().contains("action_link"));
        ArgumentCaptor<HttpRequest> reqCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockHttpClient, times(2)).send(reqCaptor.capture(), any());
        assertEquals("DELETE", reqCaptor.getAllValues().get(1).method());
        assertTrue(reqCaptor.getAllValues().get(1).uri().toString().endsWith("/auth/v1/admin/users/" + createdId));
    }

    @Test
    @DisplayName("createAndInviteStaffAccount fails explicitly on generate_link HTTP error without fallback URL")
    @SuppressWarnings("unchecked")
    void generateLinkErrorThrowsWithoutFallback() throws Exception {
        HttpResponse<String> errRes = buildMockResponse(500, "{\"error\":\"internal\"}");
        when(mockHttpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(errRes);

        IllegalStateException ex = assertThrows(IllegalStateException.class, () ->
                client.createAndInviteStaffAccount(
                        "err@medisphere.com", "Err", "Case", UserRole.LABORATORY_STAFF, "LAB-303", "Pathology"));

        assertTrue(ex.getMessage().contains("generate_link"));
        verify(mockHttpClient, times(1)).send(any(), any());
    }

    @Test
    @DisplayName("Failed PUT app_metadata rolls back created auth user via DELETE")
    @SuppressWarnings("unchecked")
    void failedAppMetadataUpdateRollsBackUser() throws Exception {
        UUID createdId = UUID.randomUUID();
        String realLink = "https://medisphere-test.supabase.co/auth/v1/verify?token=tok&type=invite";
        HttpResponse<String> genRes = buildMockResponse(200, "{\"id\":\"" + createdId + "\",\"action_link\":\"" + realLink + "\"}");
        HttpResponse<String> putErr = buildMockResponse(500, "{\"error\":\"metadata update failed\"}");
        HttpResponse<String> delRes = buildMockResponse(200, "{}");

        when(mockHttpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(genRes, putErr, delRes);

        assertThrows(IllegalStateException.class, () ->
                client.createAndInviteStaffAccount(
                        "meta.fail@medisphere.com", "Meta", "Fail", UserRole.DOCTOR, "DOC-404", "Neurology"));

        ArgumentCaptor<HttpRequest> reqCaptor = ArgumentCaptor.forClass(HttpRequest.class);
        verify(mockHttpClient, times(3)).send(reqCaptor.capture(), any());
        assertEquals("DELETE", reqCaptor.getAllValues().get(2).method());
    }

    @Test
    @DisplayName("deleteAuthUser returns true on 200/404 and false on server error or IOException")
    @SuppressWarnings("unchecked")
    void deleteAuthUserReportsOutcomeExplicitly() throws Exception {
        UUID uid = UUID.randomUUID();
        HttpResponse<String> okRes = buildMockResponse(200, "{}");
        HttpResponse<String> notFoundRes = buildMockResponse(404, "{}");
        HttpResponse<String> errRes = buildMockResponse(500, "{\"error\":\"boom\"}");

        when(mockHttpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(okRes)
                .thenReturn(notFoundRes)
                .thenReturn(errRes)
                .thenThrow(new IOException("network timeout"));

        assertTrue(client.deleteAuthUser(uid));
        assertTrue(client.deleteAuthUser(uid));
        assertFalse(client.deleteAuthUser(uid));
        assertFalse(client.deleteAuthUser(uid));
    }

    @Test
    @DisplayName("syncStaffAppMetadata pushes updated role to Supabase Auth when configured and skips cleanly when unconfigured")
    @SuppressWarnings("unchecked")
    void syncStaffAppMetadataUpdatesWhenConfiguredAndSkipsOtherwise() throws Exception {
        UUID uid = UUID.randomUUID();
        HttpResponse<String> putOk = buildMockResponse(200, "{\"id\":\"" + uid + "\"}");
        when(mockHttpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(putOk);

        assertTrue(client.syncStaffAppMetadata(uid, UserRole.RECEPTIONIST, "REC-101", "emp@medisphere.com", "Front Desk"));
        verify(mockHttpClient, times(1)).send(any(HttpRequest.class), any());

        SupabaseAuthAdminClient unconfiguredClient = new SupabaseAuthAdminClient(
                objectMapper,
                mockHttpClient,
                "https://placeholder-project.supabase.co",
                "",
                "http://localhost:5173"
        );
        assertFalse(unconfiguredClient.syncStaffAppMetadata(uid, UserRole.DOCTOR, "DOC-101", "emp@medisphere.com", "Cardiology"));
    }
}
