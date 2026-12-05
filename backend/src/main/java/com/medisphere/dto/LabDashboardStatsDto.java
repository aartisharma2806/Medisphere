package com.medisphere.dto;

import java.util.List;

/**
 * Aggregated KPI metrics, operational queues, and activity feeds for the Laboratory Dashboard.
 */
public class LabDashboardStatsDto {

    private long totalRequests;
    private long samplesAwaitingCollection;
    private long testsInProgress;
    private long reportsCompleted;
    private long criticalFlags;

    private List<LabReportResponseDto> todayRequests;
    private List<LabReportResponseDto> pendingCollection;
    private List<LabReportResponseDto> recentlyCompleted;

    public LabDashboardStatsDto() {
    }

    public long getTotalRequests() {
        return totalRequests;
    }

    public void setTotalRequests(long totalRequests) {
        this.totalRequests = totalRequests;
    }

    public long getSamplesAwaitingCollection() {
        return samplesAwaitingCollection;
    }

    public void setSamplesAwaitingCollection(long samplesAwaitingCollection) {
        this.samplesAwaitingCollection = samplesAwaitingCollection;
    }

    public long getTestsInProgress() {
        return testsInProgress;
    }

    public void setTestsInProgress(long testsInProgress) {
        this.testsInProgress = testsInProgress;
    }

    public long getReportsCompleted() {
        return reportsCompleted;
    }

    public void setReportsCompleted(long reportsCompleted) {
        this.reportsCompleted = reportsCompleted;
    }

    public long getCriticalFlags() {
        return criticalFlags;
    }

    public void setCriticalFlags(long criticalFlags) {
        this.criticalFlags = criticalFlags;
    }

    public List<LabReportResponseDto> getTodayRequests() {
        return todayRequests;
    }

    public void setTodayRequests(List<LabReportResponseDto> todayRequests) {
        this.todayRequests = todayRequests;
    }

    public List<LabReportResponseDto> getPendingCollection() {
        return pendingCollection;
    }

    public void setPendingCollection(List<LabReportResponseDto> pendingCollection) {
        this.pendingCollection = pendingCollection;
    }

    public List<LabReportResponseDto> getRecentlyCompleted() {
        return recentlyCompleted;
    }

    public void setRecentlyCompleted(List<LabReportResponseDto> recentlyCompleted) {
        this.recentlyCompleted = recentlyCompleted;
    }
}

