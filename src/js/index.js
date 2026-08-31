// 页面分页全局存储
let currentPage = { patient: 1, monitor: 1, evaluate: 1, trace: 1 };

// 导航切换初始化
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', function () {
        const page = this.getAttribute('data-page');
        switchPage(page);
    });
});
document.querySelectorAll('.module-card').forEach(card => {
    card.addEventListener('click', function () {
        const page = this.getAttribute('data-page');
        switchPage(page);
    });
});

// 切换页面函数
function switchPage(pageName) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === pageName) item.classList.add('active');
    });
    document.querySelectorAll('.page-container').forEach(p => p.classList.remove('active'));
    document.querySelector('.home-container').classList.remove('active');
    if (pageName === 'home') {
        document.querySelector('.home-container').classList.add('active');
    } else {
        const target = document.getElementById('page-' + pageName);
        if (target) target.classList.add('active');
        if (pageName === 'patient') loadPatients(currentPage.patient);
        else if (pageName === 'monitor') loadMon(currentPage.monitor);
        else if (pageName === 'evaluate') loadEvaluations(currentPage.evaluate);
        else if (pageName === 'trace') loadTraces(currentPage.trace);
    }
}
function goHome() { switchPage('home'); }

// 通用分页渲染
function renderPagination(module, pagination, loadFunc) {
    const container = document.querySelector(`#page-${module} .pagination`);
    if (!container) return;
    const totalPages = pagination.totalPages;
    let current = pagination.page;
    let html = '';
    html += `<button onclick="switchPageNum('${module}', 1)" ${current === 1 ? 'disabled' : ''}><i class="fa fa-angle-double-left"></i></button>`;
    html += `<button onclick="switchPageNum('${module}', ${current - 1})" ${current === 1 ? 'disabled' : ''}><i class="fa fa-angle-left"></i></button>`;
    for (let i = Math.max(1, current - 2); i <= Math.min(totalPages, current + 2); i++) {
        html += `<button class="${i === current ? 'active' : ''}" onclick="switchPageNum('${module}', ${i})">${i}</button>`;
    }
    html += `<button onclick="switchPageNum('${module}', ${current + 1})" ${current === totalPages ? 'disabled' : ''}><i class="fa fa-angle-right"></i></button>`;
    html += `<button onclick="switchPageNum('${module}', ${totalPages})" ${current === totalPages ? 'disabled' : ''}><i class="fa fa-angle-double-right"></i></button>`;
    html += `<span class="pagination-info">共 ${pagination.total} 条记录 | 第 ${current}/${totalPages} 页</span>`;
    container.innerHTML = html;
}
window.switchPageNum = function (module, page) {
    currentPage[module] = page;
    if (module === 'patient') loadPatients(page);
    else if (module === 'monitor') loadMon(page);
    else if (module === 'evaluate') loadEvaluations(page);
    else if (module === 'trace') loadTraces(page);
};

// 首页统计数据
async function loadHomeState() {
    try {
        const res = await fetch(`${API_API}/patients/?limit=1000`);
        const patientList = await res.json();
        const totalPatient = patientList.data.length;
        document.querySelector("#inPatientCount").innerText = totalPatient;
        const today = new Date().toISOString().slice(0, 10);
        const todayAdd = patientList.data.filter(p => p.create_time && p.create_time.slice(0, 10) === today).length;
        document.querySelector("#todayNewCount").innerText = todayAdd;
        document.querySelector("#weekRecordCount").innerText = 0;
        document.querySelector("#execRate").innerText = "0%";
        document.querySelector("#evalTotal").innerText = 0;
        document.querySelector("#evalLevel").innerText = "--";
        document.querySelector("#reportCount").innerText = 0;
        document.querySelector("#monthCreate").innerText = 0;
    } catch (err) {
        console.error("首页统计加载失败", err);
    }
}

