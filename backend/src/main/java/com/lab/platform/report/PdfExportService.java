package com.lab.platform.report;

import com.lab.platform.billing.dto.InvoiceDto;
import com.lab.platform.billing.dto.UsageChargeDto;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class PdfExportService {

    private static final Font TITLE_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(15, 23, 42));
    private static final Font SUBTITLE_FONT = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(100, 116, 139));
    private static final Font HEADER_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
    private static final Font BODY_FONT = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(30, 41, 59));
    private static final Font BOLD_FONT = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, new Color(30, 41, 59));

    public byte[] generatePdfReport(String reportType, List<String> headers, List<List<String>> rows, String title, LocalDate from, LocalDate to) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4.rotate(), 36, 36, 36, 36);
            PdfWriter.getInstance(document, out);
            document.open();

            // Header Section
            Paragraph titlePara = new Paragraph(title, TITLE_FONT);
            titlePara.setSpacingAfter(4f);
            document.add(titlePara);

            String dateRange = "Generated on " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
            if (from != null && to != null) {
                dateRange += " | Reporting Period: " + from + " to " + to;
            }
            Paragraph subPara = new Paragraph(dateRange, SUBTITLE_FONT);
            subPara.setSpacingAfter(15f);
            document.add(subPara);

            // Table
            int colCount = headers.size();
            PdfPTable table = new PdfPTable(colCount);
            table.setWidthPercentage(100f);
            table.setSpacingBefore(10f);

            // Header Row
            for (String header : headers) {
                PdfPCell cell = new PdfPCell(new Phrase(header, HEADER_FONT));
                cell.setBackgroundColor(new Color(30, 41, 59));
                cell.setPadding(6f);
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                table.addCell(cell);
            }

            // Data Rows
            boolean alternate = false;
            for (List<String> row : rows) {
                Color bgColor = alternate ? new Color(248, 250, 252) : Color.WHITE;
                for (String val : row) {
                    PdfPCell cell = new PdfPCell(new Phrase(val != null ? val : "-", BODY_FONT));
                    cell.setBackgroundColor(bgColor);
                    cell.setPadding(5f);
                    table.addCell(cell);
                }
                alternate = !alternate;
            }

            document.add(table);
            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Error generating PDF report: " + e.getMessage(), e);
        }
    }

    public byte[] generateInvoicePdf(InvoiceDto invoice) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(document, out);
            document.open();

            // Institution Branding
            Paragraph brandPara = new Paragraph(invoice.getInstitutionName() != null ? invoice.getInstitutionName() : "Intelligent Lab Resource Platform", TITLE_FONT);
            brandPara.setSpacingAfter(4f);
            document.add(brandPara);

            Paragraph invTitle = new Paragraph("TAX INVOICE / BILLING STATEMENT", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, new Color(59, 130, 246)));
            invTitle.setSpacingAfter(15f);
            document.add(invTitle);

            // Metadata Grid
            PdfPTable metaTable = new PdfPTable(2);
            metaTable.setWidthPercentage(100f);
            metaTable.setSpacingAfter(15f);

            PdfPCell leftCell = new PdfPCell();
            leftCell.setBorder(Rectangle.NO_BORDER);
            leftCell.addElement(new Paragraph("Invoice Number: " + invoice.getInvoiceNumber(), BOLD_FONT));
            leftCell.addElement(new Paragraph("Issue Date: " + (invoice.getIssuedAt() != null ? invoice.getIssuedAt().toLocalDate() : LocalDate.now()), BODY_FONT));
            leftCell.addElement(new Paragraph("Billing Period: " + invoice.getPeriodStart() + " to " + invoice.getPeriodEnd(), BODY_FONT));
            leftCell.addElement(new Paragraph("Status: " + invoice.getStatus().name(), BOLD_FONT));

            PdfPCell rightCell = new PdfPCell();
            rightCell.setBorder(Rectangle.NO_BORDER);
            rightCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            rightCell.addElement(new Paragraph("Billed To:", BOLD_FONT));
            rightCell.addElement(new Paragraph("Department: " + (invoice.getDepartmentName() != null ? invoice.getDepartmentName() : "General Allocation"), BODY_FONT));
            if (invoice.getRecipientUserName() != null) {
                rightCell.addElement(new Paragraph("Attention: " + invoice.getRecipientUserName(), BODY_FONT));
            }

            metaTable.addCell(leftCell);
            metaTable.addCell(rightCell);
            document.add(metaTable);

            // Line items table
            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100f);
            table.setWidths(new float[]{30f, 25f, 15f, 15f, 15f});
            table.setSpacingBefore(10f);
            table.setSpacingAfter(15f);

            // Headers
            String[] headers = {"Equipment", "User", "Duration (Min)", "Rate ($/hr)", "Total ($)"};
            for (String h : headers) {
                PdfPCell cell = new PdfPCell(new Phrase(h, HEADER_FONT));
                cell.setBackgroundColor(new Color(30, 41, 59));
                cell.setPadding(6f);
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                table.addCell(cell);
            }

            if (invoice.getLineItems() != null) {
                boolean alternate = false;
                for (UsageChargeDto item : invoice.getLineItems()) {
                    Color bg = alternate ? new Color(248, 250, 252) : Color.WHITE;

                    PdfPCell c1 = new PdfPCell(new Phrase(item.getEquipmentName(), BODY_FONT));
                    c1.setBackgroundColor(bg); c1.setPadding(5f);
                    table.addCell(c1);

                    PdfPCell c2 = new PdfPCell(new Phrase(item.getUserName(), BODY_FONT));
                    c2.setBackgroundColor(bg); c2.setPadding(5f);
                    table.addCell(c2);

                    PdfPCell c3 = new PdfPCell(new Phrase(String.valueOf(item.getDurationMinutes()), BODY_FONT));
                    c3.setBackgroundColor(bg); c3.setPadding(5f); c3.setHorizontalAlignment(Element.ALIGN_RIGHT);
                    table.addCell(c3);

                    PdfPCell c4 = new PdfPCell(new Phrase(String.format("$%.2f", item.getHourlyRate()), BODY_FONT));
                    c4.setBackgroundColor(bg); c4.setPadding(5f); c4.setHorizontalAlignment(Element.ALIGN_RIGHT);
                    table.addCell(c4);

                    PdfPCell c5 = new PdfPCell(new Phrase(String.format("$%.2f", item.getTotalCost()), BODY_FONT));
                    c5.setBackgroundColor(bg); c5.setPadding(5f); c5.setHorizontalAlignment(Element.ALIGN_RIGHT);
                    table.addCell(c5);

                    alternate = !alternate;
                }
            }

            document.add(table);

            // Total summary
            Paragraph totalPara = new Paragraph("Total Payable: $" + String.format("%.2f", invoice.getTotalAmount()),
                    FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, new Color(15, 23, 42)));
            totalPara.setAlignment(Element.ALIGN_RIGHT);
            totalPara.setSpacingAfter(20f);
            document.add(totalPara);

            if (invoice.getNotes() != null && !invoice.getNotes().isBlank()) {
                Paragraph notesPara = new Paragraph("Notes: " + invoice.getNotes(), SUBTITLE_FONT);
                document.add(notesPara);
            }

            document.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Error generating invoice PDF: " + e.getMessage(), e);
        }
    }
}
