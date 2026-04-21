/**
 * ============================================================
 *  BVHB · HEALTHCARE DASHBOARD – Apps Script Web API
 * ============================================================
 *
 *  SHEETS MONG ĐỢI (đúng 6 sheet):
 *   1. dim_departments
 *   2. dim_doctors
 *   3. fact_admissions
 *   4. fact_daily_occupancy
 *   5. fact_procedures
 *   6. summary_by_department
 *
 *  Lưu ý: dashboard dùng pre-aggregated data nên khi dùng với
 *  Google Sheets live, Apps Script sẽ auto-compute các aggregates.
 *
 *  Xem README_HEALTHCARE.md
 *  ============================================================
 */

function doGet(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    const departments = readSheet(ss, 'dim_departments');
    const doctors = readSheet(ss, 'dim_doctors');
    const admissions = readSheet(ss, 'fact_admissions');
    const occupancy = readSheet(ss, 'fact_daily_occupancy');
    const procedures = readSheet(ss, 'fact_procedures');
    const summary = readSheet(ss, 'summary_by_department');

    // Auto-derive admit_month from admit_date, compute aggregates
    admissions.forEach(a => {
      if (a.admit_date && typeof a.admit_date === 'string' && a.admit_date.length >= 7) {
        a.admit_month = a.admit_date.substring(0, 7);
      }
    });

    // Aggregates for dashboard
    const monthlyAdm = aggregateBy(admissions, ['admit_month','dept_id'], {
      admissions_count: 'count',
      avg_los: a => a.length_of_stay_days,
      total_revenue: a => a.total_cost_vnd,
      mortality: a => a.is_mortality ? 1 : 0,
      readmission: a => a.is_readmission_30d ? 1 : 0,
      surgeries: a => a.had_surgery ? 1 : 0,
    });

    const admTypes = aggregateBy(admissions, ['admit_month','admission_type'], { count: 'count' });
    const severityCounts = aggregateBy(admissions, ['dept_id','severity'], { count: 'count' });
    const insuranceCounts = aggregateBy(admissions, ['insurance_type','admit_month'], { count: 'count' });
    const hourCounts = aggregateBy(admissions, ['admit_hour','admit_weekday'], { count: 'count' });

    // Age groups
    const ageCounts = {};
    admissions.forEach(a => {
      let ageGroup = '65+ (Cao tuổi)';
      const age = Number(a.patient_age);
      if (age <= 14) ageGroup = '0-14 (Trẻ em)';
      else if (age <= 30) ageGroup = '15-30';
      else if (age <= 50) ageGroup = '31-50';
      else if (age <= 65) ageGroup = '51-65';
      const key = ageGroup + '|' + a.patient_gender;
      ageCounts[key] = (ageCounts[key] || 0) + 1;
    });
    const ageCountsArr = Object.entries(ageCounts).map(([k,v]) => {
      const [age_group, patient_gender] = k.split('|');
      return { age_group, patient_gender, count: v };
    });

    // Monthly occupancy per dept
    const occMonthly = aggregateBy(occupancy, ['month','dept_id'], { avg_occupancy_pct: r => r.occupancy_pct });

    // Daily hospital-wide occupancy
    const occDailyMap = {};
    occupancy.forEach(r => {
      if (!occDailyMap[r.date]) occDailyMap[r.date] = { total_occupied: 0, total_capacity: 0 };
      occDailyMap[r.date].total_occupied += Number(r.occupied_beds);
      occDailyMap[r.date].total_capacity += Number(r.bed_capacity);
    });
    const occDaily = Object.entries(occDailyMap).map(([date, v]) => ({
      date, total_occupied: v.total_occupied, total_capacity: v.total_capacity,
      occupancy_pct: Math.round(v.total_occupied/v.total_capacity*1000)/10
    }));

    // Hospital-wide KPIs
    const total = admissions.length;
    const mortality = admissions.filter(a => a.is_mortality).length;
    const readmission = admissions.filter(a => a.is_readmission_30d).length;
    const rated = admissions.filter(a => a.satisfaction_score !== '' && a.satisfaction_score != null);
    const avgSat = rated.length ? rated.reduce((s,a) => s + Number(a.satisfaction_score), 0) / rated.length : 0;
    const avgLos = admissions.reduce((s,a) => s + Number(a.length_of_stay_days), 0) / total;
    const totalCap = occupancy.reduce((s,r) => s + Number(r.bed_capacity), 0) / (occDaily.length || 1);
    const avgOcc = occupancy.reduce((s,r) => s + Number(r.occupancy_pct), 0) / occupancy.length;

    const hospitalKpis = {
      total_admissions: total,
      total_discharged: admissions.filter(a => a.discharge_date !== '').length,
      currently_admitted: admissions.filter(a => a.discharge_date === '').length,
      mortality_count: mortality,
      mortality_rate_pct: Math.round(mortality/total*10000)/100,
      readmission_30d_count: readmission,
      readmission_rate_pct: Math.round(readmission/total*1000)/10,
      total_surgeries: admissions.filter(a => a.had_surgery).length,
      total_revenue_vnd: Math.round(admissions.reduce((s,a) => s + Number(a.total_cost_vnd), 0)),
      avg_los_days: Math.round(avgLos * 10) / 10,
      avg_occupancy_pct: Math.round(avgOcc * 10) / 10,
      avg_satisfaction: Math.round(avgSat * 100) / 100,
      satisfaction_responses: rated.length,
    };

    // Sample 2000 admissions
    const sampled = admissions.length > 2000 ?
      admissions.filter((_, i) => Math.random() < 2000/admissions.length).slice(0, 2000) :
      admissions;

    const payload = {
      dim_departments: departments,
      dim_doctors: doctors,
      hospital_kpis: hospitalKpis,
      monthly_admissions: monthlyAdm,
      admission_types: admTypes,
      severity_counts: severityCounts,
      age_counts: ageCountsArr,
      insurance_counts: insuranceCounts,
      hour_counts: hourCounts,
      occupancy_daily: occDaily,
      occupancy_monthly_dept: occMonthly,
      summary_by_department: summary,
      sample_admissions: sampled,
      meta: {
        source: 'google_sheets_live',
        hospital: 'Bệnh viện Đa khoa Hòa Bình',
        bed_capacity: 450,
        total_admissions: total,
        last_updated: new Date().toISOString()
      }
    };

    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      error: true, message: err.message, stack: err.stack
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function readSheet(spreadsheet, sheetName) {
  const sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) throw new Error('Không tìm thấy sheet: "' + sheetName + '"');
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(h => String(h).trim());
  return values.slice(1).map(row => {
    const obj = {};
    headers.forEach((key, idx) => {
      let v = row[idx];
      if (v instanceof Date) v = Utilities.formatDate(v, 'UTC', 'yyyy-MM-dd');
      if (v === null || v === undefined) v = '';
      obj[key] = v;
    });
    return obj;
  });
}

