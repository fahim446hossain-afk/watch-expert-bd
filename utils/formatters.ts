export const getSystemDate = (date: Date = new Date()) => {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const y = date.getFullYear();
  return `${m < 10 ? '0' + m : m}/${d < 10 ? '0' + d : d}/${y}`;
};

export const standardizeDate = (d: string): string => {
  if (!d) return "";
  const parts = d.split(/[/\-.]/);
  if (parts.length !== 3) return d;
  
  let m, day, y;
  if (parts[0].length === 4) { // ISO Format: YYYY-MM-DD
    y = parts[0]; m = parts[1]; day = parts[2];
  } else if (parseInt(parts[0]) > 12) { // DD/MM/YYYY
    day = parts[0]; m = parts[1]; y = parts[2];
  } else { // MM/DD/YYYY
    m = parts[0]; day = parts[1]; y = parts[2];
  }
  return `${parseInt(m)}/${parseInt(day)}/${y}`;
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount).replace('BDT', '৳');
};

/**
 * Utility to export an array of objects to a CSV file (Excel compatible)
 */
export const exportToCSV = (filename: string, data: any[]) => {
  if (!data || data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(fieldName => {
        let val = row[fieldName];
        // Clean value for CSV
        if (typeof val === 'string') val = val.replace(/"/g, '""');
        if (val === undefined || val === null) val = '';
        return `"${val}"`;
      }).join(',')
    )
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${getSystemDate().replace(/\//g, '-')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
