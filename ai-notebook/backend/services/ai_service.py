import openai
from typing import Dict, Any, Optional
import json

class AIService:
    """AI服务类，处理与Deepseek API的交互"""
    
    def __init__(self):
        self.base_url = "https://api.deepseek.com"
    
    def _get_client(self, api_key: str):
        """获取OpenAI客户端实例"""
        return openai.OpenAI(
            api_key=api_key,
            base_url=self.base_url
        )
    
    def _create_prompt(self, task: str, context: Dict[str, Any]) -> str:
        """根据任务类型创建提示词"""
        
        prompts = {
            'continue': self._create_continue_prompt,
            'rewrite': self._create_rewrite_prompt,
            'grammar': self._create_grammar_prompt,
            'tone': self._create_tone_prompt,
            'summarize': self._create_summarize_prompt,
            'extract': self._create_extract_prompt,
            'strategy': self._create_strategy_prompt,
            'outline': self._create_outline_prompt,
            'brainstorm': self._create_brainstorm_prompt,
            'chat': self._create_chat_prompt
        }
        
        if task not in prompts:
            raise ValueError(f"不支持的任务类型: {task}")
        
        return prompts[task](context)
    
    def _create_continue_prompt(self, context: Dict[str, Any]) -> str:
        """文本续写提示词"""
        selected_text = context.get('selected_text', '')
        note_content = context.get('note_content', '')
        
        return f"""请根据以下上下文继续写作，保持风格和逻辑的一致性：

上下文：
{note_content}

需要续写的部分：
{selected_text}

请自然地继续这段文字，字数控制在100-200字之间。"""
    
    def _create_rewrite_prompt(self, context: Dict[str, Any]) -> str:
        """文本润色提示词"""
        selected_text = context.get('selected_text', '')
        
        return f"""请将以下文字进行润色，使其更加流畅、专业和易读：

原文：
{selected_text}

要求：
1. 保持原意不变
2. 提升表达的清晰度和专业性
3. 优化语言结构和用词
4. 保持原文的语气和风格"""
    
    def _create_grammar_prompt(self, context: Dict[str, Any]) -> str:
        """语法纠错提示词"""
        selected_text = context.get('selected_text', '')
        
        return f"""请检查并修正以下文字中的语法错误、拼写错误和标点符号问题：

原文：
{selected_text}

要求：
1. 修正所有语法和拼写错误
2. 优化标点符号使用
3. 保持原意和风格不变
4. 如果没有错误，请说明"文字无误""""
    
    def _create_tone_prompt(self, context: Dict[str, Any]) -> str:
        """语气转换提示词"""
        selected_text = context.get('selected_text', '')
        tone = context.get('user_query', '正式')
        
        return f"""请将以下文字转换为{tone}的语气：

原文：
{selected_text}

目标语气：{tone}

要求：
1. 保持原意不变
2. 调整语气和表达方式
3. 确保转换后的文字自然流畅"""
    
    def _create_summarize_prompt(self, context: Dict[str, Any]) -> str:
        """内容摘要提示词"""
        note_content = context.get('note_content', '')
        
        return f"""请为以下笔记内容生成一个简洁的摘要：

笔记内容：
{note_content}

要求：
1. 提取核心要点
2. 保持逻辑清晰
3. 字数控制在100-150字
4. 使用简洁明了的语言"""
    
    def _create_extract_prompt(self, context: Dict[str, Any]) -> str:
        """要点提取提示词"""
        note_content = context.get('note_content', '')
        
        return f"""请从以下笔记中提取核心要点，以列表形式呈现：

笔记内容：
{note_content}

要求：
1. 提取3-8个核心要点
2. 每个要点简洁明了
3. 按重要性排序
4. 使用项目符号格式"""
    
    def _create_strategy_prompt(self, context: Dict[str, Any]) -> str:
        """策略建议提示词"""
        note_content = context.get('note_content', '')
        
        return f"""基于以下笔记内容，请提供可行的策略建议或下一步行动计划：

笔记内容：
{note_content}

要求：
1. 分析当前情况
2. 提出3-5个具体建议
3. 建议要切实可行
4. 按优先级排序"""
    
    def _create_outline_prompt(self, context: Dict[str, Any]) -> str:
        """大纲生成提示词"""
        topic = context.get('user_query', '')
        
        return f"""请为主题"{topic}"生成一个结构清晰的大纲：

要求：
1. 包含主要章节和子章节
2. 逻辑结构清晰
3. 层次分明
4. 涵盖主题的核心内容
5. 使用标准大纲格式"""
    
    def _create_brainstorm_prompt(self, context: Dict[str, Any]) -> str:
        """创意激发提示词"""
        keyword = context.get('user_query', '')
        
        return f"""围绕关键词"{keyword}"进行创意激发，提供相关的点子、案例或思考角度：

要求：
1. 提供5-8个创意点子
2. 包含不同角度的思考
3. 提供具体的案例或应用场景
4. 激发创新思维
5. 内容要有启发性"""
    
    def _create_chat_prompt(self, context: Dict[str, Any]) -> str:
        """智能问答提示词"""
        note_content = context.get('note_content', '')
        user_query = context.get('user_query', '')
        chat_history = context.get('chat_history', [])
        
        history_text = ""
        if chat_history:
            history_text = "\n\n对话历史：\n"
            for i, msg in enumerate(chat_history[-5:]):  # 只保留最近5轮对话
                history_text += f"Q{i+1}: {msg.get('question', '')}\n"
                history_text += f"A{i+1}: {msg.get('answer', '')}\n"
        
        return f"""请基于以下笔记内容回答用户的问题：

笔记内容：
{note_content}
{history_text}
用户问题：
{user_query}

要求：
1. 基于笔记内容进行回答
2. 回答要准确、有用
3. 如果笔记中没有相关信息，请说明
4. 保持回答的简洁性"""
    
    async def process_ai_request(self, task: str, context: Dict[str, Any], api_key: str) -> Dict[str, Any]:
        """处理AI请求"""
        try:
            # 验证API Key
            if not api_key or not api_key.startswith('sk-'):
                return {
                    'status': 'error',
                    'message': 'API Key无效，请检查配置'
                }
            
            # 创建提示词
            prompt = self._create_prompt(task, context)
            
            # 调用AI API
            client = self._get_client(api_key)
            
            response = client.chat.completions.create(
                model="deepseek-chat",
                messages=[
                    {"role": "system", "content": "你是一个专业的写作助手，能够帮助用户进行文本处理、内容分析和创意激发。请根据用户的要求提供高质量的回答。"},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1000,
                temperature=0.7
            )
            
            result = response.choices[0].message.content.strip()
            
            return {
                'status': 'success',
                'result': result
            }
            
        except Exception as e:
            return {
                'status': 'error',
                'message': f'AI处理失败: {str(e)}'
            }

# 创建全局AI服务实例
ai_service = AIService()