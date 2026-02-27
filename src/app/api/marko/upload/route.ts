import { NextResponse } from 'next/server';

// ═══════════════════════════════════════════════════════════════
// MARKO AI — File Upload Handler
// Accepts files up to 5MB, extracts text content, returns it
// File is NOT persisted — only the extracted text is used
// ═══════════════════════════════════════════════════════════════

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json(
                { error: 'No file provided' },
                { status: 400 }
            );
        }

        // Enforce 5MB limit
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json(
                { error: `File too large. Maximum size is 5MB. Your file: ${(file.size / 1024 / 1024).toFixed(2)}MB` },
                { status: 413 }
            );
        }

        const fileName = file.name;
        const fileType = fileName.split('.').pop()?.toLowerCase() || '';
        const buffer = Buffer.from(await file.arrayBuffer());
        let extractedText = '';

        // Extract text based on file type
        switch (fileType) {
            case 'txt':
            case 'md':
            case 'log':
                extractedText = buffer.toString('utf-8');
                break;

            case 'csv':
                extractedText = parseCSV(buffer.toString('utf-8'));
                break;

            case 'json':
                try {
                    const jsonData = JSON.parse(buffer.toString('utf-8'));
                    extractedText = `JSON Data:\n${JSON.stringify(jsonData, null, 2)}`;
                } catch {
                    extractedText = buffer.toString('utf-8');
                }
                break;

            case 'xlsx':
            case 'xls':
                extractedText = `[Excel file: ${fileName}] — File contains spreadsheet data. Size: ${(file.size / 1024).toFixed(1)}KB. Please describe what you'd like me to analyze from this spreadsheet.`;
                break;

            case 'pdf':
                extractedText = `[PDF file: ${fileName}] — Size: ${(file.size / 1024).toFixed(1)}KB. Note: PDF text extraction is limited. Please describe the key data points you'd like me to analyze.`;
                break;

            default:
                extractedText = `[File: ${fileName}] — Type: ${fileType}, Size: ${(file.size / 1024).toFixed(1)}KB. Please describe what you'd like me to do with this file.`;
                break;
        }

        // Trim to max 8000 chars to keep within LLM context
        if (extractedText.length > 8000) {
            extractedText = extractedText.slice(0, 8000) + '\n\n[...content truncated to first 8000 characters]';
        }

        return NextResponse.json({
            success: true,
            fileName,
            fileType,
            fileSize: file.size,
            extractedText,
            charCount: extractedText.length,
        });

    } catch (err: any) {
        console.error('[Marko File Upload Error]', err);
        return NextResponse.json(
            { error: 'Failed to process file' },
            { status: 500 }
        );
    }
}

// Parse CSV into a readable format
function parseCSV(raw: string): string {
    const lines = raw.split('\n').filter(l => l.trim());
    if (lines.length === 0) return 'Empty CSV file';

    const headers = lines[0];
    const dataLines = lines.slice(1, 51); // Max 50 data rows
    const totalRows = lines.length - 1;

    let result = `CSV Data (${totalRows} rows total):\n`;
    result += `Headers: ${headers}\n\n`;
    result += `Data (showing first ${Math.min(50, totalRows)} rows):\n`;
    result += dataLines.join('\n');

    if (totalRows > 50) {
        result += `\n\n[...${totalRows - 50} more rows not shown]`;
    }

    return result;
}
