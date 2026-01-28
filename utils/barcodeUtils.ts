
import { jsPDF } from 'jspdf';

export const generateProductBarcode = (brand: string, model: string): string => {
  const cleanBrand = brand.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanModel = model.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleanBrand && !cleanModel) return '';
  return `${cleanBrand}-${cleanModel}`;
};

const CODE128_B_TABLE: Record<string, string> = {
  ' ': '11011001100', '!': '11001101100', '"': '11001100110', '#': '10010011000',
  '$': '10010001100', '%': '10001001100', '&': '10011001000', "'": '10011000100',
  '(': '10001100100', ')': '11001001000', '*': '11001000100', '+': '11000100100',
  ',': '10110011100', '-': '10011011100', '.': '10011001110', '/': '10111001100',
  '0': '10011101100', '1': '10011100110', '2': '11001011100', '3': '11001001110',
  '4': '11011101000', '5': '11011100010', '6': '11011101110', '7': '11101011000',
  '8': '11101000110', '9': '11100010110', ':': '11101101000', ';': '11101100010',
  '<': '11101101110', '=' : '11011011100', '>': '11011001110', '?': '11001101110',
  '@': '11101110100', 'A': '10110111000', 'B': '10110001110', 'C': '10001101110',
  'D': '10111011000', 'E': '10111000110', 'F': '10001110110', 'G': '10111011100',
  'H': '10110011110', 'I': '10001101111', 'J': '10111101100', 'K': '10111100110',
  'L': '10001111011', 'M': '10111101110', 'N': '11101011110', 'O': '11110101100',
  'P': '11110110100', 'Q': '11110110010', 'R': '11000111010', 'S': '11010111100',
  'T': '11010001111', 'U': '11011110100', 'V': '11011110010', 'W': '11110110110',
  'X': '11101101100', 'Y': '11101100110', 'Z': '11100011010', '[': '11101111010',
  '\\': '11001011110', ']': '11001111010', '^': '11000111101', '_': '10111011110',
  '`': '10111101110', 'a': '11101011110', 'b': '11110101110', 'c': '11110111010',
  'd': '10001011000', 'e': '10001000110', 'f': '10000010110', 'g': '10100011000',
  h: '10100000110', i: '10001010110', j: '10001011110', k: '10000010111',
  l: '10101111000', m: '10100011110', n: '10001011110', o: '10111101010',
  p: '11101010110', q: '11110101010', r: '11011101010', s: '11011101101',
  t: '11011110101', u: '11110110101', v: '11101101011', w: '11101101101',
  x: '11101110101', y: '11101011011', z: '11101101011', '{': '11011010111',
  '|': '11011101011', '}': '11011101101', '~': '11101011011'
};

const START_B = '11010010000';
const STOP = '1100011101011';

export const getCode128Binary = (text: string): string => {
  const normalized = (text || 'N/A').toUpperCase();
  let encoding = START_B;
  let checksum = 104; 
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    const code = CODE128_B_TABLE[char];
    if (code) {
      encoding += code;
      const charValue = char.charCodeAt(0) - 32;
      checksum += charValue * (i + 1);
    }
  }
  const checkDigit = checksum % 103;
  const checksumChar = Object.keys(CODE128_B_TABLE).find(key => (key.charCodeAt(0) - 32) === checkDigit) || ' ';
  encoding += CODE128_B_TABLE[checksumChar] + STOP;
  return encoding;
};

/**
 * Enhanced Barcode SVG with Prominent Price and Labeling
 */
export const getBarcodeSVG = (barcode: string, mrp: number, brand: string = "", model: string = ""): string => {
  const encoding = getCode128Binary(barcode);
  const barWidth = 2.0; 
  const barHeight = 60; 
  const totalWidth = encoding.length * barWidth;
  
  let rects = '';
  for (let i = 0; i < encoding.length; i++) {
    if (encoding[i] === '1') {
      rects += `<rect x="${i * barWidth}" y="0" width="${barWidth}" height="${barHeight}" fill="black" />`;
    }
  }

  const topText = `${brand} ${model}`.toUpperCase().trim();
  const priceText = `MRP: ৳${mrp.toLocaleString()} + 7.5% VAT`;

  // Standard dimensions for a clean look
  const padding = 20;
  const svgWidth = Math.max(totalWidth + (padding * 2), 350); 
  // Reduced height since we removed the bottom sub-text line
  const svgHeight = barHeight + 95;

  return `<svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${svgWidth}" height="${svgHeight}" fill="white" />
    
    <!-- Header: Brand & Model -->
    <text x="${svgWidth / 2}" y="35" font-family="Inter, Arial, sans-serif" font-weight="900" font-size="16" text-anchor="middle" fill="#0f172a">${topText}</text>
    
    <!-- Barcode Bars -->
    <g transform="translate(${(svgWidth - totalWidth) / 2}, 55)">
      ${rects}
    </g>
    
    <!-- Footer: Price Label -->
    <text x="${svgWidth / 2}" y="${barHeight + 85}" font-family="Inter, Arial, sans-serif" font-weight="900" font-size="20" text-anchor="middle" fill="#0f172a">${priceText}</text>
  </svg>`;
};

export const getMiniBarcodeSVG = (barcode: string): string => {
  const encoding = getCode128Binary(barcode);
  const barWidth = 1.0; 
  const barHeight = 15; 
  const totalWidth = encoding.length * barWidth;
  let rects = '';
  for (let i = 0; i < encoding.length; i++) {
    if (encoding[i] === '1') {
      rects += `<rect x="${i * barWidth}" y="0" width="${barWidth}" height="${barHeight}" fill="black" />`;
    }
  }
  return `<svg width="${totalWidth}" height="${barHeight}" viewBox="0 0 ${totalWidth} ${barHeight}" xmlns="http://www.w3.org/2000/svg" style="display:block;margin:0 auto;">
    <g>${rects}</g>
  </svg>`;
};

export const downloadBarcodeImage = (barcode: string, mrp: number, brand: string, model: string) => {
  const svgString = getBarcodeSVG(barcode, mrp, brand, model);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const img = new Image();
  const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  img.onload = () => {
    // Determine dimensions from SVG attributes or calculate
    const scale = 4;
    canvas.width = 400 * scale; 
    canvas.height = 200 * scale;
    
    ctx.fillStyle = "white"; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Smooth rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // Draw the SVG to canvas with padding
    const padding = 20 * scale;
    ctx.drawImage(img, padding, padding, canvas.width - (padding * 2), canvas.height - (padding * 2));
    
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png", 1.0);
    link.download = `TAG-${brand}-${model}-${mrp}.png`;
    link.click();
    URL.revokeObjectURL(url);
  };
  img.src = url;
};

export const downloadBarcodePDF = (barcode: string, mrp: number, brand: string, model: string) => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [35, 12] });
  const encoding = getCode128Binary(barcode);
  const topText = `${brand} ${model}`.toUpperCase().trim();
  const priceLabel = `MRP: ${mrp.toLocaleString()} + 7.5% VAT`;
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, 35, 12, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5); // Smaller to fit the longer string
  doc.text(topText, 17.5, 3, { align: 'center' });
  const unitWidth = 0.22; 
  const startX = (35 - (encoding.length * unitWidth)) / 2;
  doc.setFillColor(0, 0, 0);
  for (let i = 0; i < encoding.length; i++) {
    if (encoding[i] === '1') doc.rect(startX + (i * unitWidth), 3.5, unitWidth, 5.5, 'F');
  }
  doc.setFontSize(6);
  doc.text(priceLabel, 17.5, 11, { align: 'center' });
  doc.save(`TAG-${brand}-${model}.pdf`);
};
