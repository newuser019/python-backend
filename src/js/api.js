// 全局接口地址
const API_BASE = 'http://127.0.0.1:3000';
const API_API = 'http://127.0.0.1:3000/api';

// 退出登录
function logout() {
    localStorage.removeItem("loginUser");
    window.location.href = "login.html";
}

// 统一异步请求封装
async function apiRequest(url, options = {}) {
    try {
        const response = await fetch(`${API_API}${url}`, {
            headers: { 'Content-Type': 'application/json' },
            ...options
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error || `HTTP ${response.status}`);
        }
        return response.json();
    } catch (err) {
        console.error('apiRequest 捕获错误:', err);
        if (err.name === 'TypeError' && err.message.includes('fetch')) {
            throw new Error('网络连接失败，请检查后端服务是否启动');
        }
        throw err;
    }
}


// 弹窗提示
function showMsg(msg, isErr = false) {
    alert(msg);
}

// HTML特殊字符转义（防XSS）
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function (m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// 文件下载工具
function downloadFile(url) {
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// 加载患者单选下拉（监测/评估弹窗）
async function loadPatientSelect(selectId, selectedId = null) {
    try {
        const res = await apiRequest('/patients/?limit=1000');
        const select = document.getElementById(selectId);
        if (!select) return;
        select.innerHTML = '<option value="">请选择患者</option>';
        res.data.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.name} (${p.hospitalization_id})`;
            if (selectedId && p.id == selectedId) option.selected = true;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('加载患者列表失败', err);
    }
}

// 加载患者多选下拉（溯源分析）
async function loadPatientMultiSelect(selectId) {
    try {
        const res = await apiRequest('/patients/?limit=1000');
        const select = document.getElementById(selectId);
        if (!select) return;
        select.innerHTML = '<option value="">请选择患者(可多选)</option>';
        res.data.forEach(p => {
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.name} (${p.hospitalization_id})`;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('加载患者列表失败', err);
    }
}

// 弹窗开关通用方法
window.openModal = function (modalName) {
    document.getElementById('modal-' + modalName).classList.add('active');
};
window.closeModal = function (modalName) {
    document.getElementById('modal-' + modalName).classList.remove('active');
    // 清空对应表单
    if (modalName === 'addPatient') {
        document.getElementById('patientModalTitle').innerText = '新增患者';
        const form = document.querySelector('#modal-addPatient .modal-body');
        form.querySelectorAll('input, select, textarea').forEach(el => el.value = '');
    }
    if (modalName === 'addMonitor') {
        document.getElementById('monitorModalTitle').innerText = '新增康复行为监测记录';
        const form = document.querySelector('#modal-addMonitor .modal-body');
        form.querySelectorAll('input, select, textarea').forEach(el => {
            if (el.id !== 'mon_edit_id') el.value = '';
        });
    }
    if (modalName === 'addEvaluate') {
        document.getElementById('evalModalTitle').innerText = '新增效果指标评估';
        const form = document.querySelector('#modal-addEvaluate');
        form.querySelectorAll('input, select, textarea').forEach(el => el.value = '');
    }
    if (modalName === 'addTrace') {
        document.getElementById('traceModalTitle').innerText = '新建溯源分析';
        const form = document.querySelector('#modal-addTrace .modal-body');
        form.querySelectorAll('input, select, textarea').forEach(el => el.value = '');
    }
};
window.confirmDelete = function () {
    closeModal('confirmDelete');
};


// 首页统计缓存全局变量（必须写在函数外面，全局作用域）
let statCache = null;
let lastStatTime = 0;

async function loadHomeStat() {
    const now = Date.now();
    // 30秒内复用缓存，不再发请求
    if (statCache && now - lastStatTime < 30000) {
        const d = statCache;
        document.querySelector("#inPatientCount").innerText = d.inPatientCount;
        document.querySelector("#todayNewCount").innerText = d.todayNewCount;
        document.querySelector("#weekRecordCount").innerText = d.weekRecordCount;
        document.querySelector("#execRate").innerText = d.execRate;
        document.querySelector("#evalTotal").innerText = d.evalTotal;
        document.querySelector("#evalLevel").innerText = d.evalLevel;
        document.querySelector("#reportCount").innerText = d.reportCount;
        document.querySelector("#monthCreate").innerText = d.monthCreate;
        return;
    }
    try {
        const res = await apiRequest("/dashboard/stats");
        statCache = res.data;
        lastStatTime = now;
        const d = statCache;
        document.querySelector("#inPatientCount").innerText = d.inPatientCount;
        document.querySelector("#todayNewCount").innerText = d.todayNewCount;
        document.querySelector("#weekRecordCount").innerText = d.weekRecordCount;
        document.querySelector("#execRate").innerText = d.execRate;
        document.querySelector("#evalTotal").innerText = d.evalTotal;
        document.querySelector("#evalLevel").innerText = d.evalLevel;
        document.querySelector("#reportCount").innerText = d.reportCount;
        document.querySelector("#monthCreate").innerText = d.monthCreate;
    } catch (err) {
        console.error("首页统计加载失败", err);
        statCache = null;
        // 统一兜底显示，全部数字用0，文字--不变
        document.querySelector("#inPatientCount").innerText = 0;
        document.querySelector("#todayNewCount").innerText = 0;
        document.querySelector("#weekRecordCount").innerText = 0;
        document.querySelector("#execRate").innerText = "0%";
        document.querySelector("#evalTotal").innerText = 0;
        document.querySelector("#evalLevel").innerText = "--";
        document.querySelector("#reportCount").innerText = 0;
        document.querySelector("#monthCreate").innerText = 0;
    }
}

// 挂载到window全局，页面初始化可以直接调用
window.loadHomeStat = loadHomeStat;