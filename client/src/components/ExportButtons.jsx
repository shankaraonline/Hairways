import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ExportButtons({ title, file, head, body, moneyCols = [] }) {
  const downloadBlob = (filename, blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCsv = () => {
    const escape = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = '\ufeff' + [head, ...body].map((row) => row.map(escape).join(',')).join('\r\n');
    downloadBlob(`${file}.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  };

  const handlePdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(14);
    doc.text(title, 14, 16);
    autoTable(doc, {
      head: [head],
      body: body.map((row) =>
        row.map((cell, idx) =>
          moneyCols.includes(idx) && typeof cell === 'number'
            ? `Rs. ${Math.round(cell).toLocaleString('en-IN')}`
            : cell
        )
      ),
      startY: 22,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [31, 58, 95] },
    });
    doc.save(`${file}.pdf`);
  };

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
      <button type="button" className="g" onClick={handleCsv}>
        Download CSV
      </button>
      <button type="button" className="g" onClick={handlePdf}>
        Download PDF
      </button>
    </div>
  );
}
