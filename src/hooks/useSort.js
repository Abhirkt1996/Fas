import { useState, useMemo } from 'react';

/**
 * Custom hook for sorting table data.
 * @param {Array} data - The array of objects to be sorted.
 * @param {Object} initialConfig - Initial sorting configuration.
 */
export const useSort = (data, initialConfig = { key: null, direction: 'asc' }) => {
  const [sortConfig, setSortConfig] = useState(initialConfig);

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig.key !== null) {
      sortableItems.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        // Handle possible nested paths or specific logic for certain keys if needed,
        // but for now we follow the user's specific key mapping.

        // Null/Undefined safety
        if (aValue === null || aValue === undefined) aValue = '';
        if (bValue === null || bValue === undefined) bValue = '';

        // Type-based comparison
        
        // 1. DATE FIELDS (Project Master: createdAt, dueDate | Invoice Master: date)
        if (['createdAt', 'dueDate', 'date', 'invoiceDate', 'createdDate'].includes(sortConfig.key)) {
            const dateA = new Date(aValue);
            const dateB = new Date(bValue);
            if (!isNaN(dateA) && !isNaN(dateB)) {
                return sortConfig.direction === 'asc' ? dateA - dateB : dateB - dateA;
            }
        }

        // 2. NUMBER FIELDS (Invoice Master: grandTotal, receivedAmount, balanceAmount etc)
        // Check if value is numeric
        const isNumA = !isNaN(parseFloat(aValue)) && isFinite(aValue);
        const isNumB = !isNaN(parseFloat(bValue)) && isFinite(bValue);

        if (isNumA && isNumB) {
          return sortConfig.direction === 'asc' 
            ? parseFloat(aValue) - parseFloat(bValue) 
            : parseFloat(bValue) - parseFloat(aValue);
        }

        // 3. STRING FIELDS (Default)
        const strA = String(aValue).toLowerCase();
        const strB = String(bValue).toLowerCase();

        if (strA < strB) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (strA > strB) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [data, sortConfig]);

  return { sortedData, requestSort, sortConfig };
};
