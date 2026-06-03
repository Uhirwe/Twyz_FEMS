const buildPagination = (page, limit, total) => {
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const totalPages = Math.ceil(total / pageSize) || 1;
  const offset = (currentPage - 1) * pageSize;

  return {
    page: currentPage,
    limit: pageSize,
    offset,
    total,
    totalPages,
    hasNext: currentPage < totalPages,
    hasPrev: currentPage > 1,
  };
};

const paginationMeta = (pagination) => ({
  page: pagination.page,
  limit: pagination.limit,
  total: pagination.total,
  totalPages: pagination.totalPages,
  hasNext: pagination.hasNext,
  hasPrev: pagination.hasPrev,
});

module.exports = { buildPagination, paginationMeta };
