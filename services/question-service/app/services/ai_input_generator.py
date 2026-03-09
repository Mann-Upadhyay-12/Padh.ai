from prisma import Prisma
from typing import Dict, Any, List, Optional
from uuid import UUID
import logging

logger = logging.getLogger(__name__)

class AIInputGenerator:
    
    @staticmethod
    async def generate_question_generation_input(
        db: Prisma,
        user_id: str,
        document_id: str,
        section_ids: List[str] = None,
        count: int = 5,
        difficulty_target: float = 0.7,
        teacher_instructions: str = None
    ) -> Dict[str, Any]:
        """
        Generates the input JSON for Dynamic Question Generation (Point 2 in spec)
        """
        
        # 1. Gather source material
        if section_ids:
            sections = await db.document_sections.find_many(
                where={
                    "document_id": document_id,
                    "section_id": {"in": section_ids}
                },
                order={"section_number": "asc"}
            )
        else:
            sections = await db.document_sections.find_many(
                where={"document_id": document_id},
                order={"section_number": "asc"}
            )
            
        source_material = "\n\n".join([s.content_text for s in sections if s.content_text])
        
        # 2. Gather student mastery
        # We look at topic_mastery for the sections involved
        mastery_data = {}
        if section_ids:
            masteries = await db.topic_mastery.find_many(
                where={
                    "user_id": user_id,
                    "section_id": {"in": section_ids}
                }
            )
            for m in masteries:
                # We need a concept name, but schema has section_id. 
                # For now we use section_id or title if available.
                section = next((s for s in sections if s.section_id == m.section_id), None)
                concept_name = section.section_title if section and section.section_title else f"Section {m.section_id}"
                mastery_data[concept_name] = float(m.mastery_level) / 100.0 if m.mastery_level else 0.0

        # 3. Construct the input
        input_data = {
            "source_material": source_material,
            "config": {
                "count": count,
                "difficulty_target": difficulty_target,
                "student_mastery": mastery_data
            }
        }
        
        if teacher_instructions:
            input_data["config"]["teacher_instructions"] = teacher_instructions
            
        return input_data

    @staticmethod
    async def generate_answer_grading_input(
        db: Prisma,
        user_id: str,
        question_id: str,
        student_answer: str
    ) -> Dict[str, Any]:
        """
        Generates the input JSON for Subjective Answer Grading (Point 3 in spec)
        """
        
        # 1. Fetch question
        question = await db.questions.find_unique(where={"question_id": question_id})
        if not question:
            raise ValueError(f"Question {question_id} not found")
            
        # 2. Fetch marking scheme
        marking_scheme = await db.subjective_marking_schemes.find_unique(
            where={"question_id": question_id}
        )
        
        # 3. Fetch user details
        user = await db.user.find_unique(where={"user_id": user_id})
        if not user:
            raise ValueError(f"User {user_id} not found")
            
        # 4. Construct user details string as per spec: "basically what tier of plan they have and what kind of respose they have"
        # "like 3m means 3rd teir and minimal so minimal respone"
        tier_map = {"free": "1", "pro": "2", "enterprise": "3"}
        tier = tier_map.get(user.subscription_tier.lower() if user.subscription_tier else "free", "1")
        
        # Get detail level from preferences if available
        # preferences is Json? @default("{}")
        prefs = user.preferences if user.preferences else {}
        detail_level = prefs.get("detail_level", "a") # default to average
        
        user_details_str = f"{tier}{detail_level}"

        # 5. Construct marking scheme string
        # Marking scheme could be complex JSON, but spec expects a string or summary
        scheme_str = ""
        if marking_scheme:
            if marking_scheme.key_points:
                # key_points is Json
                key_points = marking_scheme.key_points
                if isinstance(key_points, list):
                    scheme_str = "Key points: " + ", ".join(key_points)
                else:
                    scheme_str = str(key_points)
            
            if marking_scheme.grading_rubric:
                scheme_str += f"\nRubric: {marking_scheme.grading_rubric}"
        else:
            # Fallback if no explicit marking scheme exists
            scheme_str = "Evaluate based on accuracy and completeness."

        # 6. Construct the input
        return {
            "question": question.question_text,
            "marking_scheme": scheme_str,
            "student_answer": student_answer,
            "user details": user_details_str
        }

    @staticmethod
    async def generate_note_generation_input(
        db: Prisma,
        user_id: str,
        document_id: str,
        section_ids: List[str] = None
    ) -> Dict[str, Any]:
        """
        Generates the input JSON for Personalized Note Generation (Point 1 in spec)
        """
        
        # 1. Gather raw content
        if section_ids:
            sections = await db.document_sections.find_many(
                where={
                    "document_id": document_id,
                    "section_id": {"in": section_ids}
                },
                order={"section_number": "asc"}
            )
        else:
            sections = await db.document_sections.find_many(
                where={"document_id": document_id},
                order={"section_number": "asc"}
            )
            
        raw_content = "\n\n".join([s.content_text for s in sections if s.content_text])
        
        # 2. Gather preferences
        user = await db.user.find_unique(where={"user_id": user_id})
        prefs = user.preferences if user and user.preferences else {}
        
        # detail_level: m, a, b
        detail = prefs.get("detail_level", "a")
        # tone: f, n
        tone = prefs.get("tone", "f")
        # flags: i, c, F
        flags = ""
        if prefs.get("include_images"): flags += "i"
        if prefs.get("include_flashcards"): flags += "c"
        if prefs.get("include_mindmaps"): flags += "F"
        
        pref_string = f"{detail}{tone}{flags}"
        
        return {
            "raw_content": raw_content,
            "preferences": pref_string
        }

    @staticmethod
    async def generate_tutor_chat_input(
        db: Prisma,
        user_id: str,
        user_query: str,
        session_id: str,
        document_id: str = None,
        limit_history: int = 6
    ) -> Dict[str, Any]:
        """
        Generates the input JSON for Context-Aware Tutor Chat (Point 4 in spec)
        """
        
        # 1. Gather document segments (simple RAG or just recent segments)
        # For now, let's take the first few sections of the document if provided
        segments = []
        if document_id:
            sections = await db.document_sections.find_many(
                where={"document_id": document_id},
                take=5,
                order={"section_number": "asc"}
            )
            segments = [s.content_text for s in sections if s.content_text]
            
        # 2. Gather chat history
        # Note: In our schema, we have chat_messages table
        history_messages = await db.chat_messages.find_many(
            where={"user_id": user_id, "session_id": session_id},
            take=limit_history,
            order={"created_at": "desc"}
        )
        
        # Reverse to get chronological order
        history_messages.reverse()
        
        chat_history = [
            {"role": m.role, "content": m.message_text}
            for m in history_messages
        ]
        
        return {
            "user_query": user_query,
            "context": {
                "document_segments": segments,
                "chat_history": chat_history
            }
        }
