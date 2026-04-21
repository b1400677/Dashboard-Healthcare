# 🏥 BVHB · Healthcare / Hospital Analytics Dashboard

Bộ công cụ phân tích hoạt động bệnh viện cho công ty giả lập **Bệnh viện Đa khoa Hòa Bình (BVHB)** — BV Đa khoa hạng II, 450 giường.

> ⚠️ **Dữ liệu giả lập**. Bệnh viện fictional. Schema áp dụng được cho bất kỳ bệnh viện nào có HIS (Hospital Information System) như FPT.HIS, VieSoft HIS, Medpro, hoặc VietMedical.

---

## 📦 Files

| File | Vai trò |
|------|---------|
| `dashboard_healthcare.html` | Dashboard với Bed Occupancy hero + 6 KPIs + 6 charts + dept scorecard |
| `google_apps_script_healthcare.gs` | API đọc từ Google Sheets + auto-aggregate |
| `healthcare_data.xlsx` | 6 sheets star schema |
| `README_HEALTHCARE.md` | File này |

---

## 🏢 Bệnh viện Đa khoa Hòa Bình (BVHB)

| Thông tin | Giá trị |
|-----------|---------|
| Phân loại | BV Đa khoa hạng II |
| **Sức chứa** | **450 giường** |
| Địa điểm | TP. Hồ Chí Minh |
| **Khoa** | **12** (Nội, Ngoại, Sản, Nhi, Cấp cứu, Tim mạch, Thần kinh, CTCH, Mắt, TMH, Da liễu, Ung bướu) |
| **Bác sĩ** | **108** (từ BS. đến GS.TS.) |
| **Admissions** (12 tháng) | **18,000** (~50/ngày) |
| **Surgeries** | 4,439 |
| **Revenue** | 218.3 tỷ VND |

### 📈 KPIs hiện tại

| KPI | BVHB | Benchmark | Status |
|-----|------|-----------|--------|
| **Bed Occupancy** | **70.6%** | 75-85% | 🟡 Slightly under |
| **ALOS** | **6.2 ngày** | 4-7 ngày | 🟢 OK |
| **Mortality Rate** | **2.74%** | <2% | 🔴 Above target |
| **Readmission 30-day** | **6.7%** | <10% | 🟢 Good |
| **Patient Satisfaction** | **4.13/5** | ≥4.0 | 🟢 Good |

---

## 🎯 KPIs đặc trưng Healthcare

### Các chỉ số quan trọng theo Joint Commission & VN Bộ Y tế

| KPI | Định nghĩa | Importance |
|-----|-----------|-----------|
| **Bed Occupancy Rate** | Giường đang dùng / Tổng giường | Capacity planning, revenue driver |
| **ALOS** (Average Length of Stay) | Tổng ngày nằm viện / Tổng bệnh nhân xuất viện | Efficiency, quality indicator |
| **Mortality Rate** | Tử vong nội viện / Tổng admissions | Quality of care (key quality metric) |
| **Readmission 30-day** | Tái nhập viện trong 30 ngày / Xuất viện | Quality of care & discharge planning |
| **OR Utilization** | Giờ phẫu thuật thực / Giờ OR có sẵn | Surgical efficiency |
| **Bed Turnover Rate** | Admissions / Beds | How fast beds turn over |
| **Case Mix Index** | Average severity weighting | Acuity/complexity measurement |
| **Patient Satisfaction** | HCAHPS score (hoặc survey) | Patient experience, reputation |

---

## 🗄️ Database Schema (Star Schema · 6 sheets)

```
dim_departments (12 khoa · Nội/Ngoại/Sản/Nhi/Cấp cứu/Chuyên khoa)
  - bed_capacity · doctors · nurses
  - target_alos · target_occupancy
                 ↓
dim_doctors (108 bác sĩ · title từ BS. đến GS.TS.)
  - dept_id · years_experience · is_on_call
                 ↓
fact_admissions (18,000 rows) ← main fact
  - patient_id, age, gender
  - admit_date (hourly granularity), admit_weekday
  - dept_id, doctor_id
  - admission_type (5 loại: Theo hẹn/Cấp cứu/Chuyển viện/PT chỉ định/Sinh đẻ)
  - diagnosis (theo ICD-10 VN)
  - severity (Nhẹ/Vừa/Nặng/Nguy kịch)
  - insurance_type (BHYT/Self-pay/BH thương mại)
  - length_of_stay_days, had_surgery
  - total_cost_vnd, patient_pay_vnd
  - discharge_type, is_readmission_30d, is_mortality
  - satisfaction_score (1-5, optional)
                 ↓
fact_daily_occupancy (4,380 rows) — 365 ngày × 12 khoa
  - date, dept_id, bed_capacity, occupied_beds, occupancy_pct
                 ↓
fact_procedures (4,439 rows) — phẫu thuật
  - admission_id, surgery_name, duration_min, severity
                 ↓
summary_by_department (12 rows) — pre-aggregated
  - admissions, occupancy, ALOS, mortality, readmission, surgeries, revenue, satisfaction
```

