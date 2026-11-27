import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Shipment } from '../types';
import { format } from 'date-fns';

export async function generateInvoice(shipment: Shipment) {
  const doc = new jsPDF();
  const date = format(new Date(), 'dd MMM yyyy');
  const invoiceNumber = `INV-${shipment.tracking_number.slice(-6)}-${format(new Date(), 'yyyyMMdd')}`;

  // Helper for colors
  const primaryColor = [11, 48, 51]; // Deep Slate Teal (#0B3033)
  const secondaryColor = [242, 109, 14]; // Logistics Orange (#F26D0E)

  // 1. Header
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Townstarcourier Services', 20, 27);

  doc.setFontSize(20);
  doc.text('INVOICE', 160, 25);

  // 2. Company Info
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('FROM:', 20, 55);
  doc.setFont('helvetica', 'normal');
  doc.text('Townstarcourier Services Hub', 20, 60);
  doc.text('Plot 4532, Great North Road', 20, 64);
  doc.text('Lusaka, Zambia', 20, 68);
  doc.text('contact@platinum-courier.com', 20, 72);

  // 3. Billing Info
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO:', 120, 55);
  doc.setFont('helvetica', 'normal');
  doc.text(shipment.sender_name, 120, 60);
  doc.text('Zambia Logistic Point', 120, 64);
  doc.text(shipment.origin, 120, 68);

  // 4. Invoice Details
  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE NO:', 20, 85);
  doc.setFont('helvetica', 'normal');
  doc.text(invoiceNumber, 50, 85);

  doc.setFont('helvetica', 'bold');
  doc.text('DATE:', 20, 90);
  doc.setFont('helvetica', 'normal');
  doc.text(date, 50, 90);

  doc.setFont('helvetica', 'bold');
  doc.text('TRACKING:', 20, 95);
  doc.setFont('helvetica', 'normal');
  doc.text(shipment.tracking_number, 50, 95);

  // 5. Shipment Table
  autoTable(doc, {
    startY: 110,
    head: [['Description', 'Origin', 'Destination', 'Weight', 'Amount']],
    body: [
      [
        `Domestic Courier - Tracking: ${shipment.tracking_number}`,
        shipment.origin,
        shipment.destination,
        `${shipment.weight} KG`,
        `K ${shipment.price?.toLocaleString() || '0.00'}`
      ]
    ],
    headStyles: {
      fillColor: secondaryColor as [number, number, number],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      halign: 'center',
      fontSize: 10
    },
    columnStyles: {
      0: { halign: 'left', cellWidth: 60 }
    }
  });

  // 6. Summary
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  
  doc.setFont('helvetica', 'bold');
  doc.text('Subtotal:', 140, finalY);
  doc.setFont('helvetica', 'normal');
  doc.text(`K ${shipment.price?.toLocaleString() || '0.00'}`, 180, finalY, { align: 'right' });

  doc.text('Tax (0%):', 140, finalY + 7);
  doc.text('K 0.00', 180, finalY + 7, { align: 'right' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL:', 140, finalY + 16);
  doc.text(`K ${(shipment.price || 0).toLocaleString()}`, 180, finalY + 16, { align: 'right' });

  // 7. Footer
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(150, 150, 150);
  doc.text('Thank you for choosing Townstarcourier Services. Your logistics priority is our mission.', 105, 280, { align: 'center' });
  doc.text('This is a computer-generated invoice and requires no signature.', 105, 285, { align: 'center' });

  doc.save(`Invoice_${shipment.tracking_number}.pdf`);
}
