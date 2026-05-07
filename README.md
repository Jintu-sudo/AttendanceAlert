# 📋 AttendanceAlert — Student Attendance Warning System

> A Vite-powered static web app that flags students at risk of attendance shortage. Runs entirely in the browser — no server, no backend, no login.

---

## 🌟 Features

- 📁 Upload any attendance CSV or load built-in sample data
- 🎚 Adjustable minimum attendance threshold (50–99%)
- 🔴🟡🟢 Auto risk classification — Critical / Warning / Safe
- 📊 Attendance distribution + subject-wise bar charts
- 🔍 Filter by status, subject, search by name or ID
- 👤 Student drill-down — see per-subject breakdown + exact classes needed
- ⬇ Export full scored report as CSV

---

## 🗂 Project Structure

```
AttendanceAlert/
├── index.html          ← Entry point
├── src/
│   ├── main.js         ← All app logic (CSV parsing, scoring, charts, filters)
│   └── style.css       ← Dark-themed UI styles
├── sample_data.csv     ← Sample dataset to test instantly
├── vite.config.js      ← Vite config (base: './' for GitHub Pages)
├── package.json
├── README.md
└── .github/
    └── workflows/
        └── deploy.yml  ← Auto-deploy to GitHub Pages on push
```

---

## 🚀 Run Locally

**Step 1 — Install dependencies**
```bash
npm install
```

**Step 2 — Start dev server**
```bash
npm run dev
```

Opens at `http://localhost:5173`

**Step 3 — Build for production**
```bash
npm run build
```

Output goes into the `dist/` folder.

---

## 📁 CSV Format

| Column | Required | Description |
|---|---|---|
| `name` | ✅ Yes | Student full name |
| `subject` | ✅ Yes | Subject / course name |
| `total_classes` | ✅ Yes | Total classes held so far |
| `attended` | ✅ Yes | Classes the student attended |
| `student_id` | ❌ Optional | Student ID / enrollment number |
| `roll_no` | ❌ Optional | Roll number |

**Example:**
```csv
student_id,name,subject,total_classes,attended,roll_no
S001,Arjun Sharma,Mathematics,60,54,1
S002,Priya Das,Physics,50,38,2
```

> 💡 One row per student per subject. A student with 3 subjects = 3 rows.

---

## 🧮 How Risk is Calculated

**Attendance %**
```
attendance % = (attended / total_classes) × 100
```

**Status thresholds**

| Status | Condition |
|---|---|
| 🔴 Critical | Attendance < 60% |
| 🟡 Warning | Attendance < threshold (default 75%) |
| 🟢 Safe | Attendance ≥ threshold |

**Classes needed to reach threshold**
```
classes_needed = ceil((threshold × total - attended) / (1 - threshold))
```

Example — threshold 75%, attended 30, total 60:
```
classes_needed = ceil((0.75×60 - 30) / 0.25) = ceil(15 / 0.25) = 60
```

---

## ☁️ Deploy on GitHub Pages

**Step 1 — Push to GitHub**
```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/AttendanceAlert.git
git push -u origin main
```

**Step 2 — Enable GitHub Pages**
1. Go to your repo on GitHub
2. Click **Settings → Pages**
3. Under **Source**, select **GitHub Actions**
4. Click **Save**

**Step 3 — Done! 🎉**

The `.github/workflows/deploy.yml` file automatically builds and deploys on every push to `main`.

Your app will be live at:
```
https://yourusername.github.io/AttendanceAlert/
```

---

## 🛠 Tech Stack

| Tool | Purpose |
|---|---|
| [Vite](https://vitejs.dev/) | Build tool + dev server |
| [Chart.js](https://www.chartjs.org/) | Bar charts |
| [PapaParse](https://www.papaparse.com/) | CSV parsing in the browser |
| Vanilla JS | All app logic — no framework |

---

## 📦 Requirements

- Node.js 18+
- npm 9+

No backend. No Python. No server. Just open the browser. 🚀