### Diagnosis Categories (theo ICD-10 VN)
- **Nội**: Đái tháo đường, Tăng huyết áp, Viêm dạ dày, Viêm phổi, Suy thận...
- **Ngoại**: Viêm ruột thừa, Sỏi mật, Thoát vị, Trĩ, U xơ tử cung...
- **Sản**: Mổ lấy thai, Sinh thường, Viêm nhiễm phụ khoa, Thai ngoài tử cung...
- **Nhi**: Viêm phổi trẻ em, Tiêu chảy cấp, Tay chân miệng, Hen phế quản...
- **Cấp cứu**: TNGT, Đột quỵ, NMCT, Ngộ độc, Xuất huyết tiêu hóa...
- **Ung bướu**: Ung thư phổi/dạ dày/vú/đại tràng, Hóa trị, Xạ trị...

---

## 🚀 Cách dùng

**Option 1 (standalone)**: Mở `dashboard_healthcare.html` → chạy ngay.

**Option 2 (Google Sheets sync)**:
1. Upload `healthcare_data.xlsx` → Google Sheets → Save as Google Sheets
2. Extensions → Apps Script → paste `google_apps_script_healthcare.gs`
3. Deploy → Web app → Access "Anyone"
4. Dán URL vào dashboard

### 🌟 Apps Script đặc biệt
- **Auto-aggregate** — pre-compute monthly, hour, age, severity breakdowns
- **Auto-derive** `admit_month` từ `admit_date`
- `auditHighMortalityDepts()` — **signature function healthcare**: flag khoa có mortality >2% hoặc readmission >10% → Quality Improvement Committee focus
- `computeHospitalKPIs()` — quick KPI check

---

## 📊 Dashboard — đặc trưng Healthcare

### 🎯 Bed Occupancy Hero (lớn nhất)
- **Occupancy % giá trị lớn (64px)** bên trái
- **Status badge 4 tiers**: OPTIMAL (75-90%) / OVER CAPACITY (>90%) / UNDER TARGET (60-75%) / LOW (<60%)
- **Total beds breakdown**: X / 450 giường

### 6 Mini KPIs
1. **Total Admissions** (số lượt nhập viện)
2. **ALOS** — Average Length of Stay (ngày)
3. **Mortality Rate** (với benchmark <2%)
4. **Readmission 30-day** (với benchmark <10%)
5. **Surgeries** total (+ % admissions có PT)
6. **Patient Satisfaction** (1-5 stars)

### 6 Charts

1. **Admissions & Occupancy theo tháng** (combo: bar + 2 lines)
   - Admissions (bar) + Occupancy % (line sage) + ALOS (line gold dashed)
2. **Admission type mix** (doughnut) — 5 loại admission
3. **Phân bố tuổi × giới tính** (stacked bar) — 5 age groups × M/F
4. **Severity theo khoa** (horizontal stacked bar) — Nhẹ/Vừa/Nặng/Nguy kịch
5. **🔥 Hour × Day Heatmap** — 7 days × 24h, màu teal theo volume, identify peak admission times
6. **Loại bảo hiểm theo tháng** (stacked bar) — BHYT/Self-pay/BH thương mại trend

### 📋 Department Performance Scorecard (12 khoa)
Mỗi khoa hiển thị với color-coded badges:
- Admissions
- **Occupancy bar** (good/warn/alert theo 75-90% target)
- **ALOS badge** (so với target_alos)
- **Mortality badge** (<2% good, 2-4% warn, >4% alert)
- **Readmission badge** (<10% good)
- Surgeries total
- Revenue (tỷ VND)
- **Satisfaction badge** (≥4 good)

### 3 Filters
Khoa · Loại khoa · Period

---

## 🎯 Use cases thực tế bệnh viện

### 1. Daily Morning Rounds
- **Bed Occupancy** → có cần mở thêm giường tạm / từ chối nhập viện?
- Hour heatmap → peak times hôm qua → staffing adjustment
- ED (Cấp cứu) severity → resource allocation

