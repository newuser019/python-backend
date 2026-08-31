from flask import Blueprint, jsonify
from db import get_db_connection

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")

@dashboard_bp.get("/stats")
def get_dashboard_stats():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)

    # 1 在管患者总数
    cur.execute("SELECT COUNT(*) AS total FROM patients")
    row = cur.fetchone()
    total_pat = row["total"] if row else 0

    # 2 今日新增患者（修复字段 created_at）
    cur.execute("SELECT COUNT(*) AS today FROM patients WHERE DATE(created_at) = CURDATE()")
    row = cur.fetchone()
    today_add = row["today"] if row else 0

    # 3 近7天康复监测记录
    cur.execute("SELECT COUNT(*) AS week FROM monitors WHERE DATE(monitor_datetime) >= DATE_SUB(CURDATE(),INTERVAL 6 DAY)")
    row = cur.fetchone()
    week_rec = row["week"] if row else 0

    # 4 执行率，IFNULL处理SUM返回None
    cur.execute("""
        SELECT COUNT(*) all_cnt, IFNULL(SUM(IF(quality IN ('优秀','良好'),1,0)),0) good_cnt
        FROM monitors
    """)
    mon_stat = cur.fetchone()
    all_mon = mon_stat["all_cnt"] if mon_stat else 0
    good_mon = mon_stat["good_cnt"] if mon_stat else 0
    exec_rate = f"{(good_mon/all_mon*100):.1f}%" if all_mon > 0 else "0%"

    # 5 评估总条数
    cur.execute("SELECT COUNT(*) AS eval_total FROM evaluations")
    row = cur.fetchone()
    eval_total = row["eval_total"] if row else 0

    # 6 出现最多评估结果
    cur.execute("SELECT result,COUNT(*) cnt FROM evaluations GROUP BY result ORDER BY cnt DESC LIMIT 1")
    top_eval = cur.fetchone()
    eval_level = top_eval["result"] if top_eval else "--"

    # 7 溯源报告总数
    cur.execute("SELECT COUNT(*) trace_total FROM traces")
    row = cur.fetchone()
    trace_total = row["trace_total"] if row else 0

    # 8 本月溯源报告
    cur.execute("SELECT COUNT(*) month_trace FROM traces WHERE DATE(created_at) >= DATE_FORMAT(CURDATE(),'%Y-%m-01')")
    row = cur.fetchone()
    month_trace = row["month_trace"] if row else 0

    cur.close()
    conn.close()

    return jsonify({
        "code": 200,
        "data": {
            "inPatientCount": total_pat,
            "todayNewCount": today_add,
            "weekRecordCount": week_rec,
            "execRate": exec_rate,
            "evalTotal": eval_total,
            "evalLevel": eval_level,
            "reportCount": trace_total,
            "monthCreate": month_trace
        }
    })