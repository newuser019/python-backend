from flask import Flask
from flask import send_from_directory
from flask_cors import CORS
from config import Config
from db import init_db, get_db_connection
from routes.patients import patients_bp
from routes.monitors import monitors_bp
from routes.evaluations import evaluations_bp
from routes.traces import traces_bp
from routes.users import users_bp
from routes.dashboard import dashboard_bp
import json
import os

# ========== 优化点2：全局资源仅加载一次（移到函数外部，启动只执行1次）=========
# 项目根目录绝对路径
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DICT_PATH = os.path.join(BASE_DIR, "static", "dict.json")
GLOBAL_DICT = {}
# 容错：文件不存在不崩溃
if os.path.exists(DICT_PATH):
    with open(DICT_PATH, "r", encoding="utf-8") as f:
        GLOBAL_DICT = json.load(f)
else:
    print("⚠️ static/dict.json 文件不存在，字典数据为空")

# 康复阶段全局缓存（放到全局，不要写在create_app内部）
GLOBAL_STAGE_LIST = []

def load_base_data():
    """启动仅执行一次，缓存患者康复阶段下拉数据"""
    global GLOBAL_STAGE_LIST
    if GLOBAL_STAGE_LIST:
        return  # 已加载直接跳过，不重复查库
    conn = get_db_connection()
    cur = conn.cursor(dictionary=True)
    cur.execute("SELECT DISTINCT recovery_stage FROM patients")
    rows = cur.fetchall()
    GLOBAL_STAGE_LIST = [row["recovery_stage"] for row in rows if row["recovery_stage"]]
    cur.close()
    conn.close()
    print("✅ 基础下拉数据加载完成")

def create_app():
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    CORS(app, resources={r"/users": {"origins": "*"}})
    # 替换原来重复CORS配置，一行全局配置
    CORS(app, resources={r"/*": {"origins": "*", "max_age": 86400}})

    # 注册蓝图
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(patients_bp)
    app.register_blueprint(monitors_bp)
    app.register_blueprint(evaluations_bp)
    app.register_blueprint(traces_bp)
    app.register_blueprint(users_bp)
    

    # 数据库初始化
    init_db()
    # 加载基础下拉数据（只执行一次）
    load_base_data()

    # 字典接口，直接返回全局缓存，无需重复读文件
    @app.get("/api/dict")
    def get_dict():
        return GLOBAL_DICT

    # 静态资源路由（优化点3：静态缓存已实现）
    @app.route('/static/<path:filename>')
    def static_file(filename):
        resp = send_from_directory("static", filename)
        # 开发环境关闭缓存，生产开启30天缓存
        if app.debug:
            resp.headers["Cache-Control"] = "no-cache, no-store"
        else:
            resp.headers["Cache-Control"] = "public, max-age=2592000"
        return resp

    @app.route('/')
    def index():
        return "心胸围术期肺康复护理行为监测平台 API (Python Flask)"

    return app

if __name__ == '__main__':
    app = create_app()
    # 正式环境 debug=False
    app.run(host='0.0.0.0', port=3000, debug=True)