import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } from 'docx';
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

// Chuyển markdown đơn giản (bold/italic/code) thành TextRun
const mdRuns = (text, baseOpts = {}) => {
  const runs = [];
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;
  let last = 0;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) {
      runs.push(new TextRun({ text: text.slice(last, m.index), ...baseOpts }));
    }
    if (m[2] !== undefined) runs.push(new TextRun({ text: m[2], bold: true, ...baseOpts }));
    else if (m[3] !== undefined) runs.push(new TextRun({ text: m[3], italics: true, ...baseOpts }));
    else if (m[4] !== undefined) runs.push(new TextRun({ text: m[4], font: 'Courier New', ...baseOpts }));
    last = regex.lastIndex;
  }
  if (last < text.length) runs.push(new TextRun({ text: text.slice(last), ...baseOpts }));
  if (!runs.length) runs.push(new TextRun({ text, ...baseOpts }));
  return runs;
};

// Markdown table: mỗi hàng thành một dòng cột cách nhau bằng " | "
const isTableRow = (line) => /^\s*\|.*\|\s*$/.test(line);
const isTableSeparator = (line) => /^\s*\|[\s:|-]+\|\s*$/.test(line);
const parseTableRow = (line) =>
  line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

export const downloadLessonPlanDocx = async (content, fileName = 'giao-an') => {
  const lines = content.split('\n');
  const children = [];

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    const t = line.trim();

    if (!t) {
      children.push(new Paragraph({ text: '' }));
      continue;
    }

    if (isTableRow(line)) {
      if (isTableSeparator(line)) continue;
      const cells = parseTableRow(line);
      const runs = [];
      cells.forEach((c, i) => {
        if (i > 0) runs.push(new TextRun({ text: '    ' }));
        runs.push(...mdRuns(c, i === 0 ? { bold: true } : {}));
      });
      children.push(new Paragraph({ children: runs, spacing: { after: 40 } }));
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
