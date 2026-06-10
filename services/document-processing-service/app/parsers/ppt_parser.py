from pptx import Presentation
import logging
from typing import Dict, List

logger = logging.getLogger(__name__)

class PPTParser:
                                                               
    
    @staticmethod
    def parse(file_path: str) -> Dict:
                                                   
        try:
            prs = Presentation(file_path)
            
                              
            core_properties = prs.core_properties
            metadata = {
                'title': core_properties.title,
                'author': core_properties.author,
                'created': core_properties.created,
                'modified': core_properties.modified,
                'num_slides': len(prs.slides)
            }
            
            structured_content = []
            full_text = ""
            
            for i, slide in enumerate(prs.slides, 1):
                slide_text = []
                                        
                title = ""
                if slide.shapes.title:
                    title = slide.shapes.title.text.strip()
                
                                              
                for shape in slide.shapes:
                    if hasattr(shape, "text") and shape.text.strip():
                        slide_text.append(shape.text.strip())
                
                content = "\n".join(slide_text)
                full_text += f"--- Slide {i}: {title} ---\n{content}\n\n"
                
                structured_content.append({
                    'text': content,
                    'title': title or f"Slide {i}",
                    'page': i,
                    'size': 12,                        
                    'is_bold': False,
                    'top': 0.0
                })
            
            return {
                'success': True,
                'metadata': metadata,
                'content': full_text,
                'structured_content': structured_content
            }
        
        except Exception as e:
            logger.error(f"PPTX parsing failed: {str(e)}")
            return {'success': False, 'error': str(e)}
