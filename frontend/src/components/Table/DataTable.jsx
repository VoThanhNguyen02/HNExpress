import EmptyState from '../Common/EmptyState.jsx'

function DataTable({ columns, rows, rowKey = 'id', emptyTitle }) {
  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead><tr>{columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row[rowKey]}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}</tbody>
      </table>
      {rows.length === 0 && <EmptyState title={emptyTitle} description="Hãy thử thay đổi điều kiện tìm kiếm." />}
    </div>
  )
}

export default DataTable
