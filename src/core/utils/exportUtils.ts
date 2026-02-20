/**
 * Utility functions for exporting data from the browser.
 */

/**
 * Triggers a browser download of a CSV file.
 * 
 * @param filename Name of the file including extension (e.g., "products.csv")
 * @param headers Array of column headers
 * @param rows Array of arrays representing the data rows
 */
export const downloadCSV = (filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) => {
  if (!rows.length && !headers.length) return;

  // Add BOM for Excel compatibility with UTF-8
  const BOM = '\uFEFF';
  
  const csvContent = [
    headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(','),
    ...rows.map(row => 
      row.map(cell => {
        const val = cell === null || cell === undefined ? "" : String(cell);
        // Handle quotes for CSV safety
        return `"${val.replace(/"/g, '""')}"`;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Cleanup
  setTimeout(() => URL.revokeObjectURL(url), 100);
};
