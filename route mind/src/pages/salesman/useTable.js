import { useState, useMemo } from 'react';

/**
 * A custom hook to manage table state including search, sorting, and pagination.
 *
 * @param {Array<object>} initialData - The initial array of data for the table.
 * @param {object} [options] - Configuration options.
 * @param {Array<string>} [options.searchableKeys] - Keys to search within.
 * @param {number} [options.initialPageSize=10] - Initial number of items per page.
 */
export function useTable(initialData, options = {}) {
  const { searchableKeys = [], initialPageSize = 10 } = options;

  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc'); // 'asc' or 'desc'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const filteredData = useMemo(() => {
    if (!searchQuery) return initialData;
    const lowerCaseQuery = searchQuery.toLowerCase();
    return initialData.filter((item) =>
      searchableKeys.some((key) =>
        String(item[key]).toLowerCase().includes(lowerCaseQuery)
      )
    );
  }, [initialData, searchQuery, searchableKeys]);

  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aValue = a[sortKey];
      const bValue = b[sortKey];
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
      }
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }
      return 0;
    });
  }, [filteredData, sortKey, sortDirection]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredData.length / pageSize);

  return {
    data: paginatedData,
    totalItems: filteredData.length,
    searchQuery,
    setSearchQuery,
    sortKey,
    sortDirection,
    setSort: (key, direction) => {
      setSortKey(key);
      setSortDirection(direction);
    },
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
  };
}