from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Note(db.Model):
    """笔记数据模型"""
    
    __tablename__ = 'notes'
    
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    title = db.Column(db.Text, nullable=False, default='无标题笔记')
    content = db.Column(db.Text, nullable=False, default='')
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __init__(self, title='无标题笔记', content=''):
        self.title = title
        self.content = content
    
    def to_dict(self):
        """将模型转换为字典格式"""
        return {
            'id': self.id,
            'title': self.title,
            'content': self.content,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def to_list_dict(self):
        """转换为列表显示格式（不包含content）"""
        return {
            'id': self.id,
            'title': self.title,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<Note {self.id}: {self.title[:20]}...>'
    
    @staticmethod
    def create_note(title='无标题笔记', content=''):
        """创建新笔记"""
        note = Note(title=title, content=content)
        db.session.add(note)
        db.session.commit()
        return note
    
    def update_note(self, title=None, content=None):
        """更新笔记"""
        if title is not None:
            self.title = title
        if content is not None:
            self.content = content
        self.updated_at = datetime.utcnow()
        db.session.commit()
        return self
    
    def delete_note(self):
        """删除笔记"""
        db.session.delete(self)
        db.session.commit()


class Todo(db.Model):
    """待办事项数据模型"""
    
    __tablename__ = 'todos'
    
    id = db.Column(db.String(36), primary_key=True)  # UUID格式
    content = db.Column(db.Text, nullable=False)
    is_completed = db.Column(db.Boolean, nullable=False, default=False)
    priority = db.Column(db.String(10), nullable=False, default='medium')  # low, medium, high
    due_date = db.Column(db.DateTime, nullable=True)
    tags = db.Column(db.Text, nullable=True)  # JSON格式存储标签数组
    pomodoros_spent = db.Column(db.Integer, nullable=False, default=0)  # 已花费的番茄数
    pomodoros_estimated = db.Column(db.Integer, nullable=False, default=0)  # 预计需要的番茄数
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __init__(self, id, content, priority='medium', due_date=None, tags=None, pomodoros_estimated=0):
        self.id = id
        self.content = content
        self.priority = priority
        self.due_date = due_date
        self.tags = tags
        self.pomodoros_estimated = pomodoros_estimated
    
    def to_dict(self):
        """将模型转换为字典格式"""
        return {
            'id': self.id,
            'content': self.content,
            'isCompleted': self.is_completed,
            'priority': self.priority,
            'dueDate': self.due_date.isoformat() if self.due_date else None,
            'tags': self.tags,
            'pomodorosSpent': self.pomodoros_spent,
            'pomodorosEstimated': self.pomodoros_estimated,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<Todo {self.id}: {self.content[:30]}...>'
    
    @staticmethod
    def create_todo(id, content, priority='medium', due_date=None, tags=None, pomodoros_estimated=0):
        """创建新待办事项"""
        todo = Todo(id=id, content=content, priority=priority, due_date=due_date, tags=tags, pomodoros_estimated=pomodoros_estimated)
        db.session.add(todo)
        db.session.commit()
        return todo
    
    def update_todo(self, content=None, is_completed=None, priority=None, due_date=None, tags=None, pomodoros_estimated=None):
        """更新待办事项"""
        if content is not None:
            self.content = content
        if is_completed is not None:
            self.is_completed = is_completed
        if priority is not None:
            self.priority = priority
        if due_date is not None:
            self.due_date = due_date
        if tags is not None:
            self.tags = tags
        if pomodoros_estimated is not None:
            self.pomodoros_estimated = pomodoros_estimated
        self.updated_at = datetime.utcnow()
        db.session.commit()
        return self
    
    def increment_pomodoro(self):
        """增加一个番茄钟"""
        self.pomodoros_spent += 1
        self.updated_at = datetime.utcnow()
        db.session.commit()
        return self
    
    def delete_todo(self):
        """删除待办事项"""
        db.session.delete(self)
        db.session.commit()