// ====================== 患者模块 ======================
async function loadPatients(page = 1) {
    currentPage.patient = page;
    const search = document.getElementById('patientSearch')?.value || '';
    const stage = document.getElementById('patientStageFilter')?.value || '';
    try {
        const res = await apiRequest(`/patients/?page=${page}&limit=10&search=${search}&stage=${stage}`);
        renderPatientTable(res.data, res);
    } catch (err) { showMsg('加载患者失败：' + err.message, true); }
}
function renderPatientTable(patients, pagination) {
    const tbody = document.querySelector('#patientTable tbody');
    tbody.innerHTML = '';
    if (!patients.length) {
        tbody.innerHTML = '<tr><td colspan="12" style="text-align:center;">暂无数据</td></tr>';
        renderPagination('patient', pagination);
        return;
    }
    patients.forEach((p, idx) => {
        const riskClass = p.risk_level === '高危' ? 'high' : p.risk_level === '低危' ? 'low' : 'medium';
        const row = tbody.insertRow();
        row.setAttribute('data-id', p.id);
        row.innerHTML = `
            <td>${(pagination.page - 1) * pagination.limit + idx + 1}</td>
            <td>${escapeHtml(p.hospitalization_id)}</td>
            <td>${escapeHtml(p.name)}</td>
            <td>${escapeHtml(p.gender)}</td>
            <td>${p.age}</td>
            <td>${escapeHtml(p.diagnosis)}</td>
            <td>${escapeHtml(p.surgery_name)}</td>
            <td>${p.surgery_date || ''}</td>
            <td>${p.postop_days_text || ''}</td>
            <td>${escapeHtml(p.recovery_stage)}</td>
            <td><span class="level-tag ${riskClass}">${escapeHtml(p.risk_level)}</td>
            <td>
                <span class="action-link" onclick="viewPatient(${p.id})">查看</span>
                <span class="action-link" onclick="editPatient(${p.id})">编辑</span>
            </td>`;
        row.onclick = e => {
            if (!e.target.classList.contains('action-link')) {
                tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
                row.classList.add('selected');
            }
        };
    });
    renderPagination('patient', pagination);
}
window.viewPatient = async id => {
    try {
        const p = await apiRequest(`/patients/${id}`);
        const html = `<table class="detail-table">
            <tr><th>住院号</th><td>${escapeHtml(p.hospitalization_id)}</td><th>姓名</th><td>${escapeHtml(p.name)}</td></tr>
            <tr><th>性别</th><td>${escapeHtml(p.gender)}</td><th>年龄</th><td>${p.age}</td></tr>
            <tr><th>诊断</th><td colspan="3">${escapeHtml(p.diagnosis)}</td></tr>
            <tr><th>手术名称</th><td colspan="3">${escapeHtml(p.surgery_name)}</td></tr>
            <tr><th>手术日期</th><td>${p.surgery_date || ''}</td><th>主刀医生</th><td>${escapeHtml(p.surgeon || '')}</td></tr>
            <tr><th>康复阶段</th><td>${escapeHtml(p.recovery_stage)}</td><th>风险等级</th><td>${escapeHtml(p.risk_level)}</td></tr>
            <tr><th>既往病史</th><td colspan="3">${escapeHtml(p.medical_history || '')}</td></tr>
            <tr><th>备注</th><td colspan="3">${escapeHtml(p.notes || '')}</td></tr>
        </table>`;
        document.getElementById('viewDetailTitle').innerHTML = '<i class="fa fa-user"></i> 患者详细信息';
        document.getElementById('viewDetailContent').innerHTML = html;
        openModal('viewDetail');
    } catch (err) { showMsg('加载详情失败', true); }
};
window.editPatient = async id => {
    try {
        const p = await apiRequest(`/patients/${id}`);
        document.getElementById('patientModalTitle').innerText = '编辑患者';
        document.getElementById('pat_edit_id').value = p.id;
        document.getElementById('pat_hospitalization_id').value = p.hospitalization_id;
        document.getElementById('pat_name').value = p.name;
        document.getElementById('pat_gender').value = p.gender;
        document.getElementById('pat_age').value = p.age;
        document.getElementById('pat_diagnosis').value = p.diagnosis;
        document.getElementById('pat_surgery_name').value = p.surgery_name;
        document.getElementById('pat_surgery_date').value = p.surgery_date || '';
        document.getElementById('pat_surgeon').value = p.surgeon || '';
        document.getElementById('pat_anesthesia_type').value = p.anesthesia_type || '';
        document.getElementById('pat_incision_type').value = p.incision_type || '';
        document.getElementById('pat_recovery_stage').value = p.recovery_stage || '';
        document.getElementById('pat_risk_level').value = p.risk_level || '';
        document.getElementById('pat_medical_history').value = p.medical_history || '';
        document.getElementById('pat_notes').value = p.notes || '';
        openModal('addPatient');
    } catch (err) { showMsg('加载患者信息失败', true); }
};
window.savePatient = async () => {
    const id = document.getElementById('pat_edit_id').value;
    const data = {
        hospitalization_id: document.getElementById('pat_hospitalization_id').value,
        name: document.getElementById('pat_name').value,
        gender: document.getElementById('pat_gender').value,
        age: parseInt(document.getElementById('pat_age').value),
        diagnosis: document.getElementById('pat_diagnosis').value,
        surgery_name: document.getElementById('pat_surgery_name').value,
        surgery_date: document.getElementById('pat_surgery_date').value,
        surgeon: document.getElementById('pat_surgeon').value,
        anesthesia_type: document.getElementById('pat_anesthesia_type').value,
        incision_type: document.getElementById('pat_incision_type').value,
        recovery_stage: document.getElementById('pat_recovery_stage') || '术后早期',
        risk_level: document.getElementById('pat_risk_level') || '中危',
        medical_history: document.getElementById('pat_medical_history').value,
        notes: document.getElementById('pat_notes').value
    };
    if (!data.hospitalization_id || !data.name || !data.gender || !data.age || !data.diagnosis || !data.surgery_name || !data.surgery_date) {
        return showMsg('请填写所有必填项', true);
    }
    try {
        if (id) await apiRequest(`/patients/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        else await apiRequest('/patients/', { method: 'POST', body: JSON.stringify(data) });
        showMsg('保存成功');
        closeModal('addPatient');
        document.getElementById('pat_edit_id').value = '';
        loadPatients(currentPage.patient);
    } catch (err) { showMsg('保存失败：' + err.message, true); }
};
window.searchPatient = () => loadPatients(1);

// ====================== 康复监测模块 ======================
async function loadMon(page = 1) {
    currentPage.monitor = page;
    const search = document.getElementById('monitorSearch')?.value || '';
    const type = document.getElementById('monitorTypeFilter')?.value || '';
    try {
        const res = await apiRequest(`/monitors/?page=${page}&limit=10&search=${search}&type=${type}`);
        renderMonitorTable(res.data, res);
    } catch (err) { showMsg('加载监测记录失败：' + err.message, true); }
}
function renderMonitorTable(monitors, pagination) {
    const tbody = document.querySelector('#monitorTable tbody');
    tbody.innerHTML = '';
    if (!monitors.length) {
        tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;">暂无数据</td></tr>';
        renderPagination('monitor', pagination);
        return;
    }
    monitors.forEach((m, idx) => {
        let qualityClass = m.quality === '优秀' ? 'excellent' : m.quality === '良好' ? 'good' : m.quality === '一般' ? 'normal' : 'poor';
        const row = tbody.insertRow();
        row.setAttribute('data-id', m.id);
        row.innerHTML = `
            <td>${(pagination.page - 1) * pagination.limit + idx + 1}</td>
            <td>${escapeHtml(m.record_no)}</td>
            <td>${escapeHtml(m.patient_name)}</td>
            <td>${escapeHtml(m.hospitalization_id)}</td>
            <td>${escapeHtml(m.training_type)}</td>
            <td>${m.monitor_datetime || ''}</td>
            <td>${m.duration_minutes ? m.duration_minutes + '分钟' : ''}</td>
            <td>${m.execution_times ? m.execution_times + '组' : ''}</td>
            <td><span class="status-tag ${qualityClass}">${escapeHtml(m.quality)}</span></td>
            <td>${escapeHtml(m.nurse_name)}</td>
            <td>
                <span class="action-link" onclick="viewMonitor(${m.id})">查看</span>
                <span class="action-link" onclick="editMonitor(${m.id})">编辑</span>
            </td>`;
        row.onclick = e => {
            if (!e.target.classList.contains('action-link')) {
                tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
                row.classList.add('selected');
            }
        };
    });
    renderPagination('monitor', pagination);
}
window.viewMonitor = async id => {
    try {
        const m = await apiRequest(`/monitors/${id}`);
        const html = `<table class="detail-table">
            <tr><th>记录编号</th><td>${escapeHtml(m.record_no)}</td><th>患者姓名</th><td>${escapeHtml(m.patient_name)}</td></tr>
            <tr><th>住院号</th><td>${escapeHtml(m.hospitalization_id)}</td><th>训练类型</th><td>${escapeHtml(m.training_type)}</td></tr>
            <tr><th>监测时间</th><td>${m.monitor_datetime || ''}</td><th>执行时长</th><td>${m.duration_minutes}分钟</td></tr>
            <tr><th>执行次数</th><td>${m.execution_times}组</td><th>强度</th><td>${escapeHtml(m.intensity || '')}</td></tr>
            <tr><th>完成质量</th><td>${escapeHtml(m.quality)}</td><th>配合度</th><td>${escapeHtml(m.cooperation || '')}</td></tr>
            <tr><th>血氧</th><td>${m.spo2 || ''}%</td><th>心率</th><td>${m.heart_rate || ''}次/分</td></tr>
            <tr><th>不良反应</th><td colspan="3">${escapeHtml(m.adverse_reaction || '无')}</td></tr>
            <tr><th>护士观察</th><td colspan="3">${escapeHtml(m.nurse_observation || '')}</td></tr>
            <tr><th>指导护士</th><td colspan="3">${escapeHtml(m.nurse_name)}</td></tr>
        </table>`;
        document.getElementById('viewDetailTitle').innerHTML = '<i class="fa fa-clipboard-check"></i> 康复监测详情';
        document.getElementById('viewDetailContent').innerHTML = html;
        openModal('viewDetail');
    } catch (err) { showMsg('加载详情失败', true); }
};
window.editMonitor = async id => {
    try {
        const m = await apiRequest(`/monitors/${id}`);
        document.getElementById('monitorModalTitle').innerText = '编辑康复监测';
        document.getElementById('mon_edit_id').value = m.id;
        await loadPatientSelect('mon_patient_id', m.patient_id);
        const [date, time] = m.monitor_datetime.split(' ');
        document.getElementById('mon_date').value = date;
        document.getElementById('mon_time').value = time;
        document.getElementById('mon_training_type').value = m.training_type || '';
        document.getElementById('mon_duration').value = m.duration_minutes || '';
        document.getElementById('mon_times').value = m.execution_times || '';
        document.getElementById('mon_intensity').value = m.intensity || '';
        document.getElementById('mon_quality').value = m.quality || '';
        document.getElementById('mon_cooperation').value = m.cooperation || '';
        document.getElementById('mon_spo2').value = m.spo2 || '';
        document.getElementById('mon_heart_rate').value = m.heart_rate || '';
        document.getElementById('mon_adverse').value = m.adverse_reaction || '';
        document.getElementById('mon_observation').value = m.nurse_observation || '';
        openModal('addMonitor');
    } catch (err) { showMsg('加载记录失败', true); }
};
window.saveMonitor = async () => {
    const id = document.getElementById('mon_edit_id').value;
    const patient_id = document.getElementById('mon_patient_id').value;
    if (!patient_id) return showMsg('请选择患者', true);
    const dt = `${document.getElementById('mon_date').value} ${document.getElementById('mon_time').value}`;
    if (!dt.trim()) return showMsg('填写监测时间', true);
    const data = {
        patient_id: parseInt(patient_id),
        monitor_datetime: dt,
        training_type: document.getElementById('mon_training_type').value,
        duration_minutes: parseInt(document.getElementById('mon_duration').value) || null,
        execution_times: parseInt(document.getElementById('mon_times').value) || null,
        intensity: document.getElementById('mon_intensity').value,
        quality: document.getElementById('mon_quality').value,
        cooperation: document.getElementById('mon_cooperation').value,
        spo2: parseInt(document.getElementById('mon_spo2').value) || null,
        heart_rate: parseInt(document.getElementById('mon_heart_rate').value) || null,
        adverse_reaction: document.getElementById('mon_adverse').value,
        nurse_observation: document.getElementById('mon_observation').value,
        nurse_name: '张楠'
    };
    if (!data.training_type) return showMsg('请选择训练类型', true);
    try {
        if (id) await apiRequest(`/monitors/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        else await apiRequest('/monitors/', { method: 'POST', body: JSON.stringify(data) });
        showMsg('保存成功');
        closeModal('addMonitor');
        document.getElementById('mon_edit_id').value = '';
        loadMon(currentPage.monitor);
    } catch (err) { showMsg('保存失败：' + err.message, true); }
};
window.searchMonitor = () => loadMon(1);

// ====================== 效果评估模块 ======================
async function loadEvaluations(page = 1) {
    currentPage.evaluate = page;
    const search = document.getElementById('evaluateSearch')?.value || '';
    const result = document.getElementById('evaluateResultFilter')?.value || '';
    try {
        const res = await apiRequest(`/evaluations/?page=${page}&limit=10&search=${search}&result=${result}`);
        renderEvaluationTable(res.data, res);
    } catch (err) { showMsg('加载评估失败：' + err.message, true); }
}
function renderEvaluationTable(list, pagination) {
    const tbody = document.querySelector('#evaluateTable tbody');
    tbody.innerHTML = '';
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;">暂无数据</td></tr>';
        renderPagination('evaluate', pagination);
        return;
    }
    list.forEach((e, idx) => {
        const cls = e.result === '显著改善' ? 'completed' : e.result === '有所改善' ? 'in-progress' : 'pending';
        const row = tbody.insertRow();
        row.setAttribute('data-id', e.id);
        row.innerHTML = `
            <td>${(pagination.page - 1) * pagination.limit + idx + 1}</td>
            <td>${escapeHtml(e.evaluate_no)}</td>
            <td>${escapeHtml(e.patient_name)}</td>
            <td>${e.evaluate_date || ''}</td>
            <td>${e.spo2 ? e.spo2 + '%' : ''}</td>
            <td>${e.respiratory_rate ? e.respiratory_rate + '/分' : ''}</td>
            <td>${e.vital_capacity ? e.vital_capacity + 'mL' : ''}</td>
            <td>${e.six_min_walk ? e.six_min_walk + 'm' : ''}</td>
            <td>${e.pain_score ? e.pain_score + '分' : ''}</td>
            <td><span class="status-tag ${cls}">${escapeHtml(e.result)}</span></td>
            <td>
                <span class="action-link" onclick="viewEvaluate(${e.id})">查看</span>
                <span class="action-link" onclick="editEvaluate(${e.id})">编辑</span>
            </td>`;
        row.onclick = e => {
            if (!e.target.classList.contains('action-link')) {
                tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
                row.classList.add('selected');
            }
        };
    });
    renderPagination('evaluate', pagination);
}
window.viewEvaluate = async id => {
    try {
        const e = await apiRequest(`/evaluations/${id}`);
        const html = `<table class="detail-table">
            <tr><th>评估编号</th><td>${escapeHtml(e.evaluate_no)}</td><th>患者</th><td>${escapeHtml(e.patient_name)}</td></tr>
            <tr><th>日期</th><td>${e.evaluate_date}</td><th>血氧</th><td>${e.spo2 || ''}%</td></tr>
            <tr><th>呼吸</th><td>${e.respiratory_rate || ''}</td><th>肺活量</th><td>${e.vital_capacity || ''}</td></tr>
            <tr><th>步行距离</th><td>${e.six_min_walk || ''}</td><th>疼痛</th><td>${e.pain_score || ''}</td></tr>
            <tr><th>咳嗽效果</th><td>${escapeHtml(e.cough_effectiveness || '')}</td><th>痰液</th><td>${escapeHtml(e.sputum_property || '')}</td></tr>
            <tr><th>活动耐力</th><td>${escapeHtml(e.activity_endurance || '')}</td><th>评估结果</th><td>${escapeHtml(e.result)}</td></tr>
            <tr><th>分析说明</th><td colspan="3">${escapeHtml(e.analysis_note || '')}</td></tr>
        </table>`;
        document.getElementById('viewDetailTitle').innerHTML = '<i class="fa fa-chart-line"></i> 评估详情';
        document.getElementById('viewDetailContent').innerHTML = html;
        openModal('viewDetail');
    } catch (err) { showMsg('加载详情失败', true); }
};
window.editEvaluate = async id => {
    try {
        const e = await apiRequest(`/evaluations/${id}`);
        document.getElementById('evalModalTitle').innerText = '编辑评估';
        document.getElementById('eval_edit_id').value = e.id;
        await loadPatientSelect('eval_patient_id', e.patient_id);
        document.getElementById('eval_date').value = e.evaluate_date;
        document.getElementById('eval_spo2').value = e.spo2;
        document.getElementById('eval_resp_rate').value = e.respiratory_rate;
        document.getElementById('eval_vital_capacity').value = e.vital_capacity;
        document.getElementById('eval_mip').value = e.mip;
        document.getElementById('eval_six_min_walk').value = e.six_min_walk;
        document.getElementById('eval_pain_score').value = e.pain_score;
        document.getElementById('eval_cough_effect').value = e.cough_effectiveness || '';
        document.getElementById('eval_sputum').value = e.sputum_property || '';
        document.getElementById('eval_activity').value = e.activity_endurance || '';
        document.getElementById('eval_result').value = e.result;
        document.getElementById('eval_note').value = e.analysis_note || '';
        openModal('addEvaluate');
    } catch (err) { showMsg('加载失败', true); }
};
window.saveEvaluate = async () => {
    const id = document.getElementById('eval_edit_id').value;
    const pid = document.getElementById('eval_patient_id').value;
    if (!pid) return showMsg('选择患者', true);
    const data = {
        patient_id: parseInt(pid),
        evaluate_date: document.getElementById('eval_date').value,
        spo2: parseInt(document.getElementById('eval_spo2')) || null,
        respiratory_rate: parseInt(document.getElementById('eval_resp_rate')) || null,
        vital_capacity: parseInt(document.getElementById('eval_vital_capacity')) || null,
        mip: parseInt(document.getElementById('eval_mip')) || null,
        six_min_walk: parseInt(document.getElementById('eval_six_min_walk')) || null,
        pain_score: parseInt(document.getElementById('eval_pain_score')) || null,
        cough_effectiveness: document.getElementById('eval_cough_effect').value,
        sputum_property: document.getElementById('eval_sputum').value,
        activity_endurance: document.getElementById('eval_activity').value,
        result: document.getElementById('eval_result').value,
        analysis_note: document.getElementById('eval_note').value
    };
    if (!data.evaluate_date || !data.result) return showMsg('填写日期与评估结果', true);
    try {
        if (id) await apiRequest(`/evaluations/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        else await apiRequest('/evaluations/', { method: 'POST', body: JSON.stringify(data) });
        showMsg('保存成功');
        closeModal('addEvaluate');
        document.getElementById('eval_edit_id').value = '';
        loadEvaluations(currentPage.evaluate);
    } catch (err) { showMsg('保存失败：' + err.message, true); }
};
window.searchEvaluate = () => loadEvaluations(1);

// ====================== 溯源分析模块 ======================
async function loadTraces(page = 1) {
    currentPage.trace = page;
    const search = document.getElementById('traceSearch')?.value || '';
    const type = document.getElementById('traceTypeFilter')?.value || '';
    try {
        const res = await apiRequest(`/traces/?page=${page}&limit=10&search=${search}&type=${type}`);
        renderTraceTable(res.data, res);
    } catch (err) { showMsg('加载溯源失败：' + err.message, true); }
}
function renderTraceTable(list, pagination) {
    const tbody = document.querySelector('#traceTable tbody');
    tbody.innerHTML = '';
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;">暂无数据</td></tr>';
        renderPagination('trace', pagination);
        return;
    }
    list.forEach((t, idx) => {
        let names = t.patient_names ? (t.patient_names.split(',').length > 3 ? t.patient_names.split(',').slice(0, 3).join(',') + '等' : t.patient_names) : '-';
        const row = tbody.insertRow();
        row.setAttribute('data-id', t.id);
        row.innerHTML = `
            <td>${(pagination.page - 1) * pagination.limit + idx + 1}</td>
            <td>${escapeHtml(t.analysis_no)}</td>
            <td>${escapeHtml(t.theme)}</td>
            <td>${escapeHtml(t.analysis_type)}</td>
            <td>${names}</td>
            <td>${t.start_date || ''} ~ ${t.end_date || ''}</td>
            <td>${t.created_at ? t.created_at.split('T')[0] : ''}</td>
            <td>${escapeHtml(t.created_by || '')}</td>
            <td><span class="status-tag ${t.status === '已完成' ? 'completed' : 'in-progress'}">${escapeHtml(t.status)}</span></td>
            <td>
                <span class="action-link" onclick="viewTrace(${t.id})">查看</span>
                <span class="action-link" onclick="editTrace(${t.id})">编辑</span>
            </td>`;
        row.onclick = e => {
            if (!e.target.classList.contains('action-link')) {
                tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
                row.classList.add('selected');
            }
        };
    });
    renderPagination('trace', pagination);
}

window.viewTrace = async id => {
    try {
        const t = await apiRequest(`/traces/${id}`);
        const html = `<table class="detail-table">
            <tr><th>编号</th><td>${escapeHtml(t.analysis_no)}</td><th>主题</th><td>${escapeHtml(t.theme)}</td></tr>
            <tr><th>类型</th><td>${escapeHtml(t.analysis_type)}</td><th>对象</th><td>${escapeHtml(t.target_type || '')}</td></tr>
            <tr><th>周期</th><td>${t.start_date} ~ ${t.end_date}</td><th>行为</th><td>${escapeHtml(t.behavior_type || '')}</td></tr>
            <tr><th>指标</th><td>${escapeHtml(t.effect_index || '')}</td><th>维度</th><td>${escapeHtml(t.analysis_dimension || '')}</td></tr>
            <tr><th>输出</th><td>${escapeHtml(t.output_format || '')}</td><th>状态</th><td>${escapeHtml(t.status)}</td></tr>
            <tr><th>分析人</th><td>${escapeHtml(t.created_by)}</td><th>创建时间</th><td>${t.created_at || ''}</td></tr>
            <tr><th>目的</th><td colspan="3">${escapeHtml(t.purpose || '')}</td></tr>
        </table>`;
        document.getElementById('viewDetailTitle').innerHTML = '<i class="fa fa-search"></i> 溯源详情';
        document.getElementById('viewDetailContent').innerHTML = html;
        openModal('viewDetail');
    } catch (err) { showMsg('加载失败', true); }
};
window.editTrace = async id => {
    try {
        const t = await apiRequest(`/traces/${id}`);
        document.getElementById('traceModalTitle').innerText = '编辑溯源分析';
        document.getElementById('trace_edit_id').value = t.id;
        document.getElementById('trace_theme').value = t.theme;
        document.getElementById('trace_type').value = t.analysis_type || '';
        document.getElementById('trace_target_type').value = t.target_type || '';
        document.getElementById('trace_start_date').value = t.start_date || '';
        document.getElementById('trace_end_date').value = t.end_date || '';
        document.getElementById('trace_behavior').value = t.behavior_type || '';
        document.getElementById('trace_effect').value = t.effect_index || '';
        document.getElementById('trace_dimension').value = t.analysis_dimension || '';
        document.getElementById('trace_format').value = t.output_format || '';
        document.getElementById('trace_purpose').value = t.purpose || '';
        document.getElementById('trace_diagnosis').value = t.diagnosis_filter || '';
        const sel = document.getElementById('trace_patient_ids');
        Array.from(sel.options).forEach(opt => opt.selected = false);
        if (t.patient_ids && Array.isArray(t.patient_ids)) {
            t.patient_ids.forEach(pid => {
                const op = Array.from(sel.options).find(o => parseInt(o.value) === pid);
                if (op) op.selected = true;
            });
        }
        openModal('addTrace');
    } catch (err) { showMsg('加载失败', true); }
};
window.saveTrace = async () => {
    const id = document.getElementById('trace_edit_id').value;
    const sel = document.getElementById('trace_patient_ids');
    const pids = Array.from(sel.selectedOptions).map(o => parseInt(o.value));
    const data = {
        theme: document.getElementById('trace_theme').value,
        analysis_type: document.getElementById('trace_type').value,
        target_type: document.getElementById('trace_target_type').value,
        patient_ids: pids,
        diagnosis_filter: document.getElementById('trace_diagnosis').value,
        start_date: document.getElementById('trace_start_date').value,
        end_date: document.getElementById('trace_end_date').value,
        behavior_type: document.getElementById('trace_behavior').value,
        effect_index: document.getElementById('trace_effect').value,
        analysis_dimension: document.getElementById('trace_dimension').value,
        output_format: document.getElementById('trace_format').value,
        purpose: document.getElementById('trace_purpose').value
    };
    if (!data.theme) return showMsg('填写分析主题', true);
    try {
        if (id) await apiRequest(`/traces/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        else await apiRequest('/traces/', { method: 'POST', body: JSON.stringify(data) });
        showMsg('保存成功');
        closeModal('addTrace');
        document.getElementById('trace_edit_id').value = '';
        loadTraces(currentPage.trace);
    } catch (err) { showMsg('保存失败：' + err.message, true); }
};
window.searchTrace = () => loadTraces(1);

// ====================== 删除 / 导出通用 ======================
window.deleteSelected = async function (module) {
    let row, idKey, url;
    if (module === 'patient') {
        row = document.querySelector('#patientTable tbody tr.selected');
        url = '/patients/';
    } else if (module === 'monitor') {
        row = document.querySelector('#monitorTable tbody tr.selected');
        url = '/monitors/';
    } else if (module === 'evaluate') {
        row = document.querySelector('#evaluateTable tbody tr.selected');
        url = '/evaluations/';
    } else if (module === 'trace') {
        row = document.querySelector('#traceTable tbody tr.selected');
        url = '/traces/';
    } else return showMsg('模块不存在', true);
    if (!row) return showMsg('请选中一行数据', true);
    const delId = row.getAttribute('data-id');
    if (!confirm('确定删除？删除后不可恢复')) return;
    try {
        await apiRequest(url, { method: 'DELETE', body: JSON.stringify({ ids: [delId] }) });
        showMsg('删除成功');
        if (module === 'patient') loadPatients(currentPage.patient);
        else if (module === 'monitor') loadMon(currentPage.monitor);
        else if (module === 'evaluate') loadEvaluations(currentPage.evaluate);
        else loadTraces(currentPage.trace);
    } catch (err) { showMsg('删除失败：' + err.message, true); }
};
window.exportData = function (module) {
    let url = '';
    const base = `${API_API}`;
    if (module === 'patient') {
        const s = encodeURIComponent(document.getElementById('patientSearch')?.value || '');
        const st = encodeURIComponent(document.getElementById('patientStageFilter')?.value || '');
        url = `${base}/patients/export/csv?search=${s}&stage=${st}`;
    } else if (module === 'monitor') {
        const s = encodeURIComponent(document.getElementById('monitorSearch')?.value || '');
        const t = encodeURIComponent(document.getElementById('monitorTypeFilter')?.value || '');
        url = `${base}/monitors/export/csv?search=${s}&type=${t}`;
    } else if (module === 'evaluate') {
        const s = encodeURIComponent(document.getElementById('evaluateSearch')?.value || '');
        const r = encodeURIComponent(document.getElementById('evaluateResultFilter')?.value || '');
        url = `${base}/evaluations/export/csv?search=${s}&result=${r}`;
    } else if (module === 'trace') {
        const s = encodeURIComponent(document.getElementById('traceSearch')?.value || '');
        const t = encodeURIComponent(document.getElementById('traceTypeFilter')?.value || '');
        url = `${base}/traces/export/csv?search=${s}&type=${t}`;
    }
    downloadFile(url);
    openModal('exportSuccess');
};

// 页面初始化入口
window.addEventListener('DOMContentLoaded', async () => {
    // 登录鉴权
    const userStr = localStorage.getItem("loginUser");
    if (!userStr) {
        location.href = "login.html";
        // 直接终止后续所有代码，不再执行下拉/统计加载
        return;
    }
    const user = JSON.parse(userStr);
    document.getElementById("curUserName").textContent = `${user.name}（工号：${user.work_id}）`;
    // 初始化下拉框
    await loadPatientMultiSelect('trace_patient_ids');
    await loadPatientSelect('mon_patient_id');
    await loadPatientSelect('eval_patient_id');
    // 首页统计
    loadHomeStat();
    // 默认加载患者页面
    loadPatients(1);
});