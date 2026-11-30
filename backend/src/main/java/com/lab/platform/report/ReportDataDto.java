package com.lab.platform.report;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ReportDataDto {
    private String reportType;
    private String title;
    private List<String> headers;
    private List<List<String>> rows;
    private int totalRecords;
}
