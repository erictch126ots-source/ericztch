from flask import Blueprint, request, jsonify
from models import db, Todo
from datetime import datetime
import json

# 创建蓝图
todos_bp = Blueprint('todos', __name__, url_prefix='/api/todos')


@todos_bp.route('', methods=['GET'])
def get_todos():
    """获取所有待办事项"""
    try:
        todos = Todo.query.order_by(Todo.created_at.desc()).all()
        return jsonify({
            'success': True,
            'data': [todo.to_dict() for todo in todos]
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('', methods=['POST'])
def create_todo():
    """创建新的待办事项"""
    try:
        data = request.get_json()
        
        # 验证必需字段
        if not data or 'id' not in data or 'content' not in data:
            return jsonify({
                'success': False,
                'error': '缺少必需字段: id, content'
            }), 400
        
        # 解析日期
        due_date = None
        if data.get('dueDate'):
            try:
                due_date = datetime.fromisoformat(data['dueDate'].replace('Z', '+00:00'))
            except ValueError:
                return jsonify({
                    'success': False,
                    'error': '日期格式错误'
                }), 400
        
        # 处理标签
        tags = None
        if data.get('tags'):
            if isinstance(data['tags'], list):
                tags = json.dumps(data['tags'])
            else:
                tags = data['tags']
        
        # 创建待办事项
        todo = Todo.create_todo(
            id=data['id'],
            content=data['content'],
            priority=data.get('priority', 'medium'),
            due_date=due_date,
            tags=tags,
            pomodoros_estimated=data.get('pomodorosEstimated', 0)
        )
        
        return jsonify({
            'success': True,
            'data': todo.to_dict()
        }), 201
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('/<todo_id>', methods=['GET'])
def get_todo(todo_id):
    """获取单个待办事项"""
    try:
        todo = Todo.query.get(todo_id)
        if not todo:
            return jsonify({
                'success': False,
                'error': '待办事项不存在'
            }), 404
        
        return jsonify({
            'success': True,
            'data': todo.to_dict()
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('/<todo_id>', methods=['PUT'])
def update_todo(todo_id):
    """更新待办事项"""
    try:
        todo = Todo.query.get(todo_id)
        if not todo:
            return jsonify({
                'success': False,
                'error': '待办事项不存在'
            }), 404
        
        data = request.get_json()
        if not data:
            return jsonify({
                'success': False,
                'error': '请求数据为空'
            }), 400
        
        # 解析日期
        due_date = None
        if 'dueDate' in data and data['dueDate']:
            try:
                due_date = datetime.fromisoformat(data['dueDate'].replace('Z', '+00:00'))
            except ValueError:
                return jsonify({
                    'success': False,
                    'error': '日期格式错误'
                }), 400
        elif 'dueDate' in data:
            due_date = None
        
        # 处理标签
        tags = None
        if 'tags' in data:
            if data['tags'] and isinstance(data['tags'], list):
                tags = json.dumps(data['tags'])
            elif data['tags']:
                tags = data['tags']
            else:
                tags = None
        
        # 更新待办事项
        todo.update_todo(
            content=data.get('content'),
            is_completed=data.get('isCompleted'),
            priority=data.get('priority'),
            due_date=due_date if 'dueDate' in data else None,
            tags=tags if 'tags' in data else None,
            pomodoros_estimated=data.get('pomodorosEstimated')
        )
        
        return jsonify({
            'success': True,
            'data': todo.to_dict()
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('/<todo_id>', methods=['DELETE'])
def delete_todo(todo_id):
    """删除待办事项"""
    try:
        todo = Todo.query.get(todo_id)
        if not todo:
            return jsonify({
                'success': False,
                'error': '待办事项不存在'
            }), 404
        
        todo.delete_todo()
        
        return jsonify({
            'success': True,
            'message': '待办事项已删除'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('/<todo_id>/increment-pomodoro', methods=['PATCH'])
def increment_pomodoro(todo_id):
    """为待办事项增加一个番茄钟"""
    try:
        todo = Todo.query.get(todo_id)
        if not todo:
            return jsonify({
                'success': False,
                'error': '待办事项不存在'
            }), 404
        
        todo.increment_pomodoro()
        
        return jsonify({
            'success': True,
            'data': todo.to_dict(),
            'message': f'番茄钟已增加，当前总数: {todo.pomodoros_spent}'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('/stats', methods=['GET'])
def get_todo_stats():
    """获取待办事项统计信息"""
    try:
        total = Todo.query.count()
        completed = Todo.query.filter_by(is_completed=True).count()
        pending = total - completed
        
        # 逾期任务统计
        now = datetime.utcnow()
        overdue = Todo.query.filter(
            Todo.is_completed == False,
            Todo.due_date < now
        ).count()
        
        # 番茄钟统计
        total_pomodoros = db.session.query(db.func.sum(Todo.pomodoros_spent)).scalar() or 0
        avg_pomodoros = db.session.query(db.func.avg(Todo.pomodoros_spent)).scalar() or 0
        
        # 优先级统计
        high_priority = Todo.query.filter_by(priority='high', is_completed=False).count()
        medium_priority = Todo.query.filter_by(priority='medium', is_completed=False).count()
        low_priority = Todo.query.filter_by(priority='low', is_completed=False).count()
        
        return jsonify({
            'success': True,
            'data': {
                'total': total,
                'completed': completed,
                'pending': pending,
                'overdue': overdue,
                'totalPomodoros': int(total_pomodoros),
                'avgPomodoros': round(float(avg_pomodoros), 2),
                'priorityStats': {
                    'high': high_priority,
                    'medium': medium_priority,
                    'low': low_priority
                }
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@todos_bp.route('/pomodoro-stats', methods=['GET'])
def get_pomodoro_stats():
    """获取番茄钟详细统计"""
    try:
        # 总番茄钟数
        total_pomodoros = db.session.query(db.func.sum(Todo.pomodoros_spent)).scalar() or 0
        
        # 已完成任务的番茄钟数
        completed_pomodoros = db.session.query(db.func.sum(Todo.pomodoros_spent)).filter(
            Todo.is_completed == True
        ).scalar() or 0
        
        # 进行中任务的番茄钟数
        in_progress_pomodoros = db.session.query(db.func.sum(Todo.pomodoros_spent)).filter(
            Todo.is_completed == False,
            Todo.pomodoros_spent > 0
        ).scalar() or 0
        
        # 最高番茄钟数的任务
        top_pomodoro_todo = Todo.query.order_by(Todo.pomodoros_spent.desc()).first()
        
        # 平均每个任务的番茄钟数
        avg_pomodoros_per_todo = db.session.query(db.func.avg(Todo.pomodoros_spent)).scalar() or 0
        
        # 有番茄钟记录的任务数
        todos_with_pomodoros = Todo.query.filter(Todo.pomodoros_spent > 0).count()
        
        return jsonify({
            'success': True,
            'data': {
                'totalPomodoros': int(total_pomodoros),
                'completedPomodoros': int(completed_pomodoros),
                'inProgressPomodoros': int(in_progress_pomodoros),
                'avgPomodorosPerTodo': round(float(avg_pomodoros_per_todo), 2),
                'todosWithPomodoros': todos_with_pomodoros,
                'topPomodoroTodo': {
                    'id': top_pomodoro_todo.id,
                    'content': top_pomodoro_todo.content,
                    'pomodorosSpent': top_pomodoro_todo.pomodoros_spent
                } if top_pomodoro_todo and top_pomodoro_todo.pomodoros_spent > 0 else None
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500