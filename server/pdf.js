// Minimal PDF writer (A4, Helvetica) for downloadable sample documents. No dependencies.
const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 56;
const LINE_CHARS = 92; // ~11pt Helvetica across the text width

// PDF base fonts use WinAnsi: replace characters outside it with close ASCII equivalents.
const clean = (s) =>
  String(s)
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

function wrap(text, width = LINE_CHARS) {
  const lines = [];
  String(text)
    .split('\n')
    .forEach((para) => {
      let line = '';
      para.split(/\s+/).forEach((word) => {
        if ((line + ' ' + word).trim().length > width) {
          if (line) lines.push(line);
          line = word;
        } else line = (line + ' ' + word).trim();
      });
      lines.push(line);
    });
  return lines;
}

/**
 * @param {Array<{ text: string, size?: number, bold?: boolean, gap?: number }>} blocks
 * @returns {Buffer}
 */
export function buildPdf(blocks) {
  const pages = [[]];
  let y = PAGE_H - MARGIN;
  blocks.forEach(({ text, size = 11, bold = false, gap = 6 }) => {
    const lead = size * 1.45;
    wrap(text, Math.floor((LINE_CHARS * 11) / size)).forEach((line) => {
      if (y - lead < MARGIN) {
        pages.push([]);
        y = PAGE_H - MARGIN;
      }
      y -= lead;
      pages.at(-1).push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${MARGIN} ${y.toFixed(1)} Td (${clean(line)}) Tj ET`);
    });
    y -= gap;
  });

  const objects = [];
  const add = (body) => objects.push(body) && objects.length;
  const catalog = add(null);
  const pagesObj = add(null);
  const fontRegular = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBold = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = pages.map((ops) => {
    const stream = ops.join('\n');
    const content = add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
    return add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${content} 0 R >>`);
  });
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;

  let out = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = Buffer.byteLength(out, 'latin1');
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
