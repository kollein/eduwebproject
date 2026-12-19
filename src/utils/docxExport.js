import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle, Table, TableRow, TableCell, WidthType } from 'docx';
import { saveAs } from 'file-saver';

const isHeadingLine = (line) => {
  const t = line.trim();
  return (
    /^(KHUNG GIÁO ÁN|YÊU CẦU CẦN ĐẠT|NỘI DUNG TỪ SÁCH|TIẾN TRÌNH)$/i.test(t) ||
    /^#{1,3}\s/.test(t)
  );
};

const headingFor = (line) => {
  const t = line.trim();
  if (t === 'KHUNG GIÁO ÁN') return HeadingLevel.TITLE;
  if (/^(YÊU CẦU CẦN ĐẠT|NỘI DUNG TỪ SÁCH|TIẾN TRÌNH)$/i.test(t)) return HeadingLevel.HEADING_1;
  if (/^#{1}\s/.test(t)) return HeadingLevel.HEADING_1;
  if (/^#{2}\s/.test(t)) return HeadingLevel.HEADING_2;
  return HeadingLevel.HEADING_3;
};

const decodeHtml = (text) => text
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'");

const splitHtmlBreaks = (text) => decodeHtml(text).split(/<br\s*\/?>/gi);

// Chuyển markdown/HTML đơn giản thành TextRun, giữ line break trong cell.
const mdRuns = (text, baseOpts = {}) => {
  const runs = [];
  for (const [lineIndex, line] of splitHtmlBreaks(text).entries()) {
    if (lineIndex > 0) runs.push(new TextRun({ break: 1 }));
    const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
    let last = 0;
    let match;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > last) runs.push(new TextRun({ text: line.slice(last, match.index), ...baseOpts }));
      if (match[2] !== undefined) runs.push(new TextRun({ text: match[2], bold: true, ...baseOpts }));
      else if (match[3] !== undefined) runs.push(new TextRun({ text: match[3], italics: true, ...baseOpts }));
      else runs.push(new TextRun({ text: match[4], font: 'Courier New', ...baseOpts }));
      last = regex.lastIndex;
    }
    if (last < line.length) runs.push(new TextRun({ text: line.slice(last), ...baseOpts }));
    if (!line && lineIndex === 0) runs.push(new TextRun({ text: '', ...baseOpts }));
  }
  return runs.length ? runs : [new TextRun({ text: '', ...baseOpts })];
};

// Markdown table: mỗi hàng thành một dòng cột cách nhau bằng " | "
const isTableRow = (line) => /^\s*\|.*\|\s*$/.test(line);
const isTableSeparator = (line) => /^\s*\|[\s:|-]+\|\s*$/.test(line);
const parseTableRow = (line) =>
  line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

export const downloadLessonPlanDocx = async (content, fileName = 'giao-an') => {
  const lines = content.split('\n');
  const children = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].replace(/\s+$/, '');
    const t = line.trim();

    if (!t) {
      children.push(new Paragraph({ text: '' }));
      continue;
    }

    if (isTableRow(line)) {
      if (isTableSeparator(line)) continue;
      const rows = [];
      let cursor = index;
      while (cursor < lines.length && isTableRow(lines[cursor].trim())) {
        if (!isTableSeparator(lines[cursor])) rows.push(parseTableRow(lines[cursor]));
        cursor += 1;
      }
      const width = Math.max(...rows.map((row) => row.length));
      children.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: rows.map((row, rowIndex) => new TableRow({
          children: Array.from({ length: width }, (_, cellIndex) => new TableCell({
            children: [new Paragraph({ children: mdRuns(row[cellIndex] || '', rowIndex === 0 ? { bold: true } : {}) })]
          }))
        }))
      }));
      index = cursor - 1;
      continue;
    }

    if (t.startsWith('---')) {
      children.push(new Paragraph({
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' } },
        spacing: { after: 120 }
      }));
      continue;
    }

    if (isHeadingLine(line)) {
      children.push(new Paragraph({
        text: t.replace(/^#{1,3}\s/, ''),
        heading: headingFor(line),
        spacing: { before: 200, after: 100 }
      }));
      continue;
    }

    const bulletMatch = t.match(/^[-•*]\s+(.*)$/);
    if (bulletMatch) {
      children.push(new Paragraph({
        children: mdRuns(bulletMatch[1]),
        bullet: { level: 0 },
        spacing: { after: 40 }
      }));
      continue;
    }

    children.push(new Paragraph({
      children: mdRuns(t),
      alignment: AlignmentType.LEFT,
      spacing: { after: 80 }
    }));
  }

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  const safeName = (fileName || 'giao-an').replace(/[^\w\dÀ-ỹ\s-]/g, '').trim() || 'giao-an';
  saveAs(blob, `${safeName}.docx`);
};
