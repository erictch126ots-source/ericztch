#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
数据库初始化脚本
用于创建数据库表和初始化数据
"""

from app import create_app
from models import db, Note, Todo
from datetime import datetime
import uuid

def init_database():
    """初始化数据库"""
    app = create_app()
    
    with app.app_context():
        print("🔄 正在创建数据库表...")
        
        # 删除所有表（如果存在）
        db.drop_all()
        
        # 创建所有表
        db.create_all()
        
        print("✅ 数据库表创建成功！")
        
        # 创建示例数据
        create_sample_data()
        
        print("🎉 数据库初始化完成！")

def create_sample_data():
    """创建示例数据"""
    print("📝 正在创建示例数据...")
    
    # 创建示例笔记
    sample_note = Note.create_note(
        title="欢迎使用AI智能记事本",
        content="这是您的第一篇笔记！\n\n功能特色：\n- 📝 智能笔记管理\n- 🤖 AI助手对话\n- 🍅 番茄钟专注计时\n- ✅ 待办事项管理\n\n开始您的高效工作之旅吧！"
    )
    print(f"✅ 创建示例笔记: {sample_note.title}")
    
    # 创建示例待办事项
    sample_todos = [
        {
            'id': str(uuid.uuid4()),
            'content': '学习使用番茄钟技术提高专注力',
            'priority': 'high',
            'pomodoros_estimated': 3
        },
        {
            'id': str(uuid.uuid4()),
            'content': '整理本周工作计划',
            'priority': 'medium',
            'pomodoros_estimated': 2
        },
        {
            'id': str(uuid.uuid4()),
            'content': '阅读一本好书',
            'priority': 'low',
            'pomodoros_estimated': 5
        },
        {
            'id': str(uuid.uuid4()),
            'content': '完成项目文档编写',
            'priority': 'high',
            'pomodoros_estimated': 4,
            'due_date': datetime.utcnow()
        }
    ]
    
    for todo_data in sample_todos:
        todo = Todo.create_todo(**todo_data)
        print(f"✅ 创建示例待办事项: {todo.content}")
    
    # 为第一个待办事项添加一些番茄钟记录
    first_todo = Todo.query.first()
    if first_todo:
        first_todo.increment_pomodoro()
        first_todo.increment_pomodoro()
        print(f"✅ 为待办事项 '{first_todo.content}' 添加了2个番茄钟记录")

def show_database_info():
    """显示数据库信息"""
    app = create_app()
    
    with app.app_context():
        print("\n📊 数据库统计信息:")
        print(f"📝 笔记数量: {Note.query.count()}")
        print(f"✅ 待办事项数量: {Todo.query.count()}")
        
        total_pomodoros = db.session.query(db.func.sum(Todo.pomodoros_spent)).scalar() or 0
        print(f"🍅 总番茄钟数: {total_pomodoros}")
        
        completed_todos = Todo.query.filter_by(is_completed=True).count()
        print(f"✅ 已完成待办事项: {completed_todos}")
        
        pending_todos = Todo.query.filter_by(is_completed=False).count()
        print(f"⏳ 待完成事项: {pending_todos}")

if __name__ == '__main__':
    print("🚀 开始初始化AI智能记事本数据库...")
    print("="*50)
    
    try:
        init_database()
        show_database_info()
        print("\n" + "="*50)
        print("🎉 数据库初始化成功完成！")
        print("💡 您现在可以启动应用程序了")
        
    except Exception as e:
        print(f"❌ 数据库初始化失败: {str(e)}")
        print("💡 请检查数据库配置和连接")
        exit(1)