### 2. Monthly BOD Meeting
- Admissions trend → growth rate vs last quarter
- Revenue per department → profit center identification
- Mortality & readmission → Quality Committee discussion

### 3. Capacity Planning
- Occupancy chart → identify constraints
- Khoa Cấp cứu 90%+ thường xuyên → cần đầu tư thêm giường
- Khoa Da liễu 65% → có thể shift resource

### 4. Quality Improvement
- `auditHighMortalityDepts()` → target khoa cho QI project
- Khoa ALOS > target → discharge planning workshop
- Readmission > 10% → follow-up care program

### 5. Insurance Mix Analysis
- BHYT 72% → depend on MOH policy, cần diversify
- Self-pay growing → premium services opportunity
- BH thương mại 10% → corporate partnership opportunity

### 6. Surgical Efficiency
- Surgeries per month → OR utilization
- Surgery duration by type → benchmark vs published standards
- Cataract surgery Mắt: 20-45 min, benchmark 15-30 min → check efficiency

---

## 📈 Benchmarks bệnh viện VN (Bộ Y tế + Joint Commission)

| Metric | World-class | VN Typical | BVHB |
|--------|-------------|-----------|------|
| **Bed Occupancy** | 75-85% | 80-95% (thường xuyên over) | **70.6%** 🟡 |
| **ALOS (Đa khoa)** | 4-6 ngày | 6-9 ngày | **6.2** 🟢 |
| **ALOS (Sản)** | 2-3 ngày | 3-5 ngày | ~3.5 🟢 |
| **ALOS (Ung bướu)** | 5-8 ngày | 8-12 ngày | ~9 🟢 |
| **Mortality** | <1.5% | 2-4% | **2.74%** 🔴 |
| **Readmission 30d** | <8% | 10-15% | **6.7%** 🟢 |
| **Patient Satisfaction** | >4.3/5 | 3.8-4.2 | **4.13** 🟢 |
| **OR Utilization** | >85% | 60-75% | — |
| **Door-to-balloon (MI)** | <90 min | 90-120 min | — |

---

## ⚠️ Tích hợp thực tế với HIS

### HIS Systems phổ biến VN
- **FPT.HIS** (FPT) — Dominant trong các BV lớn
- **VieSoft HIS** — Mid-market
- **Medpro** — Smaller clinics
- **VietMedical** — Regional hospitals

### Data flow
1. **HIS** captures admit/discharge → stores in SQL Server
2. **LIS** (Lab Information System) → xét nghiệm kết quả
3. **RIS/PACS** → imaging records
4. **BHYT claims system** → insurance data
5. Export thành CSV hoặc API → Google Sheets → dashboard

### Privacy & Security (rất quan trọng!)
- **HIPAA compliance** (nếu có bệnh nhân nước ngoài) hoặc **Luật khám chữa bệnh VN**
- **Không hiển thị patient_name** trong dashboard (dùng patient_id)
- **Role-based access** (CEO vs clinical director vs admin)
- Data này đã anonymized (giả lập) — với data thật phải thêm encryption

---

## 💡 Use cases cụ thể cho từng stakeholder

### CEO/Giám đốc bệnh viện
- Bed occupancy hero → capacity utilization at a glance
- Revenue per dept → profit center analysis
- Trend chart → growth rate
- Satisfaction score → reputation management

### Medical Director / Trưởng khoa
- `auditHighMortalityDepts()` → list cần intervention
- Severity distribution → case mix
- Readmission rate → clinical outcomes

### Operations Manager
- Hour heatmap → staffing schedule
- OR utilization → surgical optimization
- ALOS → bed turnover

### Finance / CFO
- Insurance mix chart → revenue predictability
- Revenue per dept → budget allocation
- Patient pay → AR analysis

---

**Tóm lại**: Dashboard Healthcare với **Bed Occupancy** làm hero KPI, 6 mini KPIs theo Joint Commission standards (ALOS, Mortality, Readmission, Surgeries, Satisfaction), **hour×day heatmap** cho ED staffing, department scorecard 12 khoa với color-coded OKR badges. Data theo benchmark VN (Occupancy 70.6% slightly under target, Mortality 2.74% slightly above — cả hai đều actionable). Apps Script có `auditHighMortalityDepts` cho Quality Committee. Schema áp dụng được cho bệnh viện VN dùng HIS thật (với privacy considerations).
