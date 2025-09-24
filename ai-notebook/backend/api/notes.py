from flask import Blueprint, request, jsonify
from models import db, Note
from datetime import datetime

# 创建笔记API蓝图
notes_bp = Blueprint('notes', __name__, url_prefix='/api/notes')

@notes_bp.route('', methods=['GET'])
def get_notes():
    """获取所有笔记列表"""
    try:
        # 按更新时间倒序排列
        notes = Note.query.order_by(Note.updated_at.desc()).all()
        notes_list = [note.to_list_dict() for note in notes]
        
        return jsonify({
            'status': 'success',
            'data': notes_list,
            'count': len(notes_list)
        }), 200
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'获取笔记列表失败: {str(e)}'
        }), 500

@notes_bp.route('', methods=['POST'])
def create_note():
    """创建新笔记"""
    try:
        data = request.get_json() or {}
        title = data.get('title', '无标题笔记')
        content = data.get('content', '')
        
        # 创建新笔记
        note = Note.create_note(title=title, content=content)
        
        return jsonify({
            'status': 'success',
            'message': '笔记创建成功',
            'data': note.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'status': 'error',
            'message': f'创建笔记失败: {str(e)}'
        }), 500

@notes_bp.route('/<int:note_id>', methods=['GET'])
def get_note(note_id):
    """获取单篇笔记详情"""
    try:
        note = Note.query.get(note_id)
        
        if not note:
            return jsonify({
                'status': 'error',
                'message': '笔记不存在'
            }), 404
        
        return jsonify({
            'status': 'success',
            'data': note.to_dict()
        }), 200
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'获取笔记失败: {str(e)}'
        }), 500

@notes_bp.route('/<int:note_id>', methods=['PUT'])
def update_note(note_id):
    """更新笔记"""
    try:
        note = Note.query.get(note_id)
        
        if not note:
            return jsonify({
                'status': 'error',
                'message': '笔记不存在'
            }), 404
        
        data = request.get_json() or {}
        title = data.get('title')
        content = data.get('content')
        
        # 更新笔记
        note.update_note(title=title, content=content)
        
        return jsonify({
            'status': 'success',
            'message': '笔记更新成功',
            'data': note.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'status': 'error',
            'message': f'更新笔记失败: {str(e)}'
        }), 500

@notes_bp.route('/<int:note_id>', methods=['DELETE'])
def delete_note(note_id):
    """删除笔记"""
    try:
        note = Note.query.get(note_id)
        
        if not note:
            return jsonify({
                'status': 'error',
                'message': '笔记不存在'
            }), 404
        
        # 删除笔记
        note.delete_note()
        
        return jsonify({
            'status': 'success',
            'message': '笔记删除成功'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'status': 'error',
            'message': f'删除笔记失败: {str(e)}'
        }), 500

@notes_bp.route('/search', methods=['GET'])
def search_notes():
    """搜索笔记"""
    try:
        query = request.args.get('q', '').strip()
        
        if not query:
            return jsonify({
                'status': 'error',
                'message': '搜索关键词不能为空'
            }), 400
        
        # 在标题和内容中搜索
        notes = Note.query.filter(
            db.or_(
                Note.title.contains(query),
                Note.content.contains(query)
            )
        ).order_by(Note.updated_at.desc()).all()
        
        notes_list = [note.to_list_dict() for note in notes]
        
        return jsonify({
            'status': 'success',
            'data': notes_list,
            'count': len(notes_list),
            'query': query
        }), 200
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'搜索失败: {str(e)}'
        }), 500