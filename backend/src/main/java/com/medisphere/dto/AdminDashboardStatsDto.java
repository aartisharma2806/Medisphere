package com.medisphere.dto;

import com.medisphere.entity.Staff;

import java.time.OffsetDateTime;
import java.util.List;

/**
 * Statistics and recent activity payload for hospital governance.
 */
public class AdminDashboardStatsDto {

    private long totalDoctors;
    private long totalReceptionists;
    private long totalLabStaff;
    private long totalPatients;
    private long activeStaff;
    private long inactiveStaff;
    private long totalStaff;
    private long pendingInvites;
    private List<RecentActivityDto> recentActivity;

    public AdminDashboardStatsDto() {
    }

    public AdminDashboardStatsDto(
            long totalDoctors,
            long totalReceptionists,
            long totalLabStaff,
            long totalPatients,
            long activeStaff,
            long inactiveStaff,
            long totalStaff,
            long pendingInvites,
            List<RecentActivityDto> recentActivity) {
        this.totalDoctors = totalDoctors;
        this.totalReceptionists = totalReceptionists;
        this.totalLabStaff = totalLabStaff;
        this.totalPatients = totalPatients;
        this.activeStaff = activeStaff;
        this.inactiveStaff = inactiveStaff;
        this.totalStaff = totalStaff;
        this.pendingInvites = pendingInvites;
        this.recentActivity = recentActivity;
    }

    public long getTotalDoctors() {
        return totalDoctors;
    }

    public void setTotalDoctors(long totalDoctors) {
        this.totalDoctors = totalDoctors;
    }

    public long getTotalReceptionists() {
        return totalReceptionists;
    }

    public void setTotalReceptionists(long totalReceptionists) {
        this.totalReceptionists = totalReceptionists;
    }

    public long getTotalLabStaff() {
        return totalLabStaff;
    }

    public void setTotalLabStaff(long totalLabStaff) {
        this.totalLabStaff = totalLabStaff;
    }

    public long getTotalPatients() {
        return totalPatients;
    }

    public void setTotalPatients(long totalPatients) {
        this.totalPatients = totalPatients;
    }

    public long getActiveStaff() {
        return activeStaff;
    }

    public void setActiveStaff(long activeStaff) {
        this.activeStaff = activeStaff;
    }

    public long getInactiveStaff() {
        return inactiveStaff;
    }

    public void setInactiveStaff(long inactiveStaff) {
        this.inactiveStaff = inactiveStaff;
    }

    public long getTotalStaff() {
        return totalStaff;
    }

    public void setTotalStaff(long totalStaff) {
        this.totalStaff = totalStaff;
    }

    public long getPendingInvites() {
        return pendingInvites;
    }

    public void setPendingInvites(long pendingInvites) {
        this.pendingInvites = pendingInvites;
    }

    public List<RecentActivityDto> getRecentActivity() {
        return recentActivity;
    }

    public void setRecentActivity(List<RecentActivityDto> recentActivity) {
        this.recentActivity = recentActivity;
    }

    public static class RecentActivityDto {
        private String staffId;
        private String name;
        private String role;
        private String department;
        private String action;
        private OffsetDateTime timestamp;

        public RecentActivityDto() {
        }

        public RecentActivityDto(Staff staff, String action) {
            this.staffId = staff.getStaffId();
            this.name = staff.getUser() != null
                    ? (staff.getUser().getFirstName() + " " + staff.getUser().getLastName()).trim()
                    : staff.getStaffId();
            this.role = staff.getRole().name();
            this.department = staff.getDepartment();
            this.action = action;
            this.timestamp = staff.getUpdatedAt() != null ? staff.getUpdatedAt() : staff.getCreatedAt();
        }

        public String getStaffId() {
            return staffId;
        }

        public void setStaffId(String staffId) {
            this.staffId = staffId;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public String getDepartment() {
            return department;
        }

        public void setDepartment(String department) {
            this.department = department;
        }

        public String getAction() {
            return action;
        }

        public void setAction(String action) {
            this.action = action;
        }

        public OffsetDateTime getTimestamp() {
            return timestamp;
        }

        public void setTimestamp(OffsetDateTime timestamp) {
            this.timestamp = timestamp;
        }
    }
}
