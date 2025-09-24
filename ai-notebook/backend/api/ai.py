from flask import Blueprint, request, jsonify
from services.ai_service import ai_service
import asyncio

# 创建AI API蓝图
ai_bp = Blueprint('ai', __name__, url_prefix='/api/ai')

@ai_bp.route('/interact', methods=['POST'])
def ai_interact():
    """AI交互接口 - 处理所有AI请求"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({
                'status': 'error',
                'message': '请求数据不能为空'
            }), 400
        
        # 获取请求参数
        task = data.get('task')
        context = data.get('context', {})
        api_key = data.get('api_key')
        
        # 验证必需参数
        if not task:
            return jsonify({
                'status': 'error',
                'message': '任务类型不能为空'
            }), 400
        
        if not api_key:
            return jsonify({
                'status': 'error',
                'message': 'API Key不能为空'
            }), 400
        
        # 验证任务类型
        valid_tasks = [
            'continue',    # 文本续写
            'rewrite',     # 文本润色
            'grammar',     # 语法纠错
            'tone',        # 语气转换
            'summarize',   # 内容摘要
            'extract',     # 要点提取
            'strategy',    # 策略建议
            'outline',     # 大纲生成
            'brainstorm',  # 创意激发
            'chat'         # 智能问答
        ]
        
        if task not in valid_tasks:
            return jsonify({
                'status': 'error',
                'message': f'不支持的任务类型: {task}'
            }), 400
        
        # 验证上下文数据
        if task in ['continue', 'rewrite', 'grammar', 'tone'] and not context.get('selected_text'):
            return jsonify({
                'status': 'error',
                'message': '该任务需要选中的文本'
            }), 400
        
        if task in ['summarize', 'extract', 'strategy', 'chat'] and not context.get('note_content'):
            return jsonify({
                'status': 'error',
                'message': '该任务需要笔记内容'
            }), 400
        
        if task in ['outline', 'brainstorm', 'tone', 'chat'] and not context.get('user_query'):
            return jsonify({
                'status': 'error',
                'message': '该任务需要用户输入'
            }), 400
        
        # 调用AI服务
        # 由于ai_service.process_ai_request是异步函数，我们需要在同步环境中运行它
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
        try:
            result = loop.run_until_complete(
                ai_service.process_ai_request(task, context, api_key)
            )
        finally:
            loop.close()
        
        # 返回结果
        if result['status'] == 'success':
            return jsonify(result), 200
        else:
            return jsonify(result), 500
            
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'处理AI请求时发生错误: {str(e)}'
        }), 500

@ai_bp.route('/tasks', methods=['GET'])
def get_ai_tasks():
    """获取支持的AI任务列表"""
    tasks = {
        'writing_assistant': {
            'name': '写作助手',
            'tasks': [
                {'key': 'continue', 'name': '文本续写', 'description': '根据上下文继续写作'},
                {'key': 'rewrite', 'name': '文本润色', 'description': '改写文本使其更流畅专业'},
                {'key': 'grammar', 'name': '语法纠错', 'description': '修正语法和拼写错误'},
                {'key': 'tone', 'name': '语气转换', 'description': '转换文本的语气风格'}
            ]
        },
        'content_processing': {
            'name': '内容处理',
            'tasks': [
                {'key': 'summarize', 'name': '内容摘要', 'description': '生成笔记摘要'},
                {'key': 'extract', 'name': '要点提取', 'description': '提取核心要点'},
                {'key': 'strategy', 'name': '策略建议', 'description': '提供行动建议'}
            ]
        },
        'inspiration': {
            'name': '灵感激发',
            'tasks': [
                {'key': 'outline', 'name': '大纲生成', 'description': '生成结构化大纲'},
                {'key': 'brainstorm', 'name': '创意激发', 'description': '提供创意点子'}
            ]
        },
        'chat': {
            'name': '智能问答',
            'tasks': [
                {'key': 'chat', 'name': '上下文问答', 'description': '基于笔记内容回答问题'}
            ]
        }
    }
    
    return jsonify({
        'status': 'success',
        'data': tasks
    }), 200