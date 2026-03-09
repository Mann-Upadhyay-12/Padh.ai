import PyPDF2
import pdfplumber
import logging
from pathlib import Path
from typing import Dict, List

logger = logging.getLogger(__name__)

class PDFParser:
    """Parse PDF documents and extract text and layout metadata"""
    
    @staticmethod
    def parse(file_path: str) -> Dict:
        """Parse PDF to extract text and structured content with positional data"""
        try:
            full_text = ""
            structured_content = []
            
            with pdfplumber.open(file_path) as pdf:
                metadata = {
                    'num_pages': len(pdf.pages),
                    'title': pdf.metadata.get('Title'),
                    'author': pdf.metadata.get('Author'),
                }
                
                for page_num, page in enumerate(pdf.pages, 1):
                    text = page.extract_text()
                    if text:
                        full_text += text + "\n\n"
                    
                    # Extract words with layout metadata
                    words = page.extract_words(extra_attrs=['size', 'fontname'])
                    
                    if words:
                        # Group words into lines based on 'top' coordinate
                        lines = []
                        current_line = []
                        last_top = words[0]['top']
                        
                        for word in words:
                            # New line threshold: difference in 'top' coordinate
                            if abs(word['top'] - last_top) > 3:
                                if current_line:
                                    lines.append(PDFParser._process_line(current_line, page_num, last_top))
                                current_line = [word]
                                last_top = word['top']
                            else:
                                current_line.append(word)
                        
                        if current_line:
                            lines.append(PDFParser._process_line(current_line, page_num, last_top))
                        
                        structured_content.extend(lines)
                
                return {
                    'success': True,
                    'metadata': metadata,
                    'content': full_text,
                    'structured_content': structured_content
                }
        
        except Exception as e:
            logger.error(f"pdfplumber extraction failed: {str(e)}")
            return {'success': False, 'error': str(e)}

    @staticmethod
    def _process_line(words: List[Dict], page_num: int, top: float) -> Dict:
        """Helper to create a line dictionary from a group of words"""
        line_text = " ".join([w['text'] for w in words])
        avg_size = sum([w['size'] for w in words]) / len(words)
        font = words[0].get('fontname', '')
        is_bold = "Bold" in font or "bold" in font.lower()
        
        return {
            'text': line_text,
            'size': avg_size,
            'is_bold': is_bold,
            'page': page_num,
            'top': top
        }