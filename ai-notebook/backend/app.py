from flask import Flask, jsonify
from flask_cors import CORS
from config import config
from models import db
from api.notes import notes_bp
from api.ai import ai_bp
from api.todos import todos_bp
import os

def create_app(config_name=None):
    """应用工厂函数"""
    
    # 创建Flask应用实例
    app = Flask(__name__)
    
    # 加载配置
    config_name = config_name or os.environ.get('FLASK_CONFIG', 'default')
    app.config.from_object(config[config_name])
    
    # 初始化扩展
    db.init_app(app)
    CORS(app, origins=app.config['CORS_ORIGINS'])
    
    # 注册蓝图
    app.register_blueprint(notes_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(todos_bp)
    
    # 创建数据库表
    with app.app_context():
        db.create_all()
    
    # 根路由
    @app.route('/')
    def index():
        return jsonify({
            'message': 'AI智能记事本后端服务',
            'version': '1.0.0',
            'status': 'running'
        })
    
    # 健康检查
    @app.route('/health')
    def health_check():
        return jsonify({
            'status': 'healthy',
            'database': 'connected'
        })
    
    # 错误处理
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({
            'status': 'error',
            'message': '接口不存在'
        }), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return jsonify({
            'status': 'error',
            'message': '服务器内部错误'
        }), 500
    
    return app

if __name__ == '__main__':
    # 创建应用实例
    app = create_app()
    
    # 运行应用
    print("🚀 AI智能记事本后端服务启动中...")
    print("📍 服务地址: http://localhost:5000")
    print("📚 API文档: http://localhost:5000/")
    print("💡 健康检查: http://localhost:5000/health")
    
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True
    )