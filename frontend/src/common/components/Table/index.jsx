import styled from "styled-components";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { disabledStyles, PaginationButton } from "../global-styled-components";

const TableWrapper = styled.div`
  overflow-x: auto;
  border: 1px solid var(--Color-Border-Default);
  border-radius: var(--Radius-LG);
`;

const StyledTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: var(--Font-Size-Base);
`;

const TableHead = styled.thead`
  background: var(--Color-Background-Subtle);
  border-bottom: 1px solid var(--Color-Border-Default);
`;

const TableHeader = styled.th`
  padding: var(--Space-3) var(--Space-4);
  text-align: left;
  font-weight: var(--Font-Weight-Semibold);
  color: var(--Color-Text-Subtle);
  font-size: var(--Font-Size-SM);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
  width: ${({ width }) => width || "auto"};
`;

const TableBody = styled.tbody``;

const TableRow = styled.tr`
  border-bottom: 1px solid var(--Color-Border-Default);
  transition: background 0.15s ease;

  &:last-child {
    border-bottom: none;
  }

  ${({ clickable }) =>
    clickable &&
    `
    cursor: pointer;
    &:hover {
      background: var(--Color-Row-Hover);
    }
  `}
`;

const TableCell = styled.td`
  padding: var(--Space-3) var(--Space-4);
  color: var(--Color-Text-Default);
  vertical-align: middle;
`;

const LoadingRow = styled.tr`
  td {
    padding: var(--Space-12) var(--Space-4);
    text-align: center;
    color: var(--Color-Text-Subtle);
  }
`;

const EmptyRow = styled.tr`
  td {
    padding: var(--Space-12) var(--Space-4);
    text-align: center;
    color: var(--Color-Text-Subtle);
  }
`;

const PaginationWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--Space-3) var(--Space-4);
  border-top: 1px solid var(--Color-Border-Default);
  background: var(--Color-Background-Subtle);
`;

const PaginationInfo = styled.div`
  font-size: var(--Font-Size-Base);
  color: var(--Color-Text-Subtle);
`;

const PaginationControls = styled.div`
  display: flex;
  align-items: center;
  gap: var(--Space-1);
`;


export const Table = ({
  columns,
  data,
  keyExtractor,
  isLoading,
  emptyMessage = "No data available",
  onRowClick,
}) => {
  return (
    <TableWrapper>
      <StyledTable>
        <TableHead>
          <tr>
            {columns.map((column) => (
              <TableHeader key={column.key} width={column.width}>
                {column.header}
              </TableHeader>
            ))}
          </tr>
        </TableHead>
        <TableBody>
          {isLoading ? (
            <LoadingRow>
              <td colSpan={columns.length}>Loading...</td>
            </LoadingRow>
          ) : data.length === 0 ? (
            <EmptyRow>
              <td colSpan={columns.length}>{emptyMessage}</td>
            </EmptyRow>
          ) : (
            data.map((item) => (
              <TableRow
                key={keyExtractor(item)}
                clickable={!!onRowClick}
                onClick={() => onRowClick?.(item)}
              >
                {columns.map((column) => (
                  <TableCell key={column.key}>
                    {column.render
                      ? column.render(item)
                      : item[column.key]?.toString()}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </StyledTable>
    </TableWrapper>
  );
};

export const Pagination = ({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
}) => {
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <PaginationWrapper>
      <PaginationInfo>
        Showing {startItem} to {endItem} of {totalItems} results
      </PaginationInfo>
      <PaginationControls>
        <PaginationButton
          onClick={() => onPageChange(1)}
          disabled={page === 1}
          title="First page"
        >
          <ChevronsLeft size={16} />
        </PaginationButton>
        <PaginationButton
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          title="Previous page"
        >
          <ChevronLeft size={16} />
        </PaginationButton>
        <PaginationButton active>{page}</PaginationButton>
        <PaginationButton
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages || totalPages === 0}
          title="Next page"
        >
          <ChevronRight size={16} />
        </PaginationButton>
        <PaginationButton
          onClick={() => onPageChange(totalPages)}
          disabled={page === totalPages || totalPages === 0}
          title="Last page"
        >
          <ChevronsRight size={16} />
        </PaginationButton>
      </PaginationControls>
    </PaginationWrapper>
  );
};

export default Table;
