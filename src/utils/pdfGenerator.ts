import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface PDFData {
  title: string
  subtitle?: string
  summary?: {
    label: string
    value: string
  }[]
  headers: string[]
  rows: (string | number)[][]
  filters?: {
    label: string
    value: string
  }[]
}

export function generateHistoryPDF(data: PDFData): void {
  const doc = new jsPDF()
  const margin = 14
  let yPos = margin

  // Title
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text(data.title, margin, yPos)
  yPos += 8

  // Subtitle
  if (data.subtitle) {
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 100, 100)
    doc.text(data.subtitle, margin, yPos)
    yPos += 6
  }

  // Filters applied
  if (data.filters && data.filters.length > 0) {
    doc.setFontSize(9)
    doc.setTextColor(80, 80, 80)
    const filtersText = data.filters.map((f) => `${f.label}: ${f.value}`).join(' | ')
    doc.text(`Filters: ${filtersText}`, margin, yPos)
    yPos += 6
  }

  // Generated date
  doc.setFontSize(9)
  doc.setTextColor(120, 120, 120)
  doc.text(`Generated: ${new Date().toLocaleString('en-PH')}`, margin, yPos)
  yPos += 8

  // Summary section
  if (data.summary && data.summary.length > 0) {
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(0, 0, 0)
    doc.text('Summary', margin, yPos)
    yPos += 6

    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    data.summary.forEach((item) => {
      doc.text(`${item.label}: ${item.value}`, margin + 5, yPos)
      yPos += 5
    })
    yPos += 4
  }

  // Table
  autoTable(doc, {
    head: [data.headers],
    body: data.rows,
    startY: yPos,
    margin: { left: margin, right: margin },
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [139, 92, 246],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [245, 243, 255],
    },
    columnStyles: {
      0: { cellWidth: 'auto' },
    },
    theme: 'striped',
  })

  // Save the PDF
  const fileName = `${data.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}

