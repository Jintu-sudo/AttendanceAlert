import Papa from 'papaparse'
import Chart from 'chart.js/auto'

// ── State ──────────────────────────────────────────────
let threshold = 75
let allRows = []
let charts = {}

// ── DOM refs ───────────────────────────────────────────
const landing = document.getElementById('landing')
const dashboard = document.getElementById('dashboard')
const fileInput = document.getElementById('fileInput')
const uploadZone = document.getElementById('uploadZone')
const threshValue = document.getElementById('threshValue')
const tableBody = document.getElementById('tableBody')
const statusFilter = document.getElementById('statusFilter')
const subjectFilter = document.getElementById('subjectFilter')
const searchInput = document.getElementById('searchInput')
const drilldown = document.getElementById('drilldown')

// ── Threshold controls ──────────────────────────────────
document.getElementById('threshUp').onclick = () => {
  if (threshold < 99) { threshold++; threshValue.textContent = threshold }
}
document.getElementById('threshDown').onclick = () => {
  if (threshold > 50) { threshold--; threshValue.textContent = threshold }
}

// ── Upload ─────────────────────────────────────────────
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over') })
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'))
uploadZone.addEventListener('drop', e => {
  e.preventDefault(); uploadZone.classList.remove('drag-over')
  const file = e.dataTransfer.files[0]
  if (file) parseCSV(file)
})
fileInput.addEventListener('change', () => { if (fileInput.files[0]) parseCSV(fileInput.files[0]) })

// ── Load sample ────────────────────────────────────────
document.getElementById('loadSample').addEventListener('click', async () => {
  const res = await fetch('./sample_data.csv')
  const text = await res.text()
  parseText(text)
})

// ── Parse CSV ──────────────────────────────────────────
function parseCSV(file) {
  Papa.parse(file, {
    header: true, skipEmptyLines: true,
    complete: r => processData(r.data),
    error: () => toast('Failed to parse CSV', 'error')
  })
}

function parseText(text) {
  const r = Papa.parse(text, { header: true, skipEmptyLines: true })
  processData(r.data)
}

// ── Process Data ───────────────────────────────────────
function processData(raw) {
  const required = ['name', 'subject', 'total_classes', 'attended']
  const cols = Object.keys(raw[0] || {}).map(c => c.trim().toLowerCase())
  const missing = required.filter(r => !cols.includes(r))
  if (missing.length) {
    toast(`Missing columns: ${missing.join(', ')}`, 'error'); return
  }

  allRows = raw.map((row, i) => {
    const total = parseInt(row.total_classes) || 0
    const att = parseInt(row.attended) || 0
    const pct = total > 0 ? Math.round((att / total) * 100) : 0
    const needed = calcNeeded(att, total, threshold)
    let status = 'safe'
    if (pct < 60) status = 'danger'
    else if (pct < threshold) status = 'warning'
    return {
      id: (row.student_id || row.id || `S${String(i+1).padStart(3,'0')}`).trim(),
      name: (row.name || 'Unknown').trim(),
      subject: (row.subject || 'N/A').trim(),
      total, attended: att, pct,
      roll: row.roll_no || row.roll || (i + 1),
      status, needed
    }
  })

  showDashboard()
}

function calcNeeded(attended, total, thresh) {
  // how many MORE classes to attend to reach threshold
  // (attended + x) / (total + x) >= thresh/100
  const t = thresh / 100
  if (attended / total >= t) return 0
  const x = Math.ceil((t * total - attended) / (1 - t))
  return x > 0 ? x : 0
}

// ── Dashboard ──────────────────────────────────────────
function showDashboard() {
  landing.classList.add('hidden')
  dashboard.classList.remove('hidden')

  renderSummaryCards()
  renderCharts()
  populateSubjectFilter()
  renderTable()
}

function renderSummaryCards() {
  const total = [...new Set(allRows.map(r => r.id + '|' + r.name))].length
  const safeCount = allRows.filter(r => r.status === 'safe').length
  const warnCount = allRows.filter(r => r.status === 'warning').length
  const dangerCount = allRows.filter(r => r.status === 'danger').length
  const avg = Math.round(allRows.reduce((s, r) => s + r.pct, 0) / allRows.length)

  document.getElementById('summaryCards').innerHTML = `
    <div class="stat-card total">
      <div class="stat-num">${total}</div>
      <div class="stat-label">Total Students</div>
    </div>
    <div class="stat-card safe">
      <div class="stat-num">${safeCount}</div>
      <div class="stat-label">🟢 Safe (≥${threshold}%)</div>
    </div>
    <div class="stat-card warn">
      <div class="stat-num">${warnCount}</div>
      <div class="stat-label">🟡 Warning (&lt;${threshold}%)</div>
    </div>
    <div class="stat-card danger">
      <div class="stat-num">${dangerCount}</div>
      <div class="stat-label">🔴 Critical (&lt;60%)</div>
    </div>
    <div class="stat-card avg">
      <div class="stat-num">${avg}%</div>
      <div class="stat-label">Avg Attendance</div>
    </div>
  `
}