function aggregateBy(rows, groupCols, metrics) {
  const agg = {};
  rows.forEach(r => {
    const key = groupCols.map(c => r[c]).join('|');
    if (!agg[key]) {
      agg[key] = {};
      groupCols.forEach(c => agg[key][c] = r[c]);
      Object.keys(metrics).forEach(m => agg[key][m] = []);
    }
    Object.keys(metrics).forEach(m => {
      const fn = metrics[m];
      if (fn === 'count') agg[key][m].push(1);
      else agg[key][m].push(Number(fn(r)) || 0);
    });
  });
  return Object.values(agg).map(obj => {
    const result = {};
    groupCols.forEach(c => result[c] = obj[c]);
    Object.keys(metrics).forEach(m => {
      if (metrics[m] === 'count') result[m] = obj[m].length;
      else if (m.startsWith('avg_')) result[m] = Math.round(obj[m].reduce((a,b)=>a+b,0) / obj[m].length * 10) / 10;
      else result[m] = obj[m].reduce((a,b)=>a+b,0);
    });
    return result;
  });
}

function testReadData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ['dim_departments','dim_doctors','fact_admissions','fact_daily_occupancy','fact_procedures','summary_by_department'].forEach(name => {
    try { Logger.log('✓ ' + name + ': ' + readSheet(ss, name).length + ' rows'); }
    catch (err) { Logger.log('✗ ' + name + ': ' + err.message); }
  });
}

/**
 * Flag departments with concerning metrics - for medical director review
 */
function auditHighMortalityDepts() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const summary = readSheet(ss, 'summary_by_department');
  Logger.log('=== KHOA CÓ MORTALITY > 2% HOẶC READMISSION > 10% ===');
  summary
    .filter(d => Number(d.mortality_rate_pct) > 2 || Number(d.readmission_rate_pct) > 10)
    .sort((a,b) => Number(b.mortality_rate_pct) - Number(a.mortality_rate_pct))
    .forEach(d => {
      Logger.log(d.dept_name + ' · Mortality ' + d.mortality_rate_pct + '% · Readmission ' + d.readmission_rate_pct + '% · ALOS ' + d.avg_los_days + 'd (target ' + d.target_alos_days + 'd) · ' + d.total_admissions + ' admissions');
    });
}

function computeHospitalKPIs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const admissions = readSheet(ss, 'fact_admissions');
  const occupancy = readSheet(ss, 'fact_daily_occupancy');
  const total = admissions.length;
  const mortality = admissions.filter(a => a.is_mortality).length;
  const readmission = admissions.filter(a => a.is_readmission_30d).length;
  const avgLos = admissions.reduce((s,a) => s + Number(a.length_of_stay_days), 0) / total;
  const avgOcc = occupancy.reduce((s,r) => s + Number(r.occupancy_pct), 0) / occupancy.length;

  Logger.log('=== HOSPITAL KPIs ===');
  Logger.log('Total admissions: ' + total);
  Logger.log('Bed occupancy: ' + avgOcc.toFixed(1) + '% (target 75-85%)');
  Logger.log('ALOS: ' + avgLos.toFixed(1) + ' ngày');
  Logger.log('Mortality: ' + (mortality/total*100).toFixed(2) + '% (target <2%)');
  Logger.log('Readmission 30d: ' + (readmission/total*100).toFixed(1) + '% (target <10%)');
  Logger.log('Surgeries: ' + admissions.filter(a => a.had_surgery).length);
}
