import { useMemo, useState } from 'react';
import PageHeader from './PageHeader';
import MetricCard from '../../../components/Common/MetricCard';
import FilterBar from '../../../components/Common/FilterBar';
import DataTable from '../../../components/Table/DataTable';
import ModalForm from '../../../components/forms/ModalForm';
import DynamicForm from '../../../components/forms/DynamicForm';

function ManagementPage({ config }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [sourceRows, setSourceRows] = useState(config.rows)
  const [formOpen, setFormOpen] = useState(false)
  const rows = useMemo(() => sourceRows.filter((row) => {
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || config.searchKeys.some((key) => String(row[key] ?? '').toLowerCase().includes(query))
    const matchesStatus = status === 'all' || row.status === status
    return matchesSearch && matchesStatus
  }), [config, search, sourceRows, status])

  function createItem(values) {
    const nextRow = config.createRow(values, sourceRows.length)
    setSourceRows((current) => [nextRow, ...current])
    setFormOpen(false)
  }

  return (
    <section className="management-page">
      <PageHeader 
        title={config.title} 
        description={config.description} 
        actionLabel={config.actionLabel} 
        onAction={() => setFormOpen(true)} 
      />

      <div className="metrics-grid">
        {config.metrics.map((metric) => 
          <MetricCard key={metric.label} {...metric} />
        )}
      </div>
      
      <article className="panel management-panel">
        <FilterBar 
          searchValue={search} 
          onSearchChange={setSearch} 
          placeholder={config.searchPlaceholder} 
          onClear={() => { setSearch(''); setStatus('all') }}
        >
          <select 
            className="shared-select" 
            value={status} 
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">Tất cả trạng thái</option>
            {config.statuses.map((item) => 
              <option 
                key={item.value} 
                value={item.value}
              >
                {item.label}
              </option>
            )}
          </select>
        </FilterBar>

        <div className="management-toolbar">
          <span>Hiển thị <strong>{rows.length}</strong> kết quả</span>
          <button className="export-button">↓ Xuất dữ liệu</button>
        </div>

        <DataTable 
          columns={config.columns} 
          rows={rows} 
          rowKey={config.rowKey} 
          emptyTitle={config.emptyTitle} 
        />
      </article>

      <ModalForm 
        open={formOpen} 
        title={config.formTitle} 
        description={config.formDescription} 
        onClose={() => setFormOpen(false)}
      >
        <DynamicForm 
          fields={config.formFields} 
          onCancel={() => setFormOpen(false)} 
          onSubmit={createItem} 
          submitLabel={config.submitLabel} 
        />
      </ModalForm>
    </section>
  )
}

export default ManagementPage