function renderCharts() {
  // destroy old charts
  Object.values(charts).forEach(c => c.destroy())
  charts = {}

  // Distribution chart
  const buckets = { '0–40%': 0, '41–60%': 0, '61–75%': 0, '76–90%': 0, '91–100%': 0 }
  allRows.forEach(r => {
    if (r.pct <= 40) buckets['0–40%']++
    else if (r.pct <= 60) buckets['41–60%']++
    else if (r.pct <= 75) buckets['61–75%']++
    else if (r.pct <= 90) buckets['76–90%']++
    else buckets['91–100%']++
  })

  charts.dist = new Chart(document.getElementById('distChart'), {
    type: 'bar',
    data: {
      labels: Object.keys(buckets),
      datasets: [{
        data: Object.values(buckets),
        backgroundColor: ['#f87171','#f87171','#facc15','#4ade80','#4ade80'],
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#6b6b88', font: { family: 'DM Mono' } }, grid: { color: '#2a2a3a' } },
        y: { ticks: { color: '#6b6b88', font: { family: 'DM Mono' } }, grid: { color: '#2a2a3a' } }
      }
    }
  })

  // Subject-wise chart
  const subjects = {}
  allRows.forEach(r => {
    if (!subjects[r.subject]) subjects[r.subject] = []
    subjects[r.subject].push(r.pct)
  })
  const subLabels = Object.keys(subjects)
  const subAvgs = subLabels.map(s => Math.round(subjects[s].reduce((a, b) => a + b, 0) / subjects[s].length))

  charts.subject = new Chart(document.getElementById('subjectChart'), {
    type: 'bar',
    data: {
      labels: subLabels,
      datasets: [{
        data: subAvgs,
        backgroundColor: subAvgs.map(v => v < 60 ? '#f87171' : v < threshold ? '#facc15' : '#4ade80'),
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: {
        x: {
          min: 0, max: 100,
          ticks: { color: '#6b6b88', font: { family: 'DM Mono' }, callback: v => v + '%' },
          grid: { color: '#2a2a3a' }
        },
        y: { ticks: { color: '#6b6b88', font: { family: 'DM Mono' } }, grid: { color: '#2a2a3a' } }
      }
    }
  })
}

function populateSubjectFilter() {
  const subjects = [...new Set(allRows.map(r => r.subject))].sort()
  subjectFilter.innerHTML = `<option value="all">All Subjects</option>` +
    subjects.map(s => `<option value="${s}">${s}</option>`).join('')
}

// ── Table ──────────────────────────────────────────────
function renderTable() {
  const status = statusFilter.value
  const subject = subjectFilter.value
  const search = searchInput.value.toLowerCase()

  let rows = allRows.filter(r => {
    if (status === 'danger' && r.status !== 'danger') return false
    if (status === 'warning' && r.status !== 'warning') return false
    if (status === 'safe' && r.status !== 'safe') return false
    if (subject !== 'all' && r.subject !== subject) return false
    if (search && !r.name.toLowerCase().includes(search) && !r.id.toLowerCase().includes(search)) return false
    return true
  })

  if (!rows.length) {
    tableBody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:32px">No records found</td></tr>`
    return
  }

  tableBody.innerHTML = rows.map(r => {
    const color = r.pct < 60 ? 'var(--danger)' : r.pct < threshold ? 'var(--warn)' : 'var(--safe)'
    const badge = r.status === 'danger' ? 'badge-danger' : r.status === 'warning' ? 'badge-warn' : 'badge-safe'
    const label = r.status === 'danger' ? '🔴 Critical' : r.status === 'warning' ? '🟡 Warning' : '🟢 Safe'
    const neededTxt = r.needed > 0 ? `+${r.needed} needed` : '—'
    return `
      <tr data-id="${r.id}" data-name="${r.name}">
        <td>${r.roll}</td>
        <td><strong>${r.name}</strong></td>
        <td style="color:var(--muted)">${r.id}</td>
        <td>${r.subject}</td>
        <td>${r.attended}</td>
        <td>${r.total}</td>
        <td>
          <div class="pct-bar">
            <div class="bar-track">
              <div class="bar-fill" style="width:${r.pct}%;background:${color}"></div>
            </div>
            <span style="color:${color};font-weight:600">${r.pct}%</span>
          </div>
        </td>
        <td style="color:${r.needed > 0 ? 'var(--danger)' : 'var(--muted)'};font-size:0.78rem">${neededTxt}</td>
        <td><span class="badge ${badge}">${label}</span></td>
      </tr>
    `
  }).join('')

  // Row click → drilldown
  tableBody.querySelectorAll('tr').forEach(tr => {
    tr.addEventListener('click', () => {
      const name = tr.dataset.name
      const id = tr.dataset.id
      showDrilldown(name, id)
    })
  })
}

statusFilter.addEventListener('change', renderTable)
subjectFilter.addEventListener('change', renderTable)
searchInput.addEventListener('input', renderTable)

// ── Drilldown ──────────────────────────────────────────
function showDrilldown(name, id) {
  const studentRows = allRows.filter(r => r.name === name && r.id === id)
  if (!studentRows.length) return

  const avgPct = Math.round(studentRows.reduce((s, r) => s + r.pct, 0) / studentRows.length)
  const totalAtt = studentRows.reduce((s, r) => s + r.attended, 0)
  const totalCls = studentRows.reduce((s, r) => s + r.total, 0)
  const atRisk = studentRows.filter(r => r.status !== 'safe')

  document.getElementById('drillName').textContent = `${name} (${id})`

  const alertHtml = atRisk.length
    ? `<div class="alert-box">⚠ At risk in ${atRisk.length} subject(s): ${atRisk.map(r => `<strong>${r.subject}</strong> (${r.pct}%)`).join(', ')}. Needs ${atRisk.map(r => r.needed > 0 ? `+${r.needed} in ${r.subject}` : '').filter(Boolean).join(', ')} more class(es) to reach ${threshold}%.</div>`
    : `<div class="safe-box">✅ All subjects above ${threshold}% threshold. Keep it up!</div>`

  document.getElementById('drillContent').innerHTML = `
    ${alertHtml}
    <div class="drill-grid">
      <div class="drill-card">
        <div class="drill-card-label">Overall Avg</div>
        <div class="drill-card-val" style="color:${avgPct < 60 ? 'var(--danger)' : avgPct < threshold ? 'var(--warn)' : 'var(--safe)'}">${avgPct}%</div>
      </div>
      <div class="drill-card">
        <div class="drill-card-label">Total Attended</div>
        <div class="drill-card-val">${totalAtt}</div>
      </div>
      <div class="drill-card">
        <div class="drill-card-label">Total Classes</div>
        <div class="drill-card-val">${totalCls}</div>
      </div>
      <div class="drill-card">
        <div class="drill-card-label">Subjects</div>
        <div class="drill-card-val">${studentRows.length}</div>
      </div>
    </div>
    <div class="drill-subjects">
      <table>
        <thead><tr><th>Subject</th><th>Attended</th><th>Total</th><th>%</th><th>Status</th><th>Classes Needed</th></tr></thead>
        <tbody>
          ${studentRows.map(r => {
            const color = r.pct < 60 ? 'var(--danger)' : r.pct < threshold ? 'var(--warn)' : 'var(--safe)'
            const badge = r.status === 'danger' ? 'badge-danger' : r.status === 'warning' ? 'badge-warn' : 'badge-safe'
            const label = r.status === 'danger' ? '🔴 Critical' : r.status === 'warning' ? '🟡 Warning' : '🟢 Safe'
            return `<tr>
              <td><strong>${r.subject}</strong></td>
              <td>${r.attended}</td>
              <td>${r.total}</td>
              <td style="color:${color};font-weight:700">${r.pct}%</td>
              <td><span class="badge ${badge}">${label}</span></td>
              <td style="color:${r.needed > 0 ? 'var(--danger)':'var(--muted)'}">
                ${r.needed > 0 ? `+${r.needed} more` : '✓'}
              </td>
            </tr>`
          }).join('')}
        </tbody>
      </table>
    </div>
  `

  drilldown.classList.remove('hidden')
  drilldown.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

document.getElementById('closeDrill').addEventListener('click', () => {
  drilldown.classList.add('hidden')
})

// ── Back ───────────────────────────────────────────────
document.getElementById('backBtn').addEventListener('click', () => {
  dashboard.classList.add('hidden')
  landing.classList.remove('hidden')
  allRows = []
  drilldown.classList.add('hidden')
  fileInput.value = ''
})

// ── Export ─────────────────────────────────────────────
document.getElementById('exportBtn').addEventListener('click', () => {
  const csv = Papa.unparse(allRows.map(r => ({
    student_id: r.id,
    name: r.name,
    roll_no: r.roll,
    subject: r.subject,
    attended: r.attended,
    total_classes: r.total,
    attendance_pct: r.pct,
    status: r.status,
    classes_needed_for_threshold: r.needed
  })))
  const blob = new Blob([csv], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'attendance_report.csv'
  a.click()
  toast('Exported successfully!', 'success')
})

// ── Toast ──────────────────────────────────────────────
function toast(msg, type = 'info') {
  const t = document.createElement('div')
  t.className = `toast ${type}`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3200)
}
