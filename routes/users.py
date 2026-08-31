from flask import Blueprint, request, jsonify
from db import get_db_connection
users_bp = Blueprint('users', __name__, url_prefix='/users')

# 查询全部用户（登录/注册查重使用）
@users_bp.route('', methods=['GET'])
def get_all_users():
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT id, name, work_id, password FROM users")
    data = cur.fetchall()
    cur.close()
    conn.close()
    return jsonify(data)

# 新增注册用户
@users_bp.route('', methods=['POST'])
def add_user():
    req = request.get_json()
    name = req.get("name")
    password = req.get("password")
    work_id = req.get("work_id")
    if not name or not work_id or not password:
        return jsonify({"error": "姓名、工号、密码不能为空"}), 400
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    # 只校验工号唯一性，姓名不校验
    cur.execute("SELECT id FROM users WHERE work_id=%s", (work_id,))
    if cur.fetchone():
        cur.close()
        conn.close()
        return jsonify({"error": "该工号已被注册，无法重复使用"}), 400

    cur.execute(
        "INSERT INTO users(name, work_id, password) VALUES(%s, %s, %s)",
        (name, work_id, password)
    )
    conn.commit()
    cur.close()
    conn.close()
    return jsonify({"msg": "注册成功"}